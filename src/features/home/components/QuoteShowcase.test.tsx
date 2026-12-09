import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QuoteShowcase } from './QuoteShowcase';
import { ROTATION_MS, SHOWCASE_EXAMPLES } from './showcaseExamples';

function mockReducedMotion(reduce: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: reduce && query.includes('reduce'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

describe('QuoteShowcase', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('se rotula como ejemplo y rota entre los ejemplos fijos', () => {
    mockReducedMotion(false);
    render(<QuoteShowcase />);
    expect(screen.getByText('Ejemplo')).toBeInTheDocument();
    expect(screen.getByText(SHOWCASE_EXAMPLES[0].get)).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(ROTATION_MS));
    expect(screen.getByText(SHOWCASE_EXAMPLES[1].get)).toBeInTheDocument();
  });

  it('la cuenta regresiva baja de a un segundo', () => {
    mockReducedMotion(false);
    render(<QuoteShowcase />);
    expect(screen.getByText('1:00')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText('0:59')).toBeInTheDocument();
  });

  it('si el sistema pide menos movimiento, queda quieta', () => {
    mockReducedMotion(true);
    render(<QuoteShowcase />);
    act(() => vi.advanceTimersByTime(ROTATION_MS * 2));
    expect(screen.getByText(SHOWCASE_EXAMPLES[0].get)).toBeInTheDocument();
    expect(screen.getByText('1:00')).toBeInTheDocument();
  });
});
