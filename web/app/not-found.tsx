import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="panel">
      <h1>Página não encontrada</h1>
      <p>O registro procurado não existe ou o endereço está incorreto.</p>
      <Link href="/">Voltar ao painel</Link>
    </section>
  );
}
