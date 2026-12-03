import type { BookDetail, CopyView, Loan, Reader } from '@/lib/types';

export function aBook(overrides: Partial<BookDetail> = {}): BookDetail {
  return {
    id: 'book-1',
    title: 'Livro Exemplo 01',
    author: 'Autora Exemplo A',
    year: 2001,
    isbn: null,
    createdAt: '2027-01-04T15:00:00.000Z',
    copiesCount: 0,
    availableCopies: 0,
    copies: [],
    ...overrides,
  };
}

export function aCopy(overrides: Partial<CopyView> = {}): CopyView {
  return {
    id: 'copy-1',
    bookId: 'book-1',
    code: 'BC-0001',
    condition: 'good',
    createdAt: '2027-01-04T15:00:00.000Z',
    bookTitle: 'Livro Exemplo 01',
    bookAuthor: 'Autora Exemplo A',
    available: true,
    currentLoan: null,
    ...overrides,
  };
}

export function aReader(overrides: Partial<Reader> = {}): Reader {
  return {
    id: 'reader-1',
    name: 'Leitor Teste 01',
    phone: '(00) 00000-0001',
    birthDate: '1990-05-10',
    createdAt: '2027-01-04T15:00:00.000Z',
    openLoans: 0,
    overdueLoans: 0,
    totalLoans: 0,
    ...overrides,
  };
}

export function aLoan(overrides: Partial<Loan> = {}): Loan {
  return {
    id: 'loan-1',
    copyId: 'copy-1',
    readerId: 'reader-1',
    loanedAt: '2027-01-04T15:00:00.000Z',
    dueDate: '2027-01-18',
    returnedAt: null,
    renewals: 0,
    renewedAt: [],
    createdAt: '2027-01-04T15:00:00.000Z',
    status: 'open',
    daysOverdue: 0,
    copyCode: 'BC-0001',
    bookId: 'book-1',
    bookTitle: 'Livro Exemplo 01',
    bookAuthor: 'Autora Exemplo A',
    readerName: 'Leitor Teste 01',
    ...overrides,
  };
}
