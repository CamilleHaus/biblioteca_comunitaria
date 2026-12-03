import 'server-only';
import { notFound } from 'next/navigation';
import { messagesFromBody } from './api-client';
import { serverApiUrl } from './config';
import type { BookDetail, BookSummary, CopyView, Loan, LoanReport, LoanStatus, Reader } from './types';

/** Thrown when the API cannot be reached or answers with an unexpected error. */
export class ApiUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ApiUnavailableError';
  }
}

function withQuery(path: string, query: Record<string, string | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (value) params.set(key, value);
  const search = params.toString();
  return search ? `${path}?${search}` : path;
}

/** GET from a Server Component: 404 renders the not-found page, other errors the error page. */
async function get<T>(path: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${serverApiUrl()}${path}`, { cache: 'no-store' });
  } catch {
    throw new ApiUnavailableError(`Não foi possível conectar à API em ${serverApiUrl()}.`);
  }
  if (response.status === 404) notFound();
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    throw new ApiUnavailableError(messagesFromBody(body).join(' '));
  }
  return (await response.json()) as T;
}

export const api = {
  books: (q?: string) => get<BookSummary[]>(withQuery('/books', { q })),
  book: (id: string) => get<BookDetail>(`/books/${encodeURIComponent(id)}`),
  availableCopies: () => get<CopyView[]>('/copies?available=true'),
  readers: (q?: string) => get<Reader[]>(withQuery('/readers', { q })),
  reader: (id: string) => get<Reader>(`/readers/${encodeURIComponent(id)}`),
  readerLoans: (id: string) => get<Loan[]>(`/readers/${encodeURIComponent(id)}/loans`),
  loans: (status?: LoanStatus) => get<Loan[]>(withQuery('/loans', { status })),
  loanReport: (from: string, to: string) => get<LoanReport>(withQuery('/reports/loans', { from, to })),
};

/** Like api.loanReport, but returns the validation messages instead of throwing on 400. */
export async function tryLoanReport(
  from: string,
  to: string,
): Promise<{ report: LoanReport; errors: null } | { report: null; errors: string[] }> {
  let response: Response;
  try {
    response = await fetch(`${serverApiUrl()}${withQuery('/reports/loans', { from, to })}`, { cache: 'no-store' });
  } catch {
    throw new ApiUnavailableError(`Não foi possível conectar à API em ${serverApiUrl()}.`);
  }
  const body: unknown = await response.json().catch(() => null);
  if (response.status === 400) return { report: null, errors: messagesFromBody(body) };
  if (!response.ok) throw new ApiUnavailableError(messagesFromBody(body).join(' '));
  return { report: body as LoanReport, errors: null };
}
