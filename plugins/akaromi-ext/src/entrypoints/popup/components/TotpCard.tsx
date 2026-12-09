import React, { useEffect, useState } from "react"
import { Text } from "@NamelessLiberty/hephaestus"
import { generateTotpCode, getTotpRemainingSeconds, parseOtpAuthUri } from "@NamelessLiberty/akaromi/lib/pass-totp"
import { toast } from "sonner"

export function TotpCard({ secret }: { secret: string }) {
  const [tick, setTick] = useState(() => Date.now())

  useEffect(() => {
    const id = setInterval(() => setTick(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const parsed = secret.startsWith("otpauth://") ? parseOtpAuthUri(secret) : null
  const rawSecret = parsed?.secret || secret
  const digits = parsed?.digits || 6
  const period = parsed?.period || 30

  const currentCode = generateTotpCode(rawSecret, tick, digits, period)
  const nextCode = generateTotpCode(rawSecret, tick + period * 1000, digits, period)
  const remaining = getTotpRemainingSeconds(tick, period)
  const circumference = 94.25
  const dashOffset = circumference * (1 - remaining / period)

  const copyCode = (val: string, label: string) => {
    if (!val || val.includes("-")) return
    navigator.clipboard.writeText(val).then(
      () => toast.success(label),
      () => toast.error("Failed to copy")
    )
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface p-2.5">
      <div className="flex flex-col gap-1">
        <Text size="xs" className="font-semibold uppercase tracking-wider text-muted-foreground">
          TOTP Code
        </Text>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => copyCode(currentCode, "TOTP code copied")}
            title="Click to copy TOTP code"
            className="rounded-md border border-primary/40 bg-primary/15 px-2.5 py-1 font-mono text-base font-bold tracking-widest text-foreground transition hover:border-primary"
          >
            {currentCode ? `${currentCode.slice(0, 3)} ${currentCode.slice(3)}` : "--- ---"}
          </button>
          {nextCode && (
            <button
              type="button"
              onClick={() => copyCode(nextCode, "Next TOTP code copied")}
              title="Click to copy next TOTP code"
              className="rounded-md border border-border bg-surface-elevated px-2 py-1 font-mono text-xs font-semibold tracking-wider text-muted-foreground transition hover:text-foreground"
            >
              Next: {nextCode.slice(0, 3)} {nextCode.slice(3)}
            </button>
          )}
        </div>
      </div>

      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center" title={`${remaining}s remaining`}>
        <svg className="h-9 w-9 -rotate-90" viewBox="0 0 36 36">
          <circle cx="18" cy="18" r="15" fill="none" stroke="var(--border)" strokeWidth="3" />
          <circle
            cx="18"
            cy="18"
            r="15"
            fill="none"
            stroke={remaining <= 5 ? "var(--color-danger)" : "var(--color-primary-vibrant)"}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: "stroke-dashoffset 0.3s linear" }}
          />
        </svg>
        <span className="absolute font-mono text-[10px] font-bold">{remaining}</span>
      </div>
    </div>
  )
}
