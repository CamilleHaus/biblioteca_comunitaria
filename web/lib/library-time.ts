/**
 * Dates in the web app: always shown in Brasília time, whatever the time zone of the
 * machine running the code (server or browser). Days are YYYY-MM-DD strings.
 */
export const LIBRARY_TIME_ZONE = 'America/Sao_Paulo';

const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

const dayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: LIBRARY_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  timeZone: LIBRARY_TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function isValidDay(value: string): boolean {
  const match = DAY_PATTERN.exec(value);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/** The Brasília calendar day of an instant. */
export function toLibraryDay(instant: Date | string): string {
  const date = typeof instant === 'string' ? new Date(instant) : instant;
  const parts = Object.fromEntries(dayFormatter.formatToParts(date).map((part) => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function todayInLibrary(now: Date = new Date()): string {
  return toLibraryDay(now);
}

function epochDays(day: string): number {
  if (!isValidDay(day)) throw new RangeError(`Invalid day: ${day}`);
  const [year, month, date] = day.split('-').map(Number);
  return Date.UTC(year, month - 1, date) / MS_PER_DAY;
}

function fromEpochDays(value: number): string {
  return new Date(value * MS_PER_DAY).toISOString().slice(0, 10);
}

export function addDays(day: string, amount: number): string {
  return fromEpochDays(epochDays(day) + amount);
}

export function daysBetween(from: string, to: string): number {
  return epochDays(to) - epochDays(from);
}

/** First and last day of the Brasília month that contains `now`. */
export function currentMonthRange(now: Date = new Date()): { from: string; to: string } {
  const today = todayInLibrary(now);
  const [year, month] = today.split('-').map(Number);
  const from = `${today.slice(0, 7)}-01`;
  const nextMonth = month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, '0')}-01`;
  return { from, to: addDays(nextMonth, -1) };
}

/** "2027-01-04" → "04/01/2027". Days are formatted as text, never through Date. */
export function formatDay(day: string): string {
  if (!isValidDay(day)) return day;
  const [year, month, date] = day.split('-');
  return `${date}/${month}/${year}`;
}

/** An ISO instant as "04/01/2027 12:00" in Brasília time. */
export function formatDateTime(instant: string): string {
  const date = new Date(instant);
  if (Number.isNaN(date.getTime())) return instant;
  return dateTimeFormatter.format(date).replace(', ', ' ');
}

/** An ISO instant as the Brasília day "04/01/2027". */
export function formatInstantDay(instant: string): string {
  return formatDay(toLibraryDay(instant));
}

/** Whole years between a birth date and today (both Brasília days). */
export function ageOn(birthDate: string, today: string): number {
  const [birthYear, birthMonth, birthDay] = birthDate.split('-').map(Number);
  const [year, month, day] = today.split('-').map(Number);
  const hadBirthday = month > birthMonth || (month === birthMonth && day >= birthDay);
  return year - birthYear - (hadBirthday ? 0 : 1);
}
