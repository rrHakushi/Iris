"use client"

import React, { useState, useEffect } from "react"
import { usePass } from "@NamelessLiberty/akaromi/context/pass-context"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  InputGroupButton,
  Label,
  PasswordInput,
  PasswordStrength,
  ProgressRing,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Text,
  Textarea,
  cn,
  toast,
} from "@NamelessLiberty/hephaestus"
import {
  IconArrowLeft,
  IconCheck,
  IconCopy,
  IconDownload,
  IconExternalLink,
  IconFingerprint,
  IconLink,
  IconPencil,
  IconPlus,
  IconRestore,
  IconSparkles,
  IconStar,
  IconStarFilled,
  IconTrash,
  IconX,
} from "@NamelessLiberty/hephaestus/icons"
import { generateTotpCode, getTotpRemainingSeconds } from "@NamelessLiberty/akaromi/lib/pass-totp"
import { calculatePasswordEntropy } from "@NamelessLiberty/akaromi/lib/pass-generator"
import { BITWARDEN_MATCH_LABELS, extractDomain } from "@NamelessLiberty/akaromi/lib/pass-matching"
import { generateSshKeypair, type SshKeyAlgorithm } from "@NamelessLiberty/akaromi/lib/pass-ssh"
import { PassGeneratorDialog } from "./pass-generator-dialog"
import type {
  BitwardenUriMatch,
  CustomField,
  DecryptedCardData,
  DecryptedCipherData,
  DecryptedIdentityData,
  DecryptedLoginData,
  DecryptedNoteData,
  DecryptedOtherData,
  DecryptedSshKeyData,
  LoginUri,
} from "@NamelessLiberty/akaromi/lib/pass-types"
import { CipherIcon } from "./pass-cipher-icon"
import { useTranslations } from "next-intl"

export function PassCipherDetail({ onEditCipher: _onEditCipher, onBack }: { onEditCipher?: (id: string) => void; onBack?: () => void }) {
  const t = useTranslations("akaromi.cipher")
  const { ciphers, selectedCipherId, updateCipher, deleteCipher, restoreCipher, toggleFavorite, copySensitiveText } = usePass()

  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [generatorTarget, setGeneratorTarget] = useState<"main" | string | null>(null)
  const [focusedPasswordId, setFocusedPasswordId] = useState<string | null>(null)

  // View reveal states
  const [revealPassword, setRevealPassword] = useState(false)
  const [revealNotes, setRevealNotes] = useState(false)
  const [revealPrivateKey, setRevealPrivateKey] = useState(false)
  const [revealCardNumber, setRevealCardNumber] = useState(false)
  const [revealCardCvv, setRevealCardCvv] = useState(false)
  const [revealCardPin, setRevealCardPin] = useState(false)
  const [revealedAdditional, setRevealedAdditional] = useState<Record<string, boolean>>({})
  const [revealedCustom, setRevealedCustom] = useState<Record<number, boolean>>({})

  // Live TOTP
  const [totpSecondsRemaining, setTotpSecondsRemaining] = useState(30)
  const [totpCode, setTotpCode] = useState("")
  const [nextTotpCode, setNextTotpCode] = useState("")

  // Inline Edit Draft States
  const [draftTitle, setDraftTitle] = useState("")
  const [draftUsername, setDraftUsername] = useState("")
  const [draftEmail, setDraftEmail] = useState("")
  const [showEmailField, setShowEmailField] = useState(false)
  const [draftPassword, setDraftPassword] = useState("")
  const [draftAdditionalPasswords, setDraftAdditionalPasswords] = useState<{ id: string; name: string; value: string }[]>([])
  const [draftUris, setDraftUris] = useState<LoginUri[]>([])
  const [draftTotpSecret, setDraftTotpSecret] = useState("")
  const [draftNoteContent, setDraftNoteContent] = useState("")
  const [draftCardHolder, setDraftCardHolder] = useState("")
  const [draftCardNumber, setDraftCardNumber] = useState("")
  const [draftCardExp, setDraftCardExp] = useState("")
  const [draftCardCvv, setDraftCardCvv] = useState("")
  const [draftCardPin, setDraftCardPin] = useState("")
  const [draftSshAlgorithm, setDraftSshAlgorithm] = useState<SshKeyAlgorithm>("ED25519")
  const [draftPublicKey, setDraftPublicKey] = useState("")
  const [draftPrivateKey, setDraftPrivateKey] = useState("")
  const [draftFingerprint, setDraftFingerprint] = useState("")
  const [draftPassphrase, setDraftPassphrase] = useState("")
  const [draftFullName, setDraftFullName] = useState("")
  const [draftIdentityEmail, setDraftIdentityEmail] = useState("")
  const [draftPhone, setDraftPhone] = useState("")
  const [draftCompany, setDraftCompany] = useState("")
  const [draftAddress, setDraftAddress] = useState("")
  const [draftCustomFields, setDraftCustomFields] = useState<CustomField[]>([])
  const [draftNotes, setDraftNotes] = useState("")
  const [isGeneratingSsh, setIsGeneratingSsh] = useState(false)

  const item = ciphers.find((c) => c.id === selectedCipherId)

  useEffect(() => {
    setIsEditing(false)
    setRevealPassword(false)
    setRevealPrivateKey(false)
    setRevealCardNumber(false)
    setRevealCardCvv(false)
    setRevealCardPin(false)
    setRevealedAdditional({})
    setRevealedCustom({})
    setRevealNotes(false)
  }, [selectedCipherId])

  useEffect(() => {
    if (!item) return
    const subtype = item.data?.itemType || (item.type === "SSH_KEY" ? "ssh" : "login")
    if (subtype !== "login") return

    const d = item.data as DecryptedLoginData
    if (!d?.totpSecret) return

    const updateTotp = () => {
      const now = Date.now()
      setTotpCode(generateTotpCode(d.totpSecret!, now))
      const nextPeriodMs = (Math.floor(now / 1000 / 30) + 1) * 30 * 1000 + 1000
      setNextTotpCode(generateTotpCode(d.totpSecret!, nextPeriodMs))
      setTotpSecondsRemaining(getTotpRemainingSeconds(now))
    }

    updateTotp()
    const interval = setInterval(updateTotp, 1000)
    return () => clearInterval(interval)
  }, [item])

  if (!item) {
    return <div className="hidden h-full flex-1 sm:block" />
  }

  const isTrash = item.deletedAt !== null
  const subtype = item.data?.itemType || (item.type === "SSH_KEY" ? "ssh" : "login")

  const loginData = subtype === "login" ? (item.data as DecryptedLoginData) : null
  const noteData = subtype === "note" ? (item.data as DecryptedNoteData) : null
  const cardData = subtype === "card" ? (item.data as DecryptedCardData) : null
  const sshData = subtype === "ssh" ? (item.data as DecryptedSshKeyData) : null
  const identityData = subtype === "identity" ? (item.data as DecryptedIdentityData) : null
  const otherData = subtype === "other" ? (item.data as DecryptedOtherData) : null

  const activePasswordForStrength = isEditing ? draftPassword : (loginData?.password ?? "")
  const pwdEntropy = activePasswordForStrength ? calculatePasswordEntropy(activePasswordForStrength) : null

  const cardBrand = cardData?.cardNumber
    ? (() => {
        const raw = cardData.cardNumber.replace(/\D/g, "")
        if (raw.startsWith("4")) return "Visa"
        if (/^5[1-5]/.test(raw) || /^2[2-7]/.test(raw)) return "Mastercard"
        if (/^3[47]/.test(raw)) return "Amex"
        if (/^6(?:011|5)/.test(raw)) return "Discover"
        return "Card"
      })()
    : null

  const enterEditMode = () => {
    setDraftTitle(item.title)
    if (subtype === "login" && loginData) {
      setDraftUsername(loginData.username || "")
      setDraftEmail(loginData.email || "")
      setShowEmailField(Boolean(loginData.username && loginData.email))
      setDraftPassword(loginData.password || "")
      setDraftAdditionalPasswords(loginData.additionalPasswords?.map((p) => ({ id: p.id, name: p.name, value: p.value })) || [])
      setDraftUris(
        loginData.uris && loginData.uris.length > 0
          ? loginData.uris.map((u) => ({ uri: u.uri, match: u.match || "BASE_DOMAIN" }))
          : [{ uri: "", match: "BASE_DOMAIN" }]
      )
      setDraftTotpSecret(loginData.totpSecret || "")
      setDraftCustomFields(loginData.customFields ? [...loginData.customFields] : [])
      setDraftNotes(loginData.notes || "")
    } else if (subtype === "note" && noteData) {
      setDraftNoteContent(noteData.notes || "")
    } else if (subtype === "card" && cardData) {
      setDraftCardHolder(cardData.cardHolder || "")
      setDraftCardNumber(cardData.cardNumber || "")
      setDraftCardExp(cardData.cardExp || "")
      setDraftCardCvv(cardData.cardCvv || "")
      setDraftCardPin(cardData.cardPin || "")
      setDraftNotes(cardData.notes || "")
    } else if (subtype === "ssh" && sshData) {
      setDraftSshAlgorithm(sshData.keyType)
      setDraftPublicKey(sshData.publicKey || "")
      setDraftPrivateKey(sshData.privateKey || "")
      setDraftFingerprint(sshData.fingerprint || "")
      setDraftPassphrase(sshData.passphrase || "")
      setDraftNotes(sshData.notes || "")
    } else if (subtype === "identity" && identityData) {
      setDraftFullName(identityData.fullName || "")
      setDraftIdentityEmail(identityData.email || "")
      setDraftPhone(identityData.phone || "")
      setDraftCompany(identityData.company || "")
      setDraftAddress(identityData.address || "")
      setDraftNotes(identityData.notes || "")
    } else if (subtype === "other" && otherData) {
      setDraftCustomFields(otherData.customFields ? [...otherData.customFields] : [])
      setDraftNotes(otherData.notes || "")
    }
    setIsEditing(true)
  }

  const handleSaveEdit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!draftTitle.trim()) {
      toast.error("Please enter a title")
      return
    }

    setIsSaving(true)
    try {
      let payload: DecryptedCipherData

      if (subtype === "login") {
        const validUris = draftUris
          .map((u) => ({ uri: u.uri.trim(), match: u.match || "BASE_DOMAIN" }))
          .filter((u) => u.uri.length > 0)

        const validAdditional = draftAdditionalPasswords
          .filter((p) => p.name.trim() || p.value)
          .map((p) => ({
            id: p.id || crypto.randomUUID(),
            name: p.name.trim() || "Password",
            value: p.value,
          }))

        const validCustom = draftCustomFields.filter((cf) => cf.name.trim())

        payload = {
          itemType: "login",
          username: draftUsername.trim(),
          email: draftEmail.trim() || undefined,
          password: draftPassword,
          additionalPasswords: validAdditional.length > 0 ? validAdditional : undefined,
          uris: validUris,
          totpSecret: draftTotpSecret.trim() ? draftTotpSecret.trim().toUpperCase() : undefined,
          passkey: loginData?.passkey,
          customFields: validCustom.length > 0 ? validCustom : undefined,
          notes: draftNotes.trim() || undefined,
        }
      } else if (subtype === "note") {
        payload = { itemType: "note", notes: draftNoteContent.trim() }
      } else if (subtype === "card") {
        payload = {
          itemType: "card",
          cardHolder: draftCardHolder.trim(),
          cardNumber: draftCardNumber.replace(/\s+/g, ""),
          cardExp: draftCardExp.trim(),
          cardCvv: draftCardCvv.trim(),
          cardPin: draftCardPin.trim() || undefined,
          notes: draftNotes.trim() || undefined,
        }
      } else if (subtype === "ssh") {
        payload = {
          itemType: "ssh",
          keyType: draftSshAlgorithm,
          publicKey: draftPublicKey.trim(),
          privateKey: draftPrivateKey.trim(),
          fingerprint: draftFingerprint.trim() || "SHA256:unknown",
          passphrase: draftPassphrase.trim() || undefined,
          notes: draftNotes.trim() || undefined,
        }
      } else if (subtype === "identity") {
        payload = {
          itemType: "identity",
          fullName: draftFullName.trim(),
          email: draftIdentityEmail.trim(),
          phone: draftPhone.trim(),
          address: draftAddress.trim(),
          company: draftCompany.trim() || undefined,
          notes: draftNotes.trim() || undefined,
        }
      } else {
        payload = {
          itemType: "other",
          customFields: draftCustomFields.filter((cf) => cf.name.trim()),
          notes: draftNotes.trim() || undefined,
        }
      }

      const ok = await updateCipher(item.id, { title: draftTitle.trim(), payload })
      if (ok) {
        setIsEditing(false)
      }
    } finally {
      setIsSaving(false)
    }
  }

  const handleGenerateSsh = async () => {
    setIsGeneratingSsh(true)
    try {
      const generated = await generateSshKeypair(
        draftSshAlgorithm,
        draftTitle ? `${draftTitle.toLowerCase().replace(/\s+/g, "-")}@iris` : "user@iris"
      )
      setDraftPublicKey(generated.publicKeyOpenSsh)
      setDraftPrivateKey(generated.privateKeyPem)
      setDraftFingerprint(generated.fingerprintSha256)
      toast.success(`Generated ${draftSshAlgorithm} keypair`)
    } catch (err: any) {
      toast.error(err?.message || "Failed to generate SSH key")
    } finally {
      setIsGeneratingSsh(false)
    }
  }

  const handleDownloadPrivateKey = (pemContent: string, itemTitle: string) => {
    const filename = `${itemTitle.toLowerCase().replace(/[^a-z0-9]/g, "_")}_id`
    const blob = new Blob([pemContent], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
    toast.success("Private key downloaded")
  }

  const primaryDomain = loginData?.uris?.[0]?.uri ? extractDomain(loginData.uris[0].uri) : null

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col overflow-y-auto">
      {onBack && (
        <div className="flex items-center gap-2 border-b border-(--border) bg-(--surface)/60 px-4 py-2 sm:hidden">
          <Button variant="ghost" size="s" onClick={onBack} startIcon={<IconArrowLeft />}>
            Back to list
          </Button>
        </div>
      )}

      {/* Detail Header */}
      <div className="flex flex-col gap-4 border-b border-(--border) bg-(--surface)/40 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-3.5">
            <CipherIcon item={item} size="lg" />

            <div className="min-w-0 flex-1">
              {isEditing ? (
                <Input
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder={t("titleRequired")}
                  autoFocus
                  className="max-w-md font-semibold"
                />
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <h2 className="truncate text-lg font-bold text-(--foreground)">{item.title}</h2>
                    {!isTrash && (
                      <Button
                        variant="ghost"
                        size="xs"
                        iconOnly
                        onClick={() => toggleFavorite(item.id)}
                        aria-label={item.favorite ? "Unfavorite" : "Favorite"}
                      >
                        {item.favorite ? <IconStarFilled className="text-(--color-warning-vibrant)" /> : <IconStar />}
                      </Button>
                    )}
                  </div>

                  {primaryDomain && (
                    <a
                      href={loginData?.uris?.[0]?.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-0.5 inline-flex items-center gap-1 text-xs text-(--color-grey-vibrant) hover:text-(--foreground)"
                    >
                      <span className="truncate">{loginData?.uris?.[0]?.uri}</span>
                      <IconExternalLink className="size-3 shrink-0" />
                    </a>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {isEditing ? (
              <>
                <Button variant="outline" size="s" onClick={() => setIsEditing(false)} disabled={isSaving} startIcon={<IconX />}>
                  Cancel
                </Button>
                <Button size="s" onClick={() => handleSaveEdit()} disabled={isSaving || !draftTitle.trim()} startIcon={<IconCheck />}>
                  {isSaving ? "Saving..." : "Save"}
                </Button>
              </>
            ) : !isTrash ? (
              <>
                <Button variant="outline" size="s" onClick={enterEditMode} startIcon={<IconPencil />}>
                  Edit
                </Button>
                <Button variant="ghost" size="s" iconOnly onClick={() => deleteCipher(item.id, false)} aria-label={t("moveToTrash")}>
                  <IconTrash className="text-(--color-negative-vibrant)" />
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" size="s" onClick={() => restoreCipher(item.id)} startIcon={<IconRestore />}>
                  Restore
                </Button>
                <Button
                  variant="destructive"
                  size="s"
                  onClick={() => {
                    if (confirm("Are you sure you want to permanently delete this item?")) {
                      deleteCipher(item.id, true)
                    }
                  }}
                  startIcon={<IconTrash />}
                >
                  Delete Permanently
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Grouped Cards Content */}
      <form onSubmit={handleSaveEdit} className="space-y-4 p-5 sm:p-6">
        {subtype === "login" && (isEditing || loginData) && (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">{t("credentials")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {isEditing ? (
                  <>
                    {showEmailField ? (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label size="s">{t("username")}</Label>
                          <Input value={draftUsername} onChange={(e) => setDraftUsername(e.target.value)} placeholder={t("username")} />
                        </div>
                        <div className="space-y-1.5">
                          <Label size="s">{t("email")}</Label>
                          <Input type="email" value={draftEmail} onChange={(e) => setDraftEmail(e.target.value)} placeholder={t("emailAddress")} />
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <Label size="s">{t("usernameOrEmail")}</Label>
                        <Input
                          value={draftUsername || draftEmail}
                          onChange={(e) => {
                            if (draftUsername || !draftEmail) {
                              setDraftUsername(e.target.value)
                            } else {
                              setDraftEmail(e.target.value)
                            }
                          }}
                          placeholder={t("usernameOrEmailAddress")}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => {
                            const currentVal = (draftUsername || draftEmail).trim()
                            if (currentVal && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(currentVal)) {
                              setDraftEmail(currentVal)
                              setDraftUsername("")
                            }
                            setShowEmailField(true)
                          }}
                          startIcon={<IconPlus />}
                        >
                          Add Email
                        </Button>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label size="s">{t("password")}</Label>
                      <PasswordInput
                        revealOnFocus
                        value={draftPassword}
                        onChange={(e) => setDraftPassword(e.target.value)}
                        onFocus={() => setFocusedPasswordId("main")}
                        onBlur={() => setFocusedPasswordId((prev) => (prev === "main" ? null : prev))}
                        placeholder={t("password")}
                        className="font-mono"
                        endAdornment={
                          <InputGroupButton
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => setGeneratorTarget("main")}
                            aria-label={t("generatePassword")}
                          >
                            <IconSparkles className="size-3.5" />
                          </InputGroupButton>
                        }
                      />
                      {pwdEntropy && (
                        <PasswordStrength
                          title={`Password strength • ${pwdEntropy.score100}/100`}
                          strengthLabel={pwdEntropy.label}
                          score={pwdEntropy.strengthLevel}
                          rules={pwdEntropy.rules}
                          showRules={focusedPasswordId === "main"}
                          shuffleSeed={draftPassword}
                        />
                      )}
                    </div>

                    {draftAdditionalPasswords.map((ap, idx) => {
                      const apEntropy = ap.value ? calculatePasswordEntropy(ap.value) : null
                      return (
                        <div key={ap.id} className="flex items-start gap-2 pt-1">
                          <Input
                            size="s"
                            value={ap.name}
                            onChange={(e) => {
                              const copy = [...draftAdditionalPasswords]
                              copy[idx]!.name = e.target.value
                              setDraftAdditionalPasswords(copy)
                            }}
                            placeholder={t("passwordName")}
                            className="w-1/3"
                          />
                          <div className="min-w-0 flex-1 space-y-2">
                            <PasswordInput
                              size="s"
                              revealOnFocus
                              value={ap.value}
                              onChange={(e) => {
                                const copy = [...draftAdditionalPasswords]
                                copy[idx]!.value = e.target.value
                                setDraftAdditionalPasswords(copy)
                              }}
                              onFocus={() => setFocusedPasswordId(ap.id)}
                              onBlur={() => setFocusedPasswordId((prev) => (prev === ap.id ? null : prev))}
                              placeholder={t("password")}
                              className="font-mono"
                              endAdornment={
                                <InputGroupButton
                                  type="button"
                                  variant="ghost"
                                  size="icon-xs"
                                  onClick={() => setGeneratorTarget(ap.id)}
                                  aria-label={t("generatePassword")}
                                >
                                  <IconSparkles className="size-3.5" />
                                </InputGroupButton>
                              }
                            />
                            {apEntropy && (
                              <PasswordStrength
                                title={`Password strength • ${apEntropy.score100}/100`}
                                strengthLabel={apEntropy.label}
                                score={apEntropy.strengthLevel}
                                rules={apEntropy.rules}
                                showRules={focusedPasswordId === ap.id}
                                shuffleSeed={ap.value}
                              />
                            )}
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            iconOnly
                            onClick={() => setDraftAdditionalPasswords(draftAdditionalPasswords.filter((_, i) => i !== idx))}
                            aria-label={t("removePassword")}
                          >
                            <IconTrash className="text-(--color-negative-vibrant)" />
                          </Button>
                        </div>
                      )
                    })}

                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() =>
                        setDraftAdditionalPasswords([...draftAdditionalPasswords, { id: crypto.randomUUID(), name: "", value: "" }])
                      }
                      startIcon={<IconPlus />}
                    >
                      Add Password
                    </Button>
                  </>
                ) : (
                  loginData && (
                    <>
                      {loginData.username && (
                        <div className="flex items-center justify-between border-b border-(--border)/40 py-1 last:border-0">
                          <div>
                            <Text size="xs" color="muted">
                              {!loginData.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginData.username) ? "Email" : "Username"}
                            </Text>
                            <Text size="s" weight="semibold">
                              {loginData.username}
                            </Text>
                          </div>
                          <Button variant="ghost" size="s" iconOnly onClick={() => copySensitiveText(loginData.username, "Username")} aria-label={t("copyUsername")}>
                            <IconCopy />
                          </Button>
                        </div>
                      )}

                      {loginData.email && (
                        <div className="flex items-center justify-between border-b border-(--border)/40 py-1 last:border-0">
                          <div>
                            <Text size="xs" color="muted">
                              {t("email")}
                            </Text>
                            <Text size="s" weight="semibold">
                              {loginData.email}
                            </Text>
                          </div>
                          <Button variant="ghost" size="s" iconOnly onClick={() => copySensitiveText(loginData.email!, "Email")} aria-label={t("copyEmail")}>
                            <IconCopy />
                          </Button>
                        </div>
                      )}

                      {loginData.password && (
                        <div className="space-y-2 py-1">
                          <div className="flex items-center justify-between gap-2">
                            <div
                              tabIndex={0}
                              onFocus={() => setRevealPassword(true)}
                              onBlur={() => setRevealPassword(false)}
                              className="min-w-0 flex-1 cursor-pointer rounded-lg outline-none"
                            >
                              <Text size="xs" color="muted">
                                {t("password")}
                              </Text>
                              <p className="font-mono text-sm font-semibold break-all text-(--foreground)">
                                {revealPassword ? loginData.password : "••••••••••••••••"}
                              </p>
                            </div>
                            <Button variant="ghost" size="s" iconOnly onClick={() => copySensitiveText(loginData.password, "Password")} aria-label={t("copyPassword")}>
                              <IconCopy />
                            </Button>
                          </div>

                          {pwdEntropy && (
                            <PasswordStrength
                              title={`Password strength • ${pwdEntropy.score100}/100`}
                              strengthLabel={pwdEntropy.label}
                              score={pwdEntropy.strengthLevel}
                              rules={pwdEntropy.rules}
                              onlyShowImprovements={pwdEntropy.improvements.length > 0}
                              showRules={revealPassword}
                              shuffleSeed={loginData.password}
                            />
                          )}
                        </div>
                      )}

                      {loginData.additionalPasswords?.map((ap) => {
                        const isRevealed = Boolean(revealedAdditional[ap.id])
                        const apEntropy = ap.value ? calculatePasswordEntropy(ap.value) : null
                        return (
                          <div key={ap.id} className="space-y-2 border-t border-(--border)/40 py-1 pt-2">
                            <div className="flex items-center justify-between gap-2">
                              <div
                                tabIndex={0}
                                onFocus={() => setRevealedAdditional((prev) => ({ ...prev, [ap.id]: true }))}
                                onBlur={() => setRevealedAdditional((prev) => ({ ...prev, [ap.id]: false }))}
                                className="min-w-0 flex-1 cursor-pointer rounded-lg outline-none"
                              >
                                <Text size="xs" color="muted">
                                  {ap.name || "Password"}
                                </Text>
                                <p className="font-mono text-sm font-semibold break-all text-(--foreground)">
                                  {isRevealed ? ap.value : "••••••••••••"}
                                </p>
                              </div>
                              <Button variant="ghost" size="s" iconOnly onClick={() => copySensitiveText(ap.value, ap.name || "Password")} aria-label={t("copyPassword")}>
                                <IconCopy />
                              </Button>
                            </div>
                            {apEntropy && (
                              <PasswordStrength
                                title={`Password strength • ${apEntropy.score100}/100`}
                                strengthLabel={apEntropy.label}
                                score={apEntropy.strengthLevel}
                                rules={apEntropy.rules}
                                onlyShowImprovements={apEntropy.improvements.length > 0}
                                showRules={isRevealed}
                                shuffleSeed={ap.value}
                              />
                            )}
                          </div>
                        )
                      })}
                    </>
                  )
                )}
              </CardContent>
            </Card>

            {isEditing ? (
              <Card>
                <CardHeader>
                  <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">
                    2-Step Verification (TOTP)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <PasswordInput
                    revealOnFocus
                    value={draftTotpSecret}
                    onChange={(e) => setDraftTotpSecret(e.target.value)}
                    placeholder={t("totpSecretPlaceholder")}
                    className="font-mono uppercase"
                  />
                </CardContent>
              </Card>
            ) : (
              loginData?.totpSecret && (
                <Card size="s">
                  <CardContent className="flex items-center justify-between gap-4">
                    <div className="min-w-0 space-y-2">
                      <span className="block text-xs font-bold tracking-wider text-(--color-grey-vibrant) uppercase">
                        TOTP Code
                      </span>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => copySensitiveText(totpCode, "2FA Code")}
                          title={t("clickToCopyCode")}
                          className="cursor-pointer rounded-xl border border-(--border) bg-(--accent)/40 px-3.5 py-1.5 font-mono text-2xl font-bold tracking-[0.18em] text-(--foreground) tabular-nums transition-colors hover:border-(--color-primary-vibrant)/50 hover:bg-(--accent)/70 active:scale-[0.98]"
                        >
                          {totpCode.slice(0, 3)} {totpCode.slice(3)}
                        </button>
                        {nextTotpCode && (
                          <button
                            type="button"
                            onClick={() => copySensitiveText(nextTotpCode, "Next 2FA Code")}
                            title={t("clickToCopyNextCode")}
                            className="cursor-pointer rounded-lg border border-transparent px-2 py-1 text-xs text-(--color-grey-vibrant) transition-colors hover:border-(--border) hover:bg-(--accent)/40 hover:text-(--foreground)"
                          >
                            Next:{" "}
                            <span className="font-mono font-semibold tabular-nums">
                              {nextTotpCode.slice(0, 3)} {nextTotpCode.slice(3)}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>

                    <ProgressRing
                      value={totpSecondsRemaining}
                      maxValue={30}
                      size="m"
                      variant={totpSecondsRemaining <= 5 ? "negative" : totpSecondsRemaining <= 10 ? "warning" : "primary"}
                      label={`${totpSecondsRemaining}s`}
                    />
                  </CardContent>
                </Card>
              )
            )}

            {loginData?.passkey && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">{t("passkey")}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3 rounded-xl border border-(--border) bg-(--accent)/30 p-3">
                    <div className="flex size-9 items-center justify-center rounded-xl border border-(--border) bg-(--surface) text-(--foreground)">
                      <IconFingerprint className="size-5" />
                    </div>
                    <div>
                      <Text size="s" weight="semibold">
                        {loginData.passkey.rpId}
                      </Text>
                      <Text size="xs" color="muted">
                        Created: {loginData.passkey.createdAt ? new Date(loginData.passkey.createdAt).toLocaleDateString() : "Saved"}
                      </Text>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {isEditing ? (
              <Card>
                <CardHeader>
                  <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">{t("addresses")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {draftUris.map((u, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <IconLink className="size-4 shrink-0 text-(--color-grey-vibrant)" />
                      <Input
                        value={u.uri}
                        onChange={(e) => {
                          const next = [...draftUris]
                          next[i] = { ...next[i]!, uri: e.target.value }
                          setDraftUris(next)
                        }}
                        placeholder="https://example.com"
                        className="flex-1"
                      />
                      <Select
                        value={u.match || "BASE_DOMAIN"}
                        onValueChange={(v) => {
                          const next = [...draftUris]
                          next[i] = { ...next[i]!, match: v as BitwardenUriMatch }
                          setDraftUris(next)
                        }}
                      >
                        <SelectTrigger className="w-36">
                          <SelectValue>{BITWARDEN_MATCH_LABELS[u.match || "BASE_DOMAIN"]}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(BITWARDEN_MATCH_LABELS).map(([val, label]) => (
                            <SelectItem key={val} value={val}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        type="button"
                        variant="ghost"
                        size="s"
                        iconOnly
                        onClick={() =>
                          setDraftUris(draftUris.length === 1 ? [{ uri: "", match: "BASE_DOMAIN" }] : draftUris.filter((_, idx) => idx !== i))
                        }
                        aria-label={t("removeAddress")}
                      >
                        <IconTrash className="text-(--color-negative-vibrant)" />
                      </Button>
                    </div>
                  ))}
                  <Button type="button" variant="ghost" size="xs" onClick={() => setDraftUris([...draftUris, { uri: "", match: "BASE_DOMAIN" }])} startIcon={<IconPlus />}>
                    Add Address
                  </Button>
                </CardContent>
              </Card>
            ) : (
              loginData?.uris &&
              loginData.uris.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">{t("addresses")}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1.5">
                    {loginData.uris.map((u, i) => (
                      <div key={i} className="flex items-center justify-between rounded-xl border border-(--border)/60 bg-(--accent)/25 px-3 py-2 text-xs">
                        <a href={u.uri} target="_blank" rel="noopener noreferrer" className="truncate text-(--foreground) hover:underline">
                          {u.uri}
                        </a>
                        <IconExternalLink className="size-3.5 shrink-0 text-(--color-grey-vibrant)" />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )
            )}
          </>
        )}

        {subtype === "note" && (isEditing || noteData) && (
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">{t("secureNote")}</CardTitle>
              {!isEditing && noteData && (
                <Button type="button" variant="ghost" size="xs" onClick={() => copySensitiveText(noteData.notes, "Note")} startIcon={<IconCopy />}>
                  Copy
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {!revealNotes ? (
                <button
                  type="button"
                  onFocus={() => setRevealNotes(true)}
                  onClick={() => setRevealNotes(true)}
                  className="w-full cursor-pointer rounded-xl border border-(--border)/60 bg-(--accent)/25 p-4 text-start font-mono text-xs text-(--color-grey-vibrant) transition-colors hover:bg-(--accent)/40 hover:text-(--foreground)"
                >
                  ••••••••••••••••••••••••••••••••
                </button>
              ) : isEditing ? (
                <Textarea
                  autoFocus
                  value={draftNoteContent}
                  onChange={(e) => setDraftNoteContent(e.target.value)}
                  onBlur={() => setRevealNotes(false)}
                  placeholder={t("notesPlaceholder")}
                  rows={10}
                  className="font-mono"
                />
              ) : (
                <div
                  tabIndex={0}
                  onBlur={() => setRevealNotes(false)}
                  className="rounded-xl border border-(--border)/60 bg-(--background)/50 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-(--foreground) outline-none select-text"
                >
                  {noteData?.notes || "(Empty note)"}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {subtype === "card" && (isEditing || cardData) && (
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">{t("paymentCard")}</CardTitle>
              {cardBrand && (
                <Badge variant="outline" size="s">
                  {cardBrand}
                </Badge>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              {isEditing ? (
                <>
                  <div className="space-y-1.5">
                    <Label size="s">{t("cardholderName")}</Label>
                    <Input value={draftCardHolder} onChange={(e) => setDraftCardHolder(e.target.value)} className="uppercase" />
                  </div>
                  <div className="space-y-1.5">
                    <Label size="s">{t("cardNumber")}</Label>
                    <Input value={draftCardNumber} onChange={(e) => setDraftCardNumber(e.target.value)} className="font-mono" />
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label size="s">{t("expires")}</Label>
                      <Input value={draftCardExp} onChange={(e) => setDraftCardExp(e.target.value)} maxLength={5} className="font-mono" />
                    </div>
                    <div className="space-y-1.5">
                      <Label size="s">{t("securityCode")}</Label>
                      <PasswordInput revealOnFocus value={draftCardCvv} onChange={(e) => setDraftCardCvv(e.target.value)} maxLength={4} className="font-mono" />
                    </div>
                    <div className="col-span-2 space-y-1.5 sm:col-span-1">
                      <Label size="s">{t("cardPin")}</Label>
                      <PasswordInput revealOnFocus value={draftCardPin} onChange={(e) => setDraftCardPin(e.target.value)} maxLength={8} className="font-mono" />
                    </div>
                  </div>
                </>
              ) : (
                cardData && (
                  <>
                    {cardData.cardHolder && (
                      <div className="flex items-center justify-between border-b border-(--border)/40 py-1">
                        <div>
                          <Text size="xs" color="muted">
                            {t("cardholderName")}
                          </Text>
                          <Text size="s" weight="semibold" className="uppercase">
                            {cardData.cardHolder}
                          </Text>
                        </div>
                        <Button variant="ghost" size="s" iconOnly onClick={() => copySensitiveText(cardData.cardHolder, "Cardholder")}>
                          <IconCopy />
                        </Button>
                      </div>
                    )}

                    {cardData.cardNumber && (
                      <div className="flex items-center justify-between border-b border-(--border)/40 py-1">
                        <div
                          tabIndex={0}
                          onFocus={() => setRevealCardNumber(true)}
                          onBlur={() => setRevealCardNumber(false)}
                          className="min-w-0 flex-1 cursor-pointer rounded-lg outline-none"
                        >
                          <Text size="xs" color="muted">
                            {t("cardNumber")}
                          </Text>
                          <p className="font-mono text-sm font-semibold text-(--foreground)">
                            {revealCardNumber ? cardData.cardNumber.replace(/(.{4})/g, "$1 ").trim() : `•••• •••• •••• ${cardData.cardNumber.slice(-4)}`}
                          </p>
                        </div>
                        <Button variant="ghost" size="s" iconOnly onClick={() => copySensitiveText(cardData.cardNumber, "Card Number")} aria-label={t("copyCardNumber")}>
                          <IconCopy />
                        </Button>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3 py-1">
                      <div>
                        <Text size="xs" color="muted">
                          {t("expires")}
                        </Text>
                        <p className="font-mono text-sm font-semibold text-(--foreground)">{cardData.cardExp || "••/••"}</p>
                      </div>

                      <div className="flex items-center justify-between">
                        <div
                          tabIndex={0}
                          onFocus={() => setRevealCardCvv(true)}
                          onBlur={() => setRevealCardCvv(false)}
                          className="min-w-0 flex-1 cursor-pointer rounded-lg outline-none"
                        >
                          <Text size="xs" color="muted">
                            Security Code (CVV)
                          </Text>
                          <p className="font-mono text-sm font-semibold text-(--foreground)">{revealCardCvv ? cardData.cardCvv : "•••"}</p>
                        </div>
                        <Button variant="ghost" size="s" iconOnly onClick={() => copySensitiveText(cardData.cardCvv, "CVV")} aria-label={t("copyCvv")}>
                          <IconCopy />
                        </Button>
                      </div>
                    </div>

                    {cardData.cardPin && (
                      <div className="flex items-center justify-between border-t border-(--border)/40 pt-2">
                        <div
                          tabIndex={0}
                          onFocus={() => setRevealCardPin(true)}
                          onBlur={() => setRevealCardPin(false)}
                          className="min-w-0 flex-1 cursor-pointer rounded-lg outline-none"
                        >
                          <Text size="xs" color="muted">
                            {t("cardPin")}
                          </Text>
                          <p className="font-mono text-sm font-semibold text-(--foreground)">{revealCardPin ? cardData.cardPin : "••••"}</p>
                        </div>
                        <Button variant="ghost" size="s" iconOnly onClick={() => copySensitiveText(cardData.cardPin!, "PIN")} aria-label={t("copyPin")}>
                          <IconCopy />
                        </Button>
                      </div>
                    )}
                  </>
                )
              )}
            </CardContent>
          </Card>
        )}

        {subtype === "ssh" && (isEditing || sshData) && (
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">{t("sshKeypair")}</CardTitle>
              {isEditing ? (
                <Button type="button" variant="outline" size="xs" onClick={handleGenerateSsh} disabled={isGeneratingSsh} startIcon={<IconSparkles />}>
                  {isGeneratingSsh ? "Generating..." : "Regenerate"}
                </Button>
              ) : (
                sshData && (
                  <Badge variant="outline" size="s">
                    {sshData.keyType}
                  </Badge>
                )
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              {isEditing ? (
                <>
                  <div className="space-y-1.5">
                    <Label size="s">{t("algorithm")}</Label>
                    <Select value={draftSshAlgorithm} onValueChange={(v) => setDraftSshAlgorithm(v as SshKeyAlgorithm)}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ED25519">ED25519 (Recommended)</SelectItem>
                        <SelectItem value="RSA_2048">RSA 2048</SelectItem>
                        <SelectItem value="RSA_4096">RSA 4096</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label size="s">{t("publicKey")}</Label>
                    <Textarea value={draftPublicKey} onChange={(e) => setDraftPublicKey(e.target.value)} rows={2} className="font-mono" />
                  </div>
                  <div className="space-y-1.5">
                    <Label size="s">Private Key (PEM)</Label>
                    <Textarea value={draftPrivateKey} onChange={(e) => setDraftPrivateKey(e.target.value)} rows={4} className="font-mono" />
                  </div>
                  <div className="space-y-1.5">
                    <Label size="s">Passphrase (Optional)</Label>
                    <PasswordInput revealOnFocus value={draftPassphrase} onChange={(e) => setDraftPassphrase(e.target.value)} />
                  </div>
                </>
              ) : (
                sshData && (
                  <>
                    <div className="flex items-center justify-between border-b border-(--border)/40 py-1">
                      <div className="min-w-0 flex-1">
                        <Text size="xs" color="muted">
                          Fingerprint
                        </Text>
                        <p className="truncate font-mono text-xs font-semibold text-(--foreground)">{sshData.fingerprint}</p>
                      </div>
                      <Button variant="ghost" size="s" iconOnly onClick={() => copySensitiveText(sshData.fingerprint, "Fingerprint")}>
                        <IconCopy />
                      </Button>
                    </div>

                    <div className="space-y-1.5 py-1">
                      <div className="flex items-center justify-between">
                        <Text size="xs" color="muted">
                          {t("publicKey")}
                        </Text>
                        <Button variant="ghost" size="xs" onClick={() => copySensitiveText(sshData.publicKey, "Public Key")} startIcon={<IconCopy />}>
                          Copy
                        </Button>
                      </div>
                      <div className="max-h-24 overflow-y-auto rounded-xl border border-(--border)/60 bg-(--background)/50 p-3 font-mono text-[11px] text-(--foreground)">
                        {sshData.publicKey}
                      </div>
                    </div>

                    {sshData.privateKey && (
                      <div className="space-y-1.5 py-1">
                        <div className="flex items-center justify-between">
                          <Text size="xs" color="muted">
                            Private Key (PEM)
                          </Text>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="xs" onClick={() => copySensitiveText(sshData.privateKey, "Private Key")} startIcon={<IconCopy />}>
                              Copy
                            </Button>
                            <Button variant="ghost" size="xs" onClick={() => handleDownloadPrivateKey(sshData.privateKey, item.title)} startIcon={<IconDownload />}>
                              Download
                            </Button>
                          </div>
                        </div>
                        {revealPrivateKey ? (
                          <div
                            tabIndex={0}
                            onBlur={() => setRevealPrivateKey(false)}
                            className="max-h-36 overflow-y-auto rounded-xl border border-(--border)/60 bg-(--background)/50 p-3 font-mono text-[10px] text-(--foreground) outline-none"
                          >
                            {sshData.privateKey}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onFocus={() => setRevealPrivateKey(true)}
                            onClick={() => setRevealPrivateKey(true)}
                            className="w-full cursor-pointer rounded-xl border border-(--border)/60 bg-(--accent)/25 p-2.5 text-start font-mono text-xs text-(--color-grey-vibrant) transition-colors hover:bg-(--accent)/40 hover:text-(--foreground)"
                          >
                            ••••••••••••••••••••••••••••••••••••••••
                          </button>
                        )}
                      </div>
                    )}
                  </>
                )
              )}
            </CardContent>
          </Card>
        )}

        {subtype === "identity" && (isEditing || identityData) && (
          <Card>
            <CardHeader>
              <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">{t("personalIdentity")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {isEditing ? (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label size="s">{t("fullName")}</Label>
                      <Input value={draftFullName} onChange={(e) => setDraftFullName(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label size="s">{t("email")}</Label>
                      <Input type="email" value={draftIdentityEmail} onChange={(e) => setDraftIdentityEmail(e.target.value)} />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label size="s">{t("phoneNumber")}</Label>
                      <Input value={draftPhone} onChange={(e) => setDraftPhone(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label size="s">{t("company")}</Label>
                      <Input value={draftCompany} onChange={(e) => setDraftCompany(e.target.value)} />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label size="s">{t("address")}</Label>
                    <Input value={draftAddress} onChange={(e) => setDraftAddress(e.target.value)} />
                  </div>
                </>
              ) : (
                identityData && (
                  <>
                    {identityData.fullName && (
                      <div className="flex items-center justify-between border-b border-(--border)/40 py-1">
                        <div>
                          <Text size="xs" color="muted">
                            {t("fullName")}
                          </Text>
                          <Text size="s" weight="semibold">
                            {identityData.fullName}
                          </Text>
                        </div>
                        <Button variant="ghost" size="s" iconOnly onClick={() => copySensitiveText(identityData.fullName, "Name")}>
                          <IconCopy />
                        </Button>
                      </div>
                    )}
                    {identityData.email && (
                      <div className="flex items-center justify-between border-b border-(--border)/40 py-1">
                        <div>
                          <Text size="xs" color="muted">
                            {t("email")}
                          </Text>
                          <Text size="s" weight="semibold">
                            {identityData.email}
                          </Text>
                        </div>
                        <Button variant="ghost" size="s" iconOnly onClick={() => copySensitiveText(identityData.email, "Email")}>
                          <IconCopy />
                        </Button>
                      </div>
                    )}
                    {identityData.phone && (
                      <div className="flex items-center justify-between border-b border-(--border)/40 py-1">
                        <div>
                          <Text size="xs" color="muted">
                            Phone
                          </Text>
                          <Text size="s" weight="semibold">
                            {identityData.phone}
                          </Text>
                        </div>
                        <Button variant="ghost" size="s" iconOnly onClick={() => copySensitiveText(identityData.phone, "Phone")}>
                          <IconCopy />
                        </Button>
                      </div>
                    )}
                    {identityData.address && (
                      <div className="flex items-center justify-between py-1">
                        <div>
                          <Text size="xs" color="muted">
                            {t("address")}
                          </Text>
                          <Text size="s" weight="semibold">
                            {identityData.address}
                          </Text>
                        </div>
                        <Button variant="ghost" size="s" iconOnly onClick={() => copySensitiveText(identityData.address, "Address")}>
                          <IconCopy />
                        </Button>
                      </div>
                    )}
                  </>
                )
              )}
            </CardContent>
          </Card>
        )}

        {/* Custom Fields */}
        {(isEditing && (subtype === "login" || subtype === "other")) ||
        (!isEditing &&
          ((subtype === "login" && loginData?.customFields?.length) ||
            (subtype === "other" && otherData?.customFields?.length))) ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">{t("customFields")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {isEditing ? (
                <>
                  {draftCustomFields.map((cf, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Input
                        size="s"
                        value={cf.name}
                        onChange={(e) => {
                          const next = [...draftCustomFields]
                          next[i] = { ...next[i]!, name: e.target.value }
                          setDraftCustomFields(next)
                        }}
                        placeholder={t("fieldName")}
                        className="w-1/3"
                      />
                      <Input
                        size="s"
                        type={cf.isHidden ? "password" : "text"}
                        value={cf.value}
                        onChange={(e) => {
                          const next = [...draftCustomFields]
                          next[i] = { ...next[i]!, value: e.target.value }
                          setDraftCustomFields(next)
                        }}
                        placeholder={t("fieldValue")}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        iconOnly
                        onClick={() => setDraftCustomFields(draftCustomFields.filter((_, idx) => idx !== i))}
                        aria-label={t("removeCustomField")}
                      >
                        <IconTrash className="text-(--color-negative-vibrant)" />
                      </Button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => setDraftCustomFields([...draftCustomFields, { name: "", value: "", isHidden: false }])}
                    startIcon={<IconPlus />}
                  >
                    Add Custom Field
                  </Button>
                </>
              ) : (
                ((subtype === "login" ? loginData?.customFields : otherData?.customFields) ?? []).map((cf, idx) => {
                  const isRevealed = Boolean(revealedCustom[idx])
                  return (
                    <div key={idx} className="flex items-center justify-between border-b border-(--border)/40 py-1 last:border-0">
                      <div
                        tabIndex={cf.isHidden ? 0 : undefined}
                        onFocus={cf.isHidden ? () => setRevealedCustom((prev) => ({ ...prev, [idx]: true })) : undefined}
                        onBlur={cf.isHidden ? () => setRevealedCustom((prev) => ({ ...prev, [idx]: false })) : undefined}
                        className={cn("min-w-0 flex-1 rounded-lg outline-none", cf.isHidden && "cursor-pointer")}
                      >
                        <Text size="xs" color="muted">
                          {cf.name}
                        </Text>
                        <Text size="s" weight="semibold">
                          {cf.isHidden && !isRevealed ? "••••••••••••" : cf.value}
                        </Text>
                      </div>
                      <Button variant="ghost" size="s" iconOnly onClick={() => copySensitiveText(cf.value, cf.name)} aria-label={`Copy ${cf.name}`}>
                        <IconCopy />
                      </Button>
                    </div>
                  )
                })
              )}
            </CardContent>
          </Card>
        ) : null}

        {/* Notes (for non-note types) */}
        {subtype !== "note" && (isEditing || (item.data as any)?.notes) && (
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">{t("notes")}</CardTitle>
              {!isEditing && (
                <Button type="button" variant="ghost" size="xs" onClick={() => copySensitiveText((item.data as any).notes, "Note")} startIcon={<IconCopy />}>
                  Copy
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {!revealNotes ? (
                <button
                  type="button"
                  onFocus={() => setRevealNotes(true)}
                  onClick={() => setRevealNotes(true)}
                  className="w-full cursor-pointer rounded-xl border border-(--border)/60 bg-(--accent)/25 p-3 text-start font-mono text-xs text-(--color-grey-vibrant) transition-colors hover:bg-(--accent)/40 hover:text-(--foreground)"
                >
                  ••••••••••••••••••••••••••••••••
                </button>
              ) : isEditing ? (
                <Textarea
                  autoFocus
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  onBlur={() => setRevealNotes(false)}
                  placeholder={t("optionalNotes")}
                  rows={3}
                />
              ) : (
                <div
                  tabIndex={0}
                  onBlur={() => setRevealNotes(false)}
                  className="rounded-xl border border-(--border)/60 bg-(--accent)/25 p-3 text-xs leading-relaxed whitespace-pre-wrap text-(--foreground) outline-none select-text"
                >
                  {(item.data as any).notes}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Metadata Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">{t("metadata")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between text-(--color-grey-vibrant)">
              <span>{t("lastModified")}</span>
              <span className="font-medium text-(--foreground)">{new Date(item.updatedAt).toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between text-(--color-grey-vibrant)">
              <span>{t("created")}</span>
              <span className="font-medium text-(--foreground)">{new Date(item.createdAt).toLocaleString()}</span>
            </div>
          </CardContent>
        </Card>
      </form>

      <PassGeneratorDialog
        isOpen={generatorTarget !== null}
        onOpenChange={(open) => {
          if (!open) setGeneratorTarget(null)
        }}
        onApplyPassword={(gen: string) => {
          if (generatorTarget === "main") {
            setDraftPassword(gen)
          } else if (generatorTarget) {
            setDraftAdditionalPasswords((prev) =>
              prev.map((ap) => (ap.id === generatorTarget ? { ...ap, value: gen } : ap))
            )
          }
          setGeneratorTarget(null)
        }}
      />
    </div>
  )
}
