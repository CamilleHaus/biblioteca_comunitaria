import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { NavLinks, NavList } from '@/components/nav-links';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Biblioteca Comunitária', template: '%s · Biblioteca Comunitária' },
  description: 'Cadastro de livros e leitores e controle de empréstimos.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>
        <header className="site-header">
          <Link href="/" className="brand">
            Biblioteca Comunitária
          </Link>
          <Suspense fallback={<NavList pathname={null} />}>
            <NavLinks />
          </Suspense>
        </header>
        <main className="content">{children}</main>
      </body>
    </html>
  );
}
