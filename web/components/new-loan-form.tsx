'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { apiRequest } from '@/lib/api-client';
import { COPY_CONDITION_LABELS } from '@/lib/format';
import { formatDay } from '@/lib/library-time';
import { readerBlockReason } from '@/lib/loan-rules';
import type { CopyView, Loan, Reader } from '@/lib/types';
import { useApiAction } from '@/lib/use-api-action';
import { ErrorMessages } from './error-messages';

interface NewLoanFormProps {
  readers: Reader[];
  copies: CopyView[];
  initialReaderId?: string;
  initialCopyId?: string;
}

export function readerOptionLabel(reader: Reader): string {
  const reason = readerBlockReason(reader);
  return reason ? `${reader.name} (${reason})` : `${reader.name} · ${reader.openLoans}/3 em aberto`;
}

export function copyOptionLabel(copy: CopyView): string {
  const worn = copy.condition === 'worn' ? ` [${COPY_CONDITION_LABELS.worn.toLowerCase()}]` : '';
  return `${copy.code} · ${copy.bookTitle} (${copy.bookAuthor})${worn}`;
}

/** Lends an available copy to a reader. Readers who cannot borrow stay listed so the API explains why. */
export function NewLoanForm({ readers, copies, initialReaderId, initialCopyId }: NewLoanFormProps) {
  const router = useRouter();
  const { errors, pending, run } = useApiAction();
  const [readerId, setReaderId] = useState(readers.some((r) => r.id === initialReaderId) ? initialReaderId! : '');
  const [copyId, setCopyId] = useState(copies.some((c) => c.id === initialCopyId) ? initialCopyId! : '');
  const [created, setCreated] = useState<Loan | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreated(null);
    const loan = await run(() => apiRequest<Loan>('/loans', { method: 'POST', body: { copyId, readerId } }));
    if (loan) {
      setCreated(loan);
      setCopyId('');
      router.refresh();
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <ErrorMessages messages={errors} />
      {created && (
        <p role="status">
          Empréstimo registrado: {created.bookTitle} ({created.copyCode}) para {created.readerName}, devolver até{' '}
          {formatDay(created.dueDate)}.
        </p>
      )}
      <div className="field">
        <label htmlFor="loan-reader">Leitor</label>
        <select id="loan-reader" value={readerId} onChange={(event) => setReaderId(event.target.value)}>
          <option value="">Selecione o leitor…</option>
          {readers.map((reader) => (
            <option key={reader.id} value={reader.id}>
              {readerOptionLabel(reader)}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="loan-copy">Exemplar disponível</label>
        <select id="loan-copy" value={copyId} onChange={(event) => setCopyId(event.target.value)}>
          <option value="">Selecione o exemplar…</option>
          {copies.map((copy) => (
            <option key={copy.id} value={copy.id}>
              {copyOptionLabel(copy)}
            </option>
          ))}
        </select>
        {copies.length === 0 && <small>Nenhum exemplar disponível no momento.</small>}
      </div>
      <p className="hint">O prazo é de 14 dias a partir de hoje (horário de Brasília).</p>
      <div className="actions">
        <button type="submit" disabled={pending}>
          {pending ? 'Registrando…' : 'Registrar empréstimo'}
        </button>
      </div>
    </form>
  );
}
