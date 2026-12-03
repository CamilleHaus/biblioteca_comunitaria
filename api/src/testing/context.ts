import { BooksService } from '../books/books.service.js';
import { ReadersService } from '../readers/readers.service.js';
import { ReportsService } from '../reports/reports.service.js';
import { FixedClock } from '../common/clock.js';
import { LoansService } from '../loans/loans.service.js';
import { LibraryStore } from '../store/library-store.js';

/** Monday 2027-01-04, 12:00 in Brasília: the fixed "now" of every unit test. */
export const TEST_NOW = '2027-01-04T15:00:00.000Z';
export const TEST_ANCHOR = '2027-01-04';

export function createTestContext(now: string = TEST_NOW) {
  const store = new LibraryStore();
  const clock = new FixedClock(now);
  const books = new BooksService(store, clock);
  const readers = new ReadersService(store, clock);
  const loans = new LoansService(store, clock);
  const reports = new ReportsService(store, clock);
  return { store, clock, books, readers, loans, reports };
}

export type TestContext = ReturnType<typeof createTestContext>;

/** Runs a function expected to throw an HttpException and returns its status and body. */
export function captureHttpError(action: () => unknown): { status: number; body: unknown } {
  try {
    action();
  } catch (error) {
    const httpError = error as { getStatus?: () => number; getResponse?: () => unknown };
    if (typeof httpError.getStatus === 'function' && typeof httpError.getResponse === 'function') {
      return { status: httpError.getStatus(), body: httpError.getResponse() };
    }
    throw error;
  }
  throw new Error('Expected an HTTP error, but nothing was thrown.');
}

/** Messages of a 400 response produced by RuleErrors or the ValidationPipe. */
export function errorMessages(action: () => unknown): string[] {
  const { status, body } = captureHttpError(action);
  if (status !== 400) throw new Error(`Expected status 400, got ${status}.`);
  return (body as { message: string[] }).message;
}
