import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import * as csv from '@/lib/csv';
import type { LoanReport } from '@/lib/types';
import { ExportCsvButton } from './export-csv-button';
import { OverdueTable } from './overdue-table';

vi.mock('next/navigation', async () => (await import('@/test-utils/navigation')).navigationModule);

const row = {
  loanId: 'loan-9',
  readerId: 'reader-14',
  readerName: 'Leitor Teste 14',
  readerPhone: '(00) 00000-0014',
  bookId: 'book-15',
  bookTitle: 'Livro Exemplo 15',
  copyId: 'copy-24',
  copyCode: 'BC-0024',
  loanedAt: '2026-12-15T12:00:00.000Z',
  dueDate: '2026-12-29',
  daysOverdue: 6,
};

describe('OverdueTable', () => {
  it('shows an empty message', () => {
    render(<OverdueTable rows={[]} />);
    expect(screen.getByText('Nenhum empréstimo atrasado hoje.')).toBeInTheDocument();
  });

  it('shows reader, book, copy, due date and days overdue', () => {
    render(<OverdueTable rows={[row]} />);
    const cells = screen.getAllByRole('cell').map((cell) => cell.textContent);
    expect(cells).toEqual(['Leitor Teste 14', '(00) 00000-0014', 'Livro Exemplo 15', 'BC-0024', '29/12/2026', '6']);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('offers only Devolver when actions are enabled', () => {
    render(<OverdueTable rows={[row]} withActions />);
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['Devolver']);
  });
});

describe('ExportCsvButton', () => {
  it('builds and downloads the CSV of the report on screen', async () => {
    const report = {
      period: { from: '2027-01-01', to: '2027-01-31', days: 31 },
      today: '2027-01-04',
      generatedAt: '2027-01-04T15:00:00.000Z',
      loansCount: 1,
      returnsCount: 0,
      renewalsCount: 0,
      returnsOnTime: 0,
      returnsLate: 0,
      lateRate: null,
      topBooks: [],
      overdueToday: [],
    } satisfies LoanReport;
    const download = vi.spyOn(csv, 'downloadTextFile').mockImplementation(() => undefined);
    render(<ExportCsvButton report={report} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Exportar CSV' }));
    expect(download).toHaveBeenCalledWith(
      'relatorio-emprestimos-2027-01-01-a-2027-01-31.csv',
      expect.stringContaining('Empréstimos feitos;1'),
    );
  });
});
