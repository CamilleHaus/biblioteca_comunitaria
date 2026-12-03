import { LibraryDay, compareDays, isValidDay } from '../common/library-time.js';
import { RuleErrors } from '../common/validation.js';

export const MAX_NAME_LENGTH = 120;
export const PHONE_PATTERN = /^\(\d{2}\) \d{5}-\d{4}$/;

export function checkName(errors: RuleErrors, name: string | undefined, required: boolean): string | undefined {
  if (name === undefined && !required) return undefined;
  const trimmed = (name ?? '').trim().replace(/\s+/g, ' ');
  if (!trimmed) errors.add('O nome é obrigatório.');
  else if (trimmed.length > MAX_NAME_LENGTH) errors.add(`O nome deve ter no máximo ${MAX_NAME_LENGTH} caracteres.`);
  return trimmed;
}

export function checkPhone(errors: RuleErrors, phone: string | undefined, required: boolean): string | undefined {
  if (phone === undefined && !required) return undefined;
  const trimmed = (phone ?? '').trim();
  if (!trimmed) errors.add('O telefone é obrigatório.');
  else if (!PHONE_PATTERN.test(trimmed)) errors.add('O telefone deve estar no formato (00) 00000-0000.');
  return trimmed;
}

export function checkBirthDate(
  errors: RuleErrors,
  birthDate: string | undefined,
  today: LibraryDay,
  required: boolean,
): string | undefined {
  if (birthDate === undefined && !required) return undefined;
  const value = (birthDate ?? '').trim();
  if (!value) errors.add('A data de nascimento é obrigatória.');
  else if (!isValidDay(value)) errors.add('A data de nascimento deve ser uma data real no formato AAAA-MM-DD.');
  else if (compareDays(value, today) >= 0) errors.add('A data de nascimento deve ser anterior a hoje.');
  return value;
}
