import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Loading } from '@/components/loading';
import { NewLoanForm } from '@/components/new-loan-form';
import { api } from '@/lib/api-server';
import { firstParam } from '@/lib/search-params';

export const metadata: Metadata = { title: 'Novo empréstimo' };

async function LoanFormData({ searchParams }: { searchParams: PageProps<'/emprestimos/novo'>['searchParams'] }) {
  const query = await searchParams;
  const [readers, copies] = await Promise.all([api.readers(), api.availableCopies()]);
  return (
    <NewLoanForm
      readers={readers}
      copies={copies}
      initialReaderId={firstParam(query.readerId)}
      initialCopyId={firstParam(query.copyId)}
    />
  );
}

export default function NewLoanPage({ searchParams }: PageProps<'/emprestimos/novo'>) {
  return (
    <>
      <p className="breadcrumb">
        <Link href="/emprestimos">← Empréstimos</Link>
      </p>
      <h1>Novo empréstimo</h1>
      <Suspense fallback={<Loading />}>
        <LoanFormData searchParams={searchParams} />
      </Suspense>
    </>
  );
}
