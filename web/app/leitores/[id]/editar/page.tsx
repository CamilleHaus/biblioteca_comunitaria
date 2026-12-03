import Link from 'next/link';
import { Suspense } from 'react';
import { Loading } from '@/components/loading';
import { ReaderForm } from '@/components/reader-form';
import { api } from '@/lib/api-server';

async function EditReader({ params }: { params: PageProps<'/leitores/[id]/editar'>['params'] }) {
  const { id } = await params;
  const reader = await api.reader(id);
  return (
    <>
      <p className="breadcrumb">
        <Link href={`/leitores/${reader.id}`}>← {reader.name}</Link>
      </p>
      <h1>Editar leitor</h1>
      <ReaderForm reader={reader} />
    </>
  );
}

export default function EditReaderPage({ params }: PageProps<'/leitores/[id]/editar'>) {
  return (
    <Suspense fallback={<Loading />}>
      <EditReader params={params} />
    </Suspense>
  );
}
