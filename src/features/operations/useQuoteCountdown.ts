import { useEffect, useState } from 'react';
import type { QuoteResponse } from '../../types';
import { QUOTE_TTL_SECONDS } from './quoteLimits';

/**
 * Segundos que le quedan a una cotización.
 *
 * Por qué no se compara expiresAt con el reloj del celular: si ese reloj está adelantado o
 * atrasado, la cotización aparecería vencida antes de tiempo (o seguiría "vigente" ya vencida).
 * En cambio se toma la DURACIÓN que dio el backend (expiresAt − createdAt) y se cuenta desde el
 * momento en que llegó la respuesta (receivedAt, medido con el reloj local).
 * Igual, quien decide de verdad si venció es el backend (QUOTE_EXPIRED).
 */
export function quoteTtlMs(quote: Pick<QuoteResponse, 'createdAt' | 'expiresAt'>): number {
  const ttl = new Date(quote.expiresAt).getTime() - new Date(quote.createdAt).getTime();
  return Number.isFinite(ttl) && ttl > 0 ? ttl : QUOTE_TTL_SECONDS * 1000;
}

export function useQuoteCountdown(
  quote: Pick<QuoteResponse, 'createdAt' | 'expiresAt'> | null,
  receivedAt: number | null,
): { secondsLeft: number; totalSeconds: number; isExpired: boolean } {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!quote || receivedAt === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [quote, receivedAt]);

  if (!quote || receivedAt === null) return { secondsLeft: 0, totalSeconds: 0, isExpired: false };

  const ttlMs = quoteTtlMs(quote);
  // min: hasta el primer tic, `now` puede ser anterior a receivedAt (no mostrar más que la vigencia)
  const leftMs = Math.min(ttlMs, Math.max(0, receivedAt + ttlMs - now));
  return {
    secondsLeft: Math.ceil(leftMs / 1000),
    totalSeconds: Math.round(ttlMs / 1000),
    isExpired: leftMs === 0,
  };
}
