'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { apiRequest } from '@/lib/api-client';
import { maskPhone } from '@/lib/phone';
import type { Reader } from '@/lib/types';
import { useApiAction } from '@/lib/use-api-action';
import { ErrorMessages } from './error-messages';

/** Creates a reader, or edits the given one. */
export function ReaderForm({ reader }: { reader?: Reader }) {
  const router = useRouter();
  const { errors, pending, run } = useApiAction();
  const [name, setName] = useState(reader?.name ?? '');
  const [phone, setPhone] = useState(reader?.phone ?? '');
  const [birthDate, setBirthDate] = useState(reader?.birthDate ?? '');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = { name, phone, birthDate };
    const saved = await run(() =>
      reader
        ? apiRequest<Reader>(`/readers/${reader.id}`, { method: 'PATCH', body })
        : apiRequest<Reader>('/readers', { method: 'POST', body }),
    );
    if (saved) {
      router.push(`/leitores/${saved.id}`);
      router.refresh();
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <ErrorMessages messages={errors} />
      <div className="field">
        <label htmlFor="reader-name">Nome</label>
        <input id="reader-name" value={name} onChange={(event) => setName(event.target.value)} required />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="reader-phone">Telefone</label>
          <input
            id="reader-phone"
            inputMode="tel"
            placeholder="(00) 00000-0000"
            value={phone}
            onChange={(event) => setPhone(maskPhone(event.target.value))}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="reader-birth-date">Data de nascimento</label>
          <input
            id="reader-birth-date"
            type="date"
            value={birthDate}
            onChange={(event) => setBirthDate(event.target.value)}
            required
          />
        </div>
      </div>
      <div className="actions">
        <button type="submit" disabled={pending}>
          {pending ? 'Salvando…' : reader ? 'Salvar alterações' : 'Cadastrar leitor'}
        </button>
        <button type="button" className="secondary" onClick={() => router.back()}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
