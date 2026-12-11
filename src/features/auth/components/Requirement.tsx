import type { ReactNode } from 'react';

interface RequirementProps {
  /** ¿Ya se cumple? Cambia el círculo vacío por un ✓ verde */
  met: boolean;
  children: ReactNode;
}

/**
 * Una ayuda positiva debajo de un campo: "○ Al menos 8 caracteres" → "✓ Al menos 8 caracteres".
 * Guía antes del error en lugar de retar después. El lector de pantalla escucha
 * "Requisito:" o "Cumplido:" delante del texto (el ícono es solo visual).
 */
export function Requirement({ met, children }: RequirementProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 ${met ? 'font-semibold text-success' : 'text-muted'}`}
    >
      {met ? (
        <span
          aria-hidden="true"
          className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-success text-[11px] leading-none text-white"
        >
          ✓
        </span>
      ) : (
        <span
          aria-hidden="true"
          className="inline-block h-4 w-4 shrink-0 rounded-full border-[1.5px] border-field"
        />
      )}
      <span className="sr-only">{met ? 'Cumplido: ' : 'Requisito: '}</span>
      {children}
    </span>
  );
}
