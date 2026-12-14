/**
 * Tipos compartidos — única fuente de verdad del contrato con el backend.
 *
 * ⚠️ BORRADOR inicial (FE-1): antes de codificar cada feature hay que
 * confirmar endpoints, payloads, errores y paginación con Matias y Yeiny
 * (contrato de API). Si algo cambia, se cambia acá primero.
 */

export type Currency = 'USD' | 'EUR' | 'ARS';

/**
 * Tipos de movimiento (confirmados por el backend, coinciden con su base de datos):
 * DEPOSIT = ingreso de dinero a la billetera.
 * BUY = compra; las conversiones entre monedas también se registran como BUY
 *       (en pantalla se muestran como "Conversión").
 * WITHDRAWAL = retiro de dinero (contrato de POST /api/withdrawals).
 */
export type TransactionType = 'DEPOSIT' | 'BUY' | 'WITHDRAWAL';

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

/* --- Cotizador: POST /api/quotes (contrato de Backend 2) --- */

/**
 * Solo existe el modo SEND: la usuaria indica cuánto ENTREGA y el backend calcula cuánto
 * recibe. El front no envía tasas, comisiones ni importes finales.
 */
export interface QuoteRequest {
  sourceCurrency: Currency;
  targetCurrency: Currency;
  /** Total a entregar, INCLUIDA la comisión. Punto decimal, máx. 2 decimales, sin separador de miles */
  amount: Money;
  mode: 'SEND';
}

export interface QuoteResponse {
  quoteId: string;
  mode: 'SEND';
  sourceCurrency: Currency;
  targetCurrency: Currency;
  /** Total que se descontaría del saldo de origen (incluye la comisión) */
  sourceAmount: Money;
  /** Porcentaje de comisión (1 = 1 %) */
  feePercentage: number;
  /** Comisión, en la moneda de origen */
  feeAmount: Money;
  /** sourceAmount menos la comisión */
  amountToConvert: Money;
  /** Unidades de destino por unidad de origen, antes de comisión (number: conserva la precisión del proveedor) */
  exchangeRate: number;
  /** Importe final que recibiría la usuaria */
  targetAmount: Money;
  /** "frankfurter" o "exchange-rate-api" (la fuente real, incluido el respaldo) */
  provider: string;
  createdAt: string;
  /** Vigencia de 60 s desde la creación (configurable en el backend) */
  expiresAt: string;
}

/* --- Compra de divisas: POST /api/transactions (contrato de Backend 1) --- */

/** Confirma una cotización vigente. El usuario sale del token: no se envía userId. */
export interface BuyRequest {
  quoteId: string;
  /** UUID generado por el front: UNO por cotización, y se CONSERVA al reintentar la confirmación */
  idempotencyKey: string;
}

/**
 * Body que se envía a POST /api/transactions. El endpoint es común a varios tipos de operación,
 * así que el backend exige `type: "BUY"` (lo detectamos en la prueba contra Railway: sin ese campo
 * responde 400 VALIDATION_ERROR). La pantalla no lo pasa: lo agrega la capa api.
 */
export interface BuyRequestBody extends BuyRequest {
  type: 'BUY';
}

/** Respuesta 201 (compra nueva) o 200 (misma clave y misma cotización: la compra original) */
export interface Buy {
  transactionId: string;
  type: 'BUY';
  sourceCurrency: Currency;
  /** Total descontado de la moneda de origen (incluye la comisión) */
  sourceAmount: Money;
  targetCurrency: Currency;
  /** Importe acreditado en la moneda de destino */
  targetAmount: Money;
  feeAmount: Money;
  /** En esta respuesta la tasa llega como string (en la cotización es number) */
  exchangeRate: string;
  status: TransactionStatus;
  createdAt: string;
}

/* --- Retiro: POST /api/withdrawals (contrato del backend) --- */

export interface WithdrawalRequest {
  currency: Currency;
  /** Punto decimal, máx. 2 decimales, sin separador de miles */
  amount: Money;
  /** UUID generado por el front; se CONSERVA al reintentar la misma solicitud */
  idempotencyKey: string;
}

export interface Withdrawal {
  transactionId: string;
  type: 'WITHDRAWAL';
  currency: Currency;
  amount: Money;
  /** Hoy siempre "0.00": el retiro no tiene comisión */
  feeAmount: Money;
  totalDebited: Money;
  status: TransactionStatus;
  createdAt: string;
}

/* --- Depósito: POST /api/deposits (contrato de Back, confirmado por Mariana) --- */

export interface DepositRequest {
  currency: Currency;
  /** Punto decimal, máx. 2 decimales y hasta 16 dígitos enteros, sin separador de miles */
  amount: Money;
  /** UUID generado por el front; se CONSERVA al reintentar la misma solicitud */
  idempotencyKey: string;
}

/**
 * Respuesta de POST /api/deposits tal como la manda el backend: la transacción viene anidada y
 * en snake_case. 201 (nuevo) trae `balance`; 200 (reintento con la misma clave) trae
 * `replayed: true` y NO trae `balance`.
 */
export interface DepositResponse {
  transaction: {
    id: string;
    type: 'DEPOSIT';
    status: TransactionStatus;
    target_currency: Currency;
    target_amount: Money;
    fee_amount: Money;
    created_at: string;
  };
  balance?: Money;
  replayed: boolean;
}

/** Depósito ya normalizado para la UI (camelCase, como el resto de las operaciones). */
export interface Deposit {
  transactionId: string;
  currency: Currency;
  amount: Money;
  status: TransactionStatus;
  createdAt: string;
  /** true si fue un reintento con la misma clave: el backend devolvió el depósito original */
  replayed: boolean;
}

/** Punto del historial de tasas (job horario, ya en el Sprint 1 según la planilla) */
export interface Rate {
  from: Currency;
  to: Currency;
  rate: number;
  provider: string;
  respondedAt: string;
}

/**
 * Un movimiento tal como lo devuelve GET /api/transactions (contrato confirmado por el backend).
 * Hoy el backend solo envía status COMPLETED, pero el front tolera los demás valores.
 * Los campos null dependen del tipo:
 * - DEPOSIT: sourceCurrency y sourceAmount llegan null.
 * - WITHDRAWAL: targetCurrency y targetAmount llegan null.
 * - exchangeRate y provider llegan null cuando no hubo cotización.
 * feeAmount siempre tiene valor (0 cuando no aplica).
 */
export interface Transaction {
  id: string;
  type: TransactionType;
  status: TransactionStatus;
  createdAt: string;
  sourceCurrency: Currency | null;
  sourceAmount: Money | null;
  targetCurrency: Currency | null;
  targetAmount: Money | null;
  feeAmount: Money;
  exchangeRate: number | null;
  provider: string | null;
}

/**
 * Filtros de GET /api/transactions (contrato confirmado por el backend). Todos opcionales.
 * - currency: busca en la moneda de origen O en la de destino.
 * - from / to: "YYYY-MM-DD" (UTC); `to` incluye el día completo.
 * - page: desde 1 (por defecto 1). limit: por defecto 20, máximo 100.
 */
export interface TransactionsQuery {
  type?: TransactionType;
  currency?: Currency;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

/**
 * Respuesta paginada (page/limit, confirmado por el backend). El backend NO envía
 * la cantidad de páginas: se calcula en el front con Math.ceil(total / limit).
 */
export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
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
