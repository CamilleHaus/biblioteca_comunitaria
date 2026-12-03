import type { CopyCondition, LoanStatus } from './types';

export const LOAN_STATUS_LABELS: Record<LoanStatus, string> = {
  open: 'Em dia',
  overdue: 'Atrasado',
  returned: 'Devolvido',
};

export const COPY_CONDITION_LABELS: Record<CopyCondition, string> = {
  good: 'Bom',
  worn: 'Desgastado',
};

/** 33.3 → "33,3" (Brazilian decimal comma, one decimal place). */
export function formatDecimal(value: number, digits = 1): string {
  return value.toFixed(digits).replace('.', ',');
}

export function formatPercent(value: number | null): string {
  return value === null ? '—' : `${formatDecimal(value)}%`;
}

export function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
