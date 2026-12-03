'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { apiRequest } from '@/lib/api-client';
import type { Book, BookDetail } from '@/lib/types';
import { useApiAction } from '@/lib/use-api-action';
import { ErrorMessages } from './error-messages';

/** Converts the year field: blank → null, digits → number, anything else is sent as typed for the API to reject. */
export function parseYear(value: string): number | string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  return /^-?\d+$/.test(trimmed) ? Number(trimmed) : trimmed;
}

/** Creates a book, or edits the given one. */
export function BookForm({ book }: { book?: Book }) {
  const router = useRouter();
  const { errors, pending, run } = useApiAction();
  const [title, setTitle] = useState(book?.title ?? '');
  const [author, setAuthor] = useState(book?.author ?? '');
  const [year, setYear] = useState(book?.year?.toString() ?? '');
  const [isbn, setIsbn] = useState(book?.isbn ?? '');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = { title, author, year: parseYear(year), isbn: isbn.trim() ? isbn : null };
    const saved = await run(() =>
      book
        ? apiRequest<BookDetail>(`/books/${book.id}`, { method: 'PATCH', body })
        : apiRequest<BookDetail>('/books', { method: 'POST', body }),
    );
    if (saved) {
      router.push(`/livros/${saved.id}`);
      router.refresh();
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <ErrorMessages messages={errors} />
      <div className="field">
        <label htmlFor="book-title">Título</label>
        <input id="book-title" value={title} onChange={(event) => setTitle(event.target.value)} required />
      </div>
      <div className="field">
        <label htmlFor="book-author">Autor(a)</label>
        <input id="book-author" value={author} onChange={(event) => setAuthor(event.target.value)} required />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="book-year">Ano (opcional)</label>
          <input id="book-year" inputMode="numeric" value={year} onChange={(event) => setYear(event.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="book-isbn">ISBN (opcional)</label>
          <input id="book-isbn" value={isbn} onChange={(event) => setIsbn(event.target.value)} />
          <small>10 ou 13 dígitos; hífens são aceitos.</small>
        </div>
      </div>
      <div className="actions">
        <button type="submit" disabled={pending}>
          {pending ? 'Salvando…' : book ? 'Salvar alterações' : 'Cadastrar livro'}
        </button>
        <button type="button" className="secondary" onClick={() => router.back()}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
