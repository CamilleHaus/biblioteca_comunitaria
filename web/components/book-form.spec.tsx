import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { badRequest, conflict, mockApi } from '@/test-utils/api-mock';
import { aBook } from '@/test-utils/fixtures';
import { resetNavigation, router } from '@/test-utils/navigation';
import { BookForm, parseYear } from './book-form';

vi.mock('next/navigation', async () => (await import('@/test-utils/navigation')).navigationModule);

describe('parseYear', () => {
  it('turns blank into null and digits into a number', () => {
    expect(parseYear('  ')).toBeNull();
    expect(parseYear(' 1999 ')).toBe(1999);
  });

  it('keeps anything else as text for the API to reject', () => {
    expect(parseYear('mil')).toBe('mil');
    expect(parseYear('19.5')).toBe('19.5');
  });
});

describe('BookForm', () => {
  beforeEach(() => resetNavigation());

  async function fill(fields: { title?: string; author?: string; year?: string; isbn?: string }) {
    const user = userEvent.setup();
    if (fields.title !== undefined) await user.type(screen.getByLabelText('Título'), fields.title);
    if (fields.author !== undefined) await user.type(screen.getByLabelText('Autor(a)'), fields.author);
    if (fields.year !== undefined) await user.type(screen.getByLabelText('Ano (opcional)'), fields.year);
    if (fields.isbn !== undefined) await user.type(screen.getByLabelText('ISBN (opcional)'), fields.isbn);
    return user;
  }

  it('creates a book and opens its page', async () => {
    const { calls } = mockApi({ status: 201, body: aBook({ id: 'book-31' }) });
    render(<BookForm />);
    const user = await fill({ title: 'Livro Exemplo 31', author: 'Autora Exemplo A', year: '2005', isbn: '85-000-0000-1' });
    await user.click(screen.getByRole('button', { name: 'Cadastrar livro' }));

    expect(calls).toEqual([
      {
        url: 'http://localhost:3001/books',
        method: 'POST',
        body: { title: 'Livro Exemplo 31', author: 'Autora Exemplo A', year: 2005, isbn: '85-000-0000-1' },
      },
    ]);
    expect(router.push).toHaveBeenCalledWith('/livros/book-31');
    expect(router.refresh).toHaveBeenCalled();
  });

  it('sends null for blank optional fields', async () => {
    const { calls } = mockApi({ status: 201, body: aBook() });
    render(<BookForm />);
    const user = await fill({ title: 'Livro', author: 'Autor' });
    await user.click(screen.getByRole('button', { name: 'Cadastrar livro' }));
    expect(calls[0].body).toEqual({ title: 'Livro', author: 'Autor', year: null, isbn: null });
  });

  it('shows a single API error message', async () => {
    mockApi(conflict('Já existe um livro com o ISBN 8500000001: "Livro Exemplo 01" (book-1).'));
    render(<BookForm />);
    const user = await fill({ title: 'Livro', author: 'Autor', isbn: '8500000001' });
    await user.click(screen.getByRole('button', { name: 'Cadastrar livro' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Já existe um livro com o ISBN 8500000001');
    expect(alert.querySelector('li')).toBeNull();
    expect(router.push).not.toHaveBeenCalled();
  });

  it('lists several API error messages', async () => {
    mockApi(badRequest('O título é obrigatório.', 'O autor é obrigatório.', 'O ano deve ser um número inteiro entre 1450 e 2027.'));
    render(<BookForm />);
    const user = await fill({ year: '1000' });
    await user.click(screen.getByRole('button', { name: 'Cadastrar livro' }));

    const items = (await screen.findByRole('alert')).querySelectorAll('li');
    expect([...items].map((item) => item.textContent)).toEqual([
      'O título é obrigatório.',
      'O autor é obrigatório.',
      'O ano deve ser um número inteiro entre 1450 e 2027.',
    ]);
  });

  it('shows a connection message when the API is down', async () => {
    mockApi(new TypeError('Failed to fetch'));
    render(<BookForm />);
    const user = await fill({ title: 'Livro', author: 'Autor' });
    await user.click(screen.getByRole('button', { name: 'Cadastrar livro' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível conectar à API');
  });

  it('edits an existing book with PATCH, pre-filled', async () => {
    const book = aBook({ id: 'book-7', title: 'Livro Exemplo 07', year: 1999, isbn: '8500000001' });
    const { calls } = mockApi({ status: 200, body: book });
    render(<BookForm book={book} />);
    expect(screen.getByLabelText('Título')).toHaveValue('Livro Exemplo 07');
    expect(screen.getByLabelText('Ano (opcional)')).toHaveValue('1999');

    const user = userEvent.setup();
    await user.clear(screen.getByLabelText('Ano (opcional)'));
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(calls[0]).toMatchObject({
      url: 'http://localhost:3001/books/book-7',
      method: 'PATCH',
      body: { title: 'Livro Exemplo 07', year: null, isbn: '8500000001' },
    });
    expect(router.push).toHaveBeenCalledWith('/livros/book-7');
  });

  it('goes back on cancel', async () => {
    render(<BookForm />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(router.back).toHaveBeenCalled();
  });
});
