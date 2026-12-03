import Link from 'next/link';
import { formatDay, formatDateTime } from '@/lib/library-time';
import type { Loan } from '@/lib/types';
import { LoanActions } from './loan-actions';
import { StatusBadge } from './status-badge';

interface LoansTableProps {
  loans: Loan[];
  showReader?: boolean;
  withActions?: boolean;
  emptyMessage: string;
}

export function LoansTable({ loans, showReader = true, withActions = false, emptyMessage }: LoansTableProps) {
  if (loans.length === 0) return <p className="empty">{emptyMessage}</p>;
  return (
    <table className="table">
      <thead>
        <tr>
          <th>Livro</th>
          <th>Exemplar</th>
          {showReader && <th>Leitor</th>}
          <th>Emprestado em</th>
          <th>Prazo</th>
          <th>Situação</th>
          {withActions && <th>Ações</th>}
        </tr>
      </thead>
      <tbody>
        {loans.map((loan) => (
          <tr key={loan.id}>
            <td>
              <Link href={`/livros/${loan.bookId}`}>{loan.bookTitle}</Link>
            </td>
            <td>{loan.copyCode}</td>
            {showReader && (
              <td>
                <Link href={`/leitores/${loan.readerId}`}>{loan.readerName}</Link>
              </td>
            )}
            <td>{formatDateTime(loan.loanedAt)}</td>
            <td>
              {formatDay(loan.dueDate)}
              {loan.renewals > 0 && <small> ({loan.renewals}× renovado)</small>}
            </td>
            <td>
              <StatusBadge status={loan.status} />
              {loan.status === 'overdue' && <small> {loan.daysOverdue} dia(s)</small>}
              {loan.returnedAt && <small> em {formatDateTime(loan.returnedAt)}</small>}
            </td>
            {withActions && (
              <td>
                <LoanActions loan={loan} />
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
