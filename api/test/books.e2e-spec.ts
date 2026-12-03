import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TestApp, createTestApp } from './app.factory.js';

describe('Books and copies (e2e)', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp({ empty: true });
  });

  afterAll(async () => {
    await t.app.close();
  });

  describe('POST /books', () => {
    it('201: creates a book', async () => {
      const response = await request(t.server())
        .post('/books')
        .send({ title: 'Livro Exemplo 01', author: 'Autora Exemplo A', year: 2010, isbn: '978-850-000-000-1' })
        .expect(201);
      expect(response.body).toMatchObject({
        id: 'book-1',
        title: 'Livro Exemplo 01',
        copies: [],
        createdAt: '2027-01-04T15:00:00.000Z',
      });
    });

    it('400: lists every rule violation', async () => {
      const response = await request(t.server()).post('/books').send({ title: ' ', year: 1300 }).expect(400);
      expect(response.body).toEqual({
        statusCode: 400,
        error: 'Bad Request',
        message: [
          'O título é obrigatório.',
          'O autor é obrigatório.',
          'O ano deve ser um número inteiro entre 1450 e 2027.',
        ],
      });
    });

    it('400: rejects wrong types and unknown fields in the DTO', async () => {
      const response = await request(t.server())
        .post('/books')
        .send({ title: 10, author: 'Autor', year: '2001', color: 'azul' })
        .expect(400);
      expect(response.body.message).toEqual([
        'O campo "color" não é permitido.',
        'O título deve ser um texto.',
        'O ano deve ser um número.',
      ]);
    });

    it('409: rejects a duplicated ISBN', async () => {
      const response = await request(t.server())
        .post('/books')
        .send({ title: 'Livro Exemplo 02', author: 'Autor', isbn: '9788500000001' })
        .expect(409);
      expect(response.body.message).toContain('Já existe um livro com o ISBN');
    });
  });

  describe('GET /books', () => {
    beforeAll(async () => {
      await request(t.server()).post('/books').send({ title: 'Ábaco do Bairro', author: 'Autora Exemplo Ção' });
    });

    it('200: lists books', async () => {
      const response = await request(t.server()).get('/books').expect(200);
      expect(response.body.map((book: { title: string }) => book.title)).toEqual([
        'Ábaco do Bairro',
        'Livro Exemplo 01',
      ]);
    });

    it('200: searches ignoring case and accents', async () => {
      const response = await request(t.server()).get('/books').query({ q: 'CAO' }).expect(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].title).toBe('Ábaco do Bairro');
    });

    it('200: returns a book with its copies', async () => {
      const response = await request(t.server()).get('/books/book-1').expect(200);
      expect(response.body).toMatchObject({ id: 'book-1', copiesCount: 0, availableCopies: 0, copies: [] });
    });

    it('404: unknown book', async () => {
      const response = await request(t.server()).get('/books/book-404').expect(404);
      expect(response.body.message).toBe('Livro "book-404" não encontrado.');
    });
  });

  describe('PATCH /books/:id', () => {
    it('200: updates only the sent fields', async () => {
      const response = await request(t.server()).patch('/books/book-1').send({ year: null }).expect(200);
      expect(response.body).toMatchObject({ title: 'Livro Exemplo 01', year: null });
    });

    it('400: invalid fields', async () => {
      const response = await request(t.server()).patch('/books/book-1').send({ isbn: '12-34' }).expect(400);
      expect(response.body.message).toEqual(['O ISBN deve ter 10 ou 13 dígitos (hífens são permitidos).']);
    });

    it('404: unknown book', async () => {
      await request(t.server()).patch('/books/book-404').send({ title: 'X' }).expect(404);
    });

    it('409: ISBN of another book', async () => {
      await request(t.server()).patch('/books/book-2').send({ isbn: '978-8500000001' }).expect(409);
    });
  });

  describe('copies', () => {
    it('201: adds a copy with a generated code', async () => {
      const response = await request(t.server()).post('/books/book-1/copies').send({}).expect(201);
      expect(response.body).toMatchObject({ id: 'copy-1', code: 'BC-0001', condition: 'good', available: true });
    });

    it('201: adds a worn copy with a given code', async () => {
      const response = await request(t.server())
        .post('/books/book-1/copies')
        .send({ code: 'bc-0050', condition: 'worn' })
        .expect(201);
      expect(response.body).toMatchObject({ code: 'BC-0050', condition: 'worn', bookTitle: 'Livro Exemplo 01' });
    });

    it('400: invalid condition', async () => {
      const response = await request(t.server())
        .post('/books/book-1/copies')
        .send({ condition: 'nova' })
        .expect(400);
      expect(response.body.message).toEqual(['O estado do exemplar deve ser good (bom) ou worn (desgastado).']);
    });

    it('404: copy for an unknown book', async () => {
      await request(t.server()).post('/books/book-404/copies').send({}).expect(404);
    });

    it('409: duplicated code', async () => {
      const response = await request(t.server()).post('/books/book-2/copies').send({ code: 'BC-0001' }).expect(409);
      expect(response.body.message).toBe('Já existe um exemplar com a etiqueta BC-0001 (livro "Livro Exemplo 01").');
    });

    it('200: book detail shows copies and availability', async () => {
      const response = await request(t.server()).get('/books/book-1').expect(200);
      expect(response.body).toMatchObject({ copiesCount: 2, availableCopies: 2 });
      expect(response.body.copies.map((copy: { code: string }) => copy.code)).toEqual(['BC-0001', 'BC-0050']);
    });

    it('200: PATCH /copies/:id changes the condition', async () => {
      const response = await request(t.server()).patch('/copies/copy-1').send({ condition: 'worn' }).expect(200);
      expect(response.body).toMatchObject({ id: 'copy-1', condition: 'worn' });
    });

    it('400: PATCH /copies/:id accepts only the condition', async () => {
      const response = await request(t.server())
        .patch('/copies/copy-1')
        .send({ condition: 'good', code: 'BC-9999' })
        .expect(400);
      expect(response.body.message).toEqual(['O campo "code" não é permitido.']);
    });

    it('404: PATCH unknown copy', async () => {
      await request(t.server()).patch('/copies/copy-404').send({ condition: 'good' }).expect(404);
    });

    it('200: GET /copies filters available copies', async () => {
      const all = await request(t.server()).get('/copies').expect(200);
      expect(all.body).toHaveLength(2);
      const available = await request(t.server()).get('/copies').query({ available: 'true', q: '0050' }).expect(200);
      expect(available.body.map((copy: { code: string }) => copy.code)).toEqual(['BC-0050']);
    });

    it('400: GET /copies with an invalid filter', async () => {
      const response = await request(t.server()).get('/copies').query({ available: 'talvez' }).expect(400);
      expect(response.body.message).toEqual(['O filtro "available" deve ser true ou false.']);
    });
  });
});
