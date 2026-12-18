export type { MediaStatus } from "./media-status-text"
export type { ListStatus } from "./media-list-status-text"

export { MediaStatusText, getMediaStatusText, normalizeMediaStatus } from "./media-status-text"

export { MediaListStatusText, getMediaListStatusText, normalizeListStatus, getInProgressVerb } from "./media-list-status-text"

/**
 * Returns Hephaestus state-vibrant text color class for a given MediaStatus.
 *
 * Mappings:
 * - RELEASING => --color-state-active-vibrant
 * - RELEASED => --color-state-final-vibrant
 * - UPCOMING => --color-state-created-vibrant
 * - CANCELLED => --color-state-cancelled-vibrant
 * - HIATUS => --color-state-problem-vibrant
 * - UNKNOWN => --color-state-passive-vibrant
 */
export function getMediaStatusColor(status?: string | null): string {
  const norm = String(status || "")
    .toUpperCase()
    .replace(/[\s-]+/g, "_")
  switch (norm) {
    case "RELEASED":
    case "FINISHED":
      return "text-(--color-state-final-vibrant)"
    case "RELEASING":
    case "AIRING":
    case "PUBLISHING":
    case "CURRENT":
      return "text-(--color-state-active-vibrant)"
    case "UPCOMING":
    case "NOT_YET_RELEASED":
    case "NOT_YET_AIRED":
      return "text-(--color-state-created-vibrant)"
    case "CANCELLED":
    case "CANCELED":
      return "text-(--color-state-cancelled-vibrant)"
    case "HIATUS":
    case "ON_HIATUS":
      return "text-(--color-state-problem-vibrant)"
    case "UNKNOWN":
    default:
      return "text-(--color-state-passive-vibrant)"
  }
}

/**
 * Returns Hephaestus state-vibrant dot background class for pulse indicator
 */
export function getMediaStatusDotBg(status?: string | null): string {
  const norm = String(status || "")
    .toUpperCase()
    .replace(/[\s-]+/g, "_")
  switch (norm) {
    case "RELEASED":
    case "FINISHED":
      return "bg-(--color-state-final-vibrant)"
    case "RELEASING":
    case "AIRING":
    case "PUBLISHING":
    case "CURRENT":
      return "bg-(--color-state-active-vibrant)"
    case "UPCOMING":
    case "NOT_YET_RELEASED":
    case "NOT_YET_AIRED":
      return "bg-(--color-state-created-vibrant)"
    case "CANCELLED":
    case "CANCELED":
      return "bg-(--color-state-cancelled-vibrant)"
    case "HIATUS":
    case "ON_HIATUS":
      return "bg-(--color-state-problem-vibrant)"
    default:
      return "bg-(--color-state-passive-vibrant)"
  }
}

/**
 * Returns Hephaestus state-vibrant text color class for a given user ListStatus.
 *
 * Mappings:
 * - IN_PROGRESS => --color-state-active-vibrant
 * - ON_HOLD => --color-state-problem-vibrant
 * - DROPPED => --color-state-cancelled-vibrant
 * - COMPLETED => --color-state-final-vibrant
 * - PLANNED => --color-state-passive-vibrant
 * - MAYBE => --color-state-alternative-vibrant
 */
export function getMediaListStatusColor(status?: string | null): string {
  const norm = String(status || "")
    .toUpperCase()
    .replace(/[\s-]+/g, "_")
  switch (norm) {
    case "IN_PROGRESS":
    case "WATCHING":
    case "READING":
    case "PLAYING":
    case "LISTENING":
      return "text-(--color-state-active-vibrant)"
    case "COMPLETED":
    case "FINISHED":
      return "text-(--color-state-final-vibrant)"
    case "ON_HOLD":
    case "PAUSED":
      return "text-(--color-state-problem-vibrant)"
    case "DROPPED":
      return "text-(--color-state-cancelled-vibrant)"
    case "PLANNED":
    case "PLANNING":
      return "text-(--color-state-passive-vibrant)"
    case "MAYBE":
    case "CONSIDERING":
      return "text-(--color-state-alternative-vibrant)"
    default:
      return "text-(--color-state-passive-vibrant)"
  }
}

/**
 * Returns Hephaestus state-vibrant dot background class for user ListStatus
 */
export function getMediaListStatusDotBg(status?: string | null): string {
  const norm = String(status || "")
    .toUpperCase()
    .replace(/[\s-]+/g, "_")
  switch (norm) {
    case "IN_PROGRESS":
    case "WATCHING":
    case "READING":
    case "PLAYING":
    case "LISTENING":
      return "bg-(--color-state-active-vibrant)"
    case "COMPLETED":
    case "FINISHED":
      return "bg-(--color-state-final-vibrant)"
    case "ON_HOLD":
    case "PAUSED":
      return "bg-(--color-state-problem-vibrant)"
    case "DROPPED":
      return "bg-(--color-state-cancelled-vibrant)"
    case "PLANNED":
    case "PLANNING":
      return "bg-(--color-state-passive-vibrant)"
    case "MAYBE":
    case "CONSIDERING":
      return "bg-(--color-state-alternative-vibrant)"
    default:
      return "bg-(--color-state-passive-vibrant)"
  }
}

/**
 * Returns Hephaestus vibrant badge classes for a given gender string.
 */
export function getGenderBadgeClasses(gender?: string | null): string {
  const norm = String(gender || "")
    .trim()
    .toLowerCase()
  if (norm === "male") {
    return "border-(--color-blue-vibrant)/40 bg-(--color-blue-vibrant)/15 text-(--color-blue-vibrant)"
  }
  if (norm === "female") {
    return "border-(--color-pink-vibrant)/40 bg-(--color-pink-vibrant)/15 text-(--color-pink-vibrant)"
  }
  return "border-frost bg-frost text-foreground"
}

/**
 * Returns Hephaestus vibrant text color class for a given gender string.
 */
export function getGenderTextClass(gender?: string | null): string {
  const norm = String(gender || "")
    .trim()
    .toLowerCase()
  if (norm === "male") {
    return "text-(--color-blue-vibrant)"
  }
  if (norm === "female") {
    return "text-(--color-pink-vibrant)"
  }
  return "text-foreground"
}
