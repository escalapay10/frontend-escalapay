import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { HomeHeader } from './HomeHeader';

function renderHeader() {
  return render(
    <MemoryRouter>
      <HomeHeader />
    </MemoryRouter>,
  );
}

describe('HomeHeader (menú del celular)', () => {
  it('arranca cerrado y al abrirlo muestra las secciones, Ingresar y Crear cuenta', async () => {
    const user = userEvent.setup();
    renderHeader();
    const button = screen.getByRole('button', { name: 'Abrir menú' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('navigation', { name: 'Menú' })).not.toBeInTheDocument();

    await user.click(button);

    const menu = screen.getByRole('navigation', { name: 'Menú' });
    expect(screen.getByRole('button', { name: 'Cerrar menú' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(menu).toHaveTextContent('Cómo funciona');
    expect(menu).toHaveTextContent('Nosotros');
    expect(menu.querySelector('a[href="/register"]')).not.toBeNull();
    expect(menu.querySelector('a[href="/login"]')).not.toBeNull();
  });

  it('se cierra al elegir una sección', async () => {
    const user = userEvent.setup();
    renderHeader();
    await user.click(screen.getByRole('button', { name: 'Abrir menú' }));
    const menu = screen.getByRole('navigation', { name: 'Menú' });
    await user.click(menu.querySelector('a[href="#nosotros"]') as HTMLElement);
    expect(screen.queryByRole('navigation', { name: 'Menú' })).not.toBeInTheDocument();
  });

  it('se cierra con Escape', async () => {
    const user = userEvent.setup();
    renderHeader();
    await user.click(screen.getByRole('button', { name: 'Abrir menú' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('navigation', { name: 'Menú' })).not.toBeInTheDocument();
  });
});
