'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { apiRequest } from '@/lib/api-client';
import { COPY_CONDITION_LABELS } from '@/lib/format';
import type { CopyCondition, CopyView } from '@/lib/types';
import { useApiAction } from '@/lib/use-api-action';
import { ErrorMessages } from './error-messages';

/** Adds a copy to a book. A blank label lets the API generate the next "BC-0000" code. */
export function AddCopyForm({ bookId }: { bookId: string }) {
  const router = useRouter();
  const { errors, pending, run } = useApiAction();
  const [code, setCode] = useState('');
  const [condition, setCondition] = useState<CopyCondition>('good');
  const [created, setCreated] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreated(null);
    const body = code.trim() ? { code, condition } : { condition };
    const copy = await run(() => apiRequest<CopyView>(`/books/${bookId}/copies`, { method: 'POST', body }));
    if (copy) {
      setCode('');
      setCondition('good');
      setCreated(copy.code);
      router.refresh();
    }
  }

  return (
    <form className="form inline-form" onSubmit={handleSubmit} aria-label="Adicionar exemplar">
      <ErrorMessages messages={errors} />
      {created && <p role="status">Exemplar {created} adicionado.</p>}
      <div className="field-row">
        <div className="field">
          <label htmlFor="copy-code">Etiqueta (opcional)</label>
          <input id="copy-code" placeholder="Gerada automaticamente" value={code} onChange={(event) => setCode(event.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="copy-condition">Estado</label>
          <select
            id="copy-condition"
            value={condition}
            onChange={(event) => setCondition(event.target.value as CopyCondition)}
          >
            {Object.entries(COPY_CONDITION_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="actions">
          <button type="submit" disabled={pending}>
            {pending ? 'Adicionando…' : 'Adicionar exemplar'}
          </button>
        </div>
      </div>
    </form>
  );
}
