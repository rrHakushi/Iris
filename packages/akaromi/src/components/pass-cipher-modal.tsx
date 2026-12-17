"use client"

import React, { useState, useEffect, useMemo } from "react"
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetContent,
  SheetTitle,
  Text,
  Textarea,
  toast,
} from "@NamelessLiberty/hephaestus"
import {
  IconCheck,
  IconCreditCard,
  IconEye,
  IconEyeOff,
  IconFileText,
  IconFingerprint,
  IconId,
  IconKey,
  IconLink,
  IconNote,
  IconPlus,
  IconShieldCheck,
  IconSparkles,
  IconTerminal2,
  IconTrash,
  IconX,
} from "@NamelessLiberty/hephaestus/icons"
import { generateSshKeypair, type SshKeyAlgorithm } from "@NamelessLiberty/akaromi/lib/pass-ssh"
import { BITWARDEN_MATCH_LABELS } from "@NamelessLiberty/akaromi/lib/pass-matching"
import { calculatePasswordEntropy } from "@NamelessLiberty/akaromi/lib/pass-generator"
import { PassGeneratorDialog } from "./pass-generator-dialog"
import type {
  AkaromiSubtype,
  BitwardenUriMatch,
  DecryptedCardData,
  DecryptedCipherData,
  DecryptedIdentityData,
  DecryptedLoginData,
  DecryptedNoteData,
  DecryptedOtherData,
  DecryptedSshKeyData,
  LoginUri,
  PassCipherType,
  PasskeyData,
} from "@NamelessLiberty/akaromi/lib/pass-types"
import { useTranslations } from "next-intl"

interface PassCipherModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editCipherId?: string | null
  initialSubtype?: AkaromiSubtype
}

export function PassCipherModal({ open, onOpenChange, editCipherId, initialSubtype = "login" }: PassCipherModalProps) {
  const t = useTranslations("akaromi.cipher")
  const { ciphers, createCipher, updateCipher } = usePass()

  const isEditing = Boolean(editCipherId)
  const existingCipher = ciphers.find((c) => c.id === editCipherId)

  const [subtype, setSubtype] = useState<AkaromiSubtype>(initialSubtype)
  const [title, setTitle] = useState("")

  // 1. Login State
  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [showEmailField, setShowEmailField] = useState(false)
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [additionalPasswords, setAdditionalPasswords] = useState<{ id: string; name: string; value: string }[]>([])
  const [uris, setUris] = useState<LoginUri[]>([{ uri: "", match: "BASE_DOMAIN" }])
  const [totpSecret, setTotpSecret] = useState("")
  const [passkey, setPasskey] = useState<PasskeyData | null>(null)

  // 2. Note State
  const [noteContent, setNoteContent] = useState("")

  // 3. Card State
  const [cardHolder, setCardHolder] = useState("")
  const [cardNumber, setCardNumber] = useState("")
  const [cardExp, setCardExp] = useState("")
  const [cardCvv, setCardCvv] = useState("")
  const [cardPin, setCardPin] = useState("")

  // 4. SSH Key State
  const [sshAlgorithm, setSshAlgorithm] = useState<SshKeyAlgorithm>("ED25519")
  const [publicKey, setPublicKey] = useState("")
  const [privateKey, setPrivateKey] = useState("")
  const [fingerprint, setFingerprint] = useState("")
  const [passphrase, setPassphrase] = useState("")
  const [showPrivateKey, setShowPrivateKey] = useState(false)
  const [isGeneratingSsh, setIsGeneratingSsh] = useState(false)

  // 5. Identity State
  const [fullName, setFullName] = useState("")
  const [identityEmail, setIdentityEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [address, setAddress] = useState("")
  const [company, setCompany] = useState("")

  // 6. Custom Fields & Shared Notes
  const [customFields, setCustomFields] = useState<{ name: string; value: string; isHidden?: boolean }[]>([])
  const [notes, setNotes] = useState("")

  const [generatorTarget, setGeneratorTarget] = useState<"main" | string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [focusedPasswordId, setFocusedPasswordId] = useState<string | null>(null)

  const pwdEntropy = useMemo(() => calculatePasswordEntropy(password), [password])

  const cardBrand = useMemo(() => {
    const raw = cardNumber.replace(/\D/g, "")
    if (raw.startsWith("4")) return "Visa"
    if (/^5[1-5]/.test(raw) || /^2[2-7]/.test(raw)) return "Mastercard"
    if (/^3[47]/.test(raw)) return "Amex"
    if (/^6(?:011|5)/.test(raw)) return "Discover"
    return null
  }, [cardNumber])

  useEffect(() => {
    if (existingCipher) {
      setTitle(existingCipher.title)
      const rawSubtype = existingCipher.data?.itemType || (existingCipher.type === "SSH_KEY" ? "ssh" : "login")
      setSubtype(rawSubtype)

      if (rawSubtype === "login") {
        const d = existingCipher.data as DecryptedLoginData
        setUsername(d.username || "")
        setEmail(d.email || "")
        setShowEmailField(Boolean(d.username && d.email))
        setPassword(d.password || "")
        setAdditionalPasswords(d.additionalPasswords?.map((p) => ({ id: p.id, name: p.name, value: p.value })) || [])
        setUris(
          d.uris && d.uris.length > 0
            ? d.uris.map((u) => ({ uri: u.uri, match: u.match || "BASE_DOMAIN" }))
            : [{ uri: "", match: "BASE_DOMAIN" }]
        )
        setTotpSecret(d.totpSecret || "")
        setPasskey(d.passkey || null)
        setNotes(d.notes || "")
        setCustomFields(d.customFields || [])
      } else if (rawSubtype === "note") {
        const d = existingCipher.data as DecryptedNoteData
        setNoteContent(d.notes || "")
      } else if (rawSubtype === "card") {
        const d = existingCipher.data as DecryptedCardData
        setCardHolder(d.cardHolder || "")
        setCardNumber(d.cardNumber || "")
        setCardExp(d.cardExp || "")
        setCardCvv(d.cardCvv || "")
        setCardPin(d.cardPin || "")
        setNotes(d.notes || "")
      } else if (rawSubtype === "ssh") {
        const d = existingCipher.data as DecryptedSshKeyData
        setSshAlgorithm(d.keyType)
        setPublicKey(d.publicKey || "")
        setPrivateKey(d.privateKey || "")
        setFingerprint(d.fingerprint || "")
        setPassphrase(d.passphrase || "")
        setNotes(d.notes || "")
      } else if (rawSubtype === "identity") {
        const d = existingCipher.data as DecryptedIdentityData
        setFullName(d.fullName || "")
        setIdentityEmail(d.email || "")
        setPhone(d.phone || "")
        setAddress(d.address || "")
        setCompany(d.company || "")
        setNotes(d.notes || "")
      } else if (rawSubtype === "other") {
        const d = existingCipher.data as DecryptedOtherData
        setCustomFields(d.customFields || [])
        setNotes(d.notes || "")
      }
    } else {
      setSubtype(initialSubtype)
      setTitle("")
      setUsername("")
      setEmail("")
      setShowEmailField(false)
      setPassword("")
      setAdditionalPasswords([])
      setUris([{ uri: "", match: "BASE_DOMAIN" }])
      setTotpSecret("")
      setPasskey(null)
      setNoteContent("")
      setCardHolder("")
      setCardNumber("")
      setCardExp("")
      setCardCvv("")
      setCardPin("")
      setSshAlgorithm("ED25519")
      setPublicKey("")
      setPrivateKey("")
      setFingerprint("")
      setPassphrase("")
      setFullName("")
      setIdentityEmail("")
      setPhone("")
      setAddress("")
      setCompany("")
      setCustomFields([])
      setNotes("")
    }
  }, [existingCipher, open, initialSubtype])

  const handleAddUri = () => setUris([...uris, { uri: "", match: "BASE_DOMAIN" }])

  const handleRemoveUri = (index: number) => {
    if (uris.length === 1) {
      setUris([{ uri: "", match: "BASE_DOMAIN" }])
    } else {
      setUris(uris.filter((_, i) => i !== index))
    }
  }

  const handleUriChange = (index: number, value: string) => {
    const next = [...uris]
    next[index] = { ...next[index]!, uri: value }
    setUris(next)
  }

  const handleMatchChange = (index: number, match: BitwardenUriMatch) => {
    const next = [...uris]
    next[index] = { ...next[index]!, match }
    setUris(next)
  }

  const handleGenerateSsh = async () => {
    setIsGeneratingSsh(true)
    try {
      const generated = await generateSshKeypair(
        sshAlgorithm,
        title ? `${title.toLowerCase().replace(/\s+/g, "-")}@iris` : "user@iris"
      )
      setPublicKey(generated.publicKeyOpenSsh)
      setPrivateKey(generated.privateKeyPem)
      setFingerprint(generated.fingerprintSha256)
      toast.success(`Generated ${sshAlgorithm} keypair`)
    } catch (err: any) {
      toast.error(err?.message || "Failed to generate SSH key")
    } finally {
      setIsGeneratingSsh(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      toast.error("Please enter a title")
      return
    }

    setIsSubmitting(true)

    try {
      let payload: DecryptedCipherData
      const backendType: PassCipherType = subtype === "ssh" ? "SSH_KEY" : "LOGIN"

      if (subtype === "login") {
        const validUris = uris
          .map((u) => ({ uri: u.uri.trim(), match: u.match || "BASE_DOMAIN" }))
          .filter((u) => u.uri.length > 0)

        const validAdditionalPasswords = additionalPasswords
          .filter((p) => p.name.trim() || p.value)
          .map((p) => ({
            id: p.id || crypto.randomUUID(),
            name: p.name.trim() || "Password",
            value: p.value,
          }))

        const validCustomFields = customFields.filter((cf) => cf.name.trim())

        payload = {
          itemType: "login",
          username: username.trim(),
          email: email.trim() || undefined,
          password,
          additionalPasswords: validAdditionalPasswords.length > 0 ? validAdditionalPasswords : undefined,
          uris: validUris,
          totpSecret: totpSecret.trim() ? totpSecret.trim().toUpperCase() : undefined,
          passkey: passkey || undefined,
          customFields: validCustomFields.length > 0 ? validCustomFields : undefined,
          notes: notes.trim() || undefined,
        }
      } else if (subtype === "note") {
        payload = { itemType: "note", notes: noteContent.trim() }
      } else if (subtype === "card") {
        payload = {
          itemType: "card",
          cardHolder: cardHolder.trim(),
          cardNumber: cardNumber.replace(/\s+/g, ""),
          cardExp: cardExp.trim(),
          cardCvv: cardCvv.trim(),
          cardPin: cardPin.trim() || undefined,
          notes: notes.trim() || undefined,
        }
      } else if (subtype === "ssh") {
        payload = {
          itemType: "ssh",
          keyType: sshAlgorithm,
          publicKey: publicKey.trim(),
          privateKey: privateKey.trim(),
          fingerprint: fingerprint.trim() || "SHA256:unknown",
          passphrase: passphrase.trim() || undefined,
          notes: notes.trim() || undefined,
        }
      } else if (subtype === "identity") {
        payload = {
          itemType: "identity",
          fullName: fullName.trim(),
          email: identityEmail.trim(),
          phone: phone.trim(),
          address: address.trim(),
          company: company.trim() || undefined,
          notes: notes.trim() || undefined,
        }
      } else {
        payload = {
          itemType: "other",
          customFields: customFields.filter((cf) => cf.name.trim()),
          notes: notes.trim() || undefined,
        }
      }

      if (isEditing && editCipherId) {
        const success = await updateCipher(editCipherId, { title: title.trim(), payload })
        if (success) onOpenChange(false)
      } else {
        const created = await createCipher({ type: backendType, title: title.trim(), payload })
        if (created) onOpenChange(false)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const getSubtypeIcon = (st: AkaromiSubtype, size = "size-4") => {
    switch (st) {
      case "login":
        return <IconKey className={size} />
      case "note":
        return <IconNote className={size} />
      case "card":
        return <IconCreditCard className={size} />
      case "ssh":
        return <IconTerminal2 className={size} />
      case "identity":
        return <IconId className={size} />
      case "other":
        return <IconFileText className={size} />
    }
  }

  const modalTitle = isEditing
    ? "Edit Item"
    : subtype === "login"
      ? "New Login"
      : subtype === "note"
        ? "New Note"
        : subtype === "card"
          ? "New Credit Card"
          : subtype === "ssh"
            ? "New SSH Key"
            : subtype === "identity"
              ? "New Identity"
              : "New Item"

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" size="xl" showCloseButton={false} className="w-full p-0 sm:max-w-xl md:max-w-2xl">
        <form onSubmit={handleSave} className="flex h-full flex-col overflow-hidden">
          {/* Top Header */}
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-(--border) px-4 sm:px-6">
            <Button type="button" variant="ghost" size="s" iconOnly onClick={() => onOpenChange(false)} aria-label={t("cancel")}>
              <IconX />
            </Button>

            <SheetTitle className="text-sm font-bold">{modalTitle}</SheetTitle>

            <Button type="submit" size="s" disabled={isSubmitting || !title.trim()} startIcon={<IconCheck />}>
              {isSubmitting ? "Saving..." : "Save"}
            </Button>
          </div>

          {/* Scrollable Form Body */}
          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
            {/* Title Card */}
            <Card size="s">
              <CardContent className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-(--accent)/60 text-(--foreground)">
                  {getSubtypeIcon(subtype, "size-5")}
                </div>
                <Input
                  variant="ghost"
                  size="l"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t("titleRequired")}
                  autoFocus
                  className="text-base font-semibold"
                />
              </CardContent>
            </Card>

            {subtype === "login" && (
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">{t("credentials")}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {showEmailField ? (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label size="s">{t("username")}</Label>
                          <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder={t("username")} />
                        </div>
                        <div className="space-y-1.5">
                          <Label size="s">{t("email")}</Label>
                          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("emailAddress")} />
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <Label size="s">{t("usernameOrEmail")}</Label>
                        <Input
                          value={username || email}
                          onChange={(e) => {
                            if (username || !email) {
                              setUsername(e.target.value)
                            } else {
                              setEmail(e.target.value)
                            }
                          }}
                          placeholder={t("usernameOrEmailAddress")}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => {
                            const currentVal = (username || email).trim()
                            if (currentVal && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(currentVal)) {
                              setEmail(currentVal)
                              setUsername("")
                            }
                            setShowEmailField(true)
                          }}
                          startIcon={<IconPlus />}
                        >
                          Add Email
                        </Button>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label size="s">{t("password")}</Label>
                        {password && (
                          <div className="flex items-center gap-1 font-mono text-[11px] font-medium text-(--foreground)">
                            <IconShieldCheck className="size-3.5" />
                            <span>{pwdEntropy.score === 4 ? "100/100" : `${pwdEntropy.score * 25}/100`}</span>
                          </div>
                        )}
                      </div>
                      <PasswordInput
                        revealOnFocus
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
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
                      {password && (
                        <PasswordStrength
                          title={`Password strength • ${pwdEntropy.score100}/100`}
                          strengthLabel={pwdEntropy.label}
                          score={pwdEntropy.strengthLevel}
                          rules={pwdEntropy.rules}
                          showRules={focusedPasswordId === "main"}
                          shuffleSeed={password}
                        />
                      )}
                    </div>

                    {additionalPasswords.map((item, idx) => {
                      const apEntropy = item.value ? calculatePasswordEntropy(item.value) : null
                      return (
                        <div key={item.id} className="flex items-start gap-2 pt-1">
                          <Input
                            size="s"
                            value={item.name}
                            onChange={(e) => {
                              const copy = [...additionalPasswords]
                              copy[idx]!.name = e.target.value
                              setAdditionalPasswords(copy)
                            }}
                            placeholder={t("passwordNameExample")}
                            className="w-1/3"
                          />
                          <div className="min-w-0 flex-1 space-y-2">
                            <PasswordInput
                              size="s"
                              revealOnFocus
                              value={item.value}
                              onChange={(e) => {
                                const copy = [...additionalPasswords]
                                copy[idx]!.value = e.target.value
                                setAdditionalPasswords(copy)
                              }}
                              onFocus={() => setFocusedPasswordId(item.id)}
                              onBlur={() => setFocusedPasswordId((prev) => (prev === item.id ? null : prev))}
                              placeholder={t("password")}
                              className="font-mono"
                              endAdornment={
                                <InputGroupButton
                                  type="button"
                                  variant="ghost"
                                  size="icon-xs"
                                  onClick={() => setGeneratorTarget(item.id)}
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
                                showRules={focusedPasswordId === item.id}
                                shuffleSeed={item.value}
                              />
                            )}
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            iconOnly
                            onClick={() => setAdditionalPasswords(additionalPasswords.filter((_, i) => i !== idx))}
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
                        setAdditionalPasswords([...additionalPasswords, { id: crypto.randomUUID(), name: "", value: "" }])
                      }
                      startIcon={<IconPlus />}
                    >
                      Add Password
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">
                      2-Step Verification (TOTP)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <PasswordInput
                      revealOnFocus
                      value={totpSecret}
                      onChange={(e) => setTotpSecret(e.target.value)}
                      placeholder={t("totpSecretPlaceholder")}
                      className="font-mono uppercase"
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">{t("addresses")}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {uris.map((u, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <IconLink className="size-4 shrink-0 text-(--color-grey-vibrant)" />
                        <Input
                          value={u.uri}
                          onChange={(e) => handleUriChange(i, e.target.value)}
                          placeholder="https://example.com"
                          className="flex-1"
                        />
                        <Select value={u.match || "BASE_DOMAIN"} onValueChange={(v) => handleMatchChange(i, v as BitwardenUriMatch)}>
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
                        <Button type="button" variant="ghost" size="s" iconOnly onClick={() => handleRemoveUri(i)} aria-label={t("removeAddress")}>
                          <IconTrash className="text-(--color-negative-vibrant)" />
                        </Button>
                      </div>
                    ))}
                    <Button type="button" variant="ghost" size="xs" onClick={handleAddUri} startIcon={<IconPlus />}>
                      Add Address
                    </Button>
                  </CardContent>
                </Card>

                {isEditing && passkey && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">{t("passkey")}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between rounded-xl border border-(--border) bg-(--accent)/30 p-3">
                        <div className="flex items-center gap-2">
                          <IconFingerprint className="size-4" />
                          <div>
                            <Text size="xs" weight="semibold">
                              {passkey.rpId}
                            </Text>
                            <Text size="xs" color="muted">
                              Cred ID: {passkey.credentialId.slice(0, 16)}...
                            </Text>
                          </div>
                        </div>
                        <Button type="button" variant="destructive" size="xs" onClick={() => setPasskey(null)}>
                          Remove
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            {subtype === "note" && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">
                    Secure Note Content
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Textarea
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    placeholder={t("notesPlaceholder")}
                    rows={10}
                    className="font-mono"
                  />
                </CardContent>
              </Card>
            )}

            {subtype === "card" && (
              <Card>
                <CardHeader className="flex-row items-center justify-between">
                  <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">{t("cardDetails")}</CardTitle>
                  {cardBrand && (
                    <Badge variant="outline" size="xs">
                      {cardBrand}
                    </Badge>
                  )}
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-1.5">
                    <Label size="s">{t("cardholderName")}</Label>
                    <Input value={cardHolder} onChange={(e) => setCardHolder(e.target.value)} placeholder={t("cardholderPlaceholder")} className="uppercase" />
                  </div>

                  <div className="space-y-1.5">
                    <Label size="s">{t("cardNumber")}</Label>
                    <Input value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} placeholder="•••• •••• •••• ••••" className="font-mono" />
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label size="s">{t("expires")}</Label>
                      <Input value={cardExp} onChange={(e) => setCardExp(e.target.value)} placeholder={t("expiresPlaceholder")} maxLength={5} className="font-mono" />
                    </div>

                    <div className="space-y-1.5">
                      <Label size="s">{t("securityCode")}</Label>
                      <PasswordInput revealOnFocus value={cardCvv} onChange={(e) => setCardCvv(e.target.value)} placeholder={t("cvvPlaceholder")} maxLength={4} className="font-mono" />
                    </div>

                    <div className="col-span-2 space-y-1.5 sm:col-span-1">
                      <Label size="s">Card PIN (Opt)</Label>
                      <PasswordInput revealOnFocus value={cardPin} onChange={(e) => setCardPin(e.target.value)} placeholder={t("pinPlaceholder")} maxLength={8} className="font-mono" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {subtype === "ssh" && (
              <Card>
                <CardHeader className="flex-row items-center justify-between">
                  <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">{t("sshKeypair")}</CardTitle>
                  <Button type="button" variant="outline" size="xs" onClick={handleGenerateSsh} disabled={isGeneratingSsh} startIcon={<IconSparkles />}>
                    {isGeneratingSsh ? "Generating..." : "Generate in Browser"}
                  </Button>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-1.5">
                    <Label size="s">{t("algorithm")}</Label>
                    <Select value={sshAlgorithm} onValueChange={(v) => setSshAlgorithm(v as SshKeyAlgorithm)}>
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
                    <Textarea
                      value={publicKey}
                      onChange={(e) => setPublicKey(e.target.value)}
                      placeholder="ssh-ed25519 AAAAC3NzaC1lZDI1NTE5..."
                      rows={2}
                      className="font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label size="s">Private Key (PEM)</Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => setShowPrivateKey(!showPrivateKey)}
                        startIcon={showPrivateKey ? <IconEyeOff /> : <IconEye />}
                      >
                        {showPrivateKey ? "Hide" : "Reveal"}
                      </Button>
                    </div>
                    {showPrivateKey ? (
                      <Textarea
                        value={privateKey}
                        onChange={(e) => setPrivateKey(e.target.value)}
                        placeholder="-----BEGIN OPENSSH PRIVATE KEY-----..."
                        rows={4}
                        className="font-mono"
                      />
                    ) : (
                      <Input
                        type="password"
                        value={privateKey ? "••••••••••••••••••••••••" : ""}
                        readOnly
                        placeholder={t("noPrivateKey")}
                        className="font-mono"
                      />
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label size="s">Passphrase (Optional)</Label>
                    <PasswordInput
                      revealOnFocus
                      value={passphrase}
                      onChange={(e) => setPassphrase(e.target.value)}
                      placeholder={t("keyPassphrase")}
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {subtype === "identity" && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">
                    Personal Identity
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label size="s">{t("fullName")}</Label>
                      <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder={t("fullNamePlaceholder")} />
                    </div>
                    <div className="space-y-1.5">
                      <Label size="s">{t("email")}</Label>
                      <Input type="email" value={identityEmail} onChange={(e) => setIdentityEmail(e.target.value)} placeholder="john@example.com" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label size="s">{t("phoneNumber")}</Label>
                      <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 (555) 012-3456" />
                    </div>
                    <div className="space-y-1.5">
                      <Label size="s">{t("company")}</Label>
                      <Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder={t("companyPlaceholder")} />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label size="s">{t("address")}</Label>
                    <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder={t("addressPlaceholder")} />
                  </div>
                </CardContent>
              </Card>
            )}

            {(subtype === "other" || subtype === "login") && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">
                    Custom Fields
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {customFields.map((cf, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Input
                        size="s"
                        value={cf.name}
                        onChange={(e) => {
                          const next = [...customFields]
                          next[i]!.name = e.target.value
                          setCustomFields(next)
                        }}
                        placeholder={t("fieldName")}
                        className="w-1/3"
                      />
                      <Input
                        size="s"
                        type={cf.isHidden ? "password" : "text"}
                        value={cf.value}
                        onChange={(e) => {
                          const next = [...customFields]
                          next[i]!.value = e.target.value
                          setCustomFields(next)
                        }}
                        placeholder={t("fieldValue")}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        iconOnly
                        onClick={() => {
                          const next = [...customFields]
                          next[i]!.isHidden = !next[i]!.isHidden
                          setCustomFields(next)
                        }}
                        aria-label={cf.isHidden ? "Reveal" : "Hide/Mask"}
                      >
                        {cf.isHidden ? <IconEyeOff /> : <IconEye />}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        iconOnly
                        onClick={() => setCustomFields(customFields.filter((_, idx) => idx !== i))}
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
                    onClick={() => setCustomFields([...customFields, { name: "", value: "", isHidden: false }])}
                    startIcon={<IconPlus />}
                  >
                    Add Custom Field
                  </Button>
                </CardContent>
              </Card>
            )}

            {subtype !== "note" && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-xs tracking-wider text-(--color-grey-vibrant) uppercase">{t("notes")}</CardTitle>
                </CardHeader>
                <CardContent>
                  <Textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t("optionalNotes")}
                    rows={3}
                  />
                </CardContent>
              </Card>
            )}
          </div>
        </form>

        <PassGeneratorDialog
          isOpen={generatorTarget !== null}
          onOpenChange={(open) => {
            if (!open) setGeneratorTarget(null)
          }}
          onApplyPassword={(gen: string) => {
            if (generatorTarget === "main") {
              setPassword(gen)
              setShowPassword(true)
            } else if (generatorTarget) {
              setAdditionalPasswords((prev) =>
                prev.map((ap) => (ap.id === generatorTarget ? { ...ap, value: gen } : ap))
              )
            }
            setGeneratorTarget(null)
          }}
        />
      </SheetContent>
    </Sheet>
  )
}
