import type { Metadata } from 'next';
import { BookForm } from '@/components/book-form';

export const metadata: Metadata = { title: 'Novo livro' };

export default function NewBookPage() {
  return (
    <>
      <h1>Novo livro</h1>
      <BookForm />
    </>
  );
}
