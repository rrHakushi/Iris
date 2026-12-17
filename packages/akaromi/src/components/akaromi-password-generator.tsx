"use client"

import React, { useState, useEffect, useMemo } from "react"
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  CopyButton,
  Input,
  Label,
  PasswordStrength,
  Slider,
  Text,
  toast,
} from "@NamelessLiberty/hephaestus"
import { IconRefresh } from "@NamelessLiberty/hephaestus/icons"
import {
  calculatePasswordEntropy,
  generatePassword,
  type PasswordGeneratorOptions,
} from "@NamelessLiberty/akaromi/lib/pass-generator"
import { useTranslations } from "next-intl"
export interface AkaromiPasswordGeneratorProps {
  /** Initial length. Defaults to `24`. */
  defaultLength?: number
  /** Show batch count controls (1x/5x/10x). Defaults to `true`. */
  showBatch?: boolean
  /** Callback invoked whenever the primary generated password changes. */
  onChange?: (password: string) => void
}

export function AkaromiPasswordGenerator({
  defaultLength = 24,
  showBatch = true,
  onChange,
}: AkaromiPasswordGeneratorProps): React.JSX.Element {
  const t = useTranslations("akaromi.generator")
  const [options, setOptions] = useState<PasswordGeneratorOptions>({
    length: defaultLength,
    uppercase: true,
    lowercase: true,
    numbers: true,
    symbols: true,
    minNumbers: 2,
    minSymbols: 2,
    avoidAmbiguous: false,
  })
  const [excludeChars, setExcludeChars] = useState("")
  const [batchCount, setBatchCount] = useState<1 | 5 | 10>(1)
  const [passwords, setPasswords] = useState<string[]>([])

  const filterExcluded = (raw: string) => {
    if (!excludeChars) return raw
    const excludedSet = new Set(excludeChars.split(""))
    const filtered = raw
      .split("")
      .filter((ch) => !excludedSet.has(ch))
      .join("")
    return filtered.length >= 4 ? filtered : raw
  }

  const regenerate = () => {
    const count = showBatch ? batchCount : 1
    const list = Array.from({ length: count }, () => filterExcluded(generatePassword(options)))
    setPasswords(list)
    if (list[0]) onChange?.(list[0])
  }

  useEffect(() => {
    regenerate()
  }, [options, excludeChars, batchCount, showBatch])

  const primaryPassword = passwords[0] ?? ""
  const entropyInfo = useMemo(() => calculatePasswordEntropy(primaryPassword), [primaryPassword])

  return (
    <div className="space-y-4">
      {/* Primary Output */}
      <Card size="m">
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1 space-y-1">
              <Text size="xs" color="muted" weight="medium" className="tracking-wider uppercase">
                Generated Password
              </Text>
              <div className="font-mono text-base font-semibold tracking-wide break-all text-(--foreground) select-all sm:text-xl">
                {primaryPassword || "..."}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Button variant="outline" size="m" iconOnly onClick={regenerate} aria-label={t("regenerate")}>
                <IconRefresh />
              </Button>
              <CopyButton
                value={primaryPassword}
                variant="primary"
                size="m"
                label="Copy"
                copiedLabel="Copied"
                onCopy={() => toast.success("Copied to clipboard")}
              />
            </div>
          </div>

          <PasswordStrength
            title={`Entropy: ${entropyInfo.entropyBits} bits (${entropyInfo.score100}/100)`}
            strengthLabel={entropyInfo.label}
            score={entropyInfo.strengthLevel}
            rules={entropyInfo.rules}
          />
        </CardContent>
      </Card>

      {/* Batch list if > 1 */}
      {showBatch && passwords.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">
              Batch Results ({passwords.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {passwords.map((pwd, idx) => (
              <div key={idx} className="flex items-center justify-between gap-3 rounded-xl border border-(--border)/60 bg-(--background)/40 px-3 py-2">
                <span className="min-w-0 flex-1 truncate font-mono text-xs text-(--foreground) select-all">{pwd}</span>
                <CopyButton value={pwd} size="xs" onCopy={() => toast.success("Copied to clipboard")} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Customization Options */}
      <Card size="m">
        <CardHeader>
          <CardTitle className="text-sm">{t("customization")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Length Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <Label size="s">{t("passwordLength")}</Label>
              <span className="font-mono font-bold text-(--foreground)">{options.length} characters</span>
            </div>
            <Slider
              min={8}
              max={256}
              value={options.length}
              onValueChange={(vals) => {
                const nextLen = vals[0] ?? 24
                setOptions((prev) => (prev.length === nextLen ? prev : { ...prev, length: nextLen }))
              }}
            />
            <div className="flex justify-between text-[10px] text-(--color-grey-vibrant)">
              <span>8</span>
              <span>32</span>
              <span>64</span>
              <span>128</span>
              <span>256</span>
            </div>
          </div>

          {/* Min Numbers & Min Symbols */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <Label size="s">{t("minNumbers")}</Label>
                <span className="font-mono font-bold text-(--foreground)">{options.minNumbers}</span>
              </div>
              <Slider
                min={0}
                max={10}
                value={options.minNumbers}
                disabled={!options.numbers}
                onValueChange={(vals) => {
                  const next = vals[0] ?? 0
                  setOptions((prev) => (prev.minNumbers === next ? prev : { ...prev, minNumbers: next }))
                }}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <Label size="s">{t("minSymbols")}</Label>
                <span className="font-mono font-bold text-(--foreground)">{options.minSymbols}</span>
              </div>
              <Slider
                min={0}
                max={10}
                value={options.minSymbols}
                disabled={!options.symbols}
                onValueChange={(vals) => {
                  const next = vals[0] ?? 0
                  setOptions((prev) => (prev.minSymbols === next ? prev : { ...prev, minSymbols: next }))
                }}
              />
            </div>
          </div>

          {/* Character Sets */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-(--border) bg-(--surface) p-2.5 transition-colors hover:bg-(--accent)/40">
              <Checkbox checked={options.uppercase} onCheckedChange={(checked) => setOptions({ ...options, uppercase: checked })} />
              <div>
                <Text size="xs" weight="semibold">
                  Uppercase (A-Z)
                </Text>
                <span className="font-mono text-[11px] text-(--color-grey-vibrant)">ABCDEFGHIJK</span>
              </div>
            </label>

            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-(--border) bg-(--surface) p-2.5 transition-colors hover:bg-(--accent)/40">
              <Checkbox checked={options.lowercase} onCheckedChange={(checked) => setOptions({ ...options, lowercase: checked })} />
              <div>
                <Text size="xs" weight="semibold">
                  Lowercase (a-z)
                </Text>
                <span className="font-mono text-[11px] text-(--color-grey-vibrant)">abcdefghijk</span>
              </div>
            </label>

            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-(--border) bg-(--surface) p-2.5 transition-colors hover:bg-(--accent)/40">
              <Checkbox checked={options.numbers} onCheckedChange={(checked) => setOptions({ ...options, numbers: checked })} />
              <div>
                <Text size="xs" weight="semibold">
                  Numbers (0-9)
                </Text>
                <span className="font-mono text-[11px] text-(--color-grey-vibrant)">0123456789</span>
              </div>
            </label>

            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-(--border) bg-(--surface) p-2.5 transition-colors hover:bg-(--accent)/40">
              <Checkbox checked={options.symbols} onCheckedChange={(checked) => setOptions({ ...options, symbols: checked })} />
              <div>
                <Text size="xs" weight="semibold">
                  Symbols
                </Text>
                <span className="font-mono text-[11px] text-(--color-grey-vibrant)">!@#$%^&amp;*-_=+</span>
              </div>
            </label>
          </div>

          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-(--border) bg-(--surface) p-2.5 transition-colors hover:bg-(--accent)/40">
            <Checkbox checked={options.avoidAmbiguous} onCheckedChange={(checked) => setOptions({ ...options, avoidAmbiguous: checked })} />
            <div>
              <Text size="xs" weight="semibold">
                Avoid Ambiguous Characters
              </Text>
              <Text size="xs" color="muted">
                Excludes: 0, O, 1, l, I, |
              </Text>
            </div>
          </label>

          {/* Exclude chars + Batch size */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label size="s">Exclude Characters (Optional)</Label>
              <Input
                value={excludeChars}
                onChange={(e) => setExcludeChars(e.target.value)}
                placeholder="e.g. \ &quot; ' ` ~"
                className="font-mono"
              />
            </div>

            {showBatch && (
              <div className="space-y-1.5">
                <Label size="s">{t("batchCount")}</Label>
                <div className="flex gap-2">
                  {([1, 5, 10] as const).map((cnt) => (
                    <Button
                      key={cnt}
                      type="button"
                      size="s"
                      variant={batchCount === cnt ? "primary" : "outline"}
                      onClick={() => setBatchCount(cnt)}
                    >
                      {cnt}x
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
