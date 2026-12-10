import { useState, type FormEvent, type MouseEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { Input, type InputProps } from '../../../components/ui/Input';
import {
  oneYearAgo,
  toUtcDateString,
  validateCustomRange,
  type DateRange,
  type PresetDays,
} from '../dateRange';

export type PeriodOption = PresetDays | 'custom';

/** ¿El navegador sabe abrir el calendario por código? (en tests con jsdom da false) */
const CAN_SHOW_PICKER =
  typeof HTMLInputElement !== 'undefined' && 'showPicker' in HTMLInputElement.prototype;

/**
 * Campo de fecha que abre el calendario con un clic en cualquier parte.
 * El resaltado azul de día/mes/año lo pinta el navegador al enfocar el campo y no se puede
 * quitar con CSS. Por eso, si el navegador sabe abrir el calendario, el clic lo recibe el
 * contenedor (el input no recibe punteros) y el campo nunca se enfoca con el mouse.
 * Con teclado (Tab) el campo sigue funcionando y enfocándose como siempre.
 */
function DateField(props: InputProps) {
  if (!CAN_SHOW_PICKER) return <Input {...props} />;

  function openPicker(event: MouseEvent<HTMLDivElement>) {
    try {
      event.currentTarget.querySelector('input')?.showPicker();
    } catch {
      // Sin permiso para abrirlo (por ejemplo, campo deshabilitado): no pasa nada.
    }
  }

  return (
    <div
      onClick={openPicker}
      className="cursor-pointer [&_input]:pointer-events-none [&_label]:pointer-events-none"
    >
      <Input {...props} />
    </div>
  );
}

const PRESETS: { days: PresetDays; label: string }[] = [
  { days: 7, label: '7 días' },
  { days: 30, label: '30 días' },
  { days: 90, label: '90 días' },
];

interface PeriodSelectorProps {
  selected: PeriodOption;
  onSelectPreset: (days: PresetDays) => void;
  onApplyCustom: (range: DateRange) => void;
  /** Solo para tests: la fecha "de hoy". En la app es la fecha real. */
  now?: Date;
}

/**
 * Botones 7 / 30 / 90 días y Personalizado.
 * El rango personalizado se escribe en un borrador y recién se consulta al tocar "Aplicar",
 * así no se le pide al back un historial por cada fecha que el usuario va tocando.
 */
export function PeriodSelector({
  selected,
  onSelectPreset,
  onApplyCustom,
  now = new Date(),
}: PeriodSelectorProps) {
  const [customOpen, setCustomOpen] = useState(selected === 'custom');
  const [draft, setDraft] = useState<DateRange>({ startDate: '', endDate: '' });
  const [error, setError] = useState<string | null>(null);

  const showCustom = customOpen || selected === 'custom';

  function handleApply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = validateCustomRange(draft, now);
    setError(message);
    if (message === null) onApplyCustom(draft);
  }

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Período del gráfico" className="flex flex-wrap gap-2">
        {PRESETS.map(({ days, label }) => (
          <Button
            key={days}
            size="sm"
            variant={selected === days && !customOpen ? 'primary' : 'secondary'}
            aria-pressed={selected === days && !customOpen}
            onClick={() => {
              setCustomOpen(false);
              setError(null);
              onSelectPreset(days);
            }}
          >
            {label}
          </Button>
        ))}
        <Button
          size="sm"
          variant={showCustom ? 'primary' : 'secondary'}
          aria-pressed={showCustom}
          onClick={() => setCustomOpen(true)}
        >
          Personalizado
        </Button>
      </div>

      {showCustom && (
        <form
          onSubmit={handleApply}
          noValidate
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <DateField
            type="date"
            label="Desde"
            value={draft.startDate}
            min={oneYearAgo(now)}
            max={toUtcDateString(now)}
            onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
          />
          <DateField
            type="date"
            label="Hasta"
            value={draft.endDate}
            min={oneYearAgo(now)}
            max={toUtcDateString(now)}
            onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
          />
          <Button type="submit" size="md">
            Aplicar
          </Button>
        </form>
      )}

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
