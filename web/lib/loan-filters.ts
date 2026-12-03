import type { LoanStatus } from './types';

export const LOAN_FILTERS: Array<{ status: LoanStatus | undefined; label: string; empty: string }> = [
  { status: undefined, label: 'Todos', empty: 'Nenhum empréstimo registrado.' },
  { status: 'open', label: 'Em aberto (em dia)', empty: 'Nenhum empréstimo em dia.' },
  { status: 'overdue', label: 'Atrasados', empty: 'Nenhum empréstimo atrasado.' },
  { status: 'returned', label: 'Devolvidos', empty: 'Nenhum empréstimo devolvido.' },
];

/** Reads ?status=; unknown values mean "all loans". */
export function parseStatus(value: string | undefined): LoanStatus | undefined {
  return value === 'open' || value === 'overdue' || value === 'returned' ? value : undefined;
}

export function loansHref(status: LoanStatus | undefined): string {
  return status ? `/emprestimos?status=${status}` : '/emprestimos';
}
