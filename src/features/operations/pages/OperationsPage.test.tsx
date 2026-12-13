import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useBalances } from '../../wallet/useBalances';
import { tabFromParam } from '../operationTabs';
import OperationsPage from './OperationsPage';

vi.mock('../../wallet/useBalances');

function CurrentUrl() {
  const location = useLocation();
  return <p data-testid="url">{location.pathname + location.search}</p>;
}

function renderAt(url: string) {
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route
          path="/operations"
          element={
            <>
              <OperationsPage />
              <CurrentUrl />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('OperationsPage · pestañas con dirección propia', () => {
  beforeEach(() => {
    vi.mocked(useBalances).mockReturnValue({ state: { status: 'loading' }, reload: vi.fn() });
  });

  it('sin ?tab abre la primera pestaña (Depositar)', () => {
    renderAt('/operations');
    expect(screen.getByRole('link', { name: 'Depositar' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('region', { name: 'Depositar dinero' })).toBeInTheDocument();
  });

  it('?tab=comprar abre la compra', () => {
    renderAt('/operations?tab=comprar');
    expect(screen.getByRole('link', { name: 'Comprar' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('region', { name: 'Comprar divisas' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Depositar dinero' })).not.toBeInTheDocument();
  });

  it('?tab=retirar abre directo el retiro (así el dashboard puede llevar a cada operación)', () => {
    renderAt('/operations?tab=retirar');
    expect(screen.getByRole('link', { name: 'Retirar' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('region', { name: 'Retirar dinero' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Comprar divisas' })).not.toBeInTheDocument();
  });

  it('una pestaña que no existe abre la primera, sin errores', () => {
    renderAt('/operations?tab=cualquiercosa');
    expect(screen.getByRole('region', { name: 'Depositar dinero' })).toBeInTheDocument();
  });

  it('tocar una pestaña cambia la dirección y el contenido', async () => {
    const user = userEvent.setup();
    renderAt('/operations');
    await user.click(screen.getByRole('link', { name: 'Retirar' }));

    expect(screen.getByTestId('url')).toHaveTextContent('/operations?tab=retirar');
    expect(screen.getByRole('region', { name: 'Retirar dinero' })).toBeInTheDocument();
  });

  it('las pestañas siguen el orden acordado', () => {
    renderAt('/operations');
    const names = screen
      .getByRole('navigation', { name: 'Tipo de operación' })
      .querySelectorAll('a');
    expect(Array.from(names, (a) => a.textContent)).toEqual(['Depositar', 'Comprar', 'Retirar']);
  });
});

describe('tabFromParam', () => {
  it.each([
    [null, 'depositar'],
    ['depositar', 'depositar'],
    ['comprar', 'comprar'],
    ['retirar', 'retirar'],
    ['RETIRAR', 'depositar'],
  ])('%s → %s', (value, expected) => {
    expect(tabFromParam(value)).toBe(expected);
  });
});
