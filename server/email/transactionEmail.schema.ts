import { z } from 'zod';

/**
 * Body que el backend (Railway) le manda a la Vercel Function después de cada operación
 * confirmada. Es el MISMO esquema que ya usaba el back para sus emails (email.schema.ts de
 * Mati): la función valida exactamente lo que el back manda, sin inventar otro contrato.
 *
 * El back es la fuente de verdad: esta validación no recalcula nada, solo comprueba la forma
 * de los datos antes de armar el email y mandarlo con SES.
 */

const commonFields = {
  // trim antes de validar: un espacio al final no debería invalidar un email correcto
  to: z.string().trim().pipe(z.email()),
  userName: z.string().trim().min(1),
  transactionId: z.string().trim().min(1),
  // El back la manda con .toISOString() (termina en Z); offset: true acepta también -03:00
  completedAt: z.iso.datetime({ offset: true }),
};

const currencySchema = z.enum(['USD', 'EUR', 'ARS']);

/** Montos como string con exactamente 2 decimales, nunca como number (0.1 + 0.2 en JS). */
const amountSchema = z
  .string()
  .regex(/^\d+\.\d{2}$/, 'El importe debe enviarse como texto con dos decimales');

const purchaseSchema = z.object({
  ...commonFields,
  type: z.literal('BUY'),
  quoteId: z.uuid(),
  sourceCurrency: currencySchema,
  targetCurrency: currencySchema,
  sourceAmount: amountSchema,
  feePercentage: z.number().min(0).lt(100),
  feeAmount: amountSchema,
  amountToConvert: amountSchema,
  exchangeRate: z.number().positive(),
  targetAmount: amountSchema,
  provider: z.enum(['frankfurter', 'exchange-rate-api']),
});

/** Depósito y retiro comparten forma (y plantilla): solo cambia el texto según `type`. */
const balanceSchema = z.object({
  ...commonFields,
  type: z.enum(['DEPOSIT', 'WITHDRAWAL']),
  currency: currencySchema,
  amount: amountSchema,
});

/** `type` decide qué forma tiene el resto del body. */
export const operationConfirmationSchema = z.discriminatedUnion('type', [
  purchaseSchema,
  balanceSchema,
]);

/** Tipos sacados del esquema con z.infer: si cambia el esquema, cambian solos. */
export type OperationConfirmationData = z.infer<typeof operationConfirmationSchema>;
export type PurchaseConfirmationData = z.infer<typeof purchaseSchema>;
export type BalanceConfirmationData = z.infer<typeof balanceSchema>;

/** Email ya armado, listo para SES. */
export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export type ParseResult =
  { ok: true; data: OperationConfirmationData } | { ok: false; errors: Record<string, string[]> };

/**
 * Valida un body desconocido. Nunca lanza: devuelve los datos tipados (ya con trim) o los
 * errores por campo, listos para responder 400 VALIDATION_ERROR.
 */
export function parseOperationConfirmation(body: unknown): ParseResult {
  const result = operationConfirmationSchema.safeParse(body);
  if (result.success) return { ok: true, data: result.data };

  const { formErrors, fieldErrors } = z.flattenError(result.error);
  const errors: Record<string, string[]> = {};
  for (const [field, messages] of Object.entries(fieldErrors)) {
    if (Array.isArray(messages) && messages.length > 0) errors[field] = messages;
  }
  if (formErrors.length > 0) errors._ = formErrors;
  return { ok: false, errors };
}
