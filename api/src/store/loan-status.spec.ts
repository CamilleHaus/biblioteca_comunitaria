import { describe, expect, it } from 'vitest';
import { daysOverdue, isLoanOpen, loanStatus, returnedOnTime } from './loan-status.js';
import { Loan } from './models.js';

function loan(overrides: Partial<Loan> = {}): Loan {
  return {
    id: 'loan-1',
    copyId: 'copy-1',
    readerId: 'reader-1',
    loanedAt: '2027-01-04T15:00:00.000Z',
    dueDate: '2027-01-18',
    returnedAt: null,
    renewals: 0,
    renewedAt: [],
    createdAt: '2027-01-04T15:00:00.000Z',
    ...overrides,
  };
}

describe('loan status helpers', () => {
  it('is open up to the due date and overdue after it', () => {
    expect(loanStatus(loan(), '2027-01-04')).toBe('open');
    expect(loanStatus(loan(), '2027-01-18')).toBe('open');
    expect(loanStatus(loan(), '2027-01-19')).toBe('overdue');
  });

  it('is returned once returnedAt is set, whatever the date', () => {
    expect(loanStatus(loan({ returnedAt: '2027-02-10T12:00:00.000Z' }), '2027-03-01')).toBe('returned');
    expect(isLoanOpen(loan({ returnedAt: '2027-02-10T12:00:00.000Z' }))).toBe(false);
    expect(isLoanOpen(loan())).toBe(true);
  });

  it('counts days overdue only for unreturned loans', () => {
    expect(daysOverdue(loan(), '2027-01-18')).toBe(0);
    expect(daysOverdue(loan(), '2027-01-21')).toBe(3);
    expect(daysOverdue(loan({ returnedAt: '2027-01-30T12:00:00.000Z' }), '2027-02-01')).toBe(0);
  });

  it('decides on-time returns by the Brasília day of the return', () => {
    expect(returnedOnTime(loan())).toBeNull();
    // 23:30 on Jan 18th in Brasília, already Jan 19th in UTC: still on time.
    expect(returnedOnTime(loan({ returnedAt: '2027-01-19T02:30:00.000Z' }))).toBe(true);
    // 00:30 on Jan 19th in Brasília: late.
    expect(returnedOnTime(loan({ returnedAt: '2027-01-19T03:30:00.000Z' }))).toBe(false);
  });
});
