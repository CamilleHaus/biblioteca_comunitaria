/** Shapes returned by the Biblioteca Comunitária API. */

export type CopyCondition = 'good' | 'worn';
export type LoanStatus = 'open' | 'overdue' | 'returned';

export interface Book {
  id: string;
  title: string;
  author: string;
  year: number | null;
  isbn: string | null;
  createdAt: string;
}

export interface BookSummary extends Book {
  copiesCount: number;
  availableCopies: number;
}

export interface CurrentLoan {
  id: string;
  readerId: string;
  readerName: string;
  loanedAt: string;
  dueDate: string;
  status: 'open' | 'overdue';
}

export interface CopyView {
  id: string;
  bookId: string;
  code: string;
  condition: CopyCondition;
  createdAt: string;
  bookTitle: string;
  bookAuthor: string;
  available: boolean;
  currentLoan: CurrentLoan | null;
}

export interface BookDetail extends BookSummary {
  copies: CopyView[];
}

export interface Reader {
  id: string;
  name: string;
  phone: string;
  birthDate: string;
  createdAt: string;
  openLoans: number;
  overdueLoans: number;
  totalLoans: number;
}

export interface Loan {
  id: string;
  copyId: string;
  readerId: string;
  loanedAt: string;
  dueDate: string;
  returnedAt: string | null;
  renewals: number;
  renewedAt: string[];
  createdAt: string;
  status: LoanStatus;
  daysOverdue: number;
  copyCode: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  readerName: string;
}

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
  dueDate: string;
  daysOverdue: number;
}

export interface LoanReport {
  period: { from: string; to: string; days: number };
  today: string;
  generatedAt: string;
  loansCount: number;
  returnsCount: number;
  renewalsCount: number;
  returnsOnTime: number;
  returnsLate: number;
  lateRate: number | null;
  topBooks: TopBook[];
  overdueToday: OverdueLoanRow[];
}
