import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PeriodSelector } from './PeriodSelector';

const NOW = new Date('2026-12-07T15:00:00Z');

function setup(selected: 7 | 30 | 90 | 'custom' = 7) {
  const onSelectPreset = vi.fn();
  const onApplyCustom = vi.fn();
  render(
    <PeriodSelector
      selected={selected}
      onSelectPreset={onSelectPreset}
      onApplyCustom={onApplyCustom}
      now={NOW}
    />,
  );
  return { onSelectPreset, onApplyCustom, user: userEvent.setup() };
}

describe('PeriodSelector', () => {
  it('marca el período elegido y avisa al tocar otro', async () => {
    const { onSelectPreset, user } = setup(7);
    expect(screen.getByRole('button', { name: '7 días' })).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: '30 días' }));
    expect(onSelectPreset).toHaveBeenCalledWith(30);
  });

  it('Personalizado muestra las fechas, con límite de un año atrás y hoy', async () => {
    const { user } = setup();
    expect(screen.queryByLabelText('Desde')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Personalizado' }));
    expect(screen.getByLabelText('Desde')).toHaveAttribute('min', '2025-12-07');
    expect(screen.getByLabelText('Hasta')).toHaveAttribute('max', '2026-12-07');
  });

  it('no consulta un rango inválido y muestra el motivo', async () => {
    const { onApplyCustom, user } = setup();
    await user.click(screen.getByRole('button', { name: 'Personalizado' }));
    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-12-05' } });
    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2026-12-01' } });
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(screen.getByRole('alert')).toHaveTextContent('La fecha inicial no puede ser posterior');
    expect(onApplyCustom).not.toHaveBeenCalled();
  });

  it('aplica un rango válido', async () => {
    const { onApplyCustom, user } = setup();
    await user.click(screen.getByRole('button', { name: 'Personalizado' }));
    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-11-01' } });
    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2026-12-07' } });
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(onApplyCustom).toHaveBeenCalledWith({ startDate: '2026-11-01', endDate: '2026-12-07' });
  });
});
