import { beforeEach, describe, expect, it } from 'vitest';
import { addDays, compareDays, startOfLibraryDay, toLibraryDay } from '../common/library-time.js';
import { LibraryStore } from '../store/library-store.js';
import { loanStatus, returnedOnTime } from '../store/loan-status.js';
import { TEST_ANCHOR, createTestContext } from '../testing/context.js';
import { LOAN_DAYS, seedLibrary } from './seed-data.js';

describe('seedLibrary', () => {
  let store: LibraryStore;

  beforeEach(() => {
    store = new LibraryStore();
    seedLibrary(store, TEST_ANCHOR);
  });

  const loans = () => [...store.loans.values()];
  const statusOnAnchor = () => loans().map((loan) => loanStatus(loan, TEST_ANCHOR));

  it('creates 30 books, 40 copies and 25 readers', () => {
    expect(store.books.size).toBe(30);
    expect(store.copies.size).toBe(40);
    expect(store.readers.size).toBe(25);
  });

  it('uses only fictitious names, phones and zero-prefixed ISBNs', () => {
    for (const book of store.books.values()) {
      expect(book.title).toMatch(/^Livro Exemplo \d{2}$/);
      expect(book.author).toMatch(/^Autora? Exemplo [A-H]$/);
    }
    const isbns = [...store.books.values()].flatMap((book) => (book.isbn ? [book.isbn] : []));
    expect(isbns.length).toBe(10);
    expect(isbns.every((isbn) => /^000-0-000000-\d{2}-0$/.test(isbn))).toBe(true);
    for (const reader of store.readers.values()) {
      expect(reader.name).toMatch(/^Leitor Teste \d{2}$/);
      expect(reader.phone).toMatch(/^\(00\) 00000-00\d{2}$/);
    }
  });

  it('gives some books 2 or 3 copies and marks some copies as worn', () => {
    const perBook = [...store.books.keys()].map((id) => store.copiesOfBook(id).length);
    expect(perBook.filter((count) => count === 2).length).toBeGreaterThan(0);
    expect(perBook.filter((count) => count === 3).length).toBeGreaterThan(0);
    expect(Math.min(...perBook)).toBe(1);
    expect([...store.copies.values()].filter((copy) => copy.condition === 'worn').length).toBeGreaterThan(0);
  });

  it('keeps copy codes and ISBNs unique', () => {
    const codes = [...store.copies.values()].map((copy) => copy.code);
    expect(new Set(codes).size).toBe(codes.length);
    const isbns = [...store.books.values()].flatMap((book) => (book.isbn ? [book.isbn] : []));
    expect(new Set(isbns).size).toBe(isbns.length);
  });

  it('has returned loans both on time and late', () => {
    const returned = loans().filter((loan) => loan.returnedAt);
    expect(returned.filter((loan) => returnedOnTime(loan)).length).toBeGreaterThanOrEqual(3);
    expect(returned.filter((loan) => returnedOnTime(loan) === false).length).toBeGreaterThanOrEqual(3);
  });

  it('has at least 3 loans overdue on the anchor and several open on time', () => {
    expect(statusOnAnchor().filter((status) => status === 'overdue').length).toBeGreaterThanOrEqual(3);
    expect(statusOnAnchor().filter((status) => status === 'open').length).toBeGreaterThanOrEqual(5);
  });

  it('keeps on-time loans on time for the whole anchor week', () => {
    const sunday = addDays(TEST_ANCHOR, 6);
    const openOnAnchor = loans().filter((loan) => loanStatus(loan, TEST_ANCHOR) === 'open');
    expect(openOnAnchor.every((loan) => loanStatus(loan, sunday) === 'open')).toBe(true);
  });

  it('has a reader at the limit of 3 open loans', () => {
    const open = loans().filter((loan) => loan.returnedAt === null);
    const perReader = new Map<string, number>();
    for (const loan of open) perReader.set(loan.readerId, (perReader.get(loan.readerId) ?? 0) + 1);
    expect(perReader.get('reader-1')).toBe(3);
    expect(Math.max(...perReader.values())).toBe(3);
  });

  it('has an open loan renewed twice', () => {
    const renewedTwice = loans().find((loan) => loan.renewals === 2);
    expect(renewedTwice).toBeDefined();
    expect(renewedTwice?.renewedAt).toHaveLength(2);
    expect(loanStatus(renewedTwice!, TEST_ANCHOR)).toBe('open');
  });

  it('respects the lending rules: one open loan per copy and valid references', () => {
    const openCopies = loans()
      .filter((loan) => loan.returnedAt === null)
      .map((loan) => loan.copyId);
    expect(new Set(openCopies).size).toBe(openCopies.length);
    for (const loan of loans()) {
      expect(store.copies.has(loan.copyId)).toBe(true);
      expect(store.readers.has(loan.readerId)).toBe(true);
    }
  });

  it('computes due dates as 14 days per period and keeps events in order', () => {
    for (const loan of loans()) {
      const loanDay = toLibraryDay(loan.loanedAt);
      expect(loan.dueDate).toBe(addDays(loanDay, LOAN_DAYS * (loan.renewals + 1)));
      expect(loan.renewedAt).toHaveLength(loan.renewals);
      const later = [...loan.renewedAt, loan.returnedAt ?? '9999'];
      expect(later.every((instant) => instant > loan.loanedAt)).toBe(true);
    }
  });

  it('only contains events before the anchor day starts', () => {
    const anchorStart = startOfLibraryDay(TEST_ANCHOR).toISOString();
    const instants = loans().flatMap((loan) => [loan.loanedAt, ...loan.renewedAt, loan.returnedAt ?? loan.loanedAt]);
    expect(instants.filter((instant) => instant >= anchorStart)).toEqual([]);
  });

  it('assigns loan ids in chronological order', () => {
    const ordered = loans().map((loan) => loan.loanedAt);
    expect(ordered).toEqual([...ordered].sort());
    expect(store.loans.has('loan-1')).toBe(true);
    expect(store.nextId('loan')).toBe(`loan-${store.loans.size + 1}`);
  });

  it('moves every date along with the anchor', () => {
    const other = new LibraryStore();
    seedLibrary(other, '2027-03-01');
    const shift = 56; // days from 2027-01-04 to 2027-03-01
    for (const loan of store.loans.values()) {
      const moved = other.loans.get(loan.id)!;
      expect(moved.dueDate).toBe(addDays(loan.dueDate, shift));
      expect(compareDays(toLibraryDay(moved.loanedAt), addDays(toLibraryDay(loan.loanedAt), shift))).toBe(0);
    }
  });

  it('produces data the services accept: blocked overdue readers and the reader at the limit', () => {
    const ctx = createTestContext();
    seedLibrary(ctx.store, TEST_ANCHOR);
    expect(() => ctx.loans.create({ copyId: 'copy-40', readerId: 'reader-1' })).toThrow(/3 empréstimos em aberto/);
    expect(() => ctx.loans.create({ copyId: 'copy-40', readerId: 'reader-14' })).toThrow(/atrasado/);
    expect(ctx.loans.create({ copyId: 'copy-40', readerId: 'reader-25' }).dueDate).toBe('2027-01-18');
    expect(() => ctx.books.create({ title: 'Livro', author: 'Autor', isbn: '0000000000300' })).toThrow(/ISBN/);
  });
});
