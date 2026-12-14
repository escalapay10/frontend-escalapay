import { SendEmailCommand, SESv2Client } from '@aws-sdk/client-sesv2';
import { handleTransactionEmail } from '../server/email/handleTransactionEmail.js';

/**
 * Vercel Function: POST /api/transaction-email
 * La llama el back (Railway) después de cada operación confirmada y manda el email de
 * confirmación con AWS SES. Contrato: claude/contrato-email-vercel-function.md.
 *
 * Variables (Vercel, Production y Preview, sensibles, SIN prefijo VITE_):
 * EMAIL_FUNCTION_SECRET, SES_FROM_EMAIL, AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY.
 * El cliente de SES lee la región y las credenciales de AWS_* solo (documentación de Vercel).
 */
const ses = new SESv2Client({});

export default {
  fetch(request: Request): Promise<Response> {
    return handleTransactionEmail(request, {
      secret: process.env.EMAIL_FUNCTION_SECRET,
      from: process.env.SES_FROM_EMAIL,
      async send(email, from) {
        // Charset UTF-8: sin esto SES usa ASCII de 7 bits y los acentos se rompen
        const result = await ses.send(
          new SendEmailCommand({
            FromEmailAddress: from,
            Destination: { ToAddresses: [email.to] },
            Content: {
              Simple: {
                Subject: { Data: email.subject, Charset: 'UTF-8' },
                Body: {
                  Text: { Data: email.text, Charset: 'UTF-8' },
                  Html: { Data: email.html, Charset: 'UTF-8' },
                },
              },
            },
          }),
        );
        return result.MessageId;
      },
    });
  },
};
