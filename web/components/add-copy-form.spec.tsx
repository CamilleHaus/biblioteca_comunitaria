import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { badRequest, conflict, mockApi } from '@/test-utils/api-mock';
import { aCopy } from '@/test-utils/fixtures';
import { resetNavigation, router } from '@/test-utils/navigation';
import { AddCopyForm } from './add-copy-form';

vi.mock('next/navigation', async () => (await import('@/test-utils/navigation')).navigationModule);

describe('AddCopyForm', () => {
  beforeEach(() => resetNavigation());

  it('adds a copy with a generated label and refreshes the page', async () => {
    const { calls } = mockApi({ status: 201, body: aCopy({ code: 'BC-0041' }) });
    render(<AddCopyForm bookId="book-1" />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Adicionar exemplar' }));

    expect(calls).toEqual([
      { url: 'http://localhost:3001/books/book-1/copies', method: 'POST', body: { condition: 'good' } },
    ]);
    expect(await screen.findByRole('status')).toHaveTextContent('Exemplar BC-0041 adicionado.');
    expect(router.refresh).toHaveBeenCalled();
  });

  it('sends the typed label and the chosen condition, then clears the form', async () => {
    const { calls } = mockApi({ status: 201, body: aCopy({ code: 'BC-0100', condition: 'worn' }) });
    render(<AddCopyForm bookId="book-2" />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Etiqueta (opcional)'), 'bc-0100');
    await user.selectOptions(screen.getByLabelText('Estado'), 'Desgastado');
    await user.click(screen.getByRole('button', { name: 'Adicionar exemplar' }));

    expect(calls[0].body).toEqual({ code: 'bc-0100', condition: 'worn' });
    expect(await screen.findByLabelText('Etiqueta (opcional)')).toHaveValue('');
    expect(screen.getByLabelText('Estado')).toHaveValue('good');
  });

  it('shows a duplicated-label error', async () => {
    mockApi(conflict('Já existe um exemplar com a etiqueta BC-0001 (livro "Livro Exemplo 01").'));
    render(<AddCopyForm bookId="book-1" />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Etiqueta (opcional)'), 'BC-0001');
    await user.click(screen.getByRole('button', { name: 'Adicionar exemplar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Já existe um exemplar com a etiqueta BC-0001');
    expect(screen.queryByRole('status')).toBeNull();
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it('lists several validation errors', async () => {
    mockApi(
      badRequest(
        'A etiqueta do exemplar deve ter até 20 caracteres, só com letras, números e hífen (ex.: BC-0001).',
        'O estado do exemplar deve ser good (bom) ou worn (desgastado).',
      ),
    );
    render(<AddCopyForm bookId="book-1" />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Etiqueta (opcional)'), 'BC 01!');
    await user.click(screen.getByRole('button', { name: 'Adicionar exemplar' }));
    expect((await screen.findByRole('alert')).querySelectorAll('li')).toHaveLength(2);
  });
});
