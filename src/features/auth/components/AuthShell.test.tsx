import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthShell } from './AuthShell';

function renderShell() {
  return render(
    <MemoryRouter>
      <AuthShell title="Iniciar sesión" subtitle="Ingresá tus datos" footer={<span>pie</span>}>
        <p>formulario</p>
      </AuthShell>
    </MemoryRouter>,
  );
}

describe('AuthShell', () => {
  it('muestra un único h1 con el título y el contenido del formulario', () => {
    renderShell();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Iniciar sesión' })).toBeInTheDocument();
    expect(screen.getByText('formulario')).toBeInTheDocument();
  });

  it('permite volver al Home desde el logo y desde "Volver al inicio"', () => {
    renderShell();
    const toHome = screen.getAllByRole('link').filter((link) => link.getAttribute('href') === '/');
    expect(toHome.length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByRole('link', { name: /volver al inicio/i }).length).toBeGreaterThan(0);
  });
});
