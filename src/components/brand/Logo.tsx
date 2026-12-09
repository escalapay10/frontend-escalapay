export type LogoTone = 'brand' | 'light';

interface LogoProps {
  /** brand: ícono violeta y texto violeta (fondos claros) · light: ícono blanco y texto blanco (fondos violeta) */
  tone?: LogoTone;
  /** Muestra el nombre "Escala Pay" al lado del ícono */
  withText?: boolean;
  className?: string;
}

const TONES: Record<LogoTone, { square: string; steps: string; dot: string; text: string }> = {
  brand: { square: '#5b21b6', steps: '#ffffff', dot: '#c4b5fd', text: 'text-brand-700' },
  light: { square: '#ffffff', steps: '#5b21b6', dot: '#7c3aed', text: 'text-white' },
};

/**
 * Logo de Escala Pay: escalones que suben (la "escala" de un viaje y el avanzar paso a paso).
 * El SVG va inline (no como <img>) para poder cambiar sus colores según el fondo.
 * Es decorativo: el nombre accesible lo da el texto, o el aria-label si se muestra solo el ícono.
 */
export function Logo({ tone = 'brand', withText = true, className = '' }: LogoProps) {
  const colors = TONES[tone];
  return (
    <span
      className={`inline-flex items-center gap-2 font-semibold ${colors.text} ${className}`}
      {...(withText ? {} : { role: 'img', 'aria-label': 'Escala Pay' })}
    >
      <svg viewBox="0 0 40 40" className="h-8 w-8 shrink-0" aria-hidden="true" focusable="false">
        <rect width="40" height="40" rx="10" fill={colors.square} />
        <path d="M9 30h7v-6h6v-6h6v-6h4v18H9z" fill={colors.steps} />
        <circle cx="31" cy="9" r="2.4" fill={colors.dot} />
      </svg>
      {withText && <span className="whitespace-nowrap">Escala Pay</span>}
    </span>
  );
}
