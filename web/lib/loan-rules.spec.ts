import { describe, expect, it } from 'vitest';
import { LOAN_FILTERS, loansHref, parseStatus } from './loan-filters';
import { loanActionState, readerBlockReason } from './loan-rules';

describe('loanActionState', () => {
  it('offers return and renew for a loan on time', () => {
    expect(loanActionState({ status: 'open', renewals: 0 })).toEqual({ canReturn: true, canRenew: true, renewHint: null });
    expect(loanActionState({ status: 'open', renewals: 1 }).canRenew).toBe(true);
  });

  it('offers only return after 2 renewals', () => {
    expect(loanActionState({ status: 'open', renewals: 2 })).toEqual({
      canReturn: true,
      canRenew: false,
      renewHint: 'Já renovado 2 vezes.',
    });
  });

  it('offers only return for an overdue loan', () => {
    expect(loanActionState({ status: 'overdue', renewals: 0 })).toEqual({
      canReturn: true,
      canRenew: false,
      renewHint: 'Atrasado: não pode ser renovado.',
    });
  });

  it('offers nothing for a returned loan', () => {
    expect(loanActionState({ status: 'returned', renewals: 1 })).toEqual({
      canReturn: false,
      canRenew: false,
      renewHint: null,
    });
  });
});

describe('readerBlockReason', () => {
  it('explains why a reader cannot borrow', () => {
    expect(readerBlockReason({ openLoans: 1, overdueLoans: 1 })).toBe('tem empréstimo atrasado');
    expect(readerBlockReason({ openLoans: 3, overdueLoans: 0 })).toBe('já tem 3 em aberto');
    expect(readerBlockReason({ openLoans: 2, overdueLoans: 0 })).toBeNull();
  });
});

describe('loan filters', () => {
  it('accepts only known statuses', () => {
    expect(parseStatus('open')).toBe('open');
    expect(parseStatus('overdue')).toBe('overdue');
    expect(parseStatus('returned')).toBe('returned');
    expect(parseStatus('late')).toBeUndefined();
    expect(parseStatus(undefined)).toBeUndefined();
  });

  it('builds the filter links', () => {
    expect(LOAN_FILTERS.map((filter) => loansHref(filter.status))).toEqual([
      '/emprestimos',
      '/emprestimos?status=open',
      '/emprestimos?status=overdue',
      '/emprestimos?status=returned',
    ]);
  });
});
