import { EMAIL_EXPIRY_MINUTES } from "../../constants"
import { emailServ } from "./email.impl"
export { EmailServiceImpl, emailServ } from "./email.impl"

/**
 * Static compatibility facade preserving existing callers (`EmailService.send*`).
 */
export abstract class EmailService {
  static async sendMfaCodeEmail(
    email: string,
    code: string,
    expiryMinutes: number = EMAIL_EXPIRY_MINUTES.MFA
  ): Promise<void> {
    return await emailServ.sendMfaCodeEmail(email, code, expiryMinutes)
  }

  static async sendMfaVerificationEmail(
    email: string,
    code: string,
    expiryMinutes: number = EMAIL_EXPIRY_MINUTES.MFA
  ): Promise<void> {
    return await emailServ.sendMfaCodeEmail(email, code, expiryMinutes)
  }

  static async sendPasswordResetEmail(
    email: string,
    resetUrl: string,
    expiryMinutes: number = EMAIL_EXPIRY_MINUTES.PASSWORD_RESET
  ): Promise<void> {
    return await emailServ.sendPasswordResetEmail(
      email,
      resetUrl,
      expiryMinutes
    )
  }

  static async sendRawEmail(params: {
    to: string
    subject: string
    html: string
    text: string
  }): Promise<void> {
    return await emailServ.sendRawEmail(params)
  }
}
