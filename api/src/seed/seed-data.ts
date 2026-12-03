import { LibraryDay, addDays, atLibraryTime } from '../common/library-time.js';
import { LibraryStore } from '../store/library-store.js';
import { Copy, Loan } from '../store/models.js';

export const SEED_BOOKS = 30;
export const SEED_READERS = 25;
export const LOAN_DAYS = 14;

const AUTHORS = [
  'Autora Exemplo A',
  'Autor Exemplo B',
  'Autora Exemplo C',
  'Autor Exemplo D',
  'Autora Exemplo E',
  'Autor Exemplo F',
  'Autora Exemplo G',
  'Autor Exemplo H',
];

/** Extra copies per book number (every book has at least one): 30 + 10 = 40 copies. */
const EXTRA_COPIES: Record<number, number> = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 2, 7: 2, 8: 1 };

/** Copy numbers (copy-N) in worn condition. */
const WORN_COPIES = new Set([2, 9, 14, 21, 27, 33, 38]);

/**
 * Loan plan relative to the anchor (a Monday). Offsets are days from the anchor;
 * every loan starts before the anchor so the seed never contains future events.
 */
interface LoanPlan {
  reader: number;
  copy: number;
  loanedOn: number;
  returnedOn?: number;
  renewedOn?: number[];
}

export const LOAN_PLAN: readonly LoanPlan[] = [
  // Returned on time in previous weeks.
  { reader: 2, copy: 11, loanedOn: -56, returnedOn: -45 },
  { reader: 3, copy: 12, loanedOn: -49, returnedOn: -40 },
  { reader: 4, copy: 13, loanedOn: -42, returnedOn: -30 },
  { reader: 5, copy: 14, loanedOn: -35, returnedOn: -22 },
  { reader: 6, copy: 15, loanedOn: -28, returnedOn: -20 },
  { reader: 7, copy: 16, loanedOn: -21, returnedOn: -9 },
  { reader: 8, copy: 17, loanedOn: -14, returnedOn: -3 },
  { reader: 9, copy: 18, loanedOn: -10, returnedOn: -2 },
  { reader: 13, copy: 23, loanedOn: -45, renewedOn: [-33], returnedOn: -18 },
  // Returned late.
  { reader: 10, copy: 19, loanedOn: -49, returnedOn: -30 },
  { reader: 11, copy: 20, loanedOn: -35, returnedOn: -17 },
  { reader: 12, copy: 21, loanedOn: -24, returnedOn: -8 },
  { reader: 2, copy: 22, loanedOn: -30, returnedOn: -12 },
  // Overdue on the anchor day.
  { reader: 14, copy: 24, loanedOn: -20 },
  { reader: 15, copy: 25, loanedOn: -17 },
  { reader: 16, copy: 26, loanedOn: -15 },
  { reader: 17, copy: 27, loanedOn: -30, renewedOn: [-18] },
  // Reader 1 at the limit of 3 open loans, all on time.
  { reader: 1, copy: 1, loanedOn: -6 },
  { reader: 1, copy: 3, loanedOn: -5 },
  { reader: 1, copy: 5, loanedOn: -3 },
  // Renewed twice, still on time.
  { reader: 18, copy: 28, loanedOn: -30, renewedOn: [-18, -4] },
  // Other open loans on time.
  { reader: 19, copy: 6, loanedOn: -7 },
  { reader: 20, copy: 29, loanedOn: -4 },
  { reader: 21, copy: 30, loanedOn: -2 },
  { reader: 22, copy: 9, loanedOn: -1 },
  { reader: 19, copy: 31, loanedOn: -1 },
];

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** Fake ISBN-13 starting with zeros, given to every third book. */
function fakeIsbn(bookNumber: number): string | null {
  return bookNumber % 3 === 0 ? `000-0-000000-${pad(bookNumber)}-0` : null;
}

function birthDateOf(readerNumber: number): LibraryDay {
  const year = 1950 + ((readerNumber * 7) % 60);
  return `${year}-${pad((readerNumber % 12) + 1)}-${pad((readerNumber % 28) + 1)}`;
}

/** Fills an empty store with fictitious data whose dates are relative to the anchor day. */
export function seedLibrary(store: LibraryStore, anchor: LibraryDay): void {
  const at = (offset: number, hour: number) => atLibraryTime(addDays(anchor, offset), hour).toISOString();
  const registeredAt = at(-90, 9);

  for (let n = 1; n <= SEED_BOOKS; n++) {
    const id = store.nextId('book');
    store.books.set(id, {
      id,
      title: `Livro Exemplo ${pad(n)}`,
      author: AUTHORS[(n - 1) % AUTHORS.length],
      year: 1950 + ((n * 13) % 75),
      isbn: fakeIsbn(n),
      createdAt: registeredAt,
    });
    for (let extra = 0; extra <= (EXTRA_COPIES[n] ?? 0); extra++) {
      const copyId = store.nextId('copy');
      const number = Number(copyId.split('-')[1]);
      const copy: Copy = {
        id: copyId,
        bookId: id,
        code: `BC-${String(number).padStart(4, '0')}`,
        condition: WORN_COPIES.has(number) ? 'worn' : 'good',
        createdAt: registeredAt,
      };
      store.copies.set(copyId, copy);
    }
  }

  for (let n = 1; n <= SEED_READERS; n++) {
    const id = store.nextId('reader');
    store.readers.set(id, {
      id,
      name: `Leitor Teste ${pad(n)}`,
      phone: `(00) 00000-00${pad(n)}`,
      birthDate: birthDateOf(n),
      createdAt: registeredAt,
    });
  }

  const chronological = LOAN_PLAN.map((plan, index) => ({ plan, loanedAt: at(plan.loanedOn, 9 + (index % 8)) })).sort(
    (a, b) => a.loanedAt.localeCompare(b.loanedAt),
  );
  for (const { plan, loanedAt } of chronological) {
    const id = store.nextId('loan');
    const renewedOn = plan.renewedOn ?? [];
    const loan: Loan = {
      id,
      copyId: `copy-${plan.copy}`,
      readerId: `reader-${plan.reader}`,
      loanedAt,
      dueDate: addDays(anchor, plan.loanedOn + LOAN_DAYS * (renewedOn.length + 1)),
      returnedAt: plan.returnedOn === undefined ? null : at(plan.returnedOn, 16),
      renewals: renewedOn.length,
      renewedAt: renewedOn.map((offset) => at(offset, 11)),
      createdAt: loanedAt,
    };
    store.loans.set(id, loan);
  }
}
