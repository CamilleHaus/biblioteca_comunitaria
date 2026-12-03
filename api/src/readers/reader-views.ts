import { LibraryDay } from '../common/library-time.js';
import { LibraryStore } from '../store/library-store.js';
import { loanStatus } from '../store/loan-status.js';
import { Reader } from '../store/models.js';

export interface ReaderSummary extends Reader {
  openLoans: number;
  overdueLoans: number;
  totalLoans: number;
}

export function toReaderSummary(store: LibraryStore, reader: Reader, today: LibraryDay): ReaderSummary {
  const loans = store.loansOfReader(reader.id);
  const statuses = loans.map((loan) => loanStatus(loan, today));
  return {
    ...reader,
    openLoans: statuses.filter((status) => status !== 'returned').length,
    overdueLoans: statuses.filter((status) => status === 'overdue').length,
    totalLoans: loans.length,
  };
}
