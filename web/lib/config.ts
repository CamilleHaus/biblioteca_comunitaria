export const DEFAULT_API_URL = 'http://localhost:3001';

function withoutTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

/** Base URL used by Server Components (API_URL), falling back to the public one. */
export function serverApiUrl(): string {
  return withoutTrailingSlash(process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL);
}

/** Base URL used in the browser; NEXT_PUBLIC_* values are inlined at build time. */
export function browserApiUrl(): string {
  return withoutTrailingSlash(process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL);
}
