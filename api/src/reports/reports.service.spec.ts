import { beforeEach, describe, expect, it } from 'vitest';
import { TestContext, createTestContext, errorMessages } from '../testing/context.js';
import { percentage } from './reports.service.js';

describe('percentage', () => {
  it('rounds to one decimal place', () => {
    expect(percentage(1, 3)).toBe(33.3);
    expect(percentage(2, 3)).toBe(66.7);
    expect(percentage(1, 8)).toBe(12.5);
    expect(percentage(0, 4)).toBe(0);
    expect(percentage(4, 4)).toBe(100);
  });

  it('is null without a total', () => {
    expect(percentage(0, 0)).toBeNull();
  });
});

describe('ReportsService', () => {
  let ctx: TestContext;

  beforeEach(() => {
    // Start on Monday 2026-12-07, 12:00 in Brasília.
    ctx = createTestContext('2026-12-07T15:00:00.000Z');
    for (let i = 1; i <= 7; i++) {
      const book = ctx.books.create({ title: `Livro Exemplo 0${i}`, author: 'Autora Exemplo A' });
      ctx.books.addCopy(book.id, {});
      ctx.books.addCopy(book.id, {});
    }
    for (let i = 1; i <= 6; i++) {
      ctx.readers.create({ name: `Leitor Teste 0${i}`, phone: `(00) 00000-000${i}`, birthDate: '1980-01-01' });
    }
  });

  const report = (from: string, to: string) => ctx.reports.loanReport({ from, to });

  describe('period validation', () => {
    it('requires both dates', () => {
      expect(errorMessages(() => ctx.reports.loanReport({}))).toEqual([
        'Informe a data inicial (from) no formato AAAA-MM-DD.',
        'Informe a data final (to) no formato AAAA-MM-DD.',
      ]);
    });

    it('rejects invalid dates', () => {
      expect(errorMessages(() => report('2027-02-30', '01/03/2027'))).toEqual([
        'A data inicial "2027-02-30" não é uma data válida no formato AAAA-MM-DD.',
        'A data final "01/03/2027" não é uma data válida no formato AAAA-MM-DD.',
      ]);
    });

    it('requires from ≤ to', () => {
      expect(errorMessages(() => report('2027-01-10', '2027-01-09'))).toEqual([
        'A data inicial deve ser anterior ou igual à data final.',
      ]);
    });

    it('accepts a single day and up to 92 days, counting both ends', () => {
      expect(report('2027-01-04', '2027-01-04').period).toEqual({ from: '2027-01-04', to: '2027-01-04', days: 1 });
      expect(report('2026-12-01', '2027-03-02').period.days).toBe(92);
    });

    it('rejects 93 days', () => {
      expect(errorMessages(() => report('2026-12-01', '2027-03-03'))).toEqual([
        'O período pode ter no máximo 92 dias.',
      ]);
    });
  });

  describe('figures', () => {
    beforeEach(() => {
      const lend = (copyId: string, readerId: string) => ctx.loans.create({ copyId, readerId }).id;
      // Monday Dec 7th
      lend('copy-1', 'reader-1'); // loan-1, due Dec 21st
      lend('copy-3', 'reader-2'); // loan-2, due Dec 21st
      lend('copy-5', 'reader-3'); // loan-3, due Dec 21st
      ctx.clock.set('2026-12-10T15:00:00.000Z');
      lend('copy-2', 'reader-4'); // loan-4, book-1 again, due Dec 24th
      lend('copy-7', 'reader-5'); // loan-5, due Dec 24th
      ctx.loans.renew('loan-5'); // due Jan 7th
      ctx.clock.set('2026-12-18T15:00:00.000Z');
      ctx.loans.returnLoan('loan-1'); // on time
      ctx.clock.set('2026-12-22T02:30:00.000Z'); // 23:30 on Dec 21st in Brasília
      ctx.loans.returnLoan('loan-2'); // on time (still Dec 21st in Brasília)
      ctx.clock.set('2026-12-23T15:00:00.000Z');
      ctx.loans.returnLoan('loan-3'); // 2 days late
      ctx.clock.set('2027-01-04T15:00:00.000Z');
      lend('copy-9', 'reader-6'); // loan-6, January
    });

    it('counts loans, returns, renewals and the late rate in December', () => {
      const result = report('2026-12-01', '2026-12-31');
      expect(result).toMatchObject({
        today: '2027-01-04',
        generatedAt: '2027-01-04T15:00:00.000Z',
        loansCount: 5,
        returnsCount: 3,
        renewalsCount: 1,
        returnsOnTime: 2,
        returnsLate: 1,
        lateRate: 33.3,
      });
    });

    it('ranks the most borrowed books of the period, ties by title', () => {
      expect(report('2026-12-01', '2026-12-31').topBooks).toEqual([
        { bookId: 'book-1', title: 'Livro Exemplo 01', author: 'Autora Exemplo A', loans: 2 },
        { bookId: 'book-2', title: 'Livro Exemplo 02', author: 'Autora Exemplo A', loans: 1 },
        { bookId: 'book-3', title: 'Livro Exemplo 03', author: 'Autora Exemplo A', loans: 1 },
        { bookId: 'book-4', title: 'Livro Exemplo 04', author: 'Autora Exemplo A', loans: 1 },
      ]);
    });

    it('limits the ranking to 5 books', () => {
      ctx.clock.set('2027-01-05T15:00:00.000Z');
      ctx.loans.create({ copyId: 'copy-11', readerId: 'reader-6' });
      ctx.loans.create({ copyId: 'copy-13', readerId: 'reader-6' });
      ctx.readers.create({ name: 'Leitor Teste 07', phone: '(00) 00000-0007', birthDate: '1980-01-01' });
      ctx.loans.create({ copyId: 'copy-12', readerId: 'reader-7' });
      expect(report('2026-12-01', '2027-01-31').topBooks.map((book) => book.loans)).toEqual([2, 2, 1, 1, 1]);
    });

    it('uses Brasília days for the period limits', () => {
      // loan-2 was returned at 02:30 UTC on Dec 22nd, which is still Dec 21st in Brasília.
      expect(report('2026-12-21', '2026-12-21')).toMatchObject({ returnsCount: 1, returnsOnTime: 1 });
      expect(report('2026-12-22', '2026-12-22').returnsCount).toBe(0);
    });

    it('has a null late rate when nothing was returned', () => {
      expect(report('2027-01-01', '2027-01-31')).toMatchObject({
        loansCount: 1,
        returnsCount: 0,
        lateRate: null,
      });
    });

    it('lists the loans overdue today, regardless of the period', () => {
      // On Jan 4th: loan-4 (due Dec 24th) is overdue; loan-5 was renewed until Jan 7th.
      const rows = report('2027-01-01', '2027-01-04').overdueToday;
      expect(rows).toEqual([
        {
          loanId: 'loan-4',
          readerId: 'reader-4',
          readerName: 'Leitor Teste 04',
          readerPhone: '(00) 00000-0004',
          bookId: 'book-1',
          bookTitle: 'Livro Exemplo 01',
          copyId: 'copy-2',
          copyCode: 'BC-0002',
          loanedAt: '2026-12-10T15:00:00.000Z',
          dueDate: '2026-12-24',
          daysOverdue: 11,
        },
      ]);
    });

    it('sorts overdue rows by days overdue, most late first', () => {
      ctx.clock.set('2027-01-10T15:00:00.000Z');
      expect(report('2027-01-01', '2027-01-10').overdueToday.map((row) => [row.loanId, row.daysOverdue])).toEqual([
        ['loan-4', 17],
        ['loan-5', 3],
      ]);
    });
  });
});
