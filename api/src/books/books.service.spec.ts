import { beforeEach, describe, expect, it } from 'vitest';
import { TestContext, captureHttpError, createTestContext, errorMessages } from '../testing/context.js';

describe('BooksService', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
  });

  function createBook(title = 'Livro Exemplo 01', author = 'Autora Exemplo A', extra: object = {}) {
    return ctx.books.create({ title, author, ...extra });
  }

  describe('create', () => {
    it('creates a book with sequential id, trimmed text and no copies', () => {
      const book = createBook('  Livro Exemplo 01  ', ' Autora Exemplo A ', { year: 2001, isbn: '978-85-0000-000-1' });
      expect(book).toMatchObject({
        id: 'book-1',
        title: 'Livro Exemplo 01',
        author: 'Autora Exemplo A',
        year: 2001,
        isbn: '978-85-0000-000-1',
        createdAt: '2027-01-04T15:00:00.000Z',
        copies: [],
        copiesCount: 0,
        availableCopies: 0,
      });
      expect(createBook('Livro Exemplo 02').id).toBe('book-2');
    });

    it('stores missing year and ISBN as null', () => {
      expect(createBook()).toMatchObject({ year: null, isbn: null });
    });

    it('treats a blank ISBN as no ISBN', () => {
      expect(createBook('Livro', 'Autor', { isbn: '   ' }).isbn).toBeNull();
    });

    it('requires title and author, reporting both at once', () => {
      expect(errorMessages(() => ctx.books.create({}))).toEqual(['O título é obrigatório.', 'O autor é obrigatório.']);
      expect(errorMessages(() => ctx.books.create({ title: '   ', author: '\t' }))).toHaveLength(2);
    });

    it('limits title and author length', () => {
      const messages = errorMessages(() => createBook('x'.repeat(201), 'y'.repeat(121)));
      expect(messages).toEqual([
        'O título deve ter no máximo 200 caracteres.',
        'O autor deve ter no máximo 120 caracteres.',
      ]);
      expect(createBook('x'.repeat(200), 'y'.repeat(120)).title).toHaveLength(200);
    });

    it.each([1450, 2000, 2027])('accepts the year %i', (year) => {
      expect(createBook('Livro', 'Autor', { year }).year).toBe(year);
    });

    it.each([1449, 2028, 1999.5, -1])('rejects the year %s', (year) => {
      expect(errorMessages(() => createBook('Livro', 'Autor', { year }))).toEqual([
        'O ano deve ser um número inteiro entre 1450 e 2027.',
      ]);
    });

    it('uses the Brasília year: on Dec 31st at 22:00 in Brasília it is still the old year', () => {
      ctx = createTestContext('2027-01-01T01:00:00.000Z');
      expect(errorMessages(() => createBook('Livro', 'Autor', { year: 2027 }))).toEqual([
        'O ano deve ser um número inteiro entre 1450 e 2026.',
      ]);
    });

    it.each(['8500000001', '85-000-0000-1', '9788500000001', '978-85-0000-000-1'])('accepts the ISBN %s', (isbn) => {
      expect(createBook('Livro', 'Autor', { isbn }).isbn).toBe(isbn);
    });

    it.each(['123456789', '12345678901', '123456789012', '978850000000X', 'ISBN 8500000001'])(
      'rejects the ISBN %s',
      (isbn) => {
        expect(errorMessages(() => createBook('Livro', 'Autor', { isbn }))).toEqual([
          'O ISBN deve ter 10 ou 13 dígitos (hífens são permitidos).',
        ]);
      },
    );

    it('joins every rule violation in a single 400', () => {
      const messages = errorMessages(() => ctx.books.create({ title: '', author: '', year: 1000, isbn: '1' }));
      expect(messages).toHaveLength(4);
    });

    it('rejects a duplicated ISBN even with different hyphenation (409)', () => {
      createBook('Livro Exemplo 01', 'Autora', { isbn: '9788500000001' });
      const error = captureHttpError(() => createBook('Livro Exemplo 02', 'Autora', { isbn: '978-85-0000-000-1' }));
      expect(error.status).toBe(409);
      expect(error.body).toMatchObject({
        message: 'Já existe um livro com o ISBN 978-85-0000-000-1: "Livro Exemplo 01" (book-1).',
      });
    });

    it('reports 400 rules before checking ISBN uniqueness', () => {
      createBook('Livro', 'Autora', { isbn: '8500000001' });
      expect(captureHttpError(() => createBook('', 'Autora', { isbn: '8500000001' })).status).toBe(400);
    });
  });

  describe('list and get', () => {
    beforeEach(() => {
      createBook('Livro Exemplo Ébano', 'Autora Exemplo A');
      createBook('Ábaco do Bairro', 'Autor Exemplo B');
      createBook('Caderno de Receitas', 'Autora Exemplo Ção');
    });

    it('lists all books sorted by title', () => {
      expect(ctx.books.list().map((book) => book.title)).toEqual([
        'Ábaco do Bairro',
        'Caderno de Receitas',
        'Livro Exemplo Ébano',
      ]);
    });

    it('searches title or author ignoring case and accents', () => {
      expect(ctx.books.list('EBANO').map((book) => book.id)).toEqual(['book-1']);
      expect(ctx.books.list('abaco').map((book) => book.id)).toEqual(['book-2']);
      expect(ctx.books.list('cao').map((book) => book.id)).toEqual(['book-3']);
      expect(ctx.books.list('exemplo')).toHaveLength(3);
      expect(ctx.books.list('nada disso')).toEqual([]);
    });

    it('includes copy counts in the list', () => {
      ctx.books.addCopy('book-1', {});
      ctx.books.addCopy('book-1', {});
      expect(ctx.books.list('ebano')[0]).toMatchObject({ copiesCount: 2, availableCopies: 2 });
    });

    it('returns 404 for an unknown book', () => {
      const error = captureHttpError(() => ctx.books.get('book-99'));
      expect(error.status).toBe(404);
      expect(error.body).toMatchObject({ message: 'Livro "book-99" não encontrado.' });
    });
  });

  describe('update', () => {
    beforeEach(() => {
      createBook('Livro Exemplo 01', 'Autora Exemplo A', { year: 1999, isbn: '8500000001' });
    });

    it('changes only the fields sent', () => {
      const updated = ctx.books.update('book-1', { title: '  Livro Exemplo 01 (2ª ed.) ' });
      expect(updated).toMatchObject({
        title: 'Livro Exemplo 01 (2ª ed.)',
        author: 'Autora Exemplo A',
        year: 1999,
        isbn: '8500000001',
      });
    });

    it('clears year and ISBN with null', () => {
      expect(ctx.books.update('book-1', { year: null, isbn: null })).toMatchObject({ year: null, isbn: null });
    });

    it('keeps the createdAt and id', () => {
      ctx.clock.advanceDays(3);
      expect(ctx.books.update('book-1', { author: 'Autor Exemplo B' })).toMatchObject({
        id: 'book-1',
        createdAt: '2027-01-04T15:00:00.000Z',
      });
    });

    it('applies the same rules as create to the fields sent', () => {
      expect(errorMessages(() => ctx.books.update('book-1', { title: ' ', year: 3000, isbn: '12' }))).toEqual([
        'O título é obrigatório.',
        'O ano deve ser um número inteiro entre 1450 e 2027.',
        'O ISBN deve ter 10 ou 13 dígitos (hífens são permitidos).',
      ]);
    });

    it('allows keeping its own ISBN but not taking another book’s', () => {
      createBook('Livro Exemplo 02', 'Autora', { isbn: '9788500000001' });
      expect(ctx.books.update('book-1', { isbn: '85-0000000-1' }).isbn).toBe('85-0000000-1');
      expect(captureHttpError(() => ctx.books.update('book-1', { isbn: '9788500000001' })).status).toBe(409);
    });

    it('returns 404 for an unknown book', () => {
      expect(captureHttpError(() => ctx.books.update('book-9', { title: 'X' })).status).toBe(404);
    });
  });

  describe('copies', () => {
    beforeEach(() => {
      createBook('Livro Exemplo 01', 'Autora Exemplo A');
    });

    it('adds copies with generated codes and good condition by default', () => {
      const first = ctx.books.addCopy('book-1', {});
      const second = ctx.books.addCopy('book-1', { condition: 'worn' });
      expect(first).toMatchObject({ id: 'copy-1', bookId: 'book-1', code: 'BC-0001', condition: 'good' });
      expect(second).toMatchObject({ id: 'copy-2', code: 'BC-0002', condition: 'worn', available: true });
      expect(ctx.books.get('book-1')).toMatchObject({ copiesCount: 2, availableCopies: 2 });
    });

    it('skips generated codes already taken by hand', () => {
      ctx.books.addCopy('book-1', { code: 'BC-0002' });
      expect(ctx.books.addCopy('book-1', {}).code).toBe('BC-0003');
    });

    it('normalizes the given code to upper case', () => {
      expect(ctx.books.addCopy('book-1', { code: ' bc-0100 ' }).code).toBe('BC-0100');
    });

    it('rejects a duplicated code (409), case-insensitively', () => {
      ctx.books.addCopy('book-1', { code: 'BC-0001' });
      const error = captureHttpError(() => ctx.books.addCopy('book-1', { code: 'bc-0001' }));
      expect(error.status).toBe(409);
      expect(error.body).toMatchObject({
        message: 'Já existe um exemplar com a etiqueta BC-0001 (livro "Livro Exemplo 01").',
      });
    });

    it('validates code format and condition together', () => {
      expect(errorMessages(() => ctx.books.addCopy('book-1', { code: 'BC 01!', condition: 'new' }))).toEqual([
        'A etiqueta do exemplar deve ter até 20 caracteres, só com letras, números e hífen (ex.: BC-0001).',
        'O estado do exemplar deve ser good (bom) ou worn (desgastado).',
      ]);
      expect(errorMessages(() => ctx.books.addCopy('book-1', { code: '  ' }))).toEqual([
        'A etiqueta do exemplar não pode ficar em branco.',
      ]);
      expect(errorMessages(() => ctx.books.addCopy('book-1', { code: 'A'.repeat(21) }))).toHaveLength(1);
    });

    it('returns 404 when adding a copy to an unknown book', () => {
      expect(captureHttpError(() => ctx.books.addCopy('book-9', {})).status).toBe(404);
    });

    it('updates only the condition of a copy', () => {
      ctx.books.addCopy('book-1', {});
      expect(ctx.books.updateCopy('copy-1', { condition: 'worn' })).toMatchObject({
        code: 'BC-0001',
        condition: 'worn',
      });
    });

    it('requires a valid condition when updating', () => {
      ctx.books.addCopy('book-1', {});
      expect(errorMessages(() => ctx.books.updateCopy('copy-1', {}))).toEqual([
        'Informe o estado do exemplar: good (bom) ou worn (desgastado).',
      ]);
      expect(errorMessages(() => ctx.books.updateCopy('copy-1', { condition: 'GOOD' }))).toHaveLength(1);
    });

    it('returns 404 for an unknown copy', () => {
      const error = captureHttpError(() => ctx.books.updateCopy('copy-9', { condition: 'good' }));
      expect(error).toMatchObject({ status: 404, body: { message: 'Exemplar "copy-9" não encontrado.' } });
    });

    it('lists copies with book data and filters by availability and text', () => {
      createBook('Ábaco do Bairro', 'Autor Exemplo B');
      ctx.books.addCopy('book-1', {});
      ctx.books.addCopy('book-2', {});
      ctx.store.loans.set('loan-1', {
        id: 'loan-1',
        copyId: 'copy-1',
        readerId: 'reader-1',
        loanedAt: '2027-01-04T12:00:00.000Z',
        dueDate: '2027-01-18',
        returnedAt: null,
        renewals: 0,
        renewedAt: [],
        createdAt: '2027-01-04T12:00:00.000Z',
      });
      expect(ctx.books.listCopies({}).map((copy) => copy.bookTitle)).toEqual(['Ábaco do Bairro', 'Livro Exemplo 01']);
      expect(ctx.books.listCopies({ available: true }).map((copy) => copy.id)).toEqual(['copy-2']);
      expect(ctx.books.listCopies({ available: false })[0]).toMatchObject({
        id: 'copy-1',
        available: false,
        currentLoan: { id: 'loan-1', dueDate: '2027-01-18', status: 'open' },
      });
      expect(ctx.books.listCopies({ q: 'bc-0002' }).map((copy) => copy.id)).toEqual(['copy-2']);
      expect(ctx.books.get('book-1')).toMatchObject({ copiesCount: 1, availableCopies: 0 });
    });
  });
});
