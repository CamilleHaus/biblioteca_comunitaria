import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TestApp, createTestApp } from './app.factory.js';

describe('Loans (e2e)', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp({ empty: true });
    for (let i = 1; i <= 5; i++) {
      await request(t.server()).post('/books').send({ title: `Livro Exemplo 0${i}`, author: 'Autora Exemplo A' });
      await request(t.server()).post(`/books/book-${i}/copies`).send({});
    }
    for (let i = 1; i <= 2; i++) {
      await request(t.server())
        .post('/readers')
        .send({ name: `Leitor Teste 0${i}`, phone: `(00) 00000-000${i}`, birthDate: '1990-01-01' });
    }
  });

  afterAll(async () => {
    await t.app.close();
  });

  const lend = (copyId: string, readerId = 'reader-1') => request(t.server()).post('/loans').send({ copyId, readerId });

  describe('POST /loans', () => {
    it('201: creates a loan due in 14 days', async () => {
      const response = await lend('copy-1').expect(201);
      expect(response.body).toMatchObject({
        id: 'loan-1',
        dueDate: '2027-01-18',
        status: 'open',
        bookTitle: 'Livro Exemplo 01',
        readerName: 'Leitor Teste 01',
      });
    });

    it('400: unknown copy and reader in the body', async () => {
      const response = await lend('copy-404', 'reader-404').expect(400);
      expect(response.body.message).toEqual(['O exemplar "copy-404" não existe.', 'O leitor "reader-404" não existe.']);
    });

    it('400: missing ids and wrong types', async () => {
      const missing = await request(t.server()).post('/loans').send({}).expect(400);
      expect(missing.body.message).toEqual(['Informe o exemplar (copyId).', 'Informe o leitor (readerId).']);
      const wrongType = await request(t.server()).post('/loans').send({ copyId: 1, readerId: 'reader-1' }).expect(400);
      expect(wrongType.body.message).toEqual(['O exemplar (copyId) deve ser um texto.']);
    });

    it('409: copy already lent', async () => {
      const response = await lend('copy-1', 'reader-2').expect(409);
      expect(response.body).toMatchObject({ statusCode: 409, message: expect.stringContaining('já está emprestado') });
    });

    it('409: reader at the limit of 3 open loans', async () => {
      await lend('copy-2').expect(201);
      await lend('copy-3').expect(201);
      const response = await lend('copy-4').expect(409);
      expect(response.body.message).toBe('O leitor já tem 3 empréstimos em aberto, o máximo permitido.');
    });
  });

  describe('GET /loans', () => {
    it('200: lists and filters', async () => {
      const all = await request(t.server()).get('/loans').expect(200);
      expect(all.body.map((loan: { id: string }) => loan.id)).toEqual(['loan-3', 'loan-2', 'loan-1']);
      const byBook = await request(t.server()).get('/loans').query({ bookId: 'book-2', status: 'open' }).expect(200);
      expect(byBook.body.map((loan: { id: string }) => loan.id)).toEqual(['loan-2']);
      const byReader = await request(t.server()).get('/loans').query({ readerId: 'reader-2' }).expect(200);
      expect(byReader.body).toEqual([]);
    });

    it('400: invalid status filter', async () => {
      const response = await request(t.server()).get('/loans').query({ status: 'late' }).expect(400);
      expect(response.body.message).toEqual([
        'O filtro status deve ser open (em dia), overdue (atrasado) ou returned (devolvido).',
      ]);
    });

    it('200 / 404: GET /loans/:id', async () => {
      const response = await request(t.server()).get('/loans/loan-2').expect(200);
      expect(response.body).toMatchObject({ id: 'loan-2', copyCode: 'BC-0002' });
      await request(t.server()).get('/loans/loan-404').expect(404);
    });
  });

  describe('PATCH /loans/:id/renew', () => {
    it('200: renews', async () => {
      const response = await request(t.server()).patch('/loans/loan-1/renew').expect(200);
      expect(response.body).toMatchObject({ dueDate: '2027-02-01', renewals: 1 });
    });

    it('409: more than 2 renewals', async () => {
      await request(t.server()).patch('/loans/loan-1/renew').expect(200);
      const response = await request(t.server()).patch('/loans/loan-1/renew').expect(409);
      expect(response.body.message).toBe('Este empréstimo já foi renovado 2 vezes, o máximo permitido.');
    });

    it('404: unknown loan', async () => {
      await request(t.server()).patch('/loans/loan-404/renew').expect(404);
    });
  });

  describe('PATCH /loans/:id/return', () => {
    it('200: returns', async () => {
      const response = await request(t.server()).patch('/loans/loan-1/return').expect(200);
      expect(response.body).toMatchObject({ status: 'returned', returnedAt: '2027-01-04T15:00:00.000Z' });
    });

    it('409: already returned', async () => {
      const response = await request(t.server()).patch('/loans/loan-1/return').expect(409);
      expect(response.body.message).toBe('Este empréstimo já foi devolvido em 04/01/2027.');
    });

    it('409: renewing a returned loan', async () => {
      await request(t.server()).patch('/loans/loan-1/renew').expect(409);
    });

    it('404: unknown loan', async () => {
      await request(t.server()).patch('/loans/loan-404/return').expect(404);
    });
  });

  describe('overdue loans', () => {
    it('409: an overdue reader cannot borrow and an overdue loan cannot be renewed', async () => {
      t.clock.advanceDays(15); // Jan 19th: loan-2 and loan-3 (due Jan 18th) are overdue
      const overdue = await request(t.server()).get('/loans').query({ status: 'overdue' }).expect(200);
      expect(overdue.body.map((loan: { id: string; daysOverdue: number }) => [loan.id, loan.daysOverdue])).toEqual([
        ['loan-3', 1],
        ['loan-2', 1],
      ]);
      const borrow = await lend('copy-5').expect(409);
      expect(borrow.body.message).toContain('2 empréstimos atrasados');
      await request(t.server()).patch('/loans/loan-2/renew').expect(409);
    });
  });

  describe('GET /readers/:id/loans', () => {
    it('200: history of the reader', async () => {
      const response = await request(t.server()).get('/readers/reader-1/loans').expect(200);
      expect(response.body.map((loan: { status: string }) => loan.status)).toEqual(['overdue', 'overdue', 'returned']);
    });

    it('404: unknown reader', async () => {
      const response = await request(t.server()).get('/readers/reader-404/loans').expect(404);
      expect(response.body.message).toBe('Leitor "reader-404" não encontrado.');
    });
  });
});
