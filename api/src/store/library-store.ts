import { Injectable } from '@nestjs/common';
import { compareText } from '../common/text.js';
import { Book, Copy, Loan, Reader } from './models.js';

export type IdPrefix = 'book' | 'copy' | 'reader' | 'loan';

/** In-memory storage shared by all modules. Data is lost when the process stops. */
@Injectable()
export class LibraryStore {
  readonly books = new Map<string, Book>();
  readonly copies = new Map<string, Copy>();
  readonly readers = new Map<string, Reader>();
  readonly loans = new Map<string, Loan>();
  private readonly counters: Record<IdPrefix, number> = { book: 0, copy: 0, reader: 0, loan: 0 };

  nextId(prefix: IdPrefix): string {
    this.counters[prefix] += 1;
    return `${prefix}-${this.counters[prefix]}`;
  }

  reset(): void {
    this.books.clear();
    this.copies.clear();
    this.readers.clear();
    this.loans.clear();
    for (const prefix of Object.keys(this.counters) as IdPrefix[]) this.counters[prefix] = 0;
  }

  copiesOfBook(bookId: string): Copy[] {
    return [...this.copies.values()]
      .filter((copy) => copy.bookId === bookId)
      .sort((a, b) => compareText(a.code, b.code));
  }

  openLoanOfCopy(copyId: string): Loan | undefined {
    for (const loan of this.loans.values()) {
      if (loan.copyId === copyId && loan.returnedAt === null) return loan;
    }
    return undefined;
  }

  loansOfReader(readerId: string): Loan[] {
    return [...this.loans.values()].filter((loan) => loan.readerId === readerId);
  }

  bookOfCopy(copyId: string): Book | undefined {
    const copy = this.copies.get(copyId);
    return copy ? this.books.get(copy.bookId) : undefined;
  }
}
