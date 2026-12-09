import { HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { getJwksDocument } from "../../../core/utils/oidc-crypto"
import { EleuthiaOAuthModel } from "./oauth.model"
import { EleuthiaOAuthServ } from "./oauth.serv"

export const eleuthiaOAuthDiscovery = new Elysia({ prefix: "/.well-known" })
  // GET /.well-known/openid-configuration
  .get(
    "/openid-configuration",
    {
      detail: {
        summary: "OpenID Connect discovery document",
        description: "RFC 8414 & OpenID Connect 1.0 machine-readable discovery metadata.",
        tags: ["OAuth 2.0 Discovery"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthModel.openidConfigResponse,
      },
    },
    () => {
      return EleuthiaOAuthServ.getOpenIdConfiguration()
    }
  )

  // GET /.well-known/oauth-authorization-server
  .get(
    "/oauth-authorization-server",
    {
      detail: {
        summary: "OAuth 2.0 authorization server metadata",
        description: "RFC 8414 OAuth 2.0 authorization server configuration metadata.",
        tags: ["OAuth 2.0 Discovery"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthModel.oauthServerConfigResponse,
      },
    },
    () => {
      return EleuthiaOAuthServ.getOAuthAuthorizationServerMetadata()
    }
  )

  // GET /.well-known/jwks.json
  .get(
    "/jwks.json",
    {
      detail: {
        summary: "JSON Web Key Set (JWKS)",
        description: "Public RS256 keys for verifying Eleuthia OIDC id_tokens.",
        tags: ["OAuth 2.0 Discovery"],
      },
      response: {
        [HTTP_STATUS.OK]: EleuthiaOAuthModel.jwksResponse,
      },
    },
    () => {
      return getJwksDocument()
    }
  )

export default eleuthiaOAuthDiscovery
