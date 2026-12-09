/**
 * Ejemplos FIJOS para la animación del Home. Son ilustrativos (no vienen de la API, porque
 * los endpoints de tasas requieren sesión) y por eso se rotulan como "Ejemplo".
 * Los importes están escritos como texto ya calculados con la regla del contrato
 * (comisión 1 % redondeada, luego importe × tasa): el front nunca hace cuentas con dinero.
 */
export const SHOWCASE_EXAMPLES = [
  { pay: '100,00 USD', get: '91,08 EUR', rate: '1 USD = 0,92 EUR', fee: '1,00 USD' },
  { pay: '50,00 EUR', get: '53,81 USD', rate: '1 EUR = 1,087 USD', fee: '0,50 EUR' },
  { pay: '200,00 USD', get: '198.000,00 ARS', rate: '1 USD = 1.000 ARS', fee: '2,00 USD' },
] as const;

/** Cada cuántos milisegundos cambia el ejemplo */
export const ROTATION_MS = 4000;
