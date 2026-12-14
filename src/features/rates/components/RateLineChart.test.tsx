import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RateLineChart } from './RateLineChart';

const points = [
  { date: '2026-12-01', rate: 0.91694 },
  { date: '2026-12-03', rate: 0.92423 },
  { date: '2026-12-07', rate: 0.92307 },
];

/**
 * jsdom no calcula tamaños: le decimos que el gráfico mide 600 px de ancho y empieza en x = 0.
 * Con eso, un clientX de 240 cae sobre el punto del 3 dic (x ≈ 237 en el lienzo de 600).
 */
function renderChart(chartPoints = points) {
  render(<RateLineChart points={chartPoints} from="USD" to="EUR" />);
  const chart = screen.getByRole('slider');
  chart.getBoundingClientRect = () => ({
    left: 0,
    top: 0,
    right: 600,
    bottom: 240,
    width: 600,
    height: 240,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
  return chart;
}

describe('RateLineChart', () => {
  it('dibuja la línea y el área con todos los puntos', () => {
    renderChart();
    const line = screen.getByTestId('rate-line').getAttribute('d') ?? '';
    expect(line.match(/[ML]/g)).toHaveLength(3);
    expect(screen.getByTestId('rate-area')).toBeInTheDocument();
  });

  it('describe el período para lectores de pantalla', () => {
    renderChart();
    expect(screen.getByRole('slider')).toHaveAccessibleName(
      /^Evolución de 1 USD en EUR del 1 dic al 7 dic\./,
    );
  });

  it('sin tocar nada, la caja muestra el último dato y cuánto cambió', () => {
    renderChart();
    const readout = screen.getByTestId('rate-readout');
    expect(readout).toHaveTextContent('Último dato · 7 dic');
    expect(readout).toHaveTextContent('1 USD = 0,9231 EUR');
    expect(readout).toHaveTextContent('-0,13 % vs. 3 dic');
    expect(screen.queryByTestId('rate-marker')).not.toBeInTheDocument();
  });

  it('con el mouse elige el punto más cercano, lo marca y actualiza la caja', () => {
    const chart = renderChart();
    fireEvent.pointerMove(chart, { clientX: 240, pointerType: 'mouse' });

    const readout = screen.getByTestId('rate-readout');
    expect(readout).toHaveTextContent('Día seleccionado · 3 dic');
    expect(readout).toHaveTextContent('1 USD = 0,9242 EUR');
    expect(readout).toHaveTextContent('+0,80 % vs. 1 dic');
    expect(screen.getByTestId('rate-marker')).toBeInTheDocument();
    expect(chart).toHaveAttribute('aria-valuenow', '1');
  });

  it('al sacar el mouse del gráfico vuelve al último dato', () => {
    const chart = renderChart();
    fireEvent.pointerMove(chart, { clientX: 240, pointerType: 'mouse' });
    fireEvent.pointerLeave(chart, { pointerType: 'mouse' });

    expect(screen.getByTestId('rate-readout')).toHaveTextContent('Último dato · 7 dic');
    expect(screen.queryByTestId('rate-marker')).not.toBeInTheDocument();
  });

  it('con el dedo, el dato tocado queda a la vista aunque se levante el dedo', () => {
    const chart = renderChart();
    fireEvent.pointerDown(chart, { clientX: 70, pointerType: 'touch' });
    fireEvent.pointerLeave(chart, { pointerType: 'touch' });

    const readout = screen.getByTestId('rate-readout');
    expect(readout).toHaveTextContent('1 dic');
    expect(readout).toHaveTextContent('Primer dato del período');
    expect(screen.getByTestId('rate-marker')).toBeInTheDocument();
  });

  it('con el teclado, las flechas recorren los puntos sin salirse de los extremos', () => {
    const chart = renderChart();
    const readout = screen.getByTestId('rate-readout');

    fireEvent.keyDown(chart, { key: 'ArrowLeft' });
    expect(readout).toHaveTextContent('3 dic');
    fireEvent.keyDown(chart, { key: 'ArrowLeft' });
    fireEvent.keyDown(chart, { key: 'ArrowLeft' });
    expect(readout).toHaveTextContent('1 dic');
    expect(chart).toHaveAttribute('aria-valuenow', '0');

    fireEvent.keyDown(chart, { key: 'End' });
    expect(readout).toHaveTextContent('7 dic');
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect(chart).toHaveAttribute('aria-valuenow', '2');
    fireEvent.keyDown(chart, { key: 'Home' });
    expect(readout).toHaveTextContent('1 dic');
  });

  it('el valor leído por lectores de pantalla incluye fecha, tasa y cambio', () => {
    const chart = renderChart();
    fireEvent.keyDown(chart, { key: 'ArrowLeft' });
    expect(chart).toHaveAttribute('aria-valuetext', '3 dic: 1 USD = 0,9242 EUR. +0,80 % vs. 1 dic');
  });

  it('con un solo punto no dibuja línea y las flechas no rompen nada', () => {
    const chart = renderChart([points[0]]);
    expect(screen.queryByTestId('rate-line')).not.toBeInTheDocument();
    expect(screen.queryByTestId('rate-area')).not.toBeInTheDocument();

    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect(screen.getByTestId('rate-readout')).toHaveTextContent('Primer dato del período');
  });
});
