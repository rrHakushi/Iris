"use client"

import React, { useState, useMemo, useRef } from "react"
import {
  Alert,
  AlertBody,
  AlertIcon,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Label,
  Tabs,
  TabsList,
  TabsTrigger,
  Text,
  Textarea,
  toast,
} from "@NamelessLiberty/hephaestus"
import { IconAlertCircle, IconArrowsExchange, IconCode, IconUpload } from "@NamelessLiberty/hephaestus/icons"
import { AkaromiToolShell } from "@NamelessLiberty/akaromi"
import { useTranslations } from "next-intl"
type Base64Mode = "encode" | "decode"
type WrapLength = "none" | "64" | "76"

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ""
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return btoa(binary)
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

export default function Base64ToolPage() {
  const t = useTranslations("akaromi.tools.base64")
  const [mode, setMode] = useState<Base64Mode>("encode")
  const [input, setInput] = useState("")
  const [urlSafe, setUrlSafe] = useState(false)
  const [stripPadding, setStripPadding] = useState(false)
  const [wrapLength, setWrapLength] = useState<WrapLength>("none")
  const [fileDataUri, setFileDataUri] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { output, error } = useMemo(() => {
    if (!input) return { output: "", error: null }

    try {
      if (mode === "encode") {
        const bytes = new TextEncoder().encode(input)
        let encoded = bytesToBase64(bytes)
        if (urlSafe) {
          encoded = encoded.replace(/\+/g, "-").replace(/\//g, "_")
        }
        if (stripPadding) {
          encoded = encoded.replace(/=+$/, "")
        }
        if (wrapLength !== "none") {
          const width = Number(wrapLength)
          encoded = encoded.match(new RegExp(`.{1,${width}}`, "g"))?.join("\n") ?? encoded
        }
        return { output: encoded, error: null }
      } else {
        let normalized = input.trim().replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/")
        while (normalized.length % 4 !== 0) {
          normalized += "="
        }
        const bytes = base64ToBytes(normalized)
        const decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes)
        return { output: decoded, error: null }
      }
    } catch {
      return { output: "", error: "Invalid Base64 input or non-UTF-8 byte sequence." }
    }
  }, [input, mode, urlSafe, stripPadding, wrapLength])

  const handleSwap = () => {
    if (!output) return
    setInput(output)
    setMode((m) => (m === "encode" ? "decode" : "encode"))
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result
      if (typeof result === "string") {
        setFileDataUri(result)
        const base64Part = result.split(",")[1] ?? ""
        setMode("decode")
        setInput(base64Part)
        toast.success(`Encoded ${file.name} locally`)
      }
    }
    reader.readAsDataURL(file)
    e.target.value = ""
  }

  return (
    <AkaromiToolShell
      title={t("title")}
      description="UTF-8 safe Base64 and Base64URL conversion with PEM/MIME wrapping and local file encoding."
      icon={IconCode}
      headerActions={
        <Tabs value={mode} onValueChange={(v) => setMode(v as Base64Mode)}>
          <TabsList size="s">
            <TabsTrigger value="encode">{t("encode")}</TabsTrigger>
            <TabsTrigger value="decode">{t("decode")}</TabsTrigger>
          </TabsList>
        </Tabs>
      }
    >
      {/* Options Card */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            {mode === "encode" && (
              <>
                <label className="flex cursor-pointer items-center gap-2 text-xs">
                  <Checkbox size="s" checked={urlSafe} onCheckedChange={setUrlSafe} />
                  <span>URL-Safe (- / _)</span>
                </label>

                <label className="flex cursor-pointer items-center gap-2 text-xs">
                  <Checkbox size="s" checked={stripPadding} onCheckedChange={setStripPadding} />
                  <span>Strip Padding (=)</span>
                </label>

                <div className="flex items-center gap-1.5">
                  <Label size="s" className="text-(--color-grey-vibrant)">
                    Wrap:
                  </Label>
                  {(["none", "64", "76"] as const).map((w) => (
                    <Button
                      key={w}
                      type="button"
                      size="xs"
                      variant={wrapLength === w ? "primary" : "outline"}
                      onClick={() => setWrapLength(w)}
                    >
                      {w === "none" ? "None" : `${w}c`}
                    </Button>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <input ref={fileInputRef} type="file" onChange={handleFileUpload} className="hidden" />
            <Button variant="outline" size="xs" onClick={() => fileInputRef.current?.click()} startIcon={<IconUpload />}>
              Encode File
            </Button>
            <Button variant="outline" size="xs" onClick={handleSwap} disabled={!output} startIcon={<IconArrowsExchange />}>
              Swap
            </Button>
          </div>
        </CardContent>
      </Card>

      {error && (
        <Alert priority="ultra">
          <AlertIcon>
            <IconAlertCircle />
          </AlertIcon>
          <AlertBody>
            <Text size="xs">{error}</Text>
          </AlertBody>
        </Alert>
      )}

      {/* Dual Panes */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">
              {mode === "encode" ? "Plaintext Input" : "Base64 Input"}
            </CardTitle>
            {input && (
              <Button variant="ghost" size="xs" onClick={() => { setInput(""); setFileDataUri(null) }}>
                Clear
              </Button>
            )}
          </CardHeader>
          <CardContent>
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={mode === "encode" ? "Enter text to encode..." : "Paste Base64 or Base64URL string..."}
              rows={10}
              className="font-mono"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">
              {mode === "encode" ? "Base64 Output" : "Decoded Text"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              readOnly
              value={output}
              onClick={() => {
                if (!output) return
                navigator.clipboard.writeText(output)
                toast.success("Copied to clipboard")
              }}
              placeholder={t("resultPlaceholder")}
              rows={10}
              className="cursor-pointer font-mono select-all"
            />
            {fileDataUri && (
              <div
                onClick={() => {
                  navigator.clipboard.writeText(fileDataUri)
                  toast.success("Data URI copied")
                }}
                className="cursor-pointer rounded-xl border border-(--border) bg-(--accent)/25 px-3 py-2 transition-colors hover:bg-(--accent)/40"
              >
                <Text size="xs" color="muted" truncate>
                  Click to copy Data URI
                </Text>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AkaromiToolShell>
  )
}
