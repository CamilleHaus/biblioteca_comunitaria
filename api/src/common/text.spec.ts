import { describe, expect, it } from 'vitest';
import { compareText, matchesQuery, normalizeForSearch } from './text.js';

describe('text helpers', () => {
  it('normalizes case, accents and spaces', () => {
    expect(normalizeForSearch('  Ação   ÉPICA ')).toBe('acao epica');
  });

  it('matches any field ignoring case and accents', () => {
    expect(matchesQuery('epica', 'Livro Épico', 'Autora Épica')).toBe(true);
    expect(matchesQuery('LIVRO', 'livro exemplo')).toBe(true);
    expect(matchesQuery('inexistente', 'Livro Exemplo 01')).toBe(false);
  });

  it('treats an empty or missing query as a match', () => {
    expect(matchesQuery(undefined, 'qualquer')).toBe(true);
    expect(matchesQuery('   ', 'qualquer')).toBe(true);
  });

  it('compares text in Portuguese order ignoring case', () => {
    expect(compareText('ábaco', 'Abelha')).toBeLessThan(0);
    expect(compareText('livro', 'LIVRO')).toBe(0);
  });
});
