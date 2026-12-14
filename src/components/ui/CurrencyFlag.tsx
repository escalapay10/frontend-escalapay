import type { ReactNode } from 'react';
import type { Currency } from '../../types';

// Banderas de las monedas (USD → EE.UU., EUR → Unión Europea, ARS → Argentina).
// Son SVG propios y simplificados (sin librería): a este tamaño se reconocen igual.
// Se usan SVG y no emojis porque Windows no dibuja los emojis de bandera (muestra "US").
// Todas comparten el mismo tamaño de dibujo (36 x 24) para que se vean parejas.

const WIDTH = 36;
const HEIGHT = 24;

// EE.UU.: 7 franjas (4 rojas) y un rectángulo azul con puntos blancos en vez de estrellas.
const STRIPE = HEIGHT / 7;
const US_DOTS = [2.8, 6.9, 11].flatMap((y) => [2.5, 6.5, 10.5, 14.5].map((x) => ({ x, y })));

// Unión Europea: 12 puntos amarillos en círculo sobre fondo azul.
const EU_DOTS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i * 30 * Math.PI) / 180;
  return { x: 18 + 7 * Math.sin(angle), y: 12 - 7 * Math.cos(angle) };
});

const FLAGS: Record<Currency, ReactNode> = {
  USD: (
    <>
      <rect width={WIDTH} height={HEIGHT} fill="#fff" />
      {[0, 2, 4, 6].map((i) => (
        <rect key={i} y={i * STRIPE} width={WIDTH} height={STRIPE} fill="#b22234" />
      ))}
      <rect width="16" height={4 * STRIPE} fill="#3c3b6e" />
      {US_DOTS.map(({ x, y }) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="0.8" fill="#fff" />
      ))}
    </>
  ),
  EUR: (
    <>
      <rect width={WIDTH} height={HEIGHT} fill="#039" />
      {EU_DOTS.map(({ x, y }, i) => (
        <circle key={i} cx={x} cy={y} r="1.2" fill="#fc0" />
      ))}
    </>
  ),
  ARS: (
    <>
      <rect width={WIDTH} height={HEIGHT} fill="#74acdf" />
      <rect y="8" width={WIDTH} height="8" fill="#fff" />
      <circle cx="18" cy="12" r="2.6" fill="#f6b40e" />
    </>
  ),
};

interface CurrencyFlagProps {
  currency: Currency;
  className?: string;
}

/** Bandera decorativa: el nombre de la moneda siempre va escrito al lado, por eso se oculta a lectores de pantalla. */
export function CurrencyFlag({ currency, className = 'h-4 w-6' }: CurrencyFlagProps) {
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      aria-hidden="true"
      focusable="false"
      data-currency={currency}
      className={`shrink-0 rounded-[3px] ring-1 ring-black/10 ${className}`}
    >
      {FLAGS[currency]}
    </svg>
  );
}
