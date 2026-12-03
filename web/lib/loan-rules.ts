import type { LoanStatus } from './types';

/** Mirrors the API rules so the screen only offers actions that can succeed. */
export const MAX_RENEWALS = 2;
export const MAX_OPEN_LOANS = 3;

export interface LoanActionState {
  canReturn: boolean;
  canRenew: boolean;
  /** Why "Renovar" is not offered for a loan that is still out, if that is the case. */
  renewHint: string | null;
}

export function loanActionState(loan: { status: LoanStatus; renewals: number }): LoanActionState {
  if (loan.status === 'returned') return { canReturn: false, canRenew: false, renewHint: null };
  if (loan.status === 'overdue') {
    return { canReturn: true, canRenew: false, renewHint: 'Atrasado: não pode ser renovado.' };
  }
  if (loan.renewals >= MAX_RENEWALS) {
    return { canReturn: true, canRenew: false, renewHint: `Já renovado ${MAX_RENEWALS} vezes.` };
  }
  return { canReturn: true, canRenew: true, renewHint: null };
}

/** Why a reader cannot borrow right now, or null when they can. */
export function readerBlockReason(reader: { openLoans: number; overdueLoans: number }): string | null {
  if (reader.overdueLoans > 0) return 'tem empréstimo atrasado';
  if (reader.openLoans >= MAX_OPEN_LOANS) return `já tem ${MAX_OPEN_LOANS} em aberto`;
  return null;
}
