import { LibraryDay, daysBetween, toLibraryDay } from '../common/library-time.js';
import { Loan, LoanStatus } from './models.js';

export function loanStatus(loan: Loan, today: LibraryDay): LoanStatus {
  if (loan.returnedAt) return 'returned';
  return daysBetween(loan.dueDate, today) > 0 ? 'overdue' : 'open';
}

export function isLoanOpen(loan: Loan): boolean {
  return loan.returnedAt === null;
}

/** Days past the due date for an unreturned loan; 0 when not overdue. */
export function daysOverdue(loan: Loan, today: LibraryDay): number {
  if (loan.returnedAt) return 0;
  return Math.max(0, daysBetween(loan.dueDate, today));
}

/** For a returned loan: whether it came back on or before the due date (Brasília day). */
export function returnedOnTime(loan: Loan): boolean | null {
  if (!loan.returnedAt) return null;
  return daysBetween(toLibraryDay(loan.returnedAt), loan.dueDate) >= 0;
}
