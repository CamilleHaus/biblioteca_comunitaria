import { describe, expect, it } from 'vitest';
import { formatDecimal, formatPercent, pluralize } from './format';
import { maskPhone } from './phone';
import { firstParam } from './search-params';

describe('maskPhone', () => {
  it.each([
    ['', ''],
    ['0', '(0'],
    ['00', '(00'],
    ['000', '(00) 0'],
    ['0000000', '(00) 00000'],
    ['00000000', '(00) 00000-0'],
    ['00000000012', '(00) 00000-0012'],
    ['000000000123', '(00) 00000-0012'],
    ['(00) 00000-0012', '(00) 00000-0012'],
    ['abc', ''],
  ])('%s → %s', (input, expected) => {
    expect(maskPhone(input)).toBe(expected);
  });
});

describe('number formatting', () => {
  it('uses a decimal comma', () => {
    expect(formatDecimal(33.3)).toBe('33,3');
    expect(formatDecimal(0)).toBe('0,0');
    expect(formatPercent(12.5)).toBe('12,5%');
    expect(formatPercent(null)).toBe('—');
  });

  it('pluralizes', () => {
    expect(pluralize(1, 'dia', 'dias')).toBe('1 dia');
    expect(pluralize(3, 'dia', 'dias')).toBe('3 dias');
  });
});

describe('firstParam', () => {
  it('takes the first trimmed value', () => {
    expect(firstParam(' livro ')).toBe('livro');
    expect(firstParam(['a', 'b'])).toBe('a');
    expect(firstParam('  ')).toBeUndefined();
    expect(firstParam(undefined)).toBeUndefined();
  });
});
