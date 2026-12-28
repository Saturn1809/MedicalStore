import { Resend } from "resend";
import { env } from "../config/env";
import { logger } from "../utils/logger";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailSender {
  send(message: EmailMessage): Promise<void>;
}

/**
 * Builds the Resend-backed email sender (or a safe no-op sender in tests/dev without an API key).
 */
export function createEmailSender(
  apiKey: string | undefined = env.RESEND_API_KEY,
  from: string = env.EMAIL_FROM,
  nodeEnv: string = env.NODE_ENV
): EmailSender {
  if (nodeEnv === "test" || !apiKey) {
    return {
      async send(message: EmailMessage): Promise<void> {
        logger.info(
          { to: message.to, subject: message.subject },
          "Email suppressed in test/local mode (no Resend API call)"
        );
      },
    };
  }

  const resend = new Resend(apiKey);
  return {
    async send(message: EmailMessage): Promise<void> {
      const result = await resend.emails.send({
        from,
        to: message.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
      });

      if (result.error) {
        throw new Error(`Resend email delivery failed: ${result.error.message}`);
      }
    },
  };
}
