"use client"

import React, { useState } from "react"
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CopyButton,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Text,
  Textarea,
  toast,
} from "@NamelessLiberty/hephaestus"
import { IconCertificate, IconDownload, IconSparkles } from "@NamelessLiberty/hephaestus/icons"
import { AkaromiToolShell } from "@NamelessLiberty/akaromi"
import { useTranslations } from "next-intl"
type RsaKeySize = "2048" | "3072" | "4096"
type RsaAlgorithm = "RSA-OAEP" | "RSASSA-PKCS1-v1_5" | "RSA-PSS"
type RsaHash = "SHA-256" | "SHA-384" | "SHA-512"
type RsaFormat = "pem" | "jwk"

function arrayBufferToPem(buffer: ArrayBuffer, label: "PUBLIC KEY" | "PRIVATE KEY"): string {
  const bytes = new Uint8Array(buffer)
  let binary = ""
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!)
  }
  const b64 = btoa(binary)
  const wrapped = b64.match(/.{1,64}/g)?.join("\n") ?? b64
  return `-----BEGIN ${label}-----\n${wrapped}\n-----END ${label}-----`
}

async function computeSha256Fingerprint(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", buffer)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join(":")
}

export default function RsaToolPage() {
  const t = useTranslations("akaromi.tools.rsa")
  const [keySize, setKeySize] = useState<RsaKeySize>("2048")
  const [algorithm, setAlgorithm] = useState<RsaAlgorithm>("RSA-OAEP")
  const [hash, setHash] = useState<RsaHash>("SHA-256")
  const [format, setFormat] = useState<RsaFormat>("pem")

  const [publicKeyOut, setPublicKeyOut] = useState("")
  const [privateKeyOut, setPrivateKeyOut] = useState("")
  const [fingerprint, setFingerprint] = useState("")
  const [revealPrivate, setRevealPrivate] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)

  const handleGenerate = async () => {
    setIsGenerating(true)
    try {
      const usages: KeyUsage[] = algorithm === "RSA-OAEP" ? ["encrypt", "decrypt"] : ["sign", "verify"]
      const pair = await crypto.subtle.generateKey(
        {
          name: algorithm,
          modulusLength: Number(keySize),
          publicExponent: new Uint8Array([1, 0, 1]),
          hash,
        },
        true,
        usages
      )

      const spki = await crypto.subtle.exportKey("spki", pair.publicKey)
      const fp = await computeSha256Fingerprint(spki)
      setFingerprint(fp)

      if (format === "pem") {
        const pkcs8 = await crypto.subtle.exportKey("pkcs8", pair.privateKey)
        setPublicKeyOut(arrayBufferToPem(spki, "PUBLIC KEY"))
        setPrivateKeyOut(arrayBufferToPem(pkcs8, "PRIVATE KEY"))
      } else {
        const pubJwk = await crypto.subtle.exportKey("jwk", pair.publicKey)
        const privJwk = await crypto.subtle.exportKey("jwk", pair.privateKey)
        setPublicKeyOut(JSON.stringify(pubJwk, null, 2))
        setPrivateKeyOut(JSON.stringify(privJwk, null, 2))
      }
      toast.success(`Generated ${keySize}-bit ${algorithm} keypair`)
    } catch (err: any) {
      toast.error(err?.message || "Failed to generate RSA keypair")
    } finally {
      setIsGenerating(false)
    }
  }

  const downloadFile = (content: string, filename: string) => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <AkaromiToolShell
      title={t("title")}
      description="Generate RSA-OAEP, RSA-PSS, or PKCS#1 v1.5 keypairs locally with WebCrypto in PEM or JWK format."
      icon={IconCertificate}
      headerActions={
        <Button size="s" onClick={handleGenerate} disabled={isGenerating} startIcon={<IconSparkles />}>
          {isGenerating ? "Generating..." : "Generate Keypair"}
        </Button>
      }
    >
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t("keyConfiguration")}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label size="s">{t("keySize")}</Label>
            <Select value={keySize} onValueChange={(v) => setKeySize(v as RsaKeySize)}>
              <SelectTrigger className="w-full">
                <SelectValue>{keySize}-bit</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2048">2048-bit</SelectItem>
                <SelectItem value="3072">3072-bit</SelectItem>
                <SelectItem value="4096">4096-bit</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label size="s">{t("algorithm")}</Label>
            <Select value={algorithm} onValueChange={(v) => setAlgorithm(v as RsaAlgorithm)}>
              <SelectTrigger className="w-full">
                <SelectValue>{algorithm}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="RSA-OAEP">RSA-OAEP (Encryption)</SelectItem>
                <SelectItem value="RSASSA-PKCS1-v1_5">RSASSA-PKCS1-v1_5 (Sign)</SelectItem>
                <SelectItem value="RSA-PSS">RSA-PSS (Sign)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label size="s">{t("hashFunction")}</Label>
            <Select value={hash} onValueChange={(v) => setHash(v as RsaHash)}>
              <SelectTrigger className="w-full">
                <SelectValue>{hash}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="SHA-256">SHA-256</SelectItem>
                <SelectItem value="SHA-384">SHA-384</SelectItem>
                <SelectItem value="SHA-512">SHA-512</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label size="s">{t("outputFormat")}</Label>
            <Select value={format} onValueChange={(v) => setFormat(v as RsaFormat)}>
              <SelectTrigger className="w-full">
                <SelectValue>{format === "pem" ? "PEM (SPKI / PKCS#8)" : "JWK (JSON Web Key)"}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pem">PEM (SPKI / PKCS#8)</SelectItem>
                <SelectItem value="jwk">JWK (JSON Web Key)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {fingerprint && (
        <Card size="s">
          <CardContent className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <Text size="xs" color="muted">
                SPKI SHA-256 Fingerprint
              </Text>
              <p className="truncate font-mono text-xs font-semibold text-(--foreground)">{fingerprint}</p>
            </div>
            <CopyButton value={fingerprint} size="xs" onCopy={() => toast.success("Fingerprint copied")} />
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">{t("publicKey")}</CardTitle>
            <div className="flex items-center gap-1">
              <CopyButton value={publicKeyOut} size="xs" disabled={!publicKeyOut} onCopy={() => toast.success("Public key copied")} />
              <Button
                variant="ghost"
                size="xs"
                iconOnly
                disabled={!publicKeyOut}
                onClick={() => downloadFile(publicKeyOut, `public.${format === "pem" ? "pem" : "jwk.json"}`)}
                aria-label={t("downloadPublicKey")}
              >
                <IconDownload />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Textarea
              readOnly
              value={publicKeyOut}
              placeholder={t("placeholder")}
              rows={12}
              className="font-mono text-xs select-all"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">{t("privateKey")}</CardTitle>
            <div className="flex items-center gap-1">
              <CopyButton value={privateKeyOut} size="xs" disabled={!privateKeyOut} onCopy={() => toast.success("Private key copied")} />
              <Button
                variant="ghost"
                size="xs"
                iconOnly
                disabled={!privateKeyOut}
                onClick={() => downloadFile(privateKeyOut, `private.${format === "pem" ? "pem" : "jwk.json"}`)}
                aria-label={t("downloadPrivateKey")}
              >
                <IconDownload />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {!privateKeyOut ? (
              <Textarea readOnly value="" placeholder={t("placeholder")} rows={12} className="font-mono text-xs" />
            ) : revealPrivate ? (
              <Textarea
                readOnly
                autoFocus
                value={privateKeyOut}
                onBlur={() => setRevealPrivate(false)}
                rows={12}
                className="font-mono text-xs select-all"
              />
            ) : (
              <button
                type="button"
                onFocus={() => setRevealPrivate(true)}
                onClick={() => setRevealPrivate(true)}
                className="flex h-[240px] w-full cursor-pointer items-center justify-center rounded-xl border border-(--border)/60 bg-(--accent)/25 p-4 font-mono text-xs text-(--color-grey-vibrant) transition-colors hover:bg-(--accent)/40 hover:text-(--foreground)"
              >
                ••••••••••••••••••••••••••••••••••••••••
              </button>
            )}
          </CardContent>
        </Card>
      </div>
    </AkaromiToolShell>
  )
}
