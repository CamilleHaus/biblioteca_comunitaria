import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { conflict, mockApi } from '@/test-utils/api-mock';
import { aLoan } from '@/test-utils/fixtures';
import { resetNavigation, router } from '@/test-utils/navigation';
import { LoanActions } from './loan-actions';

vi.mock('next/navigation', async () => (await import('@/test-utils/navigation')).navigationModule);

describe('LoanActions', () => {
  beforeEach(() => resetNavigation());

  const buttons = () => screen.queryAllByRole('button').map((button) => button.textContent);

  it('shows Devolver and Renovar for a loan on time', () => {
    render(<LoanActions loan={aLoan({ status: 'open', renewals: 1 })} />);
    expect(buttons()).toEqual(['Devolver', 'Renovar']);
  });

  it('shows only Devolver, with the reason, for an overdue loan', () => {
    render(<LoanActions loan={aLoan({ status: 'overdue', daysOverdue: 2 })} />);
    expect(buttons()).toEqual(['Devolver']);
    expect(screen.getByText('Atrasado: não pode ser renovado.')).toBeInTheDocument();
  });

  it('shows only Devolver after 2 renewals', () => {
    render(<LoanActions loan={aLoan({ status: 'open', renewals: 2 })} />);
    expect(buttons()).toEqual(['Devolver']);
    expect(screen.getByText('Já renovado 2 vezes.')).toBeInTheDocument();
  });

  it('shows nothing for a returned loan', () => {
    const { container } = render(<LoanActions loan={aLoan({ status: 'returned' })} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('returns the loan and refreshes the page', async () => {
    const { calls } = mockApi({ status: 200, body: aLoan({ status: 'returned' }) });
    render(<LoanActions loan={aLoan({ id: 'loan-7' })} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Devolver' }));
    expect(calls).toEqual([{ url: 'http://localhost:3001/loans/loan-7/return', method: 'PATCH', body: undefined }]);
    expect(router.refresh).toHaveBeenCalled();
  });

  it('renews the loan and refreshes the page', async () => {
    const { calls } = mockApi({ status: 200, body: aLoan({ renewals: 1 }) });
    render(<LoanActions loan={aLoan({ id: 'loan-8' })} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Renovar' }));
    expect(calls[0]).toMatchObject({ url: 'http://localhost:3001/loans/loan-8/renew', method: 'PATCH' });
    expect(router.refresh).toHaveBeenCalled();
  });

  it('shows the API reason when the action is refused', async () => {
    mockApi(conflict('Este empréstimo já foi devolvido em 04/01/2027.'));
    render(<LoanActions loan={aLoan()} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Devolver' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Este empréstimo já foi devolvido em 04/01/2027.');
    expect(router.refresh).not.toHaveBeenCalled();
  });
});
