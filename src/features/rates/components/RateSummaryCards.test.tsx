import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RateSummaryCards } from './RateSummaryCards';

const summary = {
  initialRate: 0.91694,
  finalRate: 0.92307,
  minRate: 0.91694,
  maxRate: 0.92423,
  variationPercentage: 0.67,
};

describe('RateSummaryCards', () => {
  it('muestra los cinco indicadores tal como vienen del back', () => {
    render(<RateSummaryCards summary={summary} from="USD" to="EUR" />);
    expect(screen.getByText('Tasa inicial')).toBeInTheDocument();
    expect(screen.getByText('Máxima').nextElementSibling).toHaveTextContent('0,9242');
    expect(screen.getByText('+0,67 %')).toHaveClass('text-success');
  });

  it('una baja se muestra en rojo', () => {
    render(
      <RateSummaryCards summary={{ ...summary, variationPercentage: -1.09 }} from="USD" to="EUR" />,
    );
    expect(screen.getByText('-1,09 %')).toHaveClass('text-danger');
  });
});
