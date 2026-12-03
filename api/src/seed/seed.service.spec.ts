import { afterEach, describe, expect, it, vi } from 'vitest';
import { FixedClock } from '../common/clock.js';
import { LibraryStore } from '../store/library-store.js';
import { SeedService } from './seed.service.js';

function bootstrap(now: string, store = new LibraryStore()) {
  new SeedService(store, new FixedClock(now)).onApplicationBootstrap();
  return store;
}

describe('SeedService', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('uses SEED_ANCHOR_DATE when set', () => {
    vi.stubEnv('SEED_ANCHOR_DATE', '2027-01-04');
    const store = bootstrap('2030-06-01T12:00:00Z');
    expect(store.loans.get('loan-26')?.loanedAt.startsWith('2027-01-03')).toBe(true);
  });

  it('defaults to the Monday of the current week in Brasília', () => {
    vi.stubEnv('SEED_ANCHOR_DATE', '');
    // Sunday 2027-01-10 at 23:00 in Brasília (Monday 02:00 in UTC): the week started on Jan 4th.
    const store = bootstrap('2027-01-11T02:00:00Z');
    expect(store.loans.get('loan-26')?.dueDate).toBe('2027-01-17');
  });

  it('fails clearly on an invalid anchor', () => {
    vi.stubEnv('SEED_ANCHOR_DATE', '04/01/2027');
    expect(() => bootstrap('2027-01-04T12:00:00Z')).toThrow('SEED_ANCHOR_DATE inválida');
  });

  it('does not seed a store that already has data', () => {
    vi.stubEnv('SEED_ANCHOR_DATE', '2027-01-04');
    const store = bootstrap('2027-01-04T12:00:00Z');
    bootstrap('2027-01-04T12:00:00Z', store);
    expect(store.books.size).toBe(30);
    expect(store.loans.size).toBe(26);
  });
});
