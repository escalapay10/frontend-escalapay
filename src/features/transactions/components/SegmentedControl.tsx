import { useId } from 'react';

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  /** Título visible arriba de los botones; también es el nombre accesible del grupo. */
  label: string;
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
}

/**
 * Fila de botones donde se elige UNA opción (como un select, pero con todas las opciones
 * a la vista: más rápido de usar con el pulgar). Es un componente "controlado": no guarda
 * nada, la opción elegida la decide quien lo usa (`value`).
 *
 * Cada botón dice si está elegido con `aria-pressed`; así un lector de pantalla lo anuncia
 * y no dependemos solo del color. `type="button"` evita que un clic envíe el formulario.
 */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const labelId = useId();

  return (
    <div>
      <span id={labelId} className="mb-1 block text-sm font-medium text-ink">
        {label}
      </span>
      <div
        role="group"
        aria-labelledby={labelId}
        className="flex w-full gap-1 rounded-lg border border-field bg-card p-1"
      >
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.value)}
              className={`h-10 flex-1 whitespace-nowrap rounded-md px-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${
                selected
                  ? 'bg-brand-100 font-semibold text-brand-700'
                  : 'text-ink hover:bg-surface'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
