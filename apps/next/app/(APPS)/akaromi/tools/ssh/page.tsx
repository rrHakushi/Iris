"use client"

import React, { useState } from "react"
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CopyButton,
  Input,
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
import { IconDownload, IconSparkles, IconTerminal2 } from "@NamelessLiberty/hephaestus/icons"
import { AkaromiToolShell, generateSshKeypair, type SshKeyAlgorithm } from "@NamelessLiberty/akaromi"
import { useTranslations } from "next-intl"
export default function SshToolPage() {
  const t = useTranslations("akaromi.tools.ssh")
  const [algorithm, setAlgorithm] = useState<SshKeyAlgorithm>("ED25519")
  const [comment, setComment] = useState("user@iris")
  const [publicKey, setPublicKey] = useState("")
  const [privateKey, setPrivateKey] = useState("")
  const [fingerprint, setFingerprint] = useState("")
  const [revealPrivate, setRevealPrivate] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)

  const handleGenerate = async () => {
    setIsGenerating(true)
    try {
      const res = await generateSshKeypair(algorithm, comment.trim() || "user@iris")
      setPublicKey(res.publicKeyOpenSsh)
      setPrivateKey(res.privateKeyPem)
      setFingerprint(res.fingerprintSha256)
      toast.success(`Generated ${algorithm} SSH keypair`)
    } catch (err: any) {
      toast.error(err?.message || "Failed to generate SSH keypair")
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
      description="Generate Ed25519 or RSA OpenSSH keypairs locally in your browser."
      icon={IconTerminal2}
      headerActions={
        <Button size="s" onClick={handleGenerate} disabled={isGenerating} startIcon={<IconSparkles />}>
          {isGenerating ? "Generating..." : "Generate SSH Key"}
        </Button>
      }
    >
      <Card>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label size="s">{t("algorithm")}</Label>
            <Select value={algorithm} onValueChange={(v) => setAlgorithm(v as SshKeyAlgorithm)}>
              <SelectTrigger className="w-full">
                <SelectValue>{algorithm === "ED25519" ? "ED25519 (Recommended)" : algorithm}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ED25519">ED25519 (Recommended)</SelectItem>
                <SelectItem value="RSA_2048">RSA 2048</SelectItem>
                <SelectItem value="RSA_4096">RSA 4096</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label size="s">{t("keyComment")}</Label>
            <Input value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("keyCommentPlaceholder")} />
          </div>
        </CardContent>
      </Card>

      {fingerprint && (
        <Card size="s">
          <CardContent className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <Text size="xs" color="muted">
                SHA-256 Fingerprint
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
            <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">Public Key (OpenSSH)</CardTitle>
            <div className="flex items-center gap-1">
              <CopyButton value={publicKey} size="xs" disabled={!publicKey} onCopy={() => toast.success("Public key copied")} />
              <Button
                variant="ghost"
                size="xs"
                iconOnly
                disabled={!publicKey}
                onClick={() => downloadFile(publicKey, `id_${algorithm.toLowerCase()}.pub`)}
                aria-label={t("downloadPublicKey")}
              >
                <IconDownload />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Textarea readOnly value={publicKey} placeholder={t("placeholder")} rows={10} className="font-mono text-xs select-all" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">Private Key (PEM)</CardTitle>
            <div className="flex items-center gap-1">
              <CopyButton value={privateKey} size="xs" disabled={!privateKey} onCopy={() => toast.success("Private key copied")} />
              <Button
                variant="ghost"
                size="xs"
                iconOnly
                disabled={!privateKey}
                onClick={() => downloadFile(privateKey, `id_${algorithm.toLowerCase()}`)}
                aria-label={t("downloadPrivateKey")}
              >
                <IconDownload />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {!privateKey ? (
              <Textarea readOnly value="" placeholder={t("placeholder")} rows={10} className="font-mono text-xs" />
            ) : revealPrivate ? (
              <Textarea
                readOnly
                autoFocus
                value={privateKey}
                onBlur={() => setRevealPrivate(false)}
                rows={10}
                className="font-mono text-xs select-all"
              />
            ) : (
              <button
                type="button"
                onFocus={() => setRevealPrivate(true)}
                onClick={() => setRevealPrivate(true)}
                className="flex h-[200px] w-full cursor-pointer items-center justify-center rounded-xl border border-(--border)/60 bg-(--accent)/25 p-4 font-mono text-xs text-(--color-grey-vibrant) transition-colors hover:bg-(--accent)/40 hover:text-(--foreground)"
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
