"use client"

import React, { useState, useEffect, useMemo } from "react"
import { Button, Card, CardContent, CardHeader, CardTitle, Checkbox, CopyButton, Input, Label, PasswordStrength, Slider, Text, toast } from "@NamelessLiberty/hephaestus"
import { IconRefresh, IconTypography } from "@NamelessLiberty/hephaestus/icons"
import { AkaromiToolShell, calculatePasswordEntropy, generatePassphrase, type PassphraseGeneratorOptions } from "@NamelessLiberty/akaromi"
import { useTranslations } from "next-intl"
type CaseStyle = "title" | "lower" | "upper"

export default function PassphraseToolPage() {
  const t = useTranslations("akaromi.tools.passphrase")
  const [options, setOptions] = useState<PassphraseGeneratorOptions>({
    wordCount: 5,
    separator: "-",
    capitalize: true,
    includeNumber: true,
  })
  const [caseStyle, setCaseStyle] = useState<CaseStyle>("title")
  const [customSeparator, setCustomSeparator] = useState("")
  const [batchCount, setBatchCount] = useState<1 | 5 | 10>(1)
  const [passphrases, setPassphrases] = useState<string[]>([])

  const effectiveSeparator = customSeparator ? customSeparator : options.separator

  const buildOne = () => {
    const raw = generatePassphrase({
      ...options,
      separator: effectiveSeparator,
      capitalize: caseStyle === "title",
    })
    if (caseStyle === "lower") return raw.toLowerCase()
    if (caseStyle === "upper") return raw.toUpperCase()
    return raw
  }

  const regenerate = () => {
    setPassphrases(Array.from({ length: batchCount }, buildOne))
  }

  useEffect(() => {
    regenerate()
  }, [options, caseStyle, customSeparator, batchCount])

  const primaryPhrase = passphrases[0] ?? ""
  const entropyInfo = useMemo(() => calculatePasswordEntropy(primaryPhrase), [primaryPhrase])

  return (
    <AkaromiToolShell title={t("title")} description="Generate memorable Diceware passphrases locally in your browser." icon={IconTypography}>
      <Card size="l">
        <CardContent className="space-y-4">
          <div className="gap-4 flex items-center justify-between">
            <div className="min-w-0 space-y-1 flex-1">
              <Text size="xs" color="muted" weight="medium" className="tracking-wider uppercase">
                Generated Passphrase
              </Text>
              <div className="text-lg font-semibold tracking-wide sm:text-2xl font-mono break-all text-(--foreground) select-all">{primaryPhrase || "..."}</div>
            </div>

            <div className="gap-2 flex shrink-0 items-center">
              <Button variant="outline" size="l" iconOnly onClick={regenerate} aria-label={t("regenerate")}>
                <IconRefresh />
              </Button>
              <CopyButton value={primaryPhrase} variant="primary" size="l" label="Copy" copiedLabel="Copied" onCopy={() => toast.success("Copied to clipboard")} />
            </div>
          </div>

          <PasswordStrength title={`Entropy: ${entropyInfo.entropyBits} bits (${entropyInfo.score100}/100)`} strengthLabel={entropyInfo.label} score={entropyInfo.strengthLevel} rules={entropyInfo.rules} />
        </CardContent>
      </Card>

      {passphrases.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">Batch Results ({passphrases.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {passphrases.map((p, idx) => (
              <div key={idx} className="gap-3 rounded-xl px-3 py-2 flex items-center justify-between border border-(--border)/60 bg-(--background)/40">
                <span className="min-w-0 text-xs flex-1 truncate font-mono text-(--foreground) select-all">{p}</span>
                <CopyButton value={p} size="xs" onCopy={() => toast.success("Copied to clipboard")} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card size="l">
        <CardHeader>
          <CardTitle className="text-sm">{t("customization")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Word Count Slider */}
          <div className="space-y-2">
            <div className="text-xs flex items-center justify-between">
              <Label size="s">{t("numberOfWords")}</Label>
              <span className="font-bold font-mono text-(--foreground)">{options.wordCount} words</span>
            </div>
            <Slider
              min={3}
              max={32}
              value={options.wordCount}
              onValueChange={(vals) => {
                const next = vals[0] ?? 5
                setOptions((prev) => (prev.wordCount === next ? prev : { ...prev, wordCount: next }))
              }}
            />
            <div className="flex justify-between text-[10px] text-(--color-grey-vibrant)">
              <span>3 words</span>
              <span>6 words</span>
              <span>12 words</span>
              <span>20 words</span>
              <span>32 words</span>
            </div>
          </div>

          {/* Separator + Custom Separator */}
          <div className="gap-4 sm:grid-cols-2 grid grid-cols-1">
            <div className="space-y-1.5">
              <Label size="s">{t("wordSeparator")}</Label>
              <div className="gap-2 flex flex-wrap">
                {["-", "_", " ", ".", "/"].map((sep) => (
                  <Button
                    key={sep}
                    type="button"
                    size="s"
                    variant={!customSeparator && options.separator === sep ? "primary" : "outline"}
                    onClick={() => {
                      setCustomSeparator("")
                      setOptions({ ...options, separator: sep })
                    }}
                    className="font-mono"
                  >
                    {sep === " " ? "space" : sep}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label size="s">Custom Separator (Optional)</Label>
              <Input value={customSeparator} onChange={(e) => setCustomSeparator(e.target.value.slice(0, 3))} placeholder={t("separatorPlaceholder")} className="font-mono" />
            </div>
          </div>

          {/* Case Style & Batch */}
          <div className="gap-4 sm:grid-cols-2 grid grid-cols-1">
            <div className="space-y-1.5">
              <Label size="s">{t("caseStyle")}</Label>
              <div className="gap-2 flex flex-wrap">
                {(
                  [
                    { id: "title", label: "Title Case" },
                    { id: "lower", label: "lowercase" },
                    { id: "upper", label: "UPPERCASE" },
                  ] as const
                ).map((c) => (
                  <Button key={c.id} type="button" size="s" variant={caseStyle === c.id ? "primary" : "outline"} onClick={() => setCaseStyle(c.id)}>
                    {c.label}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label size="s">{t("batchCount")}</Label>
              <div className="gap-2 flex">
                {([1, 5, 10] as const).map((cnt) => (
                  <Button key={cnt} type="button" size="s" variant={batchCount === cnt ? "primary" : "outline"} onClick={() => setBatchCount(cnt)}>
                    {cnt}x
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <label className="gap-3 rounded-xl p-3 flex cursor-pointer items-center border border-(--border) bg-(--surface) transition-colors hover:bg-(--accent)/40">
            <Checkbox checked={options.includeNumber} onCheckedChange={(checked) => setOptions({ ...options, includeNumber: checked })} />
            <div>
              <Text size="xs" weight="semibold">
                Include Random Number
              </Text>
              <Text size="xs" color="muted">
                Appends a secure 2-digit number for compliance
              </Text>
            </div>
          </label>
        </CardContent>
      </Card>
    </AkaromiToolShell>
  )
}
