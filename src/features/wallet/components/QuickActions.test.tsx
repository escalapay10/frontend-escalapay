import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { QuickActions } from './QuickActions';

describe('QuickActions', () => {
  it('muestra Depositar, Comprar y Retirar (el orden de Operaciones) y cada una abre su pestaña', () => {
    render(
      <MemoryRouter>
        <QuickActions />
      </MemoryRouter>,
    );

    const nav = screen.getByRole('navigation', { name: 'Operaciones rápidas' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('aria-label'))).toEqual([
      'Depositar',
      'Comprar',
      'Retirar',
    ]);
    expect(screen.getByRole('link', { name: 'Depositar' })).toHaveAttribute(
      'href',
      '/operations?tab=depositar',
    );
    expect(screen.getByRole('link', { name: 'Comprar' })).toHaveAttribute(
      'href',
      '/operations?tab=comprar',
    );
    expect(screen.getByRole('link', { name: 'Retirar' })).toHaveAttribute(
      'href',
      '/operations?tab=retirar',
    );
  });

  it('ya no ofrece "Intercambiar" (no es una operación de la app)', () => {
    render(
      <MemoryRouter>
        <QuickActions />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('link', { name: 'Intercambiar' })).not.toBeInTheDocument();
  });
});
