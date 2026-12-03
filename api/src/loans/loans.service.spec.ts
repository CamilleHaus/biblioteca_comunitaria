import { beforeEach, describe, expect, it } from 'vitest';
import { TestContext, captureHttpError, createTestContext, errorMessages } from '../testing/context.js';

/** Five books with one copy each (copy-1 … copy-5, BC-0001 … BC-0005) and three readers. */
function setUpLibrary(ctx: TestContext): void {
  for (let i = 1; i <= 5; i++) {
    const book = ctx.books.create({ title: `Livro Exemplo 0${i}`, author: 'Autora Exemplo A' });
    ctx.books.addCopy(book.id, {});
  }
  for (let i = 1; i <= 3; i++) {
    ctx.readers.create({ name: `Leitor Teste 0${i}`, phone: `(00) 00000-000${i}`, birthDate: '1990-01-01' });
  }
}

function conflictMessage(action: () => unknown): string {
  const { status, body } = captureHttpError(action);
  expect(status).toBe(409);
  return (body as { message: string }).message;
}

describe('LoansService', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
    setUpLibrary(ctx);
  });

  const lend = (copyId: string, readerId = 'reader-1') => ctx.loans.create({ copyId, readerId });

  describe('create', () => {
    it('lends a copy for 14 days counted from today in Brasília', () => {
      expect(lend('copy-1')).toMatchObject({
        id: 'loan-1',
        copyId: 'copy-1',
        readerId: 'reader-1',
        loanedAt: '2027-01-04T15:00:00.000Z',
        createdAt: '2027-01-04T15:00:00.000Z',
        dueDate: '2027-01-18',
        returnedAt: null,
        renewals: 0,
        status: 'open',
        daysOverdue: 0,
        copyCode: 'BC-0001',
        bookId: 'book-1',
        bookTitle: 'Livro Exemplo 01',
        readerName: 'Leitor Teste 01',
      });
    });

    it('counts the 14 days from the Brasília day even when UTC is already the next day', () => {
      ctx.clock.set('2027-01-05T02:30:00.000Z'); // 23:30 on Jan 4th in Brasília
      expect(lend('copy-1').dueDate).toBe('2027-01-18');
      ctx.clock.set('2027-01-05T03:00:00.000Z'); // 00:00 on Jan 5th in Brasília
      expect(lend('copy-2').dueDate).toBe('2027-01-19');
    });

    it('marks the copy as unavailable on the book', () => {
      lend('copy-1');
      expect(ctx.books.get('book-1')).toMatchObject({ availableCopies: 0 });
      expect(ctx.books.get('book-1').copies[0].currentLoan).toMatchObject({
        id: 'loan-1',
        readerName: 'Leitor Teste 01',
        status: 'open',
      });
    });

    it('requires both ids (400)', () => {
      expect(errorMessages(() => ctx.loans.create({}))).toEqual([
        'Informe o exemplar (copyId).',
        'Informe o leitor (readerId).',
      ]);
    });

    it('rejects unknown copy and reader in the body with 400, not 404', () => {
      expect(errorMessages(() => ctx.loans.create({ copyId: 'copy-99', readerId: 'reader-99' }))).toEqual([
        'O exemplar "copy-99" não existe.',
        'O leitor "reader-99" não existe.',
      ]);
    });

    it('rejects a copy that is already lent (409)', () => {
      lend('copy-1', 'reader-1');
      expect(conflictMessage(() => lend('copy-1', 'reader-2'))).toBe(
        'O exemplar BC-0001 já está emprestado (empréstimo loan-1, prazo 18/01/2027).',
      );
    });

    it('lends the copy again after it is returned', () => {
      lend('copy-1', 'reader-1');
      ctx.loans.returnLoan('loan-1');
      expect(lend('copy-1', 'reader-2').id).toBe('loan-2');
    });

    it('allows up to 3 open loans per reader and refuses the 4th (409)', () => {
      lend('copy-1');
      lend('copy-2');
      lend('copy-3');
      expect(conflictMessage(() => lend('copy-4'))).toBe(
        'O leitor já tem 3 empréstimos em aberto, o máximo permitido.',
      );
      ctx.loans.returnLoan('loan-2');
      expect(lend('copy-4').status).toBe('open');
    });

    it('refuses a reader with an overdue loan (409)', () => {
      lend('copy-1');
      ctx.clock.advanceDays(15);
      expect(conflictMessage(() => lend('copy-2'))).toBe(
        'O leitor tem 1 empréstimo atrasado e só pode pegar outro livro depois de devolver.',
      );
      ctx.loans.returnLoan('loan-1');
      expect(lend('copy-2').status).toBe('open');
    });

    it('explains the overdue rule in plural', () => {
      lend('copy-1');
      lend('copy-2');
      ctx.clock.advanceDays(20);
      expect(conflictMessage(() => lend('copy-3'))).toContain('2 empréstimos atrasados');
    });

    it('checks the copy before the reader limits', () => {
      lend('copy-1', 'reader-1');
      lend('copy-2', 'reader-1');
      lend('copy-3', 'reader-1');
      expect(conflictMessage(() => lend('copy-1', 'reader-1'))).toContain('já está emprestado');
    });
  });

  describe('status', () => {
    it('is open on the due date and overdue the day after (Brasília days)', () => {
      lend('copy-1');
      ctx.clock.set('2027-01-19T02:59:00.000Z'); // 23:59 on Jan 18th in Brasília
      expect(ctx.loans.get('loan-1')).toMatchObject({ status: 'open', daysOverdue: 0 });
      ctx.clock.set('2027-01-19T03:00:00.000Z'); // 00:00 on Jan 19th in Brasília
      expect(ctx.loans.get('loan-1')).toMatchObject({ status: 'overdue', daysOverdue: 1 });
      ctx.clock.set('2027-01-25T15:00:00.000Z');
      expect(ctx.loans.get('loan-1')).toMatchObject({ status: 'overdue', daysOverdue: 7 });
    });

    it('is returned after the return, even if late', () => {
      lend('copy-1');
      ctx.clock.advanceDays(30);
      expect(ctx.loans.returnLoan('loan-1')).toMatchObject({ status: 'returned', daysOverdue: 0 });
    });
  });

  describe('returnLoan', () => {
    it('records the return now', () => {
      lend('copy-1');
      ctx.clock.advanceDays(2);
      expect(ctx.loans.returnLoan('loan-1')).toMatchObject({ returnedAt: '2027-01-06T15:00:00.000Z' });
      expect(ctx.books.get('book-1').availableCopies).toBe(1);
    });

    it('refuses to return twice (409)', () => {
      lend('copy-1');
      ctx.loans.returnLoan('loan-1');
      expect(conflictMessage(() => ctx.loans.returnLoan('loan-1'))).toBe(
        'Este empréstimo já foi devolvido em 04/01/2027.',
      );
    });

    it('shows the return day in Brasília in the message', () => {
      lend('copy-1');
      ctx.clock.set('2027-01-06T01:00:00.000Z'); // 22:00 on Jan 5th in Brasília
      ctx.loans.returnLoan('loan-1');
      expect(conflictMessage(() => ctx.loans.returnLoan('loan-1'))).toContain('05/01/2027');
    });

    it('returns 404 for an unknown loan', () => {
      const error = captureHttpError(() => ctx.loans.returnLoan('loan-99'));
      expect(error).toMatchObject({ status: 404, body: { message: 'Empréstimo "loan-99" não encontrado.' } });
    });
  });

  describe('renew', () => {
    beforeEach(() => {
      lend('copy-1');
    });

    it('adds 14 days to the current due date and counts the renewal', () => {
      ctx.clock.advanceDays(10);
      expect(ctx.loans.renew('loan-1')).toMatchObject({
        dueDate: '2027-02-01',
        renewals: 1,
        renewedAt: ['2027-01-14T15:00:00.000Z'],
      });
    });

    it('allows renewing on the due date itself', () => {
      ctx.clock.set('2027-01-18T20:00:00.000Z');
      expect(ctx.loans.renew('loan-1').dueDate).toBe('2027-02-01');
    });

    it('allows at most 2 renewals (409 on the 3rd)', () => {
      ctx.loans.renew('loan-1');
      expect(ctx.loans.renew('loan-1')).toMatchObject({ renewals: 2, dueDate: '2027-02-15' });
      expect(conflictMessage(() => ctx.loans.renew('loan-1'))).toBe(
        'Este empréstimo já foi renovado 2 vezes, o máximo permitido.',
      );
      expect(ctx.loans.get('loan-1').renewals).toBe(2);
    });

    it('refuses an overdue loan (409)', () => {
      ctx.clock.advanceDays(15);
      expect(conflictMessage(() => ctx.loans.renew('loan-1'))).toBe(
        'Não é possível renovar um empréstimo atrasado (prazo era 18/01/2027). Registre a devolução.',
      );
    });

    it('refuses a returned loan (409)', () => {
      ctx.loans.returnLoan('loan-1');
      expect(conflictMessage(() => ctx.loans.renew('loan-1'))).toBe(
        'Não é possível renovar um empréstimo que já foi devolvido.',
      );
    });

    it('returns 404 for an unknown loan', () => {
      expect(captureHttpError(() => ctx.loans.renew('loan-99')).status).toBe(404);
    });
  });

  describe('list and history', () => {
    beforeEach(() => {
      lend('copy-1', 'reader-1');
      ctx.clock.advanceDays(1);
      lend('copy-2', 'reader-2');
      ctx.clock.advanceDays(1);
      lend('copy-3', 'reader-1');
      ctx.loans.returnLoan('loan-3');
      ctx.clock.advanceDays(13); // Jan 19th: loan-1 is overdue, loan-2 is due today
    });

    it('lists the newest first', () => {
      expect(ctx.loans.list().map((loan) => loan.id)).toEqual(['loan-3', 'loan-2', 'loan-1']);
    });

    it('filters by status', () => {
      expect(ctx.loans.list({ status: 'open' }).map((loan) => loan.id)).toEqual(['loan-2']);
      expect(ctx.loans.list({ status: 'overdue' }).map((loan) => loan.id)).toEqual(['loan-1']);
      expect(ctx.loans.list({ status: 'returned' }).map((loan) => loan.id)).toEqual(['loan-3']);
    });

    it('filters by reader and book, combined with status', () => {
      expect(ctx.loans.list({ readerId: 'reader-1' }).map((loan) => loan.id)).toEqual(['loan-3', 'loan-1']);
      expect(ctx.loans.list({ bookId: 'book-2' }).map((loan) => loan.id)).toEqual(['loan-2']);
      expect(ctx.loans.list({ readerId: 'reader-1', status: 'overdue' }).map((loan) => loan.id)).toEqual(['loan-1']);
      expect(ctx.loans.list({ readerId: 'reader-3' })).toEqual([]);
    });

    it('gives the history of a reader', () => {
      expect(ctx.loans.historyOfReader('reader-1').map((loan) => loan.status)).toEqual(['returned', 'overdue']);
      expect(ctx.loans.historyOfReader('reader-3')).toEqual([]);
    });

    it('returns 404 for the history of an unknown reader', () => {
      expect(captureHttpError(() => ctx.loans.historyOfReader('reader-99')).status).toBe(404);
    });

    it('returns 404 for an unknown loan', () => {
      expect(captureHttpError(() => ctx.loans.get('loan-99')).status).toBe(404);
    });
  });
});
