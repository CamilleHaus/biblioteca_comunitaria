import { describe, expect, it } from 'vitest';
import { badRequest, conflict, mockApi } from '@/test-utils/api-mock';
import {
  ApiError,
  NETWORK_ERROR_MESSAGE,
  UNKNOWN_ERROR_MESSAGE,
  apiRequest,
  errorMessagesOf,
  messagesFromBody,
} from './api-client';

describe('messagesFromBody', () => {
  it('reads a list or a single message', () => {
    expect(messagesFromBody({ message: ['a', 'b'] })).toEqual(['a', 'b']);
    expect(messagesFromBody({ message: 'único' })).toEqual(['único']);
  });

  it('falls back to a generic message', () => {
    expect(messagesFromBody(null)).toEqual([UNKNOWN_ERROR_MESSAGE]);
    expect(messagesFromBody({ message: '' })).toEqual([UNKNOWN_ERROR_MESSAGE]);
    expect(messagesFromBody('texto')).toEqual([UNKNOWN_ERROR_MESSAGE]);
  });
});

describe('apiRequest', () => {
  it('sends JSON and returns the parsed body', async () => {
    const { calls } = mockApi({ status: 201, body: { id: 'book-1' } });
    await expect(apiRequest('/books', { method: 'POST', body: { title: 'X' } })).resolves.toEqual({ id: 'book-1' });
    expect(calls).toEqual([{ url: 'http://localhost:3001/books', method: 'POST', body: { title: 'X' } }]);
  });

  it('throws ApiError with all 400 messages', async () => {
    mockApi(badRequest('Erro 1.', 'Erro 2.'));
    await expect(apiRequest('/books')).rejects.toEqual(new ApiError(400, ['Erro 1.', 'Erro 2.']));
  });

  it('throws ApiError with the 409 message', async () => {
    mockApi(conflict('Conflito.'));
    const error = await apiRequest('/loans').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, messages: ['Conflito.'] });
  });

  it('handles empty and non-JSON error bodies', async () => {
    mockApi({ status: 500 });
    await expect(apiRequest('/books')).rejects.toMatchObject({ status: 500, messages: [UNKNOWN_ERROR_MESSAGE] });
  });

  it('reports network failures in Portuguese', async () => {
    mockApi(new TypeError('fetch failed'));
    await expect(apiRequest('/books')).rejects.toMatchObject({ status: 0, messages: [NETWORK_ERROR_MESSAGE] });
  });

  it('turns any error into displayable messages', () => {
    expect(errorMessagesOf(new ApiError(400, ['x']))).toEqual(['x']);
    expect(errorMessagesOf(new Error('boom'))).toEqual([UNKNOWN_ERROR_MESSAGE]);
  });
});
