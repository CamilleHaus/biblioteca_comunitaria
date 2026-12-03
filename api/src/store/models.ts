import { LibraryDay } from '../common/library-time.js';

export const COPY_CONDITIONS = ['good', 'worn'] as const;
export type CopyCondition = (typeof COPY_CONDITIONS)[number];

export const LOAN_STATUSES = ['open', 'overdue', 'returned'] as const;
/** open = em dia, overdue = atrasado, returned = devolvido. Always computed, never stored. */
export type LoanStatus = (typeof LOAN_STATUSES)[number];

export interface Book {
  id: string;
  title: string;
  author: string;
  year: number | null;
  isbn: string | null;
  createdAt: string;
}

export interface Copy {
  id: string;
  bookId: string;
  code: string;
  condition: CopyCondition;
  createdAt: string;
}

export interface Reader {
  id: string;
  name: string;
  phone: string;
  birthDate: LibraryDay;
  createdAt: string;
}

export interface Loan {
  id: string;
  copyId: string;
  readerId: string;
  loanedAt: string;
  dueDate: LibraryDay;
  returnedAt: string | null;
  renewals: number;
  /** Instants of each renewal, used by the period report. */
  renewedAt: string[];
  createdAt: string;
}
