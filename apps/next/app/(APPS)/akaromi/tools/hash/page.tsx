"use client"

import React, { useState, useEffect, useRef } from "react"
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CopyButton,
  Label,
  PasswordInput,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@NamelessLiberty/hephaestus"
import { IconHash, IconUpload } from "@NamelessLiberty/hephaestus/icons"
import { AkaromiToolShell } from "@NamelessLiberty/akaromi"
import { toast } from "sonner"

type HashFormat = "hex" | "HEX" | "base64"
const ALGORITHMS = ["SHA-256", "SHA-512", "SHA-384", "SHA-1"] as const

function formatDigest(buffer: ArrayBuffer, fmt: HashFormat): string {
  const bytes = new Uint8Array(buffer)
  if (fmt === "base64") {
    let bin = ""
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!)
    return btoa(bin)
  }
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
  return fmt === "HEX" ? hex.toUpperCase() : hex
}

export default function HashToolPage() {
  const [input, setInput] = useState("")
  const [hmacSecret, setHmacSecret] = useState("")
  const [format, setFormat] = useState<HashFormat>("hex")
  const [digests, setDigests] = useState<Record<string, string>>({})
  const fileInputRef = useRef<HTMLInputElement>(null)

  const computeForBytes = async (data: Uint8Array) => {
    const next: Record<string, string> = {}
    for (const alg of ALGORITHMS) {
      if (hmacSecret) {
        const key = await crypto.subtle.importKey(
          "raw",
          new TextEncoder().encode(hmacSecret),
          { name: "HMAC", hash: alg },
          false,
          ["sign"]
        )
        const sig = await crypto.subtle.sign("HMAC", key, data as unknown as BufferSource)
        next[alg] = formatDigest(sig, format)
      } else {
        const buf = await crypto.subtle.digest(alg, data as unknown as BufferSource)
        next[alg] = formatDigest(buf, format)
      }
    }
    setDigests(next)
  }

  useEffect(() => {
    if (!input) {
      setDigests({})
      return
    }
    computeForBytes(new TextEncoder().encode(input))
  }, [input, hmacSecret, format])

  const handleFileHash = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const buf = await file.arrayBuffer()
    await computeForBytes(new Uint8Array(buf))
    toast.success(`Hashed ${file.name} (${file.size.toLocaleString()} bytes) locally`)
    e.target.value = ""
  }

  return (
    <AkaromiToolShell
      title="Hash & HMAC Generator"
      description="Compute SHA-256, SHA-512, SHA-384, and SHA-1 digests or HMAC signatures locally via WebCrypto."
      icon={IconHash}
    >
      <Card borderRadius="xl">
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5 sm:col-span-2">
            <Label size="s">HMAC Secret Key (Optional)</Label>
            <PasswordInput
              revealOnFocus
              value={hmacSecret}
              onChange={(e) => setHmacSecret(e.target.value)}
              placeholder="Leave empty for standard digest, or enter HMAC secret..."
              className="font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <Label size="s">Output Format</Label>
            <Select value={format} onValueChange={(v) => setFormat(v as HashFormat)}>
              <SelectTrigger className="w-full">
                <SelectValue>
                  {format === "hex" ? "Hex (lowercase)" : format === "HEX" ? "Hex (UPPERCASE)" : "Base64"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="hex">Hex (lowercase)</SelectItem>
                <SelectItem value="HEX">Hex (UPPERCASE)</SelectItem>
                <SelectItem value="base64">Base64</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card borderRadius="xl">
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-xs tracking-wider text-(--color-dim-pastel) uppercase">Input Text or File</CardTitle>
          <div className="flex items-center gap-2">
            <input ref={fileInputRef} type="file" onChange={handleFileHash} className="hidden" />
            <Button variant="outline" size="xs" onClick={() => fileInputRef.current?.click()} startIcon={<IconUpload />}>
              Hash File
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type or paste text to hash locally..."
            rows={4}
            className="font-mono"
          />
        </CardContent>
      </Card>

      <Card borderRadius="xl">
        <CardHeader>
          <CardTitle className="text-xs tracking-wider text-(--color-dim-pastel) uppercase">
            {hmacSecret ? "HMAC Digests" : "Hash Digests"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {ALGORITHMS.map((alg) => {
            const val = digests[alg] ?? ""
            return (
              <div key={alg} className="flex items-center justify-between gap-3 rounded-xl border border-(--border)/60 bg-(--background)/40 px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <span className="block text-[10px] font-bold tracking-wider text-(--color-dim-pastel) uppercase">{alg}</span>
                  <span className="block break-all font-mono text-xs text-(--foreground) select-all">
                    {val || "—"}
                  </span>
                </div>
                <CopyButton value={val} size="xs" disabled={!val} onCopy={() => toast.success(`${alg} copied`)} />
              </div>
            )
          })}
        </CardContent>
      </Card>
    </AkaromiToolShell>
  )
}
