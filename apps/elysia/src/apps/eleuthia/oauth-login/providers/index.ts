import type { OAuthLoginProvider } from "./types"

/**
 * Code-only external OAuth login provider registry.
 *
 * Add any OIDC or OAuth 2.0 provider here using `createOidcProvider` or `createOAuth2Provider`
 * from `./factories` and supply its credentials via environment variables.
 *
 * Example:
 * ```ts
 * import { createOidcProvider, createOAuth2Provider } from "./factories"
 *
 * export const OAUTH_LOGIN_PROVIDERS: readonly OAuthLoginProvider[] = [
 *   createOidcProvider({
 *     id: "authentik",
 *     name: "Authentik",
 *     issuerUrl: "https://auth.example.com/application/o/eleuthia/",
 *     clientIdEnv: "OAUTH_AUTHENTIK_CLIENT_ID",
 *     clientSecretEnv: "OAUTH_AUTHENTIK_CLIENT_SECRET",
 *   }),
 * ]
 * ```
 */
export const OAUTH_LOGIN_PROVIDERS: readonly OAuthLoginProvider[] = []

export function getConfiguredOAuthLoginProviders(registry: readonly OAuthLoginProvider[] = OAUTH_LOGIN_PROVIDERS): OAuthLoginProvider[] {
  return registry.filter((provider) => provider.isConfigured())
}

export function getOAuthLoginProvider(providerId: string, registry: readonly OAuthLoginProvider[] = OAUTH_LOGIN_PROVIDERS): OAuthLoginProvider | null {
  const normalized = providerId.trim().toLowerCase()
  const found = registry.find((provider) => provider.id.toLowerCase() === normalized)
  if (!found || !found.isConfigured()) return null
  return found
}
