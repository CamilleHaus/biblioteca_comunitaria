import { LibraryDay } from '../common/library-time.js';
import { LibraryStore } from '../store/library-store.js';
import { loanStatus } from '../store/loan-status.js';
import { Book, Copy } from '../store/models.js';

export interface CurrentLoanView {
  id: string;
  readerId: string;
  readerName: string;
  loanedAt: string;
  dueDate: LibraryDay;
  status: 'open' | 'overdue';
}

export interface CopyView extends Copy {
  bookTitle: string;
  bookAuthor: string;
  available: boolean;
  currentLoan: CurrentLoanView | null;
}

export interface BookSummary extends Book {
  copiesCount: number;
  availableCopies: number;
}

export interface BookDetail extends BookSummary {
  copies: CopyView[];
}

export function toCopyView(store: LibraryStore, copy: Copy, today: LibraryDay): CopyView {
  const book = store.books.get(copy.bookId);
  const loan = store.openLoanOfCopy(copy.id);
  const status = loan ? loanStatus(loan, today) : null;
  return {
    ...copy,
    bookTitle: book?.title ?? '',
    bookAuthor: book?.author ?? '',
    available: !loan,
    currentLoan:
      loan && status !== 'returned' && status !== null
        ? {
            id: loan.id,
            readerId: loan.readerId,
            readerName: store.readers.get(loan.readerId)?.name ?? '',
            loanedAt: loan.loanedAt,
            dueDate: loan.dueDate,
            status,
          }
        : null,
  };
}

export function toBookSummary(store: LibraryStore, book: Book): BookSummary {
  const copies = store.copiesOfBook(book.id);
  return {
    ...book,
    copiesCount: copies.length,
    availableCopies: copies.filter((copy) => !store.openLoanOfCopy(copy.id)).length,
  };
}

export function toBookDetail(store: LibraryStore, book: Book, today: LibraryDay): BookDetail {
  return {
    ...toBookSummary(store, book),
    copies: store.copiesOfBook(book.id).map((copy) => toCopyView(store, copy, today)),
  };
}
