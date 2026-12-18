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
  Label,
  PasswordStrength,
  Slider,
  Tabs,
  TabsList,
  TabsTrigger,
  Text,
  toast,
} from "@NamelessLiberty/hephaestus"
import { IconKey, IconRefresh, IconSparkles, IconTypography } from "@NamelessLiberty/hephaestus/icons"
import {
  calculatePasswordEntropy,
  generatePassphrase,
  generatePassword,
  type PassphraseGeneratorOptions,
  type PasswordGeneratorOptions,
} from "@NamelessLiberty/akaromi"
import { useTranslations } from "next-intl"
type GeneratorMode = "password" | "passphrase"

export default function GeneratorPage() {
  const t = useTranslations("akaromi.pages.generator")
  const [mode, setMode] = useState<GeneratorMode>("password")

  const [pwdOptions, setPwdOptions] = useState<PasswordGeneratorOptions>({
    length: 20,
    uppercase: true,
    lowercase: true,
    numbers: true,
    symbols: true,
    minNumbers: 2,
    minSymbols: 2,
    avoidAmbiguous: false,
  })

  const [phraseOptions, setPhraseOptions] = useState<PassphraseGeneratorOptions>({
    wordCount: 4,
    separator: "-",
    capitalize: true,
    includeNumber: true,
  })

  const [generatedValue, setGeneratedValue] = useState("")

  const regenerate = () => {
    if (mode === "password") {
      setGeneratedValue(generatePassword(pwdOptions))
    } else {
      setGeneratedValue(generatePassphrase(phraseOptions))
    }
  }

  useEffect(() => {
    regenerate()
  }, [mode, pwdOptions, phraseOptions])

  const entropyInfo = useMemo(() => calculatePasswordEntropy(generatedValue), [generatedValue])

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-xl border border-(--border) bg-(--accent)/60 text-(--foreground)">
            <IconSparkles className="size-4" />
          </div>
          <h1 className="font-heading text-xl font-bold tracking-tight text-(--foreground)">{t("title")}</h1>
        </div>

        <Tabs value={mode} onValueChange={(v) => setMode(v as GeneratorMode)}>
          <TabsList size="s">
            <TabsTrigger value="password" className="gap-1.5">
              <IconKey className="size-3.5" />
              Password
            </TabsTrigger>
            <TabsTrigger value="passphrase" className="gap-1.5">
              <IconTypography className="size-3.5" />
              Passphrase
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Main Output Box */}
      <Card size="l">
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1 space-y-1">
              <Text size="xs" color="muted" weight="medium" className="tracking-wider uppercase">
                Generated {mode === "password" ? "Password" : "Passphrase"}
              </Text>
              <div className="font-mono text-lg font-semibold tracking-wide break-all text-(--foreground) select-all sm:text-2xl">
                {generatedValue || "..."}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Button variant="outline" size="l" iconOnly onClick={regenerate} aria-label={t("regenerate")}>
                <IconRefresh />
              </Button>
              <CopyButton
                value={generatedValue}
                variant="primary"
                size="l"
                label="Copy"
                copiedLabel="Copied"
                onCopy={() => toast.success("Copied to clipboard")}
              />
            </div>
          </div>

          {/* Entropy & Strength Meter */}
          <PasswordStrength
            title={`Entropy: ${entropyInfo.entropyBits} bits (${entropyInfo.score100}/100)`}
            strengthLabel={entropyInfo.label}
            score={entropyInfo.strengthLevel}
            rules={entropyInfo.rules}
            onlyShowImprovements={entropyInfo.improvements.length > 0}
          />
        </CardContent>
      </Card>

      {/* Configuration Controls */}
      <Card size="l">
        <CardHeader>
          <CardTitle className="text-sm">{t("options")}</CardTitle>
        </CardHeader>
        <CardContent>
          {mode === "password" && (
            <div className="space-y-5">
              {/* Length Slider up to 256 */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <Label size="s">{t("passwordLength")}</Label>
                  <span className="font-mono font-bold text-(--foreground)">{pwdOptions.length} characters</span>
                </div>
                <Slider
                  min={8}
                  max={256}
                  value={pwdOptions.length}
                  onValueChange={(vals) => {
                    const nextLen = vals[0] ?? 20
                    setPwdOptions((prev) => (prev.length === nextLen ? prev : { ...prev, length: nextLen }))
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

              {/* Checkbox Toggles */}
              <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-(--border) bg-(--surface) p-3 transition-colors hover:bg-(--accent)/40">
                  <Checkbox
                    checked={pwdOptions.uppercase}
                    onCheckedChange={(checked) => setPwdOptions({ ...pwdOptions, uppercase: checked })}
                  />
                  <div>
                    <Text size="xs" weight="semibold">
                      Uppercase Letters (A-Z)
                    </Text>
                    <span className="font-mono text-[11px] text-(--color-grey-vibrant)">ABCDEFGHIJK</span>
                  </div>
                </label>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-(--border) bg-(--surface) p-3 transition-colors hover:bg-(--accent)/40">
                  <Checkbox
                    checked={pwdOptions.lowercase}
                    onCheckedChange={(checked) => setPwdOptions({ ...pwdOptions, lowercase: checked })}
                  />
                  <div>
                    <Text size="xs" weight="semibold">
                      Lowercase Letters (a-z)
                    </Text>
                    <span className="font-mono text-[11px] text-(--color-grey-vibrant)">abcdefghijk</span>
                  </div>
                </label>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-(--border) bg-(--surface) p-3 transition-colors hover:bg-(--accent)/40">
                  <Checkbox
                    checked={pwdOptions.numbers}
                    onCheckedChange={(checked) => setPwdOptions({ ...pwdOptions, numbers: checked })}
                  />
                  <div>
                    <Text size="xs" weight="semibold">
                      Numbers (0-9)
                    </Text>
                    <span className="font-mono text-[11px] text-(--color-grey-vibrant)">0123456789</span>
                  </div>
                </label>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-(--border) bg-(--surface) p-3 transition-colors hover:bg-(--accent)/40">
                  <Checkbox
                    checked={pwdOptions.symbols}
                    onCheckedChange={(checked) => setPwdOptions({ ...pwdOptions, symbols: checked })}
                  />
                  <div>
                    <Text size="xs" weight="semibold">
                      Special Symbols
                    </Text>
                    <span className="font-mono text-[11px] text-(--color-grey-vibrant)">!@#$%^&amp;*-_=+</span>
                  </div>
                </label>
              </div>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-(--border) bg-(--surface) p-3 transition-colors hover:bg-(--accent)/40">
                <Checkbox
                  checked={pwdOptions.avoidAmbiguous}
                  onCheckedChange={(checked) => setPwdOptions({ ...pwdOptions, avoidAmbiguous: checked })}
                />
                <div>
                  <Text size="xs" weight="semibold">
                    Avoid Ambiguous Characters
                  </Text>
                  <Text size="xs" color="muted">
                    Excludes easily confused characters: 0, O, 1, l, I, |
                  </Text>
                </div>
              </label>
            </div>
          )}

          {mode === "passphrase" && (
            <div className="space-y-5">
              {/* Word Count Slider up to 32 */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <Label size="s">{t("numberOfWords")}</Label>
                  <span className="font-mono font-bold text-(--foreground)">{phraseOptions.wordCount} words</span>
                </div>
                <Slider
                  min={3}
                  max={32}
                  value={phraseOptions.wordCount}
                  onValueChange={(vals) => {
                    const nextCount = vals[0] ?? 4
                    setPhraseOptions((prev) => (prev.wordCount === nextCount ? prev : { ...prev, wordCount: nextCount }))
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

              {/* Separator selector */}
              <div className="space-y-1.5">
                <Label size="s">{t("wordSeparator")}</Label>
                <div className="flex flex-wrap gap-2">
                  {["-", "_", " ", ".", "/"].map((sep) => (
                    <Button
                      key={sep}
                      type="button"
                      size="s"
                      variant={phraseOptions.separator === sep ? "primary" : "outline"}
                      onClick={() => setPhraseOptions({ ...phraseOptions, separator: sep })}
                      className="font-mono"
                    >
                      {sep === " " ? "space" : sep}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Toggles */}
              <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-(--border) bg-(--surface) p-3 transition-colors hover:bg-(--accent)/40">
                  <Checkbox
                    checked={phraseOptions.capitalize}
                    onCheckedChange={(checked) => setPhraseOptions({ ...phraseOptions, capitalize: checked })}
                  />
                  <div>
                    <Text size="xs" weight="semibold">
                      Capitalize Words
                    </Text>
                    <Text size="xs" color="muted">
                      e.g. Correct-Horse-Battery-Staple
                    </Text>
                  </div>
                </label>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-(--border) bg-(--surface) p-3 transition-colors hover:bg-(--accent)/40">
                  <Checkbox
                    checked={phraseOptions.includeNumber}
                    onCheckedChange={(checked) => setPhraseOptions({ ...phraseOptions, includeNumber: checked })}
                  />
                  <div>
                    <Text size="xs" weight="semibold">
                      Include Random Number
                    </Text>
                    <Text size="xs" color="muted">
                      Appends a secure 2-digit number for compliance
                    </Text>
                  </div>
                </label>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
