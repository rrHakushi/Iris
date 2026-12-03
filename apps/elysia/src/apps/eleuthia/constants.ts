import { TIME } from "../../constants"

export {
  CACHE_TTL,
  EMAIL_EXPIRY_MINUTES,
  HTTP_STATUS,
  MATH,
  OAUTH_BYTES,
  PAGINATION,
  TIME,
} from "../../constants"

export const ELEUTHIA_SESSION = {
  COOKIE_MAX_AGE_SECONDS: TIME.DAYS_PER_YEAR * TIME.SECONDS_PER_DAY,
  MFA_MAX_ATTEMPTS: 5,
  LOGIN_MAX_ATTEMPTS: 3,
} as const

export const ELEUTHIA_API_KEY = {
  MAX_KEYS_PER_USER: 100,
  SECRET_BYTES: 16,
  KEY_LENGTH: 64,
  PREFIX_LENGTH: 17,
} as const

export const ELEUTHIA_LIMITS = {
  DEFAULT_LIST_LIMIT: 50,
  MIN_LIST_LIMIT: 10,
  ACTIVITY_MAX_BODY_LENGTH: 2000,
  BACKUP_CODE_GROUP_SIZE: 4,
} as const

export const IMAGE_MAGIC = {
  MIN_HEADER_BYTES: 12,
  JPEG_BYTE_0: 0xff,
  JPEG_BYTE_1: 0xd8,
  JPEG_BYTE_2: 0xff,
  PNG_BYTES: [
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ] as readonly number[],
  GIF_HEADER_BYTES: 6,
  RIFF_BYTES: 4,
  WEBP_OFFSET_START: 8,
  WEBP_OFFSET_END: 12,
} as const

export const MEDIA_MILESTONES: readonly number[] = [
  1, 10, 25, 50, 75, 100, 250, 500, 750, 1000, 5000,
]

export const MEDIA_BADGE_MAP: Record<string, readonly number[]> = {
  ANIME: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
  MANGA: [15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25],
  MOVIE: [26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36],
  TV: [37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47],
  GAME: [48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58],
  BOOK: [59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69],
  MUSIC: [70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80],
}

export const CUSTOM_LIST_MILESTONES: readonly number[] = [1, 5, 10, 25]
export const CUSTOM_LIST_BADGE_IDS: readonly number[] = [81, 82, 83, 84]
