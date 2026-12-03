import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_API_URL, browserApiUrl, serverApiUrl } from './config';

describe('api url config', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('defaults to localhost:3001', () => {
    vi.stubEnv('API_URL', '');
    vi.stubEnv('NEXT_PUBLIC_API_URL', '');
    expect(serverApiUrl()).toBe(DEFAULT_API_URL);
    expect(browserApiUrl()).toBe(DEFAULT_API_URL);
  });

  it('prefers API_URL on the server and strips trailing slashes', () => {
    vi.stubEnv('API_URL', 'http://api.interna:4000/');
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://publica:3001');
    expect(serverApiUrl()).toBe('http://api.interna:4000');
    expect(browserApiUrl()).toBe('http://publica:3001');
  });

  it('falls back to NEXT_PUBLIC_API_URL on the server', () => {
    vi.stubEnv('API_URL', '');
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://publica:3001//');
    expect(serverApiUrl()).toBe('http://publica:3001');
  });
});
