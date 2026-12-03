import { formatDecimal } from './format';
import { formatDay, formatInstantDay } from './library-time';
import type { LoanReport } from './types';

export const CSV_SEPARATOR = ';';
export const CSV_BOM = '﻿';
const LINE_BREAK = '\r\n';

type Cell = string | number | null;

/** Quotes a cell when it contains the separator, quotes or line breaks; numbers use a decimal comma. */
export function csvCell(value: Cell): string {
  if (value === null) return '';
  const text = typeof value === 'number' ? (Number.isInteger(value) ? String(value) : formatDecimal(value)) : value;
  return /[;"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function csvLine(cells: Cell[]): string {
  return cells.map(csvCell).join(CSV_SEPARATOR);
}

/** The loan report as a spreadsheet-friendly CSV (Excel in Portuguese): ";" separated, UTF-8 with BOM. */
export function buildReportCsv(report: LoanReport): string {
  const lines: Cell[][] = [
    ['Relatório de empréstimos', `${formatDay(report.period.from)} a ${formatDay(report.period.to)}`],
    ['Gerado em', formatInstantDay(report.generatedAt)],
    [],
    ['Indicador', 'Valor'],
    ['Empréstimos feitos', report.loansCount],
    ['Devoluções', report.returnsCount],
    ['Renovações', report.renewalsCount],
    ['Devoluções no prazo', report.returnsOnTime],
    ['Devoluções com atraso', report.returnsLate],
    ['Taxa de atraso (%)', report.lateRate === null ? '—' : report.lateRate.toFixed(1).replace('.', ',')],
    [],
    ['Livros mais emprestados'],
    ['Posição', 'Livro', 'Autor(a)', 'Empréstimos'],
    ...report.topBooks.map((book, index): Cell[] => [index + 1, book.title, book.author, book.loans]),
    [],
    [`Atrasados hoje (${formatDay(report.today)})`],
    ['Leitor', 'Telefone', 'Livro', 'Exemplar', 'Prazo', 'Dias de atraso'],
    ...report.overdueToday.map((row): Cell[] => [
      row.readerName,
      row.readerPhone,
      row.bookTitle,
      row.copyCode,
      formatDay(row.dueDate),
      row.daysOverdue,
    ]),
  ];
  return CSV_BOM + lines.map(csvLine).join(LINE_BREAK) + LINE_BREAK;
}

export function reportFileName(report: LoanReport): string {
  return `relatorio-emprestimos-${report.period.from}-a-${report.period.to}.csv`;
}

/** Saves text as a file from the browser. */
export function downloadTextFile(fileName: string, content: string, type = 'text/csv;charset=utf-8'): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
