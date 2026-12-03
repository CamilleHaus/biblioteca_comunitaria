import Link from 'next/link';
import { formatDay } from '@/lib/library-time';
import type { CopyView } from '@/lib/types';
import { StatusBadge } from './status-badge';

/** Situation of a copy: available, or lent (on time / overdue) to whom and until when. */
export function CopySituation({ copy }: { copy: CopyView }) {
  const loan = copy.currentLoan;
  if (!loan) return <StatusBadge status="available" />;
  return (
    <span className="copy-situation">
      <StatusBadge status={loan.status} />{' '}
      <span>
        com <Link href={`/leitores/${loan.readerId}`}>{loan.readerName}</Link> até {formatDay(loan.dueDate)}
      </span>
    </span>
  );
}
