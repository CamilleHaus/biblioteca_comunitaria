import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { badRequest, conflict, mockApi } from '@/test-utils/api-mock';
import { aReader } from '@/test-utils/fixtures';
import { resetNavigation, router } from '@/test-utils/navigation';
import { ReaderForm } from './reader-form';

vi.mock('next/navigation', async () => (await import('@/test-utils/navigation')).navigationModule);

describe('ReaderForm', () => {
  beforeEach(() => resetNavigation());

  it('masks the phone while typing', async () => {
    render(<ReaderForm />);
    await userEvent.setup().type(screen.getByLabelText('Telefone'), '00000000012');
    expect(screen.getByLabelText('Telefone')).toHaveValue('(00) 00000-0012');
  });

  it('creates a reader and opens its page', async () => {
    const { calls } = mockApi({ status: 201, body: aReader({ id: 'reader-26' }) });
    render(<ReaderForm />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Nome'), 'Leitor Teste 26');
    await user.type(screen.getByLabelText('Telefone'), '00000000026');
    await user.type(screen.getByLabelText('Data de nascimento'), '2001-02-03');
    await user.click(screen.getByRole('button', { name: 'Cadastrar leitor' }));

    expect(calls).toEqual([
      {
        url: 'http://localhost:3001/readers',
        method: 'POST',
        body: { name: 'Leitor Teste 26', phone: '(00) 00000-0026', birthDate: '2001-02-03' },
      },
    ]);
    expect(router.push).toHaveBeenCalledWith('/leitores/reader-26');
  });

  it('shows the duplicate-reader message from the API', async () => {
    mockApi(conflict('Já existe um leitor com o nome "Leitor Teste 01" e nascimento em 10/05/1990 (reader-1).'));
    render(<ReaderForm reader={aReader()} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Já existe um leitor com o nome "Leitor Teste 01"');
    expect(router.push).not.toHaveBeenCalled();
  });

  it('lists every validation message', async () => {
    mockApi(badRequest('O nome é obrigatório.', 'O telefone é obrigatório.', 'A data de nascimento é obrigatória.'));
    render(<ReaderForm />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Cadastrar leitor' }));
    expect((await screen.findByRole('alert')).querySelectorAll('li')).toHaveLength(3);
  });

  it('edits with PATCH and clears old errors on a new attempt', async () => {
    const { calls } = mockApi(badRequest('A data de nascimento deve ser anterior a hoje.'), {
      status: 200,
      body: aReader({ id: 'reader-3' }),
    });
    render(<ReaderForm reader={aReader({ id: 'reader-3' })} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('anterior a hoje');

    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(calls.map((call) => `${call.method} ${call.url}`)).toEqual([
      'PATCH http://localhost:3001/readers/reader-3',
      'PATCH http://localhost:3001/readers/reader-3',
    ]);
    expect(router.push).toHaveBeenCalledWith('/leitores/reader-3');
  });
});
