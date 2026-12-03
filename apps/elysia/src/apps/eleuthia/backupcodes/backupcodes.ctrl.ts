import { Elysia } from "elysia"
import { session } from "../../../core/plugins/session"
import { EleuthiaBackupCodesModel } from "./backupcodes.model"
import { EleuthiaBackupCodesServ } from "./backupcodes.serv"
import { getDomainConfig } from "../../../core/utils/domain"

export const eleuthiaBackupCodes = new Elysia({
  prefix: "/eleuthia/auth/twofactor/backupcodes",
})
  .use(session())

  // POST /eleuthia/auth/twofactor/backupcodes/generate
  .post(
    "/generate",
    {
      detail: {
        summary: "Generate initial backup codes",
        tags: ["Eleuthia Two-Factor Backup Codes"],
      },
      response: {
        200: EleuthiaBackupCodesModel.generateResponse,
        400: EleuthiaBackupCodesModel.badRequestError,
        401: EleuthiaBackupCodesModel.unauthorizedError,
        404: EleuthiaBackupCodesModel.notFoundError,
      },
    },
    async ({ session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaBackupCodesServ.generateCodes(user.id)
    }
  )

  // POST /eleuthia/auth/twofactor/backupcodes/regenerate
  .post(
    "/regenerate",
    {
      detail: {
        summary: "Regenerate backup codes",
        tags: ["Eleuthia Two-Factor Backup Codes"],
      },
      response: {
        200: EleuthiaBackupCodesModel.regenerateResponse,
        400: EleuthiaBackupCodesModel.badRequestError,
        401: EleuthiaBackupCodesModel.unauthorizedError,
        404: EleuthiaBackupCodesModel.notFoundError,
      },
    },
    async ({ session: userSession }) => {
      const user = userSession.requireUser()
      return await EleuthiaBackupCodesServ.regenerateCodes(user.id)
    }
  )

  // POST /eleuthia/auth/twofactor/backupcodes/verify
  .post(
    "/verify",
    {
      body: EleuthiaBackupCodesModel.verifyBody,
      detail: {
        summary: "Verify backup code",
        tags: ["Eleuthia Two-Factor Backup Codes"],
      },
      response: {
        200: EleuthiaBackupCodesModel.verifyResponse,
        400: EleuthiaBackupCodesModel.badRequestError,
        401: EleuthiaBackupCodesModel.unauthorizedError,
        404: EleuthiaBackupCodesModel.notFoundError,
        422: EleuthiaBackupCodesModel.validationError,
      },
    },
    async ({
      body,
      session: userSession,
      cookie: { session: sessionCookie },
    }) => {
      const res = await EleuthiaBackupCodesServ.verifyCode(
        userSession.user?.id,
        body
      )
      if (res.token && sessionCookie) {
        const { isSecure, cookieDomain } = getDomainConfig()
        sessionCookie.set({
          value: res.token,
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          secure: isSecure,
          maxAge: 365 * 24 * 60 * 60,
          ...(cookieDomain ? { domain: cookieDomain } : {}),
        })
      }
      return res
    }
  )

export default eleuthiaBackupCodes
