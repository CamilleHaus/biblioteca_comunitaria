'use client';

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <section className="panel">
      <h1>Algo deu errado</h1>
      <p>{error.message || 'Não foi possível carregar esta página.'}</p>
      <p>Confira se a API está rodando (porta 3001) e tente de novo.</p>
      <button type="button" onClick={reset}>
        Tentar novamente
      </button>
    </section>
  );
}
