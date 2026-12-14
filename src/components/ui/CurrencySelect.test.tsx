import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CurrencySelect } from './CurrencySelect';

describe('CurrencySelect', () => {
  it('muestra la moneda elegida y su bandera', () => {
    const { container } = render(<CurrencySelect label="Desde" value="EUR" onChange={vi.fn()} />);

    expect(screen.getByLabelText('Desde')).toHaveValue('EUR');
    expect(container.querySelector('svg[data-currency="EUR"]')).not.toBeNull();
  });

  it('la bandera es decorativa: no la leen los lectores de pantalla', () => {
    const { container } = render(<CurrencySelect label="Desde" value="USD" onChange={vi.fn()} />);

    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('avisa con el código de la moneda elegida', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<CurrencySelect label="Desde" value="USD" onChange={onChange} />);

    await user.selectOptions(screen.getByLabelText('Desde'), 'ARS');

    expect(onChange).toHaveBeenCalledWith('ARS');
  });

  it('ofrece las tres monedas', () => {
    render(<CurrencySelect label="Hacia" value="USD" onChange={vi.fn()} />);

    const options = screen.getAllByRole('option').map((option) => option.getAttribute('value'));
    expect(options).toEqual(['USD', 'EUR', 'ARS']);
  });
});
