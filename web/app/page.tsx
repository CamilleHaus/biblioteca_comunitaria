import Link from 'next/link';
import { Suspense } from 'react';
import { Loading } from '@/components/loading';
import { OverdueTable } from '@/components/overdue-table';
import { api } from '@/lib/api-server';
import { formatDay, todayInLibrary } from '@/lib/library-time';

async function Dashboard() {
  const [onTime, overdue] = await Promise.all([api.loans('open'), api.loans('overdue')]);
  const today = todayInLibrary();
  const report = await api.loanReport(today, today);
  const cards = [
    { label: 'Empréstimos em aberto', value: onTime.length + overdue.length, href: '/emprestimos?status=open' },
    { label: 'Atrasados', value: overdue.length, href: '/emprestimos?status=overdue', danger: overdue.length > 0 },
    { label: 'Devoluções de hoje', value: report.returnsCount, href: '/emprestimos?status=returned' },
    { label: 'Empréstimos de hoje', value: report.loansCount, href: '/emprestimos' },
  ];
  return (
    <>
      <p className="hint">Hoje é {formatDay(report.today)} (horário de Brasília).</p>
      <div className="cards">
        {cards.map((card) => (
          <Link key={card.label} href={card.href} className={`card${card.danger ? ' danger' : ''}`}>
            <span className="value">{card.value}</span>
            {card.label}
          </Link>
        ))}
      </div>
      <h2>Atrasados</h2>
      <OverdueTable rows={report.overdueToday} withActions />
    </>
  );
}

export default function DashboardPage() {
  return (
    <>
      <div className="page-header">
        <h1>Painel</h1>
        <Link href="/emprestimos/novo" className="button">
          Novo empréstimo
        </Link>
      </div>
      <Suspense fallback={<Loading />}>
        <Dashboard />
      </Suspense>
    </>
  );
}
