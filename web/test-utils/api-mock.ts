import { vi } from 'vitest';

export interface MockedCall {
  url: string;
  method: string;
  body: unknown;
}

/** Replaces global fetch with queued JSON responses and records every call. */
export function mockApi(...responses: Array<{ status: number; body?: unknown } | Error>) {
  const calls: MockedCall[] = [];
  const queue = [...responses];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({
      url: String(input),
      method: init?.method ?? 'GET',
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
    });
    const next = queue.shift();
    if (!next) throw new Error(`Unexpected request to ${String(input)}`);
    if (next instanceof Error) throw next;
    return new Response(next.body === undefined ? null : JSON.stringify(next.body), {
      status: next.status,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', fetchMock);
  return { calls, fetchMock };
}

export function badRequest(...messages: string[]) {
  return { status: 400, body: { statusCode: 400, error: 'Bad Request', message: messages } };
}

export function conflict(message: string) {
  return { status: 409, body: { statusCode: 409, error: 'Conflict', message } };
}
