import { useId } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  /** Mensaje de error (borde rojo + aria-invalid, verificado por tests) */
  error?: string;
  /** Ayuda debajo del campo (texto o, por ejemplo, una lista de requisitos con ✓). Se oculta si hay error. */
  hint?: ReactNode;
  /** Elemento dentro del campo, a la derecha (por ejemplo, el botón "Mostrar" de una contraseña) */
  endAdornment?: ReactNode;
}

export function Input({
  label,
  error,
  hint,
  endAdornment,
  className = '',
  id,
  ...props
}: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`h-12 w-full rounded-lg border bg-card px-3 text-base text-ink transition-colors placeholder:text-muted focus-visible:border-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 disabled:opacity-60 ${
            error ? 'border-danger' : 'border-field'
          } ${endAdornment ? 'pr-24' : ''} ${className}`}
          {...props}
        />
        {endAdornment && (
          <div className="absolute inset-y-0 right-1 flex items-center">{endAdornment}</div>
        )}
      </div>
      {error && (
        <p id={`${inputId}-error`} className="text-sm text-danger">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={`${inputId}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
