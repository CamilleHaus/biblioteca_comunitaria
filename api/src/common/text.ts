/** Lowercases and strips accents so searches ignore case and diacritics. */
export function normalizeForSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** True when the query is empty or any of the fields contains it (case- and accent-insensitive). */
export function matchesQuery(query: string | undefined, ...fields: string[]): boolean {
  const needle = normalizeForSearch(query ?? '');
  if (!needle) return true;
  return fields.some((field) => normalizeForSearch(field).includes(needle));
}

/** Locale-aware comparison used to sort names and titles in Portuguese. */
export function compareText(a: string, b: string): number {
  return a.localeCompare(b, 'pt-BR', { sensitivity: 'base' });
}
