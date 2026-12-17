import { getRequestConfig } from "next-intl/server"
import { cookies } from "next/headers"
import { defaultLocale, locales, type Locale } from "./routing"

type Messages = Record<string, unknown>

function isPlainObject(value: unknown): value is Messages {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function deepMergeMessages(...sources: Messages[]): Messages {
  const target: Messages = {}
  for (const source of sources) {
    for (const [key, value] of Object.entries(source)) {
      if (isPlainObject(value) && isPlainObject(target[key])) {
        target[key] = deepMergeMessages(target[key] as Messages, value)
      } else {
        target[key] = value
      }
    }
  }
  return target
}

export default getRequestConfig(async () => {
  const cookieStore = await cookies()
  const cookieLocale = cookieStore.get("NEXT_LOCALE")?.value as Locale | undefined
  const locale: Locale = cookieLocale && locales.includes(cookieLocale) ? cookieLocale : defaultLocale

  const baseMessages = (await import(`../locales/${locale}.json`)).default as Messages
  // @app:eleuthia:start
  const eleuthiaMessages = (await import(`@NamelessLiberty/eleuthia/locales/${locale}.json`)).default as Messages
  // @app:eleuthia:end
  // @app:borealis:start
  const borealisMessages = (await import(`@NamelessLiberty/borealis/locales/${locale}.json`)).default as Messages
  // @app:borealis:end
  // @app:kiroshi:start
  const kiroshiMessages = (await import(`@NamelessLiberty/kiroshi/locales/${locale}.json`)).default as Messages
  // @app:kiroshi:end
  // @app:akaromi:start
  const akaromiMessages = (await import(`@NamelessLiberty/akaromi/locales/${locale}.json`)).default as Messages
  // @app:akaromi:end
  // @app:tesseract:start
  const tesseractMessages = (await import(`@NamelessLiberty/tesseract/locales/${locale}.json`)).default as Messages
  // @app:tesseract:end
  // @app:reliquary:start
  const reliquaryMessages = (await import(`@NamelessLiberty/reliquary/locales/${locale}.json`)).default as Messages
  // @app:reliquary:end

  return {
    locale,
    messages: deepMergeMessages(
      baseMessages,
      // @app:eleuthia:start
      eleuthiaMessages,
      // @app:eleuthia:end
      // @app:borealis:start
      borealisMessages,
      // @app:borealis:end
      // @app:kiroshi:start
      kiroshiMessages,
      // @app:kiroshi:end
      // @app:akaromi:start
      akaromiMessages,
      // @app:akaromi:end
      // @app:tesseract:start
      tesseractMessages,
      // @app:tesseract:end
      // @app:reliquary:start
      reliquaryMessages,
      // @app:reliquary:end
    ),
  }
})
