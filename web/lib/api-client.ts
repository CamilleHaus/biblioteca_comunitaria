import { browserApiUrl } from './config';

export const NETWORK_ERROR_MESSAGE = 'Não foi possível conectar à API. Verifique se ela está rodando.';
export const UNKNOWN_ERROR_MESSAGE = 'Ocorreu um erro inesperado. Tente novamente.';

/** An API failure with the messages to show to the person (one or many). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly messages: string[],
  ) {
    super(messages.join(' '));
    this.name = 'ApiError';
  }
}

/** Extracts the message list from an API error body: { message: string | string[] }. */
export function messagesFromBody(body: unknown): string[] {
  if (body && typeof body === 'object' && 'message' in body) {
    const message = (body as { message: unknown }).message;
    if (Array.isArray(message)) return message.filter((item): item is string => typeof item === 'string');
    if (typeof message === 'string' && message) return [message];
  }
  return [UNKNOWN_ERROR_MESSAGE];
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Calls the API from the browser and throws ApiError with readable messages on failure. */
export async function apiRequest<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${browserApiUrl()}${path}`, {
      method: init.method ?? 'GET',
      headers: init.body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiError(0, [NETWORK_ERROR_MESSAGE]);
  }
  const body = await readBody(response);
  if (!response.ok) throw new ApiError(response.status, messagesFromBody(body));
  return body as T;
}

export function errorMessagesOf(error: unknown): string[] {
  return error instanceof ApiError ? error.messages : [UNKNOWN_ERROR_MESSAGE];
}
