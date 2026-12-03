import Link from 'next/link';
import { Suspense } from 'react';
import { AddCopyForm } from '@/components/add-copy-form';
import { CopySituation } from '@/components/copy-situation';
import { Loading } from '@/components/loading';
import { api } from '@/lib/api-server';
import { COPY_CONDITION_LABELS } from '@/lib/format';

async function BookDetail({ params }: { params: PageProps<'/livros/[id]'>['params'] }) {
  const { id } = await params;
  const book = await api.book(id);
  return (
    <>
      <div className="page-header">
        <h1>{book.title}</h1>
        <Link href={`/livros/${book.id}/editar`} className="button secondary">
          Editar livro
        </Link>
      </div>
      <dl className="details">
        <dt>Autor(a)</dt>
        <dd>{book.author}</dd>
        <dt>Ano</dt>
        <dd>{book.year ?? '—'}</dd>
        <dt>ISBN</dt>
        <dd>{book.isbn ?? '—'}</dd>
        <dt>Disponíveis</dt>
        <dd>
          {book.availableCopies} de {book.copiesCount}
        </dd>
      </dl>

      <h2>Exemplares</h2>
      {book.copies.length === 0 ? (
        <p className="empty">Este livro ainda não tem exemplares.</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Etiqueta</th>
              <th>Estado</th>
              <th>Situação</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {book.copies.map((copy) => (
              <tr key={copy.id}>
                <td>{copy.code}</td>
                <td>{COPY_CONDITION_LABELS[copy.condition]}</td>
                <td>
                  <CopySituation copy={copy} />
                </td>
                <td>
                  {copy.available && <Link href={`/emprestimos/novo?copyId=${copy.id}`}>Emprestar</Link>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <h2>Adicionar exemplar</h2>
      <AddCopyForm bookId={book.id} />
    </>
  );
}

export default function BookPage({ params }: PageProps<'/livros/[id]'>) {
  return (
    <>
      <p className="breadcrumb">
        <Link href="/livros">← Livros</Link>
      </p>
      <Suspense fallback={<Loading />}>
        <BookDetail params={params} />
      </Suspense>
    </>
  );
}
