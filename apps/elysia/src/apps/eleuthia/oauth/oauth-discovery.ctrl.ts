import { Elysia } from "elysia"
import { EleuthiaOAuthModel } from "./oauth.model"
import { EleuthiaOAuthServ } from "./oauth.serv"

export const eleuthiaOAuthDiscovery = new Elysia({ prefix: "/.well-known" })
  // GET /.well-known/openid-configuration
  .get(
    "/openid-configuration",
    {
      detail: {
        summary: "OpenID Connect discovery document",
        description:
          "RFC 8414 & OpenID Connect 1.0 machine-readable discovery metadata.",
        tags: ["OAuth 2.0 Discovery"],
      },
      response: {
        200: EleuthiaOAuthModel.openidConfigResponse,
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
        description:
          "RFC 8414 OAuth 2.0 authorization server configuration metadata.",
        tags: ["OAuth 2.0 Discovery"],
      },
      response: {
        200: EleuthiaOAuthModel.oauthServerConfigResponse,
      },
    },
    () => {
      return EleuthiaOAuthServ.getOAuthAuthorizationServerMetadata()
    }
  )

export default eleuthiaOAuthDiscovery
