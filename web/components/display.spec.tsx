import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aCopy, aLoan } from '@/test-utils/fixtures';
import { navigationState, resetNavigation } from '@/test-utils/navigation';
import { CopySituation } from './copy-situation';
import { ErrorMessages } from './error-messages';
import { LoansTable } from './loans-table';
import { NavLinks, isActive } from './nav-links';
import { StatusBadge } from './status-badge';

vi.mock('next/navigation', async () => (await import('@/test-utils/navigation')).navigationModule);

describe('ErrorMessages', () => {
  it('renders nothing without messages', () => {
    const { container } = render(<ErrorMessages messages={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders one message as a paragraph and several as a list', () => {
    const { rerender } = render(<ErrorMessages messages={['Único erro.']} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Único erro.');
    expect(screen.queryByRole('list')).toBeNull();
    rerender(<ErrorMessages messages={['Erro 1.', 'Erro 2.']} />);
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Erro 1.', 'Erro 2.']);
  });
});

describe('NavLinks', () => {
  beforeEach(() => resetNavigation());

  it('shows the five menu items', () => {
    render(<NavLinks />);
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Painel',
      'Livros',
      'Leitores',
      'Empréstimos',
      'Relatórios',
    ]);
  });

  it('marks the current section, including sub-pages', () => {
    navigationState.pathname = '/livros/book-1/editar';
    render(<NavLinks />);
    expect(screen.getByRole('link', { name: 'Livros' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Painel' })).not.toHaveAttribute('aria-current');
  });

  it('matches paths by section', () => {
    expect(isActive('/', '/')).toBe(true);
    expect(isActive('/livros', '/')).toBe(false);
    expect(isActive('/leitores/reader-1', '/leitores')).toBe(true);
    expect(isActive('/livrosx', '/livros')).toBe(false);
  });
});

describe('StatusBadge and CopySituation', () => {
  it('labels statuses in Portuguese', () => {
    render(
      <>
        <StatusBadge status="open" />
        <StatusBadge status="overdue" />
        <StatusBadge status="returned" />
        <StatusBadge status="available" />
      </>,
    );
    expect(screen.getByText('Em dia')).toHaveClass('badge-open');
    expect(screen.getByText('Atrasado')).toHaveClass('badge-overdue');
    expect(screen.getByText('Devolvido')).toBeInTheDocument();
    expect(screen.getByText('Disponível')).toBeInTheDocument();
  });

  it('shows who has a lent copy and until when', () => {
    const copy = aCopy({
      available: false,
      currentLoan: {
        id: 'loan-3',
        readerId: 'reader-14',
        readerName: 'Leitor Teste 14',
        loanedAt: '2026-12-15T13:00:00.000Z',
        dueDate: '2026-12-29',
        status: 'overdue',
      },
    });
    render(<CopySituation copy={copy} />);
    expect(screen.getByText('Atrasado')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Leitor Teste 14' })).toHaveAttribute('href', '/leitores/reader-14');
    expect(screen.getByText(/até 29\/12\/2026/)).toBeInTheDocument();
  });

  it('shows an available copy', () => {
    render(<CopySituation copy={aCopy()} />);
    expect(screen.getByText('Disponível')).toBeInTheDocument();
  });
});

describe('LoansTable', () => {
  it('shows an empty message', () => {
    render(<LoansTable loans={[]} emptyMessage="Nada por aqui." />);
    expect(screen.getByText('Nada por aqui.')).toBeInTheDocument();
  });

  it('shows dates in Brasília time, renewals and days overdue', () => {
    const loans = [
      aLoan({ id: 'loan-2', status: 'overdue', daysOverdue: 3, renewals: 1, loanedAt: '2027-01-05T01:30:00.000Z' }),
      aLoan({ id: 'loan-1', status: 'returned', returnedAt: '2027-01-10T19:45:00.000Z' }),
    ];
    render(<LoansTable loans={loans} emptyMessage="" />);
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows[0]).toHaveTextContent('04/01/2027 22:30');
    expect(rows[0]).toHaveTextContent('(1× renovado)');
    expect(rows[0]).toHaveTextContent('Atrasado 3 dia(s)');
    expect(rows[1]).toHaveTextContent('Devolvido em 10/01/2027 16:45');
  });

  it('can hide the reader column', () => {
    render(<LoansTable loans={[aLoan()]} showReader={false} emptyMessage="" />);
    expect(screen.queryByRole('columnheader', { name: 'Leitor' })).toBeNull();
  });
});
