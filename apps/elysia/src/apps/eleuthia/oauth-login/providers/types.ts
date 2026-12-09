export interface OAuthLoginUserProfile {
  providerAccountId: string
  email?: string | null
  displayName?: string | null
  avatarUrl?: string | null
}

export interface OAuthLoginProvider {
  readonly id: string
  readonly name: string
  readonly icon?: string
  isConfigured(): boolean
  getAuthorizationUrl(params: { state: string; codeChallenge: string; redirectUri: string }): Promise<string>
  exchangeCode(params: { code: string; codeVerifier: string; redirectUri: string }): Promise<{ accessToken: string; idToken?: string }>
  fetchUserProfile(tokens: { accessToken: string; idToken?: string }): Promise<OAuthLoginUserProfile>
}
