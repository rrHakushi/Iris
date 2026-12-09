export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  ACCEPTED: 202,
  NO_CONTENT: 204,
  MOVED_PERMANENTLY: 301,
  FOUND: 302,
  NOT_MODIFIED: 304,
  TEMPORARY_REDIRECT: 307,
  PERMANENT_REDIRECT: 308,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  PAYMENT_REQUIRED: 402,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  METHOD_NOT_ALLOWED: 405,
  NOT_ACCEPTABLE: 406,
  PROXY_AUTHENTICATION_REQUIRED: 407,
  REQUEST_TIMEOUT: 408,
  CONFLICT: 409,
  GONE: 410,
  LENGTH_REQUIRED: 411,
  PRECONDITION_FAILED: 412,
  PAYLOAD_TOO_LARGE: 413,
  URI_TOO_LONG: 414,
  UNSUPPORTED_MEDIA_TYPE: 415,
  RANGE_NOT_SATISFIABLE: 416,
  EXPECTATION_FAILED: 417,
  IM_A_TEAPOT: 418,
  MISDIRECTED_REQUEST: 421,
  UNPROCESSABLE_ENTITY: 422,
  LOCKED: 423,
  FAILED_DEPENDENCY: 424,
  TOO_EARLY: 425,
  UPGRADE_REQUIRED: 426,
  PRECONDITION_REQUIRED: 428,
  TOO_MANY_REQUESTS: 429,
  REQUEST_HEADER_FIELDS_TOO_LARGE: 431,
  UNAVAILABLE_FOR_LEGAL_REASONS: 451,
  INTERNAL_SERVER_ERROR: 500,
  NOT_IMPLEMENTED: 501,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
  GATEWAY_TIMEOUT: 504,
  HTTP_VERSION_NOT_SUPPORTED: 505,
  VARIANT_ALSO_NEGOTIATES: 506,
  INSUFFICIENT_STORAGE: 507,
  LOOP_DETECTED: 508,
  NOT_EXTENDED: 510,
  NETWORK_AUTHENTICATION_REQUIRED: 511,
} as const

export const WS_CLOSE_CODE = {
  NORMAL: 1000,
  BAD_REQUEST: 4400,
  UNAUTHORIZED: 4401,
} as const

export const TIME = {
  MS_PER_SECOND: 1000,
  SECONDS_PER_MINUTE: 60,
  MINUTES_PER_HOUR: 60,
  HOURS_PER_DAY: 24,
  DAYS_PER_WEEK: 7,
  DAYS_PER_MONTH: 30,
  DAYS_PER_YEAR: 365,
  SECONDS_PER_HOUR: 3600,
  SECONDS_PER_DAY: 86_400,
  MS_PER_MINUTE: 60_000,
  MS_PER_HOUR: 3_600_000,
  MS_PER_DAY: 86_400_000,
} as const

export const CACHE_TTL = {
  DEFAULT_SECONDS: 300,
  SESSION_USER_SECONDS: 30,
  SESSION_APIKEY_SECONDS: 300,
  PEER_ALIVE_SECONDS: 45,
  ONE_MINUTE_SECONDS: 60,
  FIVE_MINUTES_SECONDS: 300,
  TEN_MINUTES_SECONDS: 600,
  FIFTEEN_MINUTES_SECONDS: 900,
  ONE_HOUR_SECONDS: 3600,
  ONE_DAY_SECONDS: 86_400,
  THREE_DAYS_SECONDS: 259_200,
  SEVEN_DAYS_SECONDS: 604_800,
} as const

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
} as const

export const MATH = {
  PERCENT: 100,
  SCORE_SCALE_MAX: 10,
  HEX_RADIX: 16,
  DECIMAL_RADIX: 10,
} as const

export const BYTE_SIZE = {
  KB: 1024,
  MB: 1_048_576,
} as const

export const BULLMQ_DEFAULTS = {
  ATTEMPTS: 3,
  BACKOFF_DELAY_MS: 2000,
  REMOVE_ON_COMPLETE_COUNT: 200,
  REMOVE_ON_FAIL_COUNT: 500,
  REDIS_RETRY_STEP_MS: 250,
  REDIS_RETRY_MAX_MS: 5000,
} as const

export const EMAIL_EXPIRY_MINUTES = {
  MFA: 5,
  PASSWORD_RESET: 15,
} as const

export const OAUTH_BYTES = {
  STATE: 16,
  VERIFIER: 32,
  RANDOM_TOKEN: 32,
  CLIENT_ID: 16,
  CLIENT_SECRET: 32,
  DEFAULT_TOKEN: 32,
} as const

export const TOKEN_PREFIX = {
  SESSION_ACCESS: "eleuthia_ses_",
  SESSION_REFRESH: "eleuthia_rfs_",
  API_KEY: "eleuthia_key_",
  OAUTH_ACCESS: "eleuthia_oat_",
  OAUTH_REFRESH: "eleuthia_ort_",
  OAUTH_CODE: "eleuthia_code_",
  OAUTH_CLIENT_ID: "eleuthia_app_",
  OAUTH_CLIENT_SECRET: "eleuthia_sec_",
} as const

export const SERVER_LIMITS = {
  MAX_COOKIE_LENGTH: 4096,
  RATE_LIMIT_MAX_REQUESTS: 100,
  BODY_MAX_RETRIES: 3,
  SHUTDOWN_TIMEOUT_MS: 5000,
} as const

export const CRYPTO = {
  AES_KEY_BYTES: 32,
  AES_GCM_IV_BYTES: 12,
  SALT_BYTES: 16,
  BACKUP_CODE_COUNT: 10,
  BACKUP_CODE_BYTES: 16,
  BACKUP_CODE_GROUP_SIZE: 4,
  CIPHER_V2_PARTS: 3,
} as const

export const IS_TEST = Bun.env.BUN_ENV === "test"
export const IS_PROD = Bun.env.BUN_ENV === "production"

export const API_URLS = {
  elysia: Bun.env.ELYSIA_URL,
  next: Bun.env.NEXT_PUBLIC_URL,
  rustFs: Bun.env.RUSTFS_URL,
  searXng: Bun.env.SEARXNG_URL,
  anilistGraphql: "https://graphql.anilist.co",
  anilistOAuthToken: "https://anilist.co/api/v2/oauth/token",
  fribbAnimeLists: "https://raw.githubusercontent.com/Fribb/anime-lists/master/anime-list-full.json",
  bangumiData: "https://raw.githubusercontent.com/bangumi-data/bangumi-data/master/dist/data.json",
  mangaUpdates: "https://api.mangaupdates.com/v1/series/search",
  kitsuManga: "https://kitsu.app/api/edge/manga",
  bangumiSearch: "https://api.bgm.tv/v0/search/subjects",
  deezer: "https://api.deezer.com",
  googleBooks: "https://www.googleapis.com/books/v1/volumes",
  igdb: "https://api.igdb.com/v4",
  igdbImages: "https://images.igdb.com/igdb/image/upload",
  twitchOAuthToken: "https://id.twitch.tv/oauth2/token",
  tvdb: "https://api4.thetvdb.com/v4",
  tvdbArtworks: "https://artworks.thetvdb.com",
  jikan: "https://api.jikan.moe/v4",
  lastFm: "https://ws.audioscrobbler.com/2.0/",
} as const
