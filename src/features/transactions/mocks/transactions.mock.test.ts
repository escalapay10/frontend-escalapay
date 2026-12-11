import { describe, expect, it } from 'vitest';
import type { TransactionType } from '../../../types';
import { mockGetTransactions } from './transactions.mock';

const TOKEN = 'mock-token';

/** Pide sin esperar la latencia simulada (el tercer parámetro del mock). */
function ask(query: Parameters<typeof mockGetTransactions>[1] = {}, token: string | null = TOKEN) {
  return mockGetTransactions(token, query, 0);
}

describe('mockGetTransactions', () => {
  it('sin token responde UNAUTHORIZED', async () => {
    await expect(ask({}, null)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('sin filtros devuelve la primera página con el límite por defecto (20) y el total', async () => {
    const response = await ask();
    expect(response.page).toBe(1);
    expect(response.limit).toBe(20);
    expect(response.total).toBe(25);
    expect(response.items).toHaveLength(20);
  });

  it('pagina de a limit: 25 movimientos de a 10 son 10, 10 y 5', async () => {
    const first = await ask({ page: 1, limit: 10 });
    const second = await ask({ page: 2, limit: 10 });
    const third = await ask({ page: 3, limit: 10 });
    expect([first.items.length, second.items.length, third.items.length]).toEqual([10, 10, 5]);
    // páginas distintas no se repiten movimientos
    const ids = [...first.items, ...second.items, ...third.items].map((item) => item.id);
    expect(new Set(ids).size).toBe(25);
  });

  it('ordena del más nuevo al más viejo', async () => {
    const { items } = await ask({ limit: 100 });
    const dates = items.map((item) => item.createdAt);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it('una página más allá de la última devuelve la lista vacía pero con el total', async () => {
    const response = await ask({ page: 9, limit: 10 });
    expect(response.items).toEqual([]);
    expect(response.total).toBe(25);
  });

  describe('filtros', () => {
    it('filtra por tipo y el total cuenta solo lo filtrado', async () => {
      const response = await ask({ type: 'WITHDRAWAL', limit: 100 });
      expect(response.items.length).toBeGreaterThan(0);
      expect(response.items.every((item) => item.type === 'WITHDRAWAL')).toBe(true);
      expect(response.total).toBe(response.items.length);
      expect(response.total).toBeLessThan(25);
    });

    it('el total cuenta todo lo filtrado aunque la página muestre menos', async () => {
      const all = await ask({ type: 'BUY', limit: 100 });
      const onePerPage = await ask({ type: 'BUY', limit: 1 });
      expect(onePerPage.items).toHaveLength(1);
      expect(onePerPage.total).toBe(all.total);
    });

    it('la moneda busca en origen O en destino', async () => {
      const { items } = await ask({ currency: 'ARS', limit: 100 });
      expect(items.length).toBeGreaterThan(0);
      expect(
        items.every((item) => item.sourceCurrency === 'ARS' || item.targetCurrency === 'ARS'),
      ).toBe(true);
      // un depósito en ARS (origen null, destino ARS) tiene que aparecer
      expect(items.some((item) => item.type === 'DEPOSIT' && item.sourceCurrency === null)).toBe(
        true,
      );
      // un retiro en USD no tiene ARS ni de origen ni de destino: no aparece
      expect(items.some((item) => item.type === 'WITHDRAWAL')).toBe(false);
    });

    it('"hasta" incluye el día completo', async () => {
      // el movimiento más nuevo es del 2026-12-08 a las 15:00 UTC
      const response = await ask({ from: '2026-12-08', to: '2026-12-08' });
      expect(response.total).toBe(1);
      expect(response.items[0].createdAt.startsWith('2026-12-08')).toBe(true);
    });

    it('un rango sin movimientos devuelve lista vacía y total 0 (no es un error)', async () => {
      const response = await ask({ from: '2030-01-01', to: '2030-01-31' });
      expect(response.items).toEqual([]);
      expect(response.total).toBe(0);
    });
  });

  describe('forma de los datos según el tipo (contrato del backend)', () => {
    it('depósito: origen null y comisión con valor', async () => {
      const { items } = await ask({ type: 'DEPOSIT', limit: 100 });
      expect(items.length).toBeGreaterThan(0);
      for (const item of items) {
        expect(item.sourceCurrency).toBeNull();
        expect(item.sourceAmount).toBeNull();
        expect(item.targetAmount).not.toBeNull();
        expect(item.feeAmount).toBe('0.00');
      }
    });

    it('retiro: destino null', async () => {
      const { items } = await ask({ type: 'WITHDRAWAL', limit: 100 });
      expect(items.length).toBeGreaterThan(0);
      for (const item of items) {
        expect(item.targetCurrency).toBeNull();
        expect(item.targetAmount).toBeNull();
        expect(item.sourceAmount).not.toBeNull();
      }
    });
  });

  describe('validaciones (VALIDATION_ERROR como el backend real)', () => {
    it('"desde" posterior a "hasta"', async () => {
      await expect(ask({ from: '2026-12-10', to: '2026-12-01' })).rejects.toMatchObject({
        code: 'VALIDATION_ERROR',
      });
    });

    it('fecha con formato incorrecto', async () => {
      await expect(ask({ from: '10/12/2026' })).rejects.toMatchObject({
        code: 'VALIDATION_ERROR',
      });
    });

    it('límite mayor a 100, página menor a 1 o límite en cero', async () => {
      await expect(ask({ limit: 101 })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
      await expect(ask({ page: 0 })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
      await expect(ask({ limit: 0 })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    });

    it('un tipo que no existe (por ejemplo EXCHANGE)', async () => {
      const exchange = 'EXCHANGE' as unknown as TransactionType;
      await expect(ask({ type: exchange })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    });
  });
});
