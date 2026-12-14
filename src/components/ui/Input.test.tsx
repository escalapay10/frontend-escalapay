import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Input } from './Input';

describe('Input · ayuda', () => {
  it('la ayuda va en un <div>, así puede traer bloques (por ejemplo una lista) sin HTML inválido', () => {
    render(
      <Input
        label="Contraseña"
        hint={
          <ul>
            <li>Al menos 8 caracteres</li>
          </ul>
        }
      />,
    );
    const list = screen.getByRole('list');
    expect(list.closest('p')).toBeNull();
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute(
      'aria-describedby',
      list.parentElement?.id,
    );
  });

  it('sin liveHint, la ayuda no es una región que se anuncia', () => {
    render(<Input label="Monto" hint="Mínimo: 5" />);
    expect(screen.getByText('Mínimo: 5')).not.toHaveAttribute('aria-live');
    expect(screen.getByText('Mínimo: 5')).not.toHaveAttribute('aria-atomic');
  });

  it('con liveHint, la región aria-live existe aunque todavía no haya ayuda (para anunciar lo que aparezca)', () => {
    const { container, rerender } = render(<Input id="clave" label="Clave" liveHint />);
    const region = container.querySelector('#clave-hint');
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toHaveAttribute('aria-atomic', 'true');
    expect(region).toBeEmptyDOMElement();
    // Vacía no describe al campo
    expect(screen.getByLabelText('Clave')).not.toHaveAttribute('aria-describedby');

    rerender(<Input id="clave" label="Clave" liveHint hint="Las contraseñas coinciden" />);
    expect(container.querySelector('#clave-hint')).toBe(region); // el mismo elemento, no uno nuevo
    expect(region).toHaveTextContent('Las contraseñas coinciden');
    expect(screen.getByLabelText('Clave')).toHaveAttribute('aria-describedby', 'clave-hint');
  });

  it('con error, la ayuda se oculta y el campo queda descripto por el error', () => {
    render(
      <Input id="email" label="Email" liveHint hint="Ayuda" error="Ingresá un email válido." />,
    );
    expect(screen.queryByText('Ayuda')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-describedby', 'email-error');
  });
});
