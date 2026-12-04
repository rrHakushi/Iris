import { HTTP_STATUS } from "../../../constants"
import { t } from "elysia"
import type { UnwrapSchema } from "elysia"

export const EleuthiaOAuthLoginModel = {
  providerParam: t.Object({
    provider: t.String({ minLength: 1, maxLength: 64 }),
  }),

  providersResponse: t.Object({
    success: t.Boolean(),
    providers: t.Array(
      t.Object({
        id: t.String(),
        name: t.String(),
        icon: t.Optional(t.String()),
      })
    ),
  }),

  accountsResponse: t.Object({
    success: t.Boolean(),
    accounts: t.Array(
      t.Object({
        provider: t.String(),
        name: t.String(),
        icon: t.Optional(t.String()),
        linked: t.Boolean(),
        providerAccountId: t.Nullable(t.String()),
        email: t.Nullable(t.String()),
        displayName: t.Nullable(t.String()),
        avatarUrl: t.Nullable(t.String()),
        linkedAt: t.Nullable(t.String()),
      })
    ),
  }),

  unlinkResponse: t.Object({
    success: t.Boolean(),
    message: t.String(),
  }),

  startQuery: t.Object({
    mode: t.Optional(t.Union([t.Literal("login"), t.Literal("link")])),
    callbackUrl: t.Optional(t.String()),
  }),

  callbackQuery: t.Object({
    code: t.Optional(t.String()),
    state: t.Optional(t.String()),
    error: t.Optional(t.String()),
    error_description: t.Optional(t.String()),
  }),

  badRequestError: t.Object({
    type: t.String(),
    title: t.String(),
    status: t.Literal(HTTP_STATUS.BAD_REQUEST),
    detail: t.String(),
    code: t.String(),
    instance: t.Optional(t.String()),
  }),

  unauthorizedError: t.Object({
    type: t.String(),
    title: t.String(),
    status: t.Literal(HTTP_STATUS.UNAUTHORIZED),
    detail: t.String(),
    code: t.String(),
    instance: t.Optional(t.String()),
  }),

  notFoundError: t.Object({
    type: t.String(),
    title: t.String(),
    status: t.Literal(HTTP_STATUS.NOT_FOUND),
    detail: t.String(),
    code: t.String(),
    instance: t.Optional(t.String()),
  }),
} as const

export type EleuthiaOAuthLoginModel = {
  [k in keyof typeof EleuthiaOAuthLoginModel]: UnwrapSchema<(typeof EleuthiaOAuthLoginModel)[k]>
}
