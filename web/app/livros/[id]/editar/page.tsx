import Link from 'next/link';
import { Suspense } from 'react';
import { BookForm } from '@/components/book-form';
import { Loading } from '@/components/loading';
import { api } from '@/lib/api-server';

async function EditBook({ params }: { params: PageProps<'/livros/[id]/editar'>['params'] }) {
  const { id } = await params;
  const book = await api.book(id);
  return (
    <>
      <p className="breadcrumb">
        <Link href={`/livros/${book.id}`}>← {book.title}</Link>
      </p>
      <h1>Editar livro</h1>
      <BookForm book={book} />
    </>
  );
}

export default function EditBookPage({ params }: PageProps<'/livros/[id]/editar'>) {
  return (
    <Suspense fallback={<Loading />}>
      <EditBook params={params} />
    </Suspense>
  );
}
