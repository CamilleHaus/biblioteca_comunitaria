import { LOAN_STATUS_LABELS } from '@/lib/format';
import type { LoanStatus } from '@/lib/types';

export function StatusBadge({ status }: { status: LoanStatus | 'available' }) {
  const label = status === 'available' ? 'Disponível' : LOAN_STATUS_LABELS[status];
  return <span className={`badge badge-${status}`}>{label}</span>;
}
