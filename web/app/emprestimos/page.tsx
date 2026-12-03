import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Loading } from '@/components/loading';
import { LoansTable } from '@/components/loans-table';
import { api } from '@/lib/api-server';
import { LOAN_FILTERS, loansHref, parseStatus } from '@/lib/loan-filters';
import { firstParam } from '@/lib/search-params';

export const metadata: Metadata = { title: 'Empréstimos' };

async function LoansList({ searchParams }: { searchParams: PageProps<'/emprestimos'>['searchParams'] }) {
  const status = parseStatus(firstParam((await searchParams).status));
  const loans = await api.loans(status);
  const filter = LOAN_FILTERS.find((item) => item.status === status) ?? LOAN_FILTERS[0];
  return (
    <>
      <nav className="filters" aria-label="Filtrar empréstimos">
        {LOAN_FILTERS.map((item) => (
          <Link
            key={item.label}
            href={loansHref(item.status)}
            aria-current={item.status === status ? 'page' : undefined}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <LoansTable loans={loans} withActions emptyMessage={filter.empty} />
    </>
  );
}

export default function LoansPage({ searchParams }: PageProps<'/emprestimos'>) {
  return (
    <>
      <div className="page-header">
        <h1>Empréstimos</h1>
        <Link href="/emprestimos/novo" className="button">
          Novo empréstimo
        </Link>
      </div>
      <Suspense fallback={<Loading />}>
        <LoansList searchParams={searchParams} />
      </Suspense>
    </>
  );
}
