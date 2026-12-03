import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Loading } from '@/components/loading';
import { SearchForm } from '@/components/search-form';
import { api } from '@/lib/api-server';
import { formatDay } from '@/lib/library-time';
import { firstParam } from '@/lib/search-params';

export const metadata: Metadata = { title: 'Leitores' };

async function ReadersTable({ searchParams }: { searchParams: PageProps<'/leitores'>['searchParams'] }) {
  const q = firstParam((await searchParams).q);
  const readers = await api.readers(q);
  return (
    <>
      <SearchForm action="/leitores" query={q} placeholder="Nome ou telefone" />
      {readers.length === 0 ? (
        <p className="empty">{q ? `Nenhum leitor encontrado para "${q}".` : 'Nenhum leitor cadastrado.'}</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Telefone</th>
              <th>Nascimento</th>
              <th>Em aberto</th>
              <th>Atrasados</th>
            </tr>
          </thead>
          <tbody>
            {readers.map((reader) => (
              <tr key={reader.id}>
                <td>
                  <Link href={`/leitores/${reader.id}`}>{reader.name}</Link>
                </td>
                <td>{reader.phone}</td>
                <td>{formatDay(reader.birthDate)}</td>
                <td>{reader.openLoans}</td>
                <td className={reader.overdueLoans > 0 ? 'text-danger' : undefined}>{reader.overdueLoans}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

export default function ReadersPage({ searchParams }: PageProps<'/leitores'>) {
  return (
    <>
      <div className="page-header">
        <h1>Leitores</h1>
        <Link href="/leitores/novo" className="button">
          Novo leitor
        </Link>
      </div>
      <Suspense fallback={<Loading />}>
        <ReadersTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}
