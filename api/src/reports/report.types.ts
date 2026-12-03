import { LibraryDay } from '../common/library-time.js';

export interface TopBook {
  bookId: string;
  title: string;
  author: string;
  loans: number;
}

export interface OverdueLoanRow {
  loanId: string;
  readerId: string;
  readerName: string;
  readerPhone: string;
  bookId: string;
  bookTitle: string;
  copyId: string;
  copyCode: string;
  loanedAt: string;
  dueDate: LibraryDay;
  daysOverdue: number;
}

export interface LoanReport {
  period: { from: LibraryDay; to: LibraryDay; days: number };
  today: LibraryDay;
  generatedAt: string;
  loansCount: number;
  returnsCount: number;
  renewalsCount: number;
  returnsOnTime: number;
  returnsLate: number;
  /** Percentage of returns made after the due date, one decimal place; null without returns. */
  lateRate: number | null;
  topBooks: TopBook[];
  overdueToday: OverdueLoanRow[];
}
