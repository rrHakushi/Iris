"use client"

import React, { useState } from "react"
import {
  Alert,
  AlertBody,
  AlertIcon,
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
  Tabs,
  TabsList,
  TabsTrigger,
  Text,
  Textarea,
  toast,
} from "@NamelessLiberty/hephaestus"
import { IconAlertCircle, IconLock, IconLockOpen, IconRefresh } from "@NamelessLiberty/hephaestus/icons"
import { AkaromiToolShell } from "@NamelessLiberty/akaromi"
import { useTranslations } from "next-intl"
type OpenSslTab = "cipher" | "rand"
type CipherMode = "encrypt" | "decrypt"
type AesAlgo = "AES-GCM" | "AES-CBC"
type RandFormat = "hex" | "base64" | "base64url" | "uuid"

function toBase64(bytes: Uint8Array): string {
  let binary = ""
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]!)
  return btoa(binary)
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

async function deriveAesKey(passphrase: string, salt: Uint8Array, iterations: number, algo: AesAlgo): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"]
  )
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as unknown as BufferSource, iterations, hash: "SHA-256" },
    keyMaterial,
    { name: algo, length: 256 },
    false,
    ["encrypt", "decrypt"]
  )
}

export default function OpenSslToolPage() {
  const t = useTranslations("akaromi.tools.openssl")
  const [tab, setTab] = useState<OpenSslTab>("cipher")

  // AES Cipher state
  const [mode, setMode] = useState<CipherMode>("encrypt")
  const [algo, setAlgo] = useState<AesAlgo>("AES-GCM")
  const [iterations, setIterations] = useState<string>("310000")
  const [passphrase, setPassphrase] = useState("")
  const [input, setInput] = useState("")
  const [output, setOutput] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)

  // openssl rand state
  const [randBytes, setRandBytes] = useState<string>("32")
  const [randFormat, setRandFormat] = useState<RandFormat>("hex")
  const [randCount, setRandCount] = useState<1 | 5 | 10>(1)
  const [randOutputs, setRandOutputs] = useState<string[]>(() => {
    const bytes = crypto.getRandomValues(new Uint8Array(32))
    return [toHex(bytes)]
  })

  const generateRandomKeys = (bytesCount = Number(randBytes), fmt = randFormat, count = randCount) => {
    const list = Array.from({ length: count }, () => {
      if (fmt === "uuid") return crypto.randomUUID()
      const buf = crypto.getRandomValues(new Uint8Array(bytesCount))
      if (fmt === "hex") return toHex(buf)
      const b64 = toBase64(buf)
      if (fmt === "base64url") return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
      return b64
    })
    setRandOutputs(list)
  }

  const handleRunCipher = async () => {
    setError(null)
    if (!passphrase) {
      setError("Passphrase is required.")
      return
    }
    if (!input) {
      setError("Input is required.")
      return
    }

    setIsProcessing(true)
    try {
      const iterCount = Number(iterations) || 310000

      if (mode === "encrypt") {
        const salt = crypto.getRandomValues(new Uint8Array(16))
        const ivLen = algo === "AES-GCM" ? 12 : 16
        const iv = crypto.getRandomValues(new Uint8Array(ivLen))
        const key = await deriveAesKey(passphrase, salt, iterCount, algo)
        const encrypted = await crypto.subtle.encrypt(
          { name: algo, iv: iv as unknown as BufferSource },
          key,
          new TextEncoder().encode(input)
        )
        const cipherBytes = new Uint8Array(encrypted)
        const packed = new Uint8Array(salt.length + iv.length + cipherBytes.length)
        packed.set(salt, 0)
        packed.set(iv, salt.length)
        packed.set(cipherBytes, salt.length + iv.length)
        setOutput(`IRIS:${algo}:${iterCount}:${toBase64(packed)}`)
        toast.success("Encrypted locally")
      } else {
        const trimmed = input.trim()
        const parts = trimmed.split(":")
        if (parts.length !== 4 || parts[0] !== "IRIS") {
          throw new Error("Expected IRIS:<ALGO>:<ITER>:<BASE64> payload")
        }
        const parsedAlgo = parts[1] as AesAlgo
        const parsedIter = Number(parts[2])
        const packed = fromBase64(parts[3]!)
        const ivLen = parsedAlgo === "AES-GCM" ? 12 : 16
        const salt = packed.slice(0, 16)
        const iv = packed.slice(16, 16 + ivLen)
        const ciphertext = packed.slice(16 + ivLen)
        const key = await deriveAesKey(passphrase, salt, parsedIter, parsedAlgo)
        const decrypted = await crypto.subtle.decrypt(
          { name: parsedAlgo, iv: iv as unknown as BufferSource },
          key,
          ciphertext as unknown as BufferSource
        )
        setOutput(new TextDecoder().decode(decrypted))
        toast.success("Decrypted locally")
      }
    } catch (err: any) {
      setError(err?.message || "Operation failed. Verify your passphrase and payload.")
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <AkaromiToolShell
      title={t("title")}
      description="Local AES-256-GCM / CBC encryption with PBKDF2-SHA256 and CSPRNG random key generation."
      icon={IconLock}
      headerActions={
        <Tabs value={tab} onValueChange={(v) => setTab(v as OpenSslTab)}>
          <TabsList size="s">
            <TabsTrigger value="cipher">{t("aesTitle")}</TabsTrigger>
            <TabsTrigger value="rand">Random Keys (rand)</TabsTrigger>
          </TabsList>
        </Tabs>
      }
    >
      {tab === "cipher" ? (
        <>
          <Card>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5">
                <Label size="s">{t("operation")}</Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="s"
                    variant={mode === "encrypt" ? "primary" : "outline"}
                    onClick={() => setMode("encrypt")}
                    startIcon={<IconLock />}
                  >
                    Encrypt
                  </Button>
                  <Button
                    type="button"
                    size="s"
                    variant={mode === "decrypt" ? "primary" : "outline"}
                    onClick={() => setMode("decrypt")}
                    startIcon={<IconLockOpen />}
                  >
                    Decrypt
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label size="s">{t("cipher")}</Label>
                <Select value={algo} onValueChange={(v) => setAlgo(v as AesAlgo)} disabled={mode === "decrypt"}>
                  <SelectTrigger className="w-full">
                    <SelectValue>{algo === "AES-GCM" ? "AES-256-GCM" : "AES-256-CBC"}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AES-GCM">AES-256-GCM (Authenticated)</SelectItem>
                    <SelectItem value="AES-CBC">AES-256-CBC</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label size="s">{t("pbkdf2Iterations")}</Label>
                <Select value={iterations} onValueChange={setIterations} disabled={mode === "decrypt"}>
                  <SelectTrigger className="w-full">
                    <SelectValue>{Number(iterations).toLocaleString()}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="100000">100,000</SelectItem>
                    <SelectItem value="310000">310,000 (OWASP)</SelectItem>
                    <SelectItem value="600000">600,000 (High)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label size="s">{t("passphrase")}</Label>
                <PasswordInput
                  revealOnFocus
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  placeholder={t("passphrasePlaceholder")}
                />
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

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">
                  {mode === "encrypt" ? "Plaintext" : "Encrypted Payload"}
                </CardTitle>
                <Button size="xs" onClick={handleRunCipher} disabled={isProcessing}>
                  {isProcessing ? "Processing..." : mode === "encrypt" ? "Encrypt" : "Decrypt"}
                </Button>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={mode === "encrypt" ? "Enter plaintext to encrypt..." : "Paste IRIS:AES-GCM:... payload..."}
                  rows={8}
                  className="font-mono"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">
                  {mode === "encrypt" ? "Encrypted Output" : "Decrypted Text"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea
                  readOnly
                  value={output}
                  onClick={() => {
                    if (!output) return
                    navigator.clipboard.writeText(output)
                    toast.success("Copied to clipboard")
                  }}
                  placeholder={t("outputPlaceholder")}
                  rows={8}
                  className="cursor-pointer font-mono select-all"
                />
              </CardContent>
            </Card>
          </div>
        </>
      ) : (
        <>
          <Card>
            <CardContent className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-wrap items-end gap-4">
                <div className="space-y-1.5">
                  <Label size="s">{t("byteLength")}</Label>
                  <Select
                    value={randBytes}
                    onValueChange={(v) => {
                      setRandBytes(v)
                      generateRandomKeys(Number(v), randFormat, randCount)
                    }}
                    disabled={randFormat === "uuid"}
                  >
                    <SelectTrigger className="w-36">
                      <SelectValue>{randBytes} bytes ({Number(randBytes) * 8}-bit)</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="16">16 bytes (128-bit)</SelectItem>
                      <SelectItem value="32">32 bytes (256-bit)</SelectItem>
                      <SelectItem value="64">64 bytes (512-bit)</SelectItem>
                      <SelectItem value="128">128 bytes (1024-bit)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label size="s">{t("format")}</Label>
                  <Select
                    value={randFormat}
                    onValueChange={(v) => {
                      const fmt = v as RandFormat
                      setRandFormat(fmt)
                      generateRandomKeys(Number(randBytes), fmt, randCount)
                    }}
                  >
                    <SelectTrigger className="w-36">
                      <SelectValue>{randFormat.toUpperCase()}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hex">{t("hex")}</SelectItem>
                      <SelectItem value="base64">{t("base64")}</SelectItem>
                      <SelectItem value="base64url">{t("base64url")}</SelectItem>
                      <SelectItem value="uuid">{t("uuidv4")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label size="s">{t("count")}</Label>
                  <div className="flex gap-1.5">
                    {([1, 5, 10] as const).map((cnt) => (
                      <Button
                        key={cnt}
                        type="button"
                        size="s"
                        variant={randCount === cnt ? "primary" : "outline"}
                        onClick={() => {
                          setRandCount(cnt)
                          generateRandomKeys(Number(randBytes), randFormat, cnt)
                        }}
                      >
                        {cnt}x
                      </Button>
                    ))}
                  </div>
                </div>
              </div>

              <Button
                size="s"
                onClick={() => generateRandomKeys()}
                startIcon={<IconRefresh />}
              >
                Regenerate
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">
                Generated Keys
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {randOutputs.map((val, idx) => (
                <div key={idx} className="flex items-center justify-between gap-3 rounded-xl border border-(--border)/60 bg-(--background)/40 px-3 py-2.5">
                  <span className="min-w-0 flex-1 break-all font-mono text-xs text-(--foreground) select-all">{val}</span>
                  <CopyButton value={val} size="xs" onCopy={() => toast.success("Copied to clipboard")} />
                </div>
              ))}
            </CardContent>
          </Card>
        </>
      )}
    </AkaromiToolShell>
  )
}
