import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RateLineChart } from './RateLineChart';

const points = [
  { date: '2026-12-01', rate: 0.91694 },
  { date: '2026-12-03', rate: 0.92423 },
  { date: '2026-12-07', rate: 0.92307 },
];

describe('RateLineChart', () => {
  it('dibuja la línea y el área con todos los puntos', () => {
    const { container } = render(<RateLineChart points={points} from="USD" to="EUR" />);
    const line = screen.getByTestId('rate-line').getAttribute('d') ?? '';
    expect(line.match(/[ML]/g)).toHaveLength(3);
    expect(screen.getByTestId('rate-area')).toBeInTheDocument();
    expect(container.querySelectorAll('title')).toHaveLength(3);
  });

  it('describe el período para lectores de pantalla', () => {
    render(<RateLineChart points={points} from="USD" to="EUR" />);
    expect(screen.getByRole('img')).toHaveAccessibleName(
      'Evolución de 1 USD en EUR del 1 dic al 7 dic',
    );
  });

  it('con un solo punto no dibuja línea (no hay con qué unirlo)', () => {
    render(<RateLineChart points={[points[0]]} from="USD" to="EUR" />);
    expect(screen.queryByTestId('rate-line')).not.toBeInTheDocument();
    expect(screen.queryByTestId('rate-area')).not.toBeInTheDocument();
  });
});
