'use client';

import { useState } from 'react';
import { errorMessagesOf } from './api-client';

/** Runs an API call from a client component, tracking the pending state and the error messages. */
export function useApiAction() {
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, setPending] = useState(false);

  async function run<T>(action: () => Promise<T>): Promise<T | undefined> {
    setPending(true);
    setErrors([]);
    try {
      return await action();
    } catch (error) {
      setErrors(errorMessagesOf(error));
      return undefined;
    } finally {
      setPending(false);
    }
  }

  return { errors, pending, run, clearErrors: () => setErrors([]) };
}
