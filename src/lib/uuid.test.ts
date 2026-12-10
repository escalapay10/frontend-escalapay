import { afterEach, describe, expect, it, vi } from 'vitest';
import { randomUUID } from './uuid';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Simula entrar por HTTP con la IP de la red: el navegador no expone crypto.randomUUID. */
function withoutRandomUUID() {
  const real = globalThis.crypto;
  vi.stubGlobal('crypto', { getRandomValues: real.getRandomValues.bind(real) });
}

describe('randomUUID', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('con HTTPS o localhost usa crypto.randomUUID del navegador', () => {
    const spy = vi
      .spyOn(crypto, 'randomUUID')
      .mockReturnValue('11111111-1111-4111-8111-111111111111');
    expect(randomUUID()).toBe('11111111-1111-4111-8111-111111111111');
    expect(spy).toHaveBeenCalledOnce();
  });

  it('sin crypto.randomUUID (HTTP por IP) igual genera un UUID v4 válido', () => {
    withoutRandomUUID();
    expect(randomUUID()).toMatch(UUID_V4);
  });

  it('sin crypto.randomUUID no repite valores', () => {
    withoutRandomUUID();
    const ids = new Set(Array.from({ length: 200 }, () => randomUUID()));
    expect(ids.size).toBe(200);
  });
});
