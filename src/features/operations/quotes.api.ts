import { apiClient, getToken } from '../../lib/apiClient';
import { env } from '../../lib/env';
import type { QuoteRequest, QuoteResponse } from '../../types';
import { mockCreateQuote } from './mocks/quotes.mock';
import { toQuoteError } from './operationError';

/**
 * POST /api/quotes (contrato de Backend 2). Calcula y guarda una cotización con 60 s de
 * vigencia. NO mueve saldos: por eso ante una falla alcanza con volver a cotizar.
 * El front no envía tasas, comisiones ni importes finales: solo cuánto entrega (modo SEND).
 */
export async function createQuote(
  request: QuoteRequest,
  signal?: AbortSignal,
): Promise<QuoteResponse> {
  if (env.useMocks) return mockCreateQuote(getToken(), request);
  try {
    const { data } = await apiClient.post<QuoteResponse>('/quotes', request, { signal });
    return data;
  } catch (error) {
    throw toQuoteError(error);
  }
}
