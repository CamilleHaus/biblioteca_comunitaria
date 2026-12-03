import type { Metadata } from 'next';
import { ReaderForm } from '@/components/reader-form';

export const metadata: Metadata = { title: 'Novo leitor' };

export default function NewReaderPage() {
  return (
    <>
      <h1>Novo leitor</h1>
      <ReaderForm />
    </>
  );
}
