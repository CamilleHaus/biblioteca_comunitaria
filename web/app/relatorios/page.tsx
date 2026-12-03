import type { Metadata } from 'next';
import Form from 'next/form';
import { Suspense } from 'react';
import { ErrorMessages } from '@/components/error-messages';
import { ExportCsvButton } from '@/components/export-csv-button';
import { Loading } from '@/components/loading';
import { OverdueTable } from '@/components/overdue-table';
import { tryLoanReport } from '@/lib/api-server';
import { formatPercent } from '@/lib/format';
import { currentMonthRange, formatDay, formatDateTime } from '@/lib/library-time';
import { firstParam } from '@/lib/search-params';

export const metadata: Metadata = { title: 'Relatórios' };

async function LoanReportView({ searchParams }: { searchParams: PageProps<'/relatorios'>['searchParams'] }) {
  const query = await searchParams;
  const month = currentMonthRange();
  const from = firstParam(query.from) ?? month.from;
  const to = firstParam(query.to) ?? month.to;
  const { report, errors } = await tryLoanReport(from, to);

  return (
    <>
      <Form action="/relatorios" className="filters" aria-label="Período do relatório">
        <div className="field">
          <label htmlFor="report-from">De</label>
          <input id="report-from" name="from" type="date" defaultValue={from} />
        </div>
        <div className="field">
          <label htmlFor="report-to">Até</label>
          <input id="report-to" name="to" type="date" defaultValue={to} />
        </div>
        <button type="submit">Gerar relatório</button>
        {report && <ExportCsvButton report={report} />}
      </Form>
      <p className="hint">Período de no máximo 92 dias. Padrão: mês atual.</p>
      {errors && <ErrorMessages messages={errors} />}
      {report && (
        <>
          <h2>
            De {formatDay(report.period.from)} a {formatDay(report.period.to)} ({report.period.days} dias)
          </h2>
          <table className="table">
            <tbody>
              {[
                ['Empréstimos feitos', report.loansCount],
                ['Devoluções', report.returnsCount],
                ['Renovações', report.renewalsCount],
                ['Devoluções no prazo', report.returnsOnTime],
                ['Devoluções com atraso', report.returnsLate],
                ['Taxa de atraso', formatPercent(report.lateRate)],
              ].map(([label, value]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td className="number">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h2>Livros mais emprestados</h2>
          {report.topBooks.length === 0 ? (
            <p className="empty">Nenhum empréstimo no período.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Livro</th>
                  <th>Autor(a)</th>
                  <th className="number">Empréstimos</th>
                </tr>
              </thead>
              <tbody>
                {report.topBooks.map((book, index) => (
                  <tr key={book.bookId}>
                    <td>{index + 1}</td>
                    <td>{book.title}</td>
                    <td>{book.author}</td>
                    <td className="number">{book.loans}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <h2>Atrasados hoje ({formatDay(report.today)})</h2>
          <OverdueTable rows={report.overdueToday} />
          <p className="hint">Gerado em {formatDateTime(report.generatedAt)}.</p>
        </>
      )}
    </>
  );
}

export default function ReportsPage({ searchParams }: PageProps<'/relatorios'>) {
  return (
    <>
      <h1>Relatório de empréstimos</h1>
      <Suspense fallback={<Loading />}>
        <LoanReportView searchParams={searchParams} />
      </Suspense>
    </>
  );
}
