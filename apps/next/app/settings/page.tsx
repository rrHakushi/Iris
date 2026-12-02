import { redirect } from "next/navigation"

interface SettingsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function SettingsRedirectPage({
  searchParams,
}: SettingsPageProps) {
  const params = await searchParams
  const qs = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) {
      for (const v of value) qs.append(key, v)
    } else if (typeof value === "string") {
      qs.set(key, value)
    }
  }

  if (!qs.has("tab") && !qs.has("openSettings")) {
    qs.set("tab", "connections")
  }

  redirect(`/?${qs.toString()}`)
}
