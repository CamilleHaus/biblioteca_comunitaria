import { Injectable } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { LibraryDay, compareDays, daysBetween, isValidDay, isWithinDays } from '../common/library-time.js';
import { compareText } from '../common/text.js';
import { RuleErrors } from '../common/validation.js';
import { LibraryStore } from '../store/library-store.js';
import { daysOverdue, loanStatus, returnedOnTime } from '../store/loan-status.js';
import { Loan } from '../store/models.js';
import { LoanReport, OverdueLoanRow, TopBook } from './report.types.js';
import { LoanReportQueryDto } from './reports.dto.js';

export const MAX_REPORT_DAYS = 92;
export const TOP_BOOKS_LIMIT = 5;

/** Rounds a percentage to one decimal place, e.g. 1/3 → 33.3. */
export function percentage(part: number, total: number): number | null {
  if (total === 0) return null;
  return Math.round((part / total) * 1000) / 10;
}

@Injectable()
export class ReportsService {
  constructor(
    private readonly store: LibraryStore,
    private readonly clock: Clock,
  ) {}

  loanReport(query: LoanReportQueryDto): LoanReport {
    const { from, to } = this.checkPeriod(query);
    const today = this.clock.today();
    const loans = [...this.store.loans.values()];
    const loaned = loans.filter((loan) => isWithinDays(loan.loanedAt, from, to));
    const returned = loans.filter((loan) => loan.returnedAt && isWithinDays(loan.returnedAt, from, to));
    const returnsOnTime = returned.filter((loan) => returnedOnTime(loan)).length;
    const returnsLate = returned.length - returnsOnTime;

    return {
      period: { from, to, days: daysBetween(from, to) + 1 },
      today,
      generatedAt: this.clock.nowIso(),
      loansCount: loaned.length,
      returnsCount: returned.length,
      renewalsCount: loans.reduce(
        (total, loan) => total + loan.renewedAt.filter((instant) => isWithinDays(instant, from, to)).length,
        0,
      ),
      returnsOnTime,
      returnsLate,
      lateRate: percentage(returnsLate, returned.length),
      topBooks: this.topBooks(loaned),
      overdueToday: this.overdueRows(loans, today),
    };
  }

  private checkPeriod(query: LoanReportQueryDto): { from: LibraryDay; to: LibraryDay } {
    const errors = new RuleErrors();
    const from = query.from?.trim() ?? '';
    const to = query.to?.trim() ?? '';
    if (!from) errors.add('Informe a data inicial (from) no formato AAAA-MM-DD.');
    else errors.addIf(!isValidDay(from), `A data inicial "${from}" não é uma data válida no formato AAAA-MM-DD.`);
    if (!to) errors.add('Informe a data final (to) no formato AAAA-MM-DD.');
    else errors.addIf(!isValidDay(to), `A data final "${to}" não é uma data válida no formato AAAA-MM-DD.`);
    errors.throwIfAny();

    if (compareDays(from, to) > 0) errors.add('A data inicial deve ser anterior ou igual à data final.');
    else if (daysBetween(from, to) + 1 > MAX_REPORT_DAYS) {
      errors.add(`O período pode ter no máximo ${MAX_REPORT_DAYS} dias.`);
    }
    errors.throwIfAny();
    return { from, to };
  }

  private topBooks(loaned: Loan[]): TopBook[] {
    const counts = new Map<string, number>();
    for (const loan of loaned) {
      const book = this.store.bookOfCopy(loan.copyId);
      if (book) counts.set(book.id, (counts.get(book.id) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([bookId, count]) => {
        const book = this.store.books.get(bookId);
        return { bookId, title: book?.title ?? '', author: book?.author ?? '', loans: count };
      })
      .sort((a, b) => b.loans - a.loans || compareText(a.title, b.title))
      .slice(0, TOP_BOOKS_LIMIT);
  }

  private overdueRows(loans: Loan[], today: LibraryDay): OverdueLoanRow[] {
    return loans
      .filter((loan) => loanStatus(loan, today) === 'overdue')
      .map((loan) => {
        const copy = this.store.copies.get(loan.copyId);
        const book = copy ? this.store.books.get(copy.bookId) : undefined;
        const reader = this.store.readers.get(loan.readerId);
        return {
          loanId: loan.id,
          readerId: loan.readerId,
          readerName: reader?.name ?? '',
          readerPhone: reader?.phone ?? '',
          bookId: book?.id ?? '',
          bookTitle: book?.title ?? '',
          copyId: loan.copyId,
          copyCode: copy?.code ?? '',
          loanedAt: loan.loanedAt,
          dueDate: loan.dueDate,
          daysOverdue: daysOverdue(loan, today),
        };
      })
      .sort((a, b) => b.daysOverdue - a.daysOverdue || compareText(a.readerName, b.readerName));
  }
}
