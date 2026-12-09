import React, { useEffect, useRef, useState } from "react"
import { createRoot, type Root } from "react-dom/client"
import { browser } from "wxt/browser"
import {
  Badge,
  Button,
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownLabel,
  DropdownSeparator,
  Input,
  Spinner,
  Text,
} from "@NamelessLiberty/hephaestus"
import {
  IconChevronDown,
  IconChevronRight,
  IconKey,
  IconLock,
  IconSearch,
  IconShieldCheck,
} from "@NamelessLiberty/hephaestus/icons"
import hephaestusShadowCss from "./hephaestus-shadow.css?inline"

interface SubPasswordItem {
  id: string
  name: string
}

interface InlineMatch {
  id: string
  title: string
  _matchTier?: string
  data?: {
    username?: string
    domainHint?: string
    additionalPasswords?: SubPasswordItem[]
  }
  hasPassword?: boolean
  hasTotp?: boolean
}

interface ActiveSession {
  targetInput: HTMLInputElement
  iconBtn?: HTMLElement | null
}

let mountHost: HTMLDivElement | null = null
let reactRoot: Root | null = null
let styleInjected = false
let currentSession: ActiveSession | null = null
let setExternalSession: ((s: ActiveSession | null) => void) | null = null
let triggerRefresh: (() => void) | null = null

function getPortalRoot(): HTMLElement {
  const api = (window as any).AkaromiPortal
  if (!api?.getRoot) throw new Error("AkaromiPortal unavailable")
  const root = api.getRoot() as HTMLElement
  const shadow = root.getRootNode() as ShadowRoot
  if (!styleInjected && shadow && shadow instanceof ShadowRoot) {
    const styleEl = document.createElement("style")
    styleEl.textContent = hephaestusShadowCss.replace(/:root\b/g, ":host, :root")
    shadow.insertBefore(styleEl, root)
    styleInjected = true
  }
  return root
}

function getThemeMode(): string {
  return document.documentElement.classList.contains("light") ? "light" : "amoled"
}

function InlineDropdownApp() {
  const [session, setSession] = useState<ActiveSession | null>(currentSession)
  const [theme, setTheme] = useState<string>("amoled")
  const [loading, setLoading] = useState(false)
  const [isUnlocked, setIsUnlocked] = useState(true)
  const [siteMatches, setSiteMatches] = useState<InlineMatch[]>([])
  const [searchResults, setSearchResults] = useState<InlineMatch[] | null>(null)
  const [query, setQuery] = useState("")
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})
  const [rect, setRect] = useState<DOMRect | null>(null)
  const searchSeqRef = useRef(0)

  useEffect(() => {
    setExternalSession = (s) => {
      setSession(s)
      setQuery("")
      setSearchResults(null)
      setExpandedIds({})
    }
    return () => {
      setExternalSession = null
    }
  }, [])

  useEffect(() => {
    browser.storage?.local
      ?.get(["akaromi_theme"])
      .then((s) => {
        const t = String(s?.akaromi_theme || "amoled")
        if (t === "system") {
          setTheme(window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark")
        } else {
          setTheme(t)
        }
      })
      .catch(() => setTheme(getThemeMode()))
  }, [session])

  const loadMatches = async (target: HTMLInputElement) => {
    setLoading(true)
    try {
      const res = (await browser.runtime.sendMessage({
        action: "GET_MATCHING_LOGINS",
        payload: { url: window.location.href },
      })) as { isUnlocked?: boolean; matches?: InlineMatch[] }
      setIsUnlocked(Boolean(res?.isUnlocked))
      setSiteMatches(res?.matches || [])
    } catch {
      setIsUnlocked(false)
      setSiteMatches([])
    } finally {
      setLoading(false)
      if (target.isConnected) setRect(target.getBoundingClientRect())
    }
  }

  useEffect(() => {
    triggerRefresh = () => {
      if (session?.targetInput) void loadMatches(session.targetInput)
    }
    return () => {
      triggerRefresh = null
    }
  }, [session])

  useEffect(() => {
    if (!session?.targetInput) {
      setRect(null)
      return
    }
    setRect(session.targetInput.getBoundingClientRect())
    void loadMatches(session.targetInput)

    const updateRect = () => {
      if (session.targetInput.isConnected) {
        setRect(session.targetInput.getBoundingClientRect())
      }
    }
    window.addEventListener("scroll", updateRect, { passive: true, capture: true })
    window.addEventListener("resize", updateRect, { passive: true })
    return () => {
      window.removeEventListener("scroll", updateRect, true)
      window.removeEventListener("resize", updateRect)
    }
  }, [session])

  useEffect(() => {
    if (!session || !isUnlocked) return
    const q = query.trim()
    if (!q) {
      setSearchResults(null)
      return
    }
    const seq = ++searchSeqRef.current
    const timer = setTimeout(async () => {
      try {
        const res = (await browser.runtime.sendMessage({
          action: "SEARCH_LOGINS_FOR_INLINE_FILL",
          payload: { query: q },
        })) as { ciphers?: InlineMatch[] }
        if (seq !== searchSeqRef.current) return
        setSearchResults(res?.ciphers || [])
      } catch {
        if (seq === searchSeqRef.current) setSearchResults([])
      }
    }, 120)
    return () => clearTimeout(timer)
  }, [query, session, isUnlocked])

  const closeMenu = () => {
    currentSession = null
    setSession(null)
    void browser.runtime.sendMessage({ action: "CLEAR_INLINE_SEARCH_AUTH" }).catch(() => {})
  }

  const handleFillCipher = async (cipherId: string, subPasswordId?: string, userSelected = false) => {
    if (!session?.targetInput) return
    const targetInput = session.targetInput

    try {
      const res = (await browser.runtime.sendMessage({
        action: "GET_CREDENTIAL_FOR_AUTOFILL",
        payload: { cipherId, subPasswordId, userSelected },
      })) as { success?: boolean; hasTotp?: boolean; username?: string; password?: string; totpCode?: string }

      if (!res?.success) return

      const fillApi = (window as any).AkaromiFill
      fillApi?.fillCredential?.(
        {
          id: cipherId,
          hasTotp: Boolean(res.hasTotp),
          data: {
            username: res.username || "",
            password: res.password || "",
          },
        },
        null,
        res.totpCode || "",
        targetInput
      )
      closeMenu()
    } catch {}
  }

  const handleFillTotpOnly = async (cipherId: string) => {
    if (!session?.targetInput) return
    const targetInput = session.targetInput
    try {
      const res = (await browser.runtime.sendMessage({
        action: "GET_TOTP_CODE_FOR_CIPHER",
        payload: { cipherId },
      })) as { success?: boolean; totpCode?: string }
      if (!res?.success || !res.totpCode) return
      const fillApi = (window as any).AkaromiFill
      fillApi?.setNativeValue?.(targetInput, res.totpCode)
      fillApi?.dispatchInputEvents?.(targetInput)
      closeMenu()
    } catch {}
  }

  if (!session || !rect) return null

  const itemsToShow = searchResults !== null ? searchResults : siteMatches
  const portalRoot = mountHost?.parentElement || undefined

  return (
    <div data-theme={theme} className={theme}>
      <Dropdown
        open={true}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) closeMenu()
        }}
      >
        <DropdownContent
          effect="frost"
          borderRadius="l"
          side="bottom"
          align="start"
          offset={6}
          anchorEl={session.targetInput}
          container={portalRoot}
          data-theme={theme}
          className="w-[290px] max-w-[320px] p-1.5"
          style={{ zIndex: 2147483645 }}
        >
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-5 text-(--color-dim-pastel)">
              <Spinner size="s" />
              <Text size="xs" variant="dim">
                Loading credentials...
              </Text>
            </div>
          ) : !isUnlocked ? (
            <div className="flex flex-col gap-2.5 p-2 text-center">
              <div className="flex items-center justify-center gap-1.5">
                <IconLock className="size-4 text-(--color-primary-vibrant)" />
                <Text size="s" weight="bold">
                  Akaromi is Locked
                </Text>
              </div>
              <Text size="xs" variant="dim">
                Unlock Akaromi to autofill credentials on this site.
              </Text>
              <Button
                size="s"
                className="w-full"
                onClick={() => {
                  closeMenu()
                  void browser.runtime.sendMessage({ action: "OPEN_UNLOCK_WINDOW" }).catch(() => {})
                }}
              >
                Unlock Vault
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              <div className="relative px-0.5 pb-1">
                <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-(--color-dim-pastel)" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search logins (e.g. user:, domain:)..."
                  className="h-7 pl-7 text-xs"
                  autoFocus={false}
                />
              </div>

              <DropdownSeparator className="my-0.5" />

              <div className="flex items-center justify-between px-1.5 py-0.5">
                <DropdownLabel className="p-0 text-[10px] uppercase tracking-wider text-(--color-dim-pastel)">
                  {searchResults !== null ? "Search Results" : "Exact Domain Matches"}
                </DropdownLabel>
                <Badge size="s" variant="dim" className="h-4 px-1.5 text-[10px]">
                  {itemsToShow.length}
                </Badge>
              </div>

              <div className="max-h-[240px] overflow-y-auto">
                {itemsToShow.length === 0 ? (
                  <div className="px-2 py-4 text-center">
                    <Text size="xs" variant="dim">
                      {searchResults !== null ? "No logins match your search." : "No matching logins for this site."}
                    </Text>
                  </div>
                ) : (
                  itemsToShow.map((item) => {
                    const addPw = item.data?.additionalPasswords || []
                    const hasSub = addPw.length > 0 || Boolean(item.hasTotp)
                    const isExpanded = Boolean(expandedIds[item.id])

                    return (
                      <div key={item.id} className="flex flex-col">
                        <div className="flex items-center gap-1">
                          <DropdownItem
                            className="flex-1 gap-2 py-1.5"
                            onSelect={() => {
                              void handleFillCipher(item.id, undefined, searchResults !== null)
                            }}
                          >
                            <div className="flex size-7 shrink-0 items-center justify-center rounded-md border border-(--border) bg-(--accent)/50">
                              <IconKey className="size-3.5 text-(--color-primary-vibrant)" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-xs font-semibold text-(--foreground)">{item.title}</div>
                              <div className="truncate text-[11px] text-(--color-dim-pastel)">
                                {item.data?.username || item.data?.domainHint || "No username"}
                              </div>
                            </div>
                          </DropdownItem>

                          {hasSub && (
                            <Button
                              type="button"
                              size="s"
                              variant="ghost"
                              className="h-7 w-7 shrink-0 p-0"
                              onClick={(e) => {
                                e.stopPropagation()
                                setExpandedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                              }}
                              title="More options"
                            >
                              {isExpanded ? <IconChevronDown className="size-3.5" /> : <IconChevronRight className="size-3.5" />}
                            </Button>
                          )}
                        </div>

                        {isExpanded && (
                          <div className="ml-8 flex flex-col gap-0.5 border-l border-(--border) pl-2 pb-1">
                            {addPw.map((ap) => (
                              <DropdownItem
                                key={ap.id}
                                className="py-1 text-xs"
                                onSelect={() => {
                                  void handleFillCipher(item.id, ap.id, searchResults !== null)
                                }}
                              >
                                <IconKey className="size-3 shrink-0" />
                                <span className="truncate">Fill {ap.name}</span>
                              </DropdownItem>
                            ))}
                            {item.hasTotp && (
                              <DropdownItem
                                className="py-1 text-xs"
                                onSelect={() => {
                                  void handleFillTotpOnly(item.id)
                                }}
                              >
                                <IconShieldCheck className="size-3 shrink-0 text-(--color-primary-vibrant)" />
                                <span>Fill TOTP Code</span>
                              </DropdownItem>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          )}
        </DropdownContent>
      </Dropdown>
    </div>
  )
}

function ensureMounted() {
  const portal = getPortalRoot()
  if (!mountHost || !mountHost.isConnected) {
    mountHost = document.createElement("div")
    mountHost.setAttribute("data-akaromi-ignore", "true")
    portal.appendChild(mountHost)
    reactRoot = createRoot(mountHost)
    reactRoot.render(<InlineDropdownApp />)
  }
}

export function showFieldDropdown(targetInput: HTMLInputElement, iconBtn?: HTMLElement | null) {
  if (!targetInput) return
  ensureMounted()
  currentSession = { targetInput, iconBtn }
  setExternalSession?.(currentSession)
}

export function removeDropdown() {
  currentSession = null
  setExternalSession?.(null)
  void browser.runtime.sendMessage({ action: "CLEAR_INLINE_SEARCH_AUTH" }).catch(() => {})
}

export function refreshOnUnlock() {
  triggerRefresh?.()
}

if (typeof window !== "undefined") {
  ;(window as any).AkaromiMenu = {
    showFieldDropdown,
    removeDropdown,
    refreshOnUnlock,
  }
}
