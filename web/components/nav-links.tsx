'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export const NAV_ITEMS = [
  { href: '/', label: 'Painel' },
  { href: '/livros', label: 'Livros' },
  { href: '/leitores', label: 'Leitores' },
  { href: '/emprestimos', label: 'Empréstimos' },
  { href: '/relatorios', label: 'Relatórios' },
] as const;

export function isActive(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

/** The menu; with no pathname (while it streams in) no item is highlighted. */
export function NavList({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Menu principal">
      <ul className="nav-links">
        {NAV_ITEMS.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={pathname !== null && isActive(pathname, item.href) ? 'page' : undefined}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function NavLinks() {
  return <NavList pathname={usePathname() ?? '/'} />;
}
