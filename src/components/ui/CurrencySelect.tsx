import { useId } from 'react';
import type { Currency } from '../../types';
import { CurrencyFlag } from './CurrencyFlag';

const OPTIONS: { code: Currency; label: string }[] = [
  { code: 'USD', label: 'Dólar (USD)' },
  { code: 'EUR', label: 'Euro (EUR)' },
  { code: 'ARS', label: 'Peso argentino (ARS)' },
];

interface CurrencySelectProps {
  label: string;
  value: Currency;
  onChange: (value: Currency) => void;
}

/**
 * Selector de moneda con la bandera de la opción elegida.
 * Sigue siendo un <select> nativo (teclado, lectores de pantalla y celular funcionan solos):
 * la bandera es solo un dibujo puesto encima, a la izquierda, que no recibe clics.
 */
export function CurrencySelect({ label, value, onChange }: CurrencySelectProps) {
  const id = useId();

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        <CurrencyFlag
          currency={value}
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-6 -translate-y-1/2"
        />
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value as Currency)}
          // Mismo alto (h-12), borde (border-field) y letra (text-base, 16 px) que Select. Con menos de
          // 16 px, Safari en iPhone hace zoom solo al tocar el campo.
          className="h-12 w-full rounded-lg border border-field bg-card pl-12 pr-3 text-base text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          {OPTIONS.map(({ code, label: optionLabel }) => (
            <option key={code} value={code}>
              {optionLabel}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
