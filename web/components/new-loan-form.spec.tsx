import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { badRequest, conflict, mockApi } from '@/test-utils/api-mock';
import { aCopy, aLoan, aReader } from '@/test-utils/fixtures';
import { resetNavigation, router } from '@/test-utils/navigation';
import { NewLoanForm, copyOptionLabel, readerOptionLabel } from './new-loan-form';

vi.mock('next/navigation', async () => (await import('@/test-utils/navigation')).navigationModule);

const readers = [
  aReader({ id: 'reader-1', name: 'Leitor Teste 01', openLoans: 3 }),
  aReader({ id: 'reader-14', name: 'Leitor Teste 14', openLoans: 1, overdueLoans: 1 }),
  aReader({ id: 'reader-25', name: 'Leitor Teste 25', openLoans: 0 }),
];
const copies = [
  aCopy({ id: 'copy-2', code: 'BC-0002', condition: 'worn' }),
  aCopy({ id: 'copy-40', code: 'BC-0040', bookTitle: 'Livro Exemplo 30', bookAuthor: 'Autor Exemplo F' }),
];

describe('NewLoanForm', () => {
  beforeEach(() => resetNavigation());

  it('labels readers who cannot borrow and worn copies', () => {
    expect(readerOptionLabel(readers[0])).toBe('Leitor Teste 01 (já tem 3 em aberto)');
    expect(readerOptionLabel(readers[1])).toBe('Leitor Teste 14 (tem empréstimo atrasado)');
    expect(readerOptionLabel(readers[2])).toBe('Leitor Teste 25 · 0/3 em aberto');
    expect(copyOptionLabel(copies[0])).toBe('BC-0002 · Livro Exemplo 01 (Autora Exemplo A) [desgastado]');
    expect(copyOptionLabel(copies[1])).toBe('BC-0040 · Livro Exemplo 30 (Autor Exemplo F)');
  });

  it('pre-selects reader and copy from the link, ignoring unknown ids', () => {
    const { unmount } = render(
      <NewLoanForm readers={readers} copies={copies} initialReaderId="reader-25" initialCopyId="copy-40" />,
    );
    expect(screen.getByLabelText('Leitor')).toHaveValue('reader-25');
    expect(screen.getByLabelText('Exemplar disponível')).toHaveValue('copy-40');
    unmount();
    render(<NewLoanForm readers={readers} copies={copies} initialCopyId="copy-99" />);
    expect(screen.getByLabelText('Exemplar disponível')).toHaveValue('');
  });

  it('registers the loan and shows the due date in Brasília', async () => {
    const { calls } = mockApi({
      status: 201,
      body: aLoan({ copyCode: 'BC-0040', bookTitle: 'Livro Exemplo 30', readerName: 'Leitor Teste 25', dueDate: '2027-01-18' }),
    });
    render(<NewLoanForm readers={readers} copies={copies} />);
    const user = userEvent.setup();
    await user.selectOptions(screen.getByLabelText('Leitor'), 'reader-25');
    await user.selectOptions(screen.getByLabelText('Exemplar disponível'), 'copy-40');
    await user.click(screen.getByRole('button', { name: 'Registrar empréstimo' }));

    expect(calls).toEqual([
      { url: 'http://localhost:3001/loans', method: 'POST', body: { copyId: 'copy-40', readerId: 'reader-25' } },
    ]);
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Empréstimo registrado: Livro Exemplo 30 (BC-0040) para Leitor Teste 25, devolver até 18/01/2027.',
    );
    expect(screen.getByLabelText('Exemplar disponível')).toHaveValue('');
    expect(router.refresh).toHaveBeenCalled();
  });

  it('shows the 409 reason when the reader is blocked', async () => {
    mockApi(conflict('O leitor já tem 3 empréstimos em aberto, o máximo permitido.'));
    render(<NewLoanForm readers={readers} copies={copies} initialReaderId="reader-1" initialCopyId="copy-2" />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Registrar empréstimo' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('O leitor já tem 3 empréstimos em aberto');
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('lists the 400 messages when nothing was chosen', async () => {
    mockApi(badRequest('Informe o exemplar (copyId).', 'Informe o leitor (readerId).'));
    render(<NewLoanForm readers={readers} copies={copies} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Registrar empréstimo' }));
    const items = (await screen.findByRole('alert')).querySelectorAll('li');
    expect([...items].map((item) => item.textContent)).toEqual([
      'Informe o exemplar (copyId).',
      'Informe o leitor (readerId).',
    ]);
  });

  it('tells when no copy is available', () => {
    render(<NewLoanForm readers={readers} copies={[]} />);
    expect(screen.getByText('Nenhum exemplar disponível no momento.')).toBeInTheDocument();
  });
});
