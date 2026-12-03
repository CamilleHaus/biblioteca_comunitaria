import { describe, expect, it } from 'vitest';
import {
  addDays,
  atLibraryTime,
  compareDays,
  daysBetween,
  formatDayBr,
  isValidDay,
  isWithinDays,
  libraryOffsetMinutes,
  mondayOf,
  resolveSeedAnchor,
  startOfLibraryDay,
  toLibraryDay,
  todayInLibrary,
  weekdayOf,
  yearOf,
} from './library-time.js';

describe('library-time', () => {
  describe('toLibraryDay', () => {
    it('uses the Brasília calendar, not the UTC one, around midnight', () => {
      expect(toLibraryDay('2027-01-05T02:59:59.999Z')).toBe('2027-01-04');
      expect(toLibraryDay('2027-01-05T03:00:00.000Z')).toBe('2027-01-05');
    });

    it('handles the turn of the year in UTC while it is still December 31st in Brasília', () => {
      expect(toLibraryDay('2027-01-01T01:00:00Z')).toBe('2026-12-31');
      expect(toLibraryDay(new Date('2027-01-01T03:00:00Z'))).toBe('2027-01-01');
    });

    it('rejects invalid instants', () => {
      expect(() => toLibraryDay('ontem')).toThrow(RangeError);
    });

    it('todayInLibrary returns the Brasília day of now', () => {
      expect(todayInLibrary(new Date('2027-01-04T23:30:00-03:00'))).toBe('2027-01-04');
    });
  });

  describe('isValidDay', () => {
    it.each(['2027-01-04', '2024-02-29', '2000-02-29', '1999-12-31'])('accepts %s', (day) => {
      expect(isValidDay(day)).toBe(true);
    });

    it.each(['2027-02-29', '1900-02-29', '2027-13-01', '2027-04-31', '2027-1-4', '04/01/2027', '', '2027-01-04T00:00'])(
      'rejects %s',
      (day) => {
        expect(isValidDay(day)).toBe(false);
      },
    );

    it('rejects non-strings', () => {
      expect(isValidDay(20270104)).toBe(false);
      expect(isValidDay(null)).toBe(false);
    });
  });

  describe('day arithmetic', () => {
    it('adds days across months, years and leap days', () => {
      expect(addDays('2027-01-04', 14)).toBe('2027-01-18');
      expect(addDays('2027-01-25', 14)).toBe('2027-02-08');
      expect(addDays('2026-12-25', 14)).toBe('2027-01-08');
      expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
      expect(addDays('2027-01-04', -5)).toBe('2026-12-30');
    });

    it('counts days between two days', () => {
      expect(daysBetween('2027-01-04', '2027-01-18')).toBe(14);
      expect(daysBetween('2027-01-18', '2027-01-04')).toBe(-14);
      expect(daysBetween('2027-01-04', '2027-01-04')).toBe(0);
      expect(daysBetween('2026-12-01', '2027-03-02')).toBe(91);
    });

    it('compares days', () => {
      expect(compareDays('2027-01-04', '2027-01-05')).toBe(-1);
      expect(compareDays('2027-01-05', '2027-01-04')).toBe(1);
      expect(compareDays('2027-01-04', '2027-01-04')).toBe(0);
    });

    it('throws on invalid days', () => {
      expect(() => addDays('2027-02-30', 1)).toThrow(RangeError);
      expect(() => yearOf('ano')).toThrow(RangeError);
    });
  });

  describe('weeks', () => {
    it('knows the weekday of a day', () => {
      expect(weekdayOf('2027-01-04')).toBe(1);
      expect(weekdayOf('2027-01-10')).toBe(0);
    });

    it('finds the Monday of the week (weeks start on Monday)', () => {
      expect(mondayOf('2027-01-04')).toBe('2027-01-04');
      expect(mondayOf('2027-01-07')).toBe('2027-01-04');
      expect(mondayOf('2027-01-10')).toBe('2027-01-04');
      expect(mondayOf('2027-01-03')).toBe('2026-12-28');
    });
  });

  describe('instants of Brasília wall-clock times', () => {
    it('reports the current UTC−3 offset', () => {
      expect(libraryOffsetMinutes(new Date('2027-01-04T15:00:00Z'))).toBe(-180);
    });

    it('reports the old daylight-saving offset (UTC−2) of January 2019', () => {
      expect(libraryOffsetMinutes(new Date('2019-01-15T12:00:00Z'))).toBe(-120);
    });

    it('converts a wall-clock time to UTC', () => {
      expect(atLibraryTime('2027-01-04', 9, 30).toISOString()).toBe('2027-01-04T12:30:00.000Z');
      expect(atLibraryTime('2027-01-04', 22, 0).toISOString()).toBe('2027-01-05T01:00:00.000Z');
      expect(startOfLibraryDay('2027-01-04').toISOString()).toBe('2027-01-04T03:00:00.000Z');
    });

    it('converts a wall-clock time during the old daylight-saving period', () => {
      expect(atLibraryTime('2019-01-15', 10, 0).toISOString()).toBe('2019-01-15T12:00:00.000Z');
    });

    it('round-trips: the start of a day belongs to that day', () => {
      for (const day of ['2027-01-04', '2026-12-31', '2028-02-29']) {
        expect(toLibraryDay(startOfLibraryDay(day))).toBe(day);
        expect(toLibraryDay(new Date(startOfLibraryDay(day).getTime() - 1))).toBe(addDays(day, -1));
      }
    });
  });

  describe('isWithinDays', () => {
    it('includes both ends of the period in Brasília time', () => {
      expect(isWithinDays('2027-01-01T03:00:00Z', '2027-01-01', '2027-01-31')).toBe(true);
      expect(isWithinDays('2027-02-01T02:59:00Z', '2027-01-01', '2027-01-31')).toBe(true);
      expect(isWithinDays('2027-01-01T02:59:00Z', '2027-01-01', '2027-01-31')).toBe(false);
      expect(isWithinDays('2027-02-01T03:00:00Z', '2027-01-01', '2027-01-31')).toBe(false);
    });
  });

  it('formats days in the Brazilian style', () => {
    expect(formatDayBr('2027-01-04')).toBe('04/01/2027');
  });

  describe('resolveSeedAnchor', () => {
    const wednesdayNight = new Date('2027-01-07T01:30:00Z'); // Wednesday 22:30 in Brasília

    it('defaults to the Monday of the current Brasília week', () => {
      expect(resolveSeedAnchor(undefined, wednesdayNight)).toBe('2027-01-04');
      expect(resolveSeedAnchor('  ', wednesdayNight)).toBe('2027-01-04');
    });

    it('uses the configured date when valid', () => {
      expect(resolveSeedAnchor('2027-03-01', wednesdayNight)).toBe('2027-03-01');
    });

    it('rejects an invalid configured date', () => {
      expect(() => resolveSeedAnchor('2027-02-30', wednesdayNight)).toThrow(/SEED_ANCHOR_DATE/);
    });
  });
});
