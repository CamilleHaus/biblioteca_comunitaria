import Link from 'next/link';
import { formatDay } from '@/lib/library-time';
import type { OverdueLoanRow } from '@/lib/types';
import { LoanActions } from './loan-actions';

/** Loans overdue today, most late first; optionally with the "Devolver" button. */
export function OverdueTable({ rows, withActions = false }: { rows: OverdueLoanRow[]; withActions?: boolean }) {
  if (rows.length === 0) return <p className="empty">Nenhum empréstimo atrasado hoje.</p>;
  return (
    <table className="table">
      <thead>
        <tr>
          <th>Leitor</th>
          <th>Telefone</th>
          <th>Livro</th>
          <th>Exemplar</th>
          <th>Prazo</th>
          <th className="number">Dias de atraso</th>
          {withActions && <th>Ações</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.loanId}>
            <td>
              <Link href={`/leitores/${row.readerId}`}>{row.readerName}</Link>
            </td>
            <td>{row.readerPhone}</td>
            <td>
              <Link href={`/livros/${row.bookId}`}>{row.bookTitle}</Link>
            </td>
            <td>{row.copyCode}</td>
            <td>{formatDay(row.dueDate)}</td>
            <td className="number text-danger">{row.daysOverdue}</td>
            {withActions && (
              <td>
                <LoanActions loan={{ id: row.loanId, status: 'overdue', renewals: 0 }} />
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
