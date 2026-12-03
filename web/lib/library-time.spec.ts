import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  addDays,
  ageOn,
  currentMonthRange,
  daysBetween,
  formatDateTime,
  formatDay,
  formatInstantDay,
  isValidDay,
  toLibraryDay,
  todayInLibrary,
} from './library-time';

const TIME_ZONES = ['UTC', 'America/Sao_Paulo', 'Asia/Tokyo', 'Pacific/Pago_Pago'];

describe.each(TIME_ZONES)('library-time with the machine in %s', (timeZone) => {
  const originalTimeZone = process.env.TZ;

  beforeAll(() => {
    process.env.TZ = timeZone;
  });

  afterAll(() => {
    process.env.TZ = originalTimeZone;
  });

  it('really runs in the requested time zone', () => {
    const offsets: Record<string, number> = {
      UTC: 0,
      'America/Sao_Paulo': 180,
      'Asia/Tokyo': -540,
      'Pacific/Pago_Pago': 660,
    };
    expect(new Date('2027-01-04T15:00:00Z').getTimezoneOffset()).toBe(offsets[timeZone]);
  });

  it('formats days as text, without shifting them', () => {
    expect(formatDay('2027-01-04')).toBe('04/01/2027');
    expect(formatDay('2026-12-31')).toBe('31/12/2026');
  });

  it('shows instants in Brasília time', () => {
    expect(formatDateTime('2027-01-04T15:00:00.000Z')).toBe('04/01/2027 12:00');
    expect(formatDateTime('2027-01-05T02:30:00.000Z')).toBe('04/01/2027 23:30');
    expect(formatDateTime('2027-01-01T02:59:00.000Z')).toBe('31/12/2026 23:59');
  });

  it('finds the Brasília day of an instant around midnight', () => {
    expect(toLibraryDay('2027-01-05T02:59:59Z')).toBe('2027-01-04');
    expect(toLibraryDay('2027-01-05T03:00:00Z')).toBe('2027-01-05');
    expect(formatInstantDay('2027-01-01T01:00:00Z')).toBe('31/12/2026');
  });

  it('knows today in Brasília', () => {
    expect(todayInLibrary(new Date('2027-01-04T23:00:00Z'))).toBe('2027-01-04');
    expect(todayInLibrary(new Date('2027-01-05T09:00:00+09:00'))).toBe('2027-01-04');
  });

  it('uses the Brasília month for the default report period', () => {
    expect(currentMonthRange(new Date('2027-01-15T12:00:00Z'))).toEqual({ from: '2027-01-01', to: '2027-01-31' });
    // 22:00 on Jan 31st in Brasília is already February in UTC and Tokyo.
    expect(currentMonthRange(new Date('2027-02-01T01:00:00Z'))).toEqual({ from: '2027-01-01', to: '2027-01-31' });
    expect(currentMonthRange(new Date('2028-02-10T12:00:00Z'))).toEqual({ from: '2028-02-01', to: '2028-02-29' });
    expect(currentMonthRange(new Date('2026-12-10T12:00:00Z'))).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });

  it('does day arithmetic without the machine clock', () => {
    expect(addDays('2027-01-04', 14)).toBe('2027-01-18');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(daysBetween('2026-12-01', '2027-03-02')).toBe(91);
  });

  it('computes ages from Brasília days', () => {
    expect(ageOn('1990-05-10', '2027-05-09')).toBe(36);
    expect(ageOn('1990-05-10', '2027-05-10')).toBe(37);
  });
});

describe('library-time validation', () => {
  it('validates days', () => {
    expect(isValidDay('2028-02-29')).toBe(true);
    expect(isValidDay('2027-02-29')).toBe(false);
    expect(isValidDay('04/01/2027')).toBe(false);
  });

  it('keeps unknown values as they are when formatting', () => {
    expect(formatDay('sem data')).toBe('sem data');
    expect(formatDateTime('inválido')).toBe('inválido');
  });

  it('rejects invalid days in arithmetic', () => {
    expect(() => addDays('2027-02-30', 1)).toThrow(RangeError);
  });
});
