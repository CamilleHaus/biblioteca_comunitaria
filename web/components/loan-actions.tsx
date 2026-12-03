'use client';

import { useRouter } from 'next/navigation';
import { apiRequest } from '@/lib/api-client';
import { loanActionState } from '@/lib/loan-rules';
import type { Loan, LoanStatus } from '@/lib/types';
import { useApiAction } from '@/lib/use-api-action';
import { ErrorMessages } from './error-messages';

/** "Devolver" and "Renovar" buttons, shown according to the loan situation. */
export function LoanActions({ loan }: { loan: { id: string; status: LoanStatus; renewals: number } }) {
  const router = useRouter();
  const { errors, pending, run } = useApiAction();
  const state = loanActionState(loan);

  async function act(action: 'return' | 'renew') {
    const updated = await run(() => apiRequest<Loan>(`/loans/${loan.id}/${action}`, { method: 'PATCH' }));
    if (updated) router.refresh();
  }

  if (!state.canReturn && !state.canRenew) return null;
  return (
    <div className="loan-actions">
      {state.canReturn && (
        <button type="button" className="small" disabled={pending} onClick={() => act('return')}>
          Devolver
        </button>
      )}
      {state.canRenew && (
        <button type="button" className="small secondary" disabled={pending} onClick={() => act('renew')}>
          Renovar
        </button>
      )}
      {state.renewHint && <span className="hint">{state.renewHint}</span>}
      <ErrorMessages messages={errors} />
    </div>
  );
}
