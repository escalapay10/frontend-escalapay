import { useState } from 'react';
import { Input } from './Input';
import type { InputProps } from './Input';

/**
 * Campo de contraseña con botón "Mostrar / Ocultar".
 * Por qué: en el celular es fácil equivocarse al tipear, y ver lo escrito evita errores
 * de "las contraseñas no coinciden". aria-pressed le dice al lector de pantalla si está visible.
 */
export function PasswordInput(props: Omit<InputProps, 'type' | 'endAdornment'>) {
  const [visible, setVisible] = useState(false);

  return (
    <Input
      {...props}
      type={visible ? 'text' : 'password'}
      endAdornment={
        <button
          type="button"
          aria-pressed={visible}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          onClick={() => setVisible((current) => !current)}
          className="min-h-11 rounded-md px-3 text-sm font-semibold text-brand-600 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          {visible ? 'Ocultar' : 'Mostrar'}
        </button>
      }
    />
  );
}
