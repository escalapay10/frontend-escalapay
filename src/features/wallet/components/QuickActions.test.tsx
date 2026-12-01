import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { QuickActions } from './QuickActions';

describe('QuickActions', () => {
  it('muestra Intercambiar, Comprar y Vender como links a /operations', () => {
    render(
      <MemoryRouter>
        <QuickActions />
      </MemoryRouter>,
    );

    for (const label of ['Intercambiar', 'Comprar', 'Vender']) {
      expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', '/operations');
    }
  });
});
