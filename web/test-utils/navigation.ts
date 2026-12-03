import { vi } from 'vitest';

/** Shared mock for next/navigation; use with vi.mock('next/navigation', () => navigationModule). */
export const router = {
  push: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  prefetch: vi.fn(),
};

export const navigationState = { pathname: '/' };

export const navigationModule = {
  useRouter: () => router,
  usePathname: () => navigationState.pathname,
  useSearchParams: () => new URLSearchParams(),
  notFound: vi.fn(),
};

export function resetNavigation(): void {
  for (const fn of Object.values(router)) fn.mockReset();
  navigationState.pathname = '/';
}
