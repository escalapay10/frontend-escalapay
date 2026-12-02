import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { QuickActions } from './QuickActions';

describe('QuickActions', () => {
  it('muestra Comprar e Intercambiar como links a /operations (sin Vender)', () => {
    render(
      <MemoryRouter>
        <QuickActions />
      </MemoryRouter>,
    );

    for (const label of ['Intercambiar', 'Comprar']) {
      expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', '/operations');
    }
    expect(screen.queryByRole('link', { name: 'Vender' })).not.toBeInTheDocument();
  });
});
