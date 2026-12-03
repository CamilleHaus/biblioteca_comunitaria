import Link from 'next/link';
import { Suspense } from 'react';
import { LoansTable } from '@/components/loans-table';
import { Loading } from '@/components/loading';
import { api } from '@/lib/api-server';
import { ageOn, formatDay, todayInLibrary } from '@/lib/library-time';

async function ReaderDetail({ params }: { params: PageProps<'/leitores/[id]'>['params'] }) {
  const { id } = await params;
  const [reader, loans] = await Promise.all([api.reader(id), api.readerLoans(id)]);
  return (
    <>
      <div className="page-header">
        <h1>{reader.name}</h1>
        <div className="actions">
          <Link href={`/emprestimos/novo?readerId=${reader.id}`} className="button">
            Novo empréstimo
          </Link>
          <Link href={`/leitores/${reader.id}/editar`} className="button secondary">
            Editar leitor
          </Link>
        </div>
      </div>
      <dl className="details">
        <dt>Telefone</dt>
        <dd>{reader.phone}</dd>
        <dt>Nascimento</dt>
        <dd>
          {formatDay(reader.birthDate)} ({ageOn(reader.birthDate, todayInLibrary())} anos)
        </dd>
        <dt>Empréstimos em aberto</dt>
        <dd>
          {reader.openLoans} de 3{reader.overdueLoans > 0 && <strong className="text-danger"> · {reader.overdueLoans} atrasado(s)</strong>}
        </dd>
      </dl>
      <h2>Histórico de empréstimos</h2>
      <LoansTable loans={loans} showReader={false} withActions emptyMessage="Este leitor ainda não fez empréstimos." />
    </>
  );
}

export default function ReaderPage({ params }: PageProps<'/leitores/[id]'>) {
  return (
    <>
      <p className="breadcrumb">
        <Link href="/leitores">← Leitores</Link>
      </p>
      <Suspense fallback={<Loading />}>
        <ReaderDetail params={params} />
      </Suspense>
    </>
  );
}
