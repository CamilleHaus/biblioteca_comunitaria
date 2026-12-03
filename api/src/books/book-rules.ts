import { COPY_CONDITIONS, CopyCondition } from '../store/models.js';
import { RuleErrors } from '../common/validation.js';

export const MIN_BOOK_YEAR = 1450;
export const MAX_TITLE_LENGTH = 200;
export const MAX_AUTHOR_LENGTH = 120;
const COPY_CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{0,19}$/;
const ISBN_PATTERN = /^[0-9-]+$/;

/** Removes hyphens so "978-85-000-0000-1" and "9788500000001" compare equal. */
export function normalizeIsbn(isbn: string): string {
  return isbn.replace(/-/g, '');
}

export function checkRequiredText(
  errors: RuleErrors,
  value: string | undefined,
  label: { required: string; tooLong: string },
  maxLength: number,
): string | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  if (!trimmed) errors.add(label.required);
  else if (trimmed.length > maxLength) errors.add(label.tooLong);
  return trimmed;
}

export function checkYear(errors: RuleErrors, year: number | null | undefined, currentYear: number): void {
  if (year === undefined || year === null) return;
  if (!Number.isInteger(year) || year < MIN_BOOK_YEAR || year > currentYear) {
    errors.add(`O ano deve ser um número inteiro entre ${MIN_BOOK_YEAR} e ${currentYear}.`);
  }
}

/** Returns the trimmed ISBN (null when cleared) after checking its format. */
export function checkIsbn(errors: RuleErrors, isbn: string | null | undefined): string | null | undefined {
  if (isbn === undefined || isbn === null) return isbn;
  const trimmed = isbn.trim();
  if (!trimmed) return null;
  const digits = normalizeIsbn(trimmed);
  if (!ISBN_PATTERN.test(trimmed) || (digits.length !== 10 && digits.length !== 13)) {
    errors.add('O ISBN deve ter 10 ou 13 dígitos (hífens são permitidos).');
  }
  return trimmed;
}

/** Returns the upper-cased code after checking its format. */
export function checkCopyCode(errors: RuleErrors, code: string): string {
  const normalized = code.trim().toUpperCase();
  if (!normalized) errors.add('A etiqueta do exemplar não pode ficar em branco.');
  else if (!COPY_CODE_PATTERN.test(normalized)) {
    errors.add('A etiqueta do exemplar deve ter até 20 caracteres, só com letras, números e hífen (ex.: BC-0001).');
  }
  return normalized;
}

export function isCopyCondition(value: unknown): value is CopyCondition {
  return typeof value === 'string' && (COPY_CONDITIONS as readonly string[]).includes(value);
}

export function checkCondition(errors: RuleErrors, condition: string | undefined, required: boolean): void {
  if (condition === undefined) {
    if (required) errors.add('Informe o estado do exemplar: good (bom) ou worn (desgastado).');
    return;
  }
  if (!isCopyCondition(condition)) {
    errors.add('O estado do exemplar deve ser good (bom) ou worn (desgastado).');
  }
}

/** Formats a sequence number as a copy label, e.g. 7 → "BC-0007". */
export function copyCodeFor(sequence: number): string {
  return `BC-${String(sequence).padStart(4, '0')}`;
}
