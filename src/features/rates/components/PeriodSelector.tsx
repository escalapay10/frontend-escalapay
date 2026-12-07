import { useState, type FormEvent, type MouseEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import {
  oneYearAgo,
  toUtcDateString,
  validateCustomRange,
  type DateRange,
  type PresetDays,
} from '../dateRange';

export type PeriodOption = PresetDays | 'custom';

/**
 * Clases del campo de fecha: sin el resaltado azul que pone el navegador al seleccionar
 * día, mes o año (pseudo-elementos ::-webkit-datetime-edit-*, Chrome/Edge/Opera).
 */
const DATE_INPUT_CLASSES =
  'cursor-pointer [&::-webkit-datetime-edit-day-field:focus]:bg-transparent [&::-webkit-datetime-edit-day-field:focus]:text-ink [&::-webkit-datetime-edit-month-field:focus]:bg-transparent [&::-webkit-datetime-edit-month-field:focus]:text-ink [&::-webkit-datetime-edit-year-field:focus]:bg-transparent [&::-webkit-datetime-edit-year-field:focus]:text-ink';

/** Al hacer clic en cualquier parte del campo, abre el calendario del navegador. */
function openDatePicker(event: MouseEvent<HTMLInputElement>) {
  try {
    event.currentTarget.showPicker();
  } catch {
    // Navegadores sin showPicker (o sin permiso): queda el comportamiento normal del campo.
  }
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
          <Input
            type="date"
            label="Desde"
            className={DATE_INPUT_CLASSES}
            onClick={openDatePicker}
            value={draft.startDate}
            min={oneYearAgo(now)}
            max={toUtcDateString(now)}
            onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
          />
          <Input
            type="date"
            label="Hasta"
            className={DATE_INPUT_CLASSES}
            onClick={openDatePicker}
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
