/**
 * Tipos compartidos — única fuente de verdad del contrato con el backend.
 *
 * ⚠️ BORRADOR inicial (FE-1): antes de codificar cada feature hay que
 * confirmar endpoints, payloads, errores y paginación con Matias y Yeiny
 * (contrato de API). Si algo cambia, se cambia acá primero.
 */

export type Currency = 'USD' | 'EUR' | 'ARS';

/** BUY = compra, SELL = venta, EXCHANGE = intercambio entre balances */
export type OperationType = 'BUY' | 'SELL' | 'EXCHANGE';

/** DEPOSIT = saldo inicial ficticio que registra el backend al registrarse */
export type TransactionType = OperationType | 'DEPOSIT';

export type TransactionStatus = 'PENDING' | 'COMPLETED' | 'FAILED';

export interface User {
  id: string;
  email: string;
  name: string;
  /** Opcional: el front no lo usa en el Sprint 1 y el backend aún no confirmó si lo envía */
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

/** Body de POST /auth/login (BORRADOR del contrato: confirmar con el backend) */
export interface LoginRequest {
  email: string;
  password: string;
}

/** Body de POST /auth/register (BORRADOR del contrato: confirmar con el backend) */
export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

/**
 * MONTOS: viajan como string en la API (acuerdo con el backend) para no perder
 * precisión con los NUMERIC de PostgreSQL. En el front NO se hacen cuentas con
 * Number sobre dinero: solo se convierte para mostrar (ver formatMoney).
 */
export type Money = string;

/**
 * Un saldo tal como lo devuelve GET /api/wallet/balances (contrato confirmado por el backend).
 * Ojo: `symbol` NO sirve para mostrar dinero (USD y ARS comparten "$"); usar formatMoney.
 */
export interface Balance {
  code: Currency;
  name: string;
  symbol: string;
  amount: Money;
}

/** Respuesta de GET /api/wallet/balances: el usuario se identifica por el token, no se envía walletId */
export interface WalletBalancesResponse {
  walletId: string;
  balances: Balance[];
}

export interface Quote {
  from: Currency;
  to: Currency;
  /** PENDIENTE: confirmar con el backend si las tasas también viajan como string */
  rate: number;
  /** Frankfurter / ExchangeRate-API */
  provider: string;
  respondedAt: string;
  expiresAt: string;
}

/** Punto del historial de tasas (job horario, ya en el Sprint 1 según la planilla) */
export interface Rate {
  from: Currency;
  to: Currency;
  rate: number;
  provider: string;
  respondedAt: string;
}


export interface Transaction {
  id: string;
  type: TransactionType;
  status: TransactionStatus;
  fromCurrency: Currency;
  fromAmount: Money;
  toCurrency: Currency;
  toAmount: Money;
  rate: number | null;
  provider: string | null;
  createdAt: string;
}

/**
 * Paginación: PENDIENTE de definir con el backend (page/limit vs cursor).
 * Cambiar este tipo impacta en FE-5 (Pagination.tsx).
 */
export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** Formato de error esperado del backend (confirmar en el contrato de API) */
export interface ApiError {
  message: string;
  code?: string;
}

/**
 * Códigos de error de autenticación que el front sabe interpretar.
 * Los 4 primeros los envía el backend (BORRADOR del contrato); NETWORK_ERROR y
 * UNKNOWN los genera el front cuando no hay respuesta o llega algo inesperado.
 */
export type AuthErrorCode =
  | 'VALIDATION_ERROR'
  | 'INVALID_CREDENTIALS'
  | 'EMAIL_ALREADY_EXISTS'
  | 'INVALID_TOKEN'
  | 'NETWORK_ERROR'
  | 'UNKNOWN';

/* --- Chatbot (FE-7) --- */

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}
