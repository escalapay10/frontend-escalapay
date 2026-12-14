import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Logo } from './Logo';

describe('Logo', () => {
  it('con texto, muestra "Escala Pay" y el ícono queda oculto para lectores de pantalla', () => {
    const { container } = render(<Logo />);
    expect(screen.getByText('Escala Pay')).toBeInTheDocument();
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('solo el ícono igual tiene nombre accesible', () => {
    render(<Logo withText={false} />);
    expect(screen.getByRole('img', { name: 'Escala Pay' })).toBeInTheDocument();
    expect(screen.queryByText('Escala Pay')).not.toBeInTheDocument();
  });

  it('la versión light usa texto blanco para fondos violeta', () => {
    render(<Logo tone="light" />);
    expect(screen.getByText('Escala Pay').parentElement).toHaveClass('text-white');
  });
});
