import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Loading } from '@/components/loading';
import { SearchForm } from '@/components/search-form';
import { api } from '@/lib/api-server';
import { firstParam } from '@/lib/search-params';

export const metadata: Metadata = { title: 'Livros' };

async function BooksTable({ searchParams }: { searchParams: PageProps<'/livros'>['searchParams'] }) {
  const q = firstParam((await searchParams).q);
  const books = await api.books(q);
  return (
    <>
      <SearchForm action="/livros" query={q} placeholder="Título ou autor" />
      {books.length === 0 ? (
        <p className="empty">{q ? `Nenhum livro encontrado para "${q}".` : 'Nenhum livro cadastrado.'}</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Título</th>
              <th>Autor(a)</th>
              <th>Ano</th>
              <th>Exemplares</th>
              <th>Disponíveis</th>
            </tr>
          </thead>
          <tbody>
            {books.map((book) => (
              <tr key={book.id}>
                <td>
                  <Link href={`/livros/${book.id}`}>{book.title}</Link>
                </td>
                <td>{book.author}</td>
                <td>{book.year ?? '—'}</td>
                <td>{book.copiesCount}</td>
                <td>{book.availableCopies}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

export default function BooksPage({ searchParams }: PageProps<'/livros'>) {
  return (
    <>
      <div className="page-header">
        <h1>Livros</h1>
        <Link href="/livros/novo" className="button">
          Novo livro
        </Link>
      </div>
      <Suspense fallback={<Loading />}>
        <BooksTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}
