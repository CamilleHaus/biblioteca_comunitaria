import { LibraryDay } from '../common/library-time.js';
import { LibraryStore } from '../store/library-store.js';
import { daysOverdue, loanStatus } from '../store/loan-status.js';
import { Loan, LoanStatus } from '../store/models.js';

export interface LoanView extends Loan {
  status: LoanStatus;
  daysOverdue: number;
  copyCode: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  readerName: string;
}

export function toLoanView(store: LibraryStore, loan: Loan, today: LibraryDay): LoanView {
  const copy = store.copies.get(loan.copyId);
  const book = copy ? store.books.get(copy.bookId) : undefined;
  return {
    ...loan,
    renewedAt: [...loan.renewedAt],
    status: loanStatus(loan, today),
    daysOverdue: daysOverdue(loan, today),
    copyCode: copy?.code ?? '',
    bookId: book?.id ?? '',
    bookTitle: book?.title ?? '',
    bookAuthor: book?.author ?? '',
    readerName: store.readers.get(loan.readerId)?.name ?? '',
  };
}

/** Most recent first; ties broken by id so the order is stable. */
export function compareLoansNewestFirst(a: Loan, b: Loan): number {
  if (a.loanedAt !== b.loanedAt) return a.loanedAt < b.loanedAt ? 1 : -1;
  return Number(b.id.split('-')[1]) - Number(a.id.split('-')[1]);
}
