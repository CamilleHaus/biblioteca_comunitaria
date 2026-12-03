/**
 * The single place that knows about time zones. Instants are stored as UTC ISO 8601
 * strings; a "day" is always a calendar day in Brasília (YYYY-MM-DD).
 */
export const LIBRARY_TIME_ZONE = 'America/Sao_Paulo';

/** A calendar day in Brasília, formatted as YYYY-MM-DD. */
export type LibraryDay = string;

const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

const zonedFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: LIBRARY_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function zonedParts(instant: Date): ZonedParts {
  const values: Record<string, number> = {};
  for (const part of zonedFormatter.formatToParts(instant)) {
    if (part.type !== 'literal') values[part.type] = Number(part.value);
  }
  return {
    year: values.year,
    month: values.month,
    day: values.day,
    hour: values.hour,
    minute: values.minute,
    second: values.second,
  };
}

function pad(value: number, length = 2): string {
  return String(value).padStart(length, '0');
}

function toInstant(value: Date | string): Date {
  const instant = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(instant.getTime())) throw new RangeError(`Invalid instant: ${String(value)}`);
  return instant;
}

/** Returns the Brasília calendar day of an instant. */
export function toLibraryDay(value: Date | string): LibraryDay {
  const parts = zonedParts(toInstant(value));
  return `${pad(parts.year, 4)}-${pad(parts.month)}-${pad(parts.day)}`;
}

export function todayInLibrary(now: Date): LibraryDay {
  return toLibraryDay(now);
}

/** True for strings shaped YYYY-MM-DD that name a real calendar day. */
export function isValidDay(value: unknown): value is LibraryDay {
  if (typeof value !== 'string') return false;
  const match = DAY_PATTERN.exec(value);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    year >= 1 && date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

function assertDay(day: LibraryDay): void {
  if (!isValidDay(day)) throw new RangeError(`Invalid day: ${day}`);
}

function dayToEpochDays(day: LibraryDay): number {
  assertDay(day);
  const [year, month, date] = day.split('-').map(Number);
  return Date.UTC(year, month - 1, date) / MS_PER_DAY;
}

function epochDaysToDay(epochDays: number): LibraryDay {
  const date = new Date(epochDays * MS_PER_DAY);
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function addDays(day: LibraryDay, amount: number): LibraryDay {
  return epochDaysToDay(dayToEpochDays(day) + amount);
}

/** Number of days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: LibraryDay, to: LibraryDay): number {
  return dayToEpochDays(to) - dayToEpochDays(from);
}

export function compareDays(a: LibraryDay, b: LibraryDay): number {
  return Math.sign(daysBetween(b, a));
}

/** 0 = Sunday … 6 = Saturday. */
export function weekdayOf(day: LibraryDay): number {
  return new Date(dayToEpochDays(day) * MS_PER_DAY).getUTCDay();
}

export function mondayOf(day: LibraryDay): LibraryDay {
  return addDays(day, -((weekdayOf(day) + 6) % 7));
}

export function yearOf(day: LibraryDay): number {
  assertDay(day);
  return Number(day.slice(0, 4));
}

/** Minutes the Brasília wall clock is ahead of UTC at the given instant (−180 today). */
export function libraryOffsetMinutes(instant: Date): number {
  const parts = zonedParts(instant);
  const wallAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return Math.round((wallAsUtc - Math.floor(instant.getTime() / 1000) * 1000) / 60_000);
}

/** The UTC instant at which the given Brasília wall-clock time happens. */
export function atLibraryTime(day: LibraryDay, hour = 0, minute = 0): Date {
  const wallAsUtc = dayToEpochDays(day) * MS_PER_DAY + (hour * 60 + minute) * 60_000;
  const firstGuess = wallAsUtc - libraryOffsetMinutes(new Date(wallAsUtc)) * 60_000;
  return new Date(wallAsUtc - libraryOffsetMinutes(new Date(firstGuess)) * 60_000);
}

export function startOfLibraryDay(day: LibraryDay): Date {
  return atLibraryTime(day, 0, 0);
}

/** True when the instant falls on a Brasília day between `from` and `to`, inclusive. */
export function isWithinDays(value: Date | string, from: LibraryDay, to: LibraryDay): boolean {
  const day = toLibraryDay(value);
  return compareDays(day, from) >= 0 && compareDays(day, to) <= 0;
}

/** Formats a day as DD/MM/AAAA for messages shown to people. */
export function formatDayBr(day: LibraryDay): string {
  assertDay(day);
  const [year, month, date] = day.split('-');
  return `${date}/${month}/${year}`;
}

/**
 * Resolves the seed anchor: SEED_ANCHOR_DATE when given (must be a valid day),
 * otherwise the Monday of the current week in Brasília.
 */
export function resolveSeedAnchor(configured: string | undefined, now: Date): LibraryDay {
  const value = configured?.trim();
  if (!value) return mondayOf(todayInLibrary(now));
  if (!isValidDay(value)) {
    throw new Error(`SEED_ANCHOR_DATE inválida: "${value}". Use o formato AAAA-MM-DD.`);
  }
  return value;
}
