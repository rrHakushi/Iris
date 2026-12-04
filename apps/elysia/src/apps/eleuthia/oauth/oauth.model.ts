import { HTTP_STATUS } from "../../../constants"
import { t } from "elysia"
import type { UnwrapSchema } from "elysia"

export const EleuthiaOAuthModel = {
  // --- Discovery Metadata ---
  openidConfigResponse: t.Object({
    issuer: t.String(),
    authorization_endpoint: t.String(),
    token_endpoint: t.String(),
    userinfo_endpoint: t.String(),
    revocation_endpoint: t.String(),
    introspection_endpoint: t.String(),
    registration_endpoint: t.String(),
    jwks_uri: t.String(),
    scopes_supported: t.Array(t.String()),
    response_types_supported: t.Array(t.String()),
    grant_types_supported: t.Array(t.String()),
    token_endpoint_auth_methods_supported: t.Array(t.String()),
    code_challenge_methods_supported: t.Array(t.String()),
    id_token_signing_alg_values_supported: t.Array(t.String()),
    subject_types_supported: t.Array(t.String()),
    claims_supported: t.Array(t.String()),
  }),

  oauthServerConfigResponse: t.Object({
    issuer: t.String(),
    authorization_endpoint: t.String(),
    token_endpoint: t.String(),
    revocation_endpoint: t.String(),
    introspection_endpoint: t.String(),
    registration_endpoint: t.String(),
    jwks_uri: t.String(),
    scopes_supported: t.Array(t.String()),
    response_types_supported: t.Array(t.String()),
    grant_types_supported: t.Array(t.String()),
    code_challenge_methods_supported: t.Array(t.String()),
  }),

  jwksResponse: t.Object({
    keys: t.Array(
      t.Object({
        kty: t.String(),
        use: t.String(),
        alg: t.String(),
        kid: t.String(),
        n: t.String(),
        e: t.String(),
      })
    ),
  }),

  // --- /eleuthia/oauth/authorize ---
  authorizeQuery: t.Object({
    client_id: t.String({
      description: "Public Client ID of the OAuth application",
    }),
    redirect_uri: t.String({ description: "Registered redirect callback URI" }),
    response_type: t.Optional(t.String({ default: "code" })),
    scope: t.Optional(t.String()),
    state: t.Optional(t.String()),
    nonce: t.Optional(t.String()),
    code_challenge: t.Optional(t.String()),
    code_challenge_method: t.Optional(t.String()),
  }),

  authorizeGetResponse: t.Object({
    success: t.Boolean(),
    client: t.Object({
      id: t.String(),
      clientId: t.String(),
      name: t.String(),
      description: t.Nullable(t.String()),
      logoUrl: t.Nullable(t.String()),
      websiteUrl: t.Nullable(t.String()),
      isPublic: t.Boolean(),
      isTrusted: t.Boolean(),
    }),
    redirectUri: t.String(),
    state: t.Nullable(t.String()),
    currentUser: t.Nullable(
      t.Object({
        id: t.String(),
        username: t.String(),
        email: t.Nullable(t.String()),
      })
    ),
  }),

  authorizeBody: t.Object({
    client_id: t.String(),
    redirect_uri: t.String(),
    scope: t.Optional(t.String()),
    state: t.Optional(t.String()),
    nonce: t.Optional(t.String()),
    code_challenge: t.Optional(t.String()),
    code_challenge_method: t.Optional(t.String()),
  }),

  authorizePostResponse: t.Object({
    success: t.Boolean(),
    code: t.String({ description: "Single-use authorization code" }),
    redirectUrl: t.String({
      description: "Redirect URL with attached code and state",
    }),
    state: t.Nullable(t.String()),
  }),

  // --- /eleuthia/oauth/token ---
  tokenBody: t.Object({
    grant_type: t.String({
      description: "authorization_code, refresh_token, or client_credentials",
    }),
    code: t.Optional(t.String()),
    redirect_uri: t.Optional(t.String()),
    client_id: t.Optional(t.String()),
    client_secret: t.Optional(t.String()),
    code_verifier: t.Optional(t.String()),
    refresh_token: t.Optional(t.String()),
    scope: t.Optional(t.String()),
  }),

  tokenResponse: t.Object({
    access_token: t.String(),
    token_type: t.Literal("Bearer"),
    expires_in: t.Number({ description: "Lifespan in seconds" }),
    refresh_token: t.Optional(t.String()),
    id_token: t.Optional(t.String()),
    scope: t.String(),
  }),

  // --- /eleuthia/oauth/userinfo ---
  userinfoResponse: t.Object({
    sub: t.String(),
    id: t.String(),
    username: t.String(),
    preferred_username: t.String(),
    name: t.String(),
    email: t.Nullable(t.String()),
    email_verified: t.Boolean(),
    picture: t.Nullable(t.String()),
    permissions: t.Array(t.Number()),
  }),

  // --- /eleuthia/oauth/revoke ---
  revokeBody: t.Object({
    token: t.String({ description: "Access token or refresh token to revoke" }),
    token_type_hint: t.Optional(t.String()),
    client_id: t.Optional(t.String()),
    client_secret: t.Optional(t.String()),
  }),

  revokeResponse: t.Object({
    success: t.Boolean(),
    message: t.String(),
  }),

  // --- /eleuthia/oauth/introspect ---
  introspectBody: t.Object({
    token: t.String({ description: "Token to inspect" }),
    token_type_hint: t.Optional(t.String()),
    client_id: t.Optional(t.String()),
    client_secret: t.Optional(t.String()),
  }),

  introspectResponse: t.Object({
    active: t.Boolean(),
    client_id: t.Optional(t.String()),
    sub: t.Optional(t.String()),
    scope: t.Optional(t.String()),
    exp: t.Optional(t.Number()),
  }),

  // --- /eleuthia/oauth/register ---
  registerClientBody: t.Object({
    client_name: t.String({ minLength: 1 }),
    redirect_uris: t.Array(t.String({ minLength: 1 })),
    logo_uri: t.Optional(t.String()),
    client_uri: t.Optional(t.String()),
    scope: t.Optional(t.String()),
    is_public: t.Optional(t.Boolean()),
  }),

  registerClientResponse: t.Object({
    client_id: t.String(),
    client_secret: t.Optional(t.String()),
    client_name: t.String(),
    redirect_uris: t.Array(t.String()),
  }),

  // --- Apps Management ---
  createAppBody: t.Object({
    name: t.String({ minLength: 1 }),
    description: t.Optional(t.String()),
    redirectUris: t.Array(t.String({ minLength: 1 })),
    logoUrl: t.Optional(t.String()),
    websiteUrl: t.Optional(t.String()),
    isPublic: t.Optional(t.Boolean()),
  }),

  createAppResponse: t.Object({
    success: t.Boolean(),
    client: t.Object({
      id: t.String(),
      clientId: t.String(),
      clientSecret: t.Optional(
        t.String({
          description: "Plaintext secret - save now, will not be shown again",
        })
      ),
      name: t.String(),
      description: t.Nullable(t.String()),
      logoUrl: t.Nullable(t.String()),
      websiteUrl: t.Nullable(t.String()),
      redirectUris: t.Array(t.String()),
      isPublic: t.Boolean(),
      isTrusted: t.Boolean(),
      createdAt: t.String(),
    }),
  }),

  updateAppBody: t.Object({
    name: t.Optional(t.String({ minLength: 1 })),
    description: t.Optional(t.String()),
    redirectUris: t.Optional(t.Array(t.String({ minLength: 1 }))),
    logoUrl: t.Optional(t.String()),
    websiteUrl: t.Optional(t.String()),
    isPublic: t.Optional(t.Boolean()),
  }),

  appDetailsResponse: t.Object({
    success: t.Boolean(),
    client: t.Object({
      id: t.String(),
      clientId: t.String(),
      name: t.String(),
      description: t.Nullable(t.String()),
      logoUrl: t.Nullable(t.String()),
      websiteUrl: t.Nullable(t.String()),
      redirectUris: t.Array(t.String()),
      isPublic: t.Boolean(),
      isTrusted: t.Boolean(),
      createdAt: t.String(),
      updatedAt: t.String(),
    }),
  }),

  listAppsResponse: t.Object({
    success: t.Boolean(),
    clients: t.Array(
      t.Object({
        id: t.String(),
        clientId: t.String(),
        name: t.String(),
        description: t.Nullable(t.String()),
        logoUrl: t.Nullable(t.String()),
        websiteUrl: t.Nullable(t.String()),
        redirectUris: t.Array(t.String()),
        isPublic: t.Boolean(),
        isTrusted: t.Boolean(),
        createdAt: t.String(),
      })
    ),
  }),

  regenerateSecretResponse: t.Object({
    success: t.Boolean(),
    clientSecret: t.String({ description: "Fresh plaintext client secret" }),
  }),

  deleteAppResponse: t.Object({
    success: t.Boolean(),
    message: t.String(),
  }),

  // --- User Grants Management ---
  listAuthorizationsResponse: t.Object({
    success: t.Boolean(),
    authorizations: t.Array(
      t.Object({
        id: t.String(),
        clientId: t.String(),
        appName: t.String(),
        appLogo: t.Nullable(t.String()),
        websiteUrl: t.Nullable(t.String()),
        authorizedAt: t.String(),
      })
    ),
  }),

  revokeAuthorizationResponse: t.Object({
    success: t.Boolean(),
    message: t.String(),
  }),

  // --- RFC 9457 Problem Details Error Schemas ---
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

  forbiddenError: t.Object({
    type: t.String(),
    title: t.String(),
    status: t.Literal(HTTP_STATUS.FORBIDDEN),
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

  validationError: t.Object({
    type: t.String(),
    title: t.String(),
    status: t.Literal(HTTP_STATUS.UNPROCESSABLE_ENTITY),
    detail: t.String(),
    code: t.String(),
    instance: t.Optional(t.String()),
  }),
} as const

export type EleuthiaOAuthModel = {
  [k in keyof typeof EleuthiaOAuthModel]: UnwrapSchema<(typeof EleuthiaOAuthModel)[k]>
}
