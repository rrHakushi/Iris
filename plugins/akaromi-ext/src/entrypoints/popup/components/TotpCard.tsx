import React, { useEffect, useState } from "react"
import { Text, toast } from "@NamelessLiberty/hephaestus"
import { generateTotpCode, getTotpRemainingSeconds, parseOtpAuthUri } from "@NamelessLiberty/akaromi/lib/pass-totp"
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
    <div className="gap-3 p-2.5 flex items-center justify-between rounded-lg border border-border bg-surface">
      <div className="gap-1 flex flex-col">
        <Text size="xs" className="font-semibold tracking-wider text-muted-foreground uppercase">
          TOTP Code
        </Text>
        <div className="gap-2 flex flex-wrap items-center">
          <button
            type="button"
            onClick={() => copyCode(currentCode, "TOTP code copied")}
            title="Click to copy TOTP code"
            className="border-primary/40 bg-primary/15 px-2.5 py-1 text-base font-bold tracking-widest hover:border-primary rounded-md border font-mono text-foreground transition"
          >
            {currentCode ? `${currentCode.slice(0, 3)} ${currentCode.slice(3)}` : "--- ---"}
          </button>
          {nextCode && (
            <button
              type="button"
              onClick={() => copyCode(nextCode, "Next TOTP code copied")}
              title="Click to copy next TOTP code"
              className="bg-surface-elevated px-2 py-1 text-xs font-semibold tracking-wider text-muted-foreground rounded-md border border-border font-mono transition hover:text-foreground"
            >
              Next: {nextCode.slice(0, 3)} {nextCode.slice(3)}
            </button>
          )}
        </div>
      </div>

      <div className="h-9 w-9 relative flex shrink-0 items-center justify-center" title={`${remaining}s remaining`}>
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
        <span className="font-bold absolute font-mono text-[10px]">{remaining}</span>
      </div>
    </div>
  )
}
