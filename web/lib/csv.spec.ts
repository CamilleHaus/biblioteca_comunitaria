import { afterEach, describe, expect, it, vi } from 'vitest';
import { CSV_BOM, buildReportCsv, csvCell, csvLine, downloadTextFile, reportFileName } from './csv';
import type { LoanReport } from './types';

const report: LoanReport = {
  period: { from: '2026-12-07', to: '2027-01-03', days: 28 },
  today: '2027-01-04',
  generatedAt: '2027-01-05T01:30:00.000Z',
  loansCount: 16,
  returnsCount: 9,
  renewalsCount: 3,
  returnsOnTime: 6,
  returnsLate: 3,
  lateRate: 33.3,
  topBooks: [
    { bookId: 'book-1', title: 'Livro Exemplo 01', author: 'Autora Exemplo A', loans: 2 },
    { bookId: 'book-9', title: 'Livro; "Especial"', author: 'Autor Exemplo B', loans: 1 },
  ],
  overdueToday: [
    {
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
    },
  ],
};

describe('csv cells', () => {
  it('quotes separators, quotes and line breaks', () => {
    expect(csvCell('simples')).toBe('simples');
    expect(csvCell('a;b')).toBe('"a;b"');
    expect(csvCell('diz "oi"')).toBe('"diz ""oi"""');
    expect(csvCell('linha\nnova')).toBe('"linha\nnova"');
  });

  it('writes numbers with a decimal comma and null as empty', () => {
    expect(csvCell(16)).toBe('16');
    expect(csvCell(33.3)).toBe('33,3');
    expect(csvCell(null)).toBe('');
    expect(csvLine(['a', 1, 2.5, null])).toBe('a;1;2,5;');
  });
});

describe('buildReportCsv', () => {
  const csv = buildReportCsv(report);
  const lines = csv.slice(1).split('\r\n');

  it('starts with the UTF-8 BOM and uses CRLF line breaks', () => {
    expect(csv.startsWith(CSV_BOM)).toBe(true);
    expect(csv.endsWith('\r\n')).toBe(true);
    expect(Array.from(new TextEncoder().encode(csv).slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
  });

  it('has the period and generation day in Brasília', () => {
    expect(lines[0]).toBe('Relatório de empréstimos;07/12/2026 a 03/01/2027');
    expect(lines[1]).toBe('Gerado em;04/01/2027');
  });

  it('lists the indicators with a decimal comma', () => {
    expect(lines.slice(3, 10)).toEqual([
      'Indicador;Valor',
      'Empréstimos feitos;16',
      'Devoluções;9',
      'Renovações;3',
      'Devoluções no prazo;6',
      'Devoluções com atraso;3',
      'Taxa de atraso (%);33,3',
    ]);
  });

  it('lists the top books, escaping odd titles', () => {
    expect(lines).toContain('1;Livro Exemplo 01;Autora Exemplo A;2');
    expect(lines).toContain('2;"Livro; ""Especial""";Autor Exemplo B;1');
  });

  it('lists the overdue loans of today', () => {
    expect(lines).toContain('Atrasados hoje (04/01/2027)');
    expect(lines).toContain('Leitor Teste 14;(00) 00000-0014;Livro Exemplo 15;BC-0024;29/12/2026;6');
  });

  it('writes a dash when there is no late rate and keeps .0 decimals', () => {
    expect(buildReportCsv({ ...report, lateRate: null })).toContain('Taxa de atraso (%);—');
    expect(buildReportCsv({ ...report, lateRate: 50 })).toContain('Taxa de atraso (%);50,0');
  });

  it('names the file after the period', () => {
    expect(reportFileName(report)).toBe('relatorio-emprestimos-2026-12-07-a-2027-01-03.csv');
  });
});

describe('downloadTextFile', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('downloads a Blob through a temporary link', async () => {
    let blob: Blob | undefined;
    const createObjectURL = vi.fn((value: Blob) => {
      blob = value;
      return 'blob:relatorio';
    });
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    downloadTextFile('arquivo.csv', `${CSV_BOM}a;b`);

    expect(click).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:relatorio');
    expect(blob?.type).toBe('text/csv;charset=utf-8');
    expect(Array.from(new Uint8Array(await blob!.arrayBuffer()).slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
    expect(document.querySelector('a[download]')).toBeNull();
  });
});
