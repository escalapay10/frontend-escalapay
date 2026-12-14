import { buildBalanceConfirmationEmail } from './balanceConfirmation.template.js';
import { buildPurchaseConfirmationEmail } from './purchaseConfirmation.template.js';
import type { EmailMessage, OperationConfirmationData } from './transactionEmail.schema.js';

/** Elige la plantilla según el tipo: compra tiene la suya; depósito y retiro comparten una. */
export function buildConfirmationEmail(data: OperationConfirmationData): EmailMessage {
  return data.type === 'BUY'
    ? buildPurchaseConfirmationEmail(data)
    : buildBalanceConfirmationEmail(data);
}
