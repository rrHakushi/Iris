/**
 * Akaromi for Firefox — Vault Items, Sorting & Detail View Engine
 */
;(function (global) {
  "use strict"

  const { safeSetTemplate, escapeHtml, showToast, ext, storage } = global.AkaromiUtils
  const state = global.AkaromiState

  // Master Pane Elements
  const vaultCardsList = document.getElementById("vault-cards-list")
  const matchingCardsList = document.getElementById("matching-cards-list")
  const sectionMatching = document.getElementById("section-matching")
  const sectionMatchingBase = document.getElementById("section-matching-base")
  const matchingBaseCardsList = document.getElementById("matching-base-cards-list")
  const matchingBaseTabLabel = document.getElementById("matching-base-tab-label")
  const sectionAll = document.getElementById("section-all")
  const matchingTabLabel = document.getElementById("matching-tab-label")
  const vaultEmptyState = document.getElementById("vault-empty-state")

  // Detail Pane Elements
  const detailActiveView = document.getElementById("detail-active-view")
  const detailEmptyPlaceholder = document.getElementById("detail-empty-placeholder")
  const detailTitle = document.getElementById("detail-title")
  const btnDetailEdit = document.getElementById("btn-detail-edit")
  const btnDetailShare = document.getElementById("btn-detail-share")
  const btnDetailMore = document.getElementById("btn-detail-more")
  const detailDropdownMenu = document.getElementById("detail-dropdown-menu")
  const btnMenuAutofill = document.getElementById("btn-menu-autofill")
  const btnMenuFavorite = document.getElementById("btn-menu-favorite")
  const labelMenuFavorite = document.getElementById("label-menu-favorite")
  const btnMenuDelete = document.getElementById("btn-menu-delete")

  // Detail Fields
  const rowDetailEmail = document.getElementById("row-detail-email")
  const detailValEmail = document.getElementById("detail-val-email")
  const btnCopyEmail = document.getElementById("btn-copy-email")

  const rowDetailUsername = document.getElementById("row-detail-username")
  const detailValUsername = document.getElementById("detail-val-username")
  const btnCopyUsername = document.getElementById("btn-copy-username")

  const rowDetailPassword = document.getElementById("row-detail-password")
  const detailValPassword = document.getElementById("detail-val-password")
  const btnToggleDetailEye = document.getElementById("btn-toggle-detail-eye")
  const iconDetailEye = document.getElementById("icon-detail-eye")
  const btnCopyPassword = document.getElementById("btn-copy-password")

  const rowDetailTotp = document.getElementById("row-detail-totp")
  const detailValTotp = document.getElementById("detail-val-totp")
  const detailValNextTotp = document.getElementById("detail-val-next-totp")
  const detailTotpSeconds = document.getElementById("detail-totp-seconds")
  const btnCopyTotp = document.getElementById("btn-copy-totp")

  const rowDetailWebsites = document.getElementById("row-detail-websites")
  const detailWebsitesContainer = document.getElementById("detail-websites-container")

  const rowDetailPasskey = document.getElementById("row-detail-passkey")
  const rowDetailNotes = document.getElementById("row-detail-notes")
  const detailValNotes = document.getElementById("detail-val-notes")

  // Additional Passwords in Detail View
  const detailAdditionalPasswordsCard = document.getElementById("detail-additional-passwords-card")
  const detailAdditionalPasswordsList = document.getElementById("detail-additional-passwords-list")

  // Custom Fields in Detail View
  const detailCustomFieldsCard = document.getElementById("detail-custom-fields-card")
  const detailCustomFieldsList = document.getElementById("detail-custom-fields-list")

  // Metadata
  const detailMetaAutofill = document.getElementById("detail-meta-autofill")
  const detailMetaModified = document.getElementById("detail-meta-modified")
  const detailMetaCreated = document.getElementById("detail-meta-created")

  let liveTotpTimer = null

  // ----------------------------------------------------
  // Load & Sync Vault Data
  // ----------------------------------------------------
  async function loadVaultData() {
    try {
      let res = await ext.runtime.sendMessage({ action: "GET_ALL_CIPHERS" })
      if (res && res.isUnlocked && (!res.ciphers || res.ciphers.length === 0)) {
        await ext.runtime.sendMessage({ action: "SYNC_VAULT", payload: { force: true } }).catch(() => {})
        res = await ext.runtime.sendMessage({ action: "GET_ALL_CIPHERS" })
      }
      if (!res || res.error) {
        state.allCiphers = []
        renderCiphersList()
        showDetailEmpty()
        return
      }

      state.allCiphers = res.ciphers || []

      // Ensure activeTab is queried if not already set
      if (!state.currentTab?.url || state.currentTab.url.startsWith("moz-extension:")) {
        try {
          let tabs = await ext.tabs.query({ active: true, lastFocusedWindow: true }).catch(() => [])
          if (!tabs || tabs.length === 0) {
            tabs = await ext.tabs.query({ active: true, currentWindow: true }).catch(() => [])
          }
          if (!tabs || tabs.length === 0) {
            tabs = await ext.tabs.query({ active: true }).catch(() => [])
          }
          state.currentTab = tabs?.find((t) => t.url && !t.url.startsWith("about:") && !t.url.startsWith("moz-extension:")) || tabs?.[0] || null
        } catch (e) {
          console.warn("[Akaromi] Tab query error:", e)
        }
      }

      // Matching ciphers for active tab
      const tabUrl = state.currentTab?.url
      if (tabUrl && !tabUrl.startsWith("about:") && !tabUrl.startsWith("moz-extension:")) {
        const matchRes = await ext.runtime.sendMessage({
          action: "GET_MATCHING_LOGINS",
          payload: { url: tabUrl },
        })
        state.matchingCiphers = matchRes?.matches || []
      } else {
        const matchRes = await ext.runtime.sendMessage({
          action: "GET_MATCHING_LOGINS",
          payload: { url: "" },
        })
        state.matchingCiphers = matchRes?.matches || []
        if (matchRes?.url && !state.currentTab?.url) {
          state.currentTab = { url: matchRes.url }
        }
      }

      renderCiphersList()

      // Restore previously selected cipher or first item
      if (state.selectedCipherId) {
        const found = state.allCiphers.find((c) => c.id === state.selectedCipherId)
        if (found) {
          renderCipherDetail(found)
        } else if (state.matchingCiphers.length > 0) {
          selectCipher(state.matchingCiphers[0].id)
        } else if (state.allCiphers.length > 0) {
          selectCipher(state.allCiphers[0].id)
        } else {
          showDetailEmpty()
        }
      } else if (state.matchingCiphers.length > 0) {
        selectCipher(state.matchingCiphers[0].id)
      } else if (state.allCiphers.length > 0) {
        selectCipher(state.allCiphers[0].id)
      } else {
        showDetailEmpty()
      }
    } catch (err) {
      console.warn("[Akaromi] Failed to load vault data:", err)
    }
  }

  // ----------------------------------------------------
  // Sorting & Filtering Engine
  // ----------------------------------------------------
  function sortCiphersList(ciphers, sortKey) {
    const list = [...ciphers]
    switch (sortKey) {
      case "title_desc":
        return list.sort((a, b) => (b.title || "").localeCompare(a.title || ""))
      case "updated":
        return list.sort((a, b) => {
          const tA = new Date(a.updatedAt || a.createdAt || 0).getTime()
          const tB = new Date(b.updatedAt || b.createdAt || 0).getTime()
          return tB - tA
        })
      case "updated_asc":
        return list.sort((a, b) => {
          const tA = new Date(a.updatedAt || a.createdAt || 0).getTime()
          const tB = new Date(b.updatedAt || b.createdAt || 0).getTime()
          return tA - tB
        })
      case "created_desc":
        return list.sort((a, b) => {
          const tA = new Date(a.createdAt || 0).getTime()
          const tB = new Date(b.createdAt || 0).getTime()
          return tB - tA
        })
      case "created_asc":
        return list.sort((a, b) => {
          const tA = new Date(a.createdAt || 0).getTime()
          const tB = new Date(b.createdAt || 0).getTime()
          return tA - tB
        })
      case "recent_used":
        return list.sort((a, b) => {
          const tA = new Date(a.lastUsedAt || 0).getTime()
          const tB = new Date(b.lastUsedAt || 0).getTime()
          return tB - tA
        })
      case "autofilled_desc":
        return list.sort((a, b) => {
          const tA = new Date(a.lastAutofilledAt || a.lastUsedAt || 0).getTime()
          const tB = new Date(b.lastAutofilledAt || b.lastUsedAt || 0).getTime()
          return tB - tA
        })
      case "favorites_first":
        return list.sort((a, b) => {
          if (Boolean(b.favorite) !== Boolean(a.favorite)) return b.favorite ? 1 : -1
          return (a.title || "").localeCompare(b.title || "")
        })
      case "type_asc":
        return list.sort((a, b) => {
          const tA = a.data?.itemType || String(a.type || "login")
          const tB = b.data?.itemType || String(b.type || "login")
          const cmp = tA.localeCompare(tB)
          return cmp !== 0 ? cmp : (a.title || "").localeCompare(b.title || "")
        })
      case "username_asc":
        return list.sort((a, b) => (a.data?.username || a.data?.email || "").localeCompare(b.data?.username || b.data?.email || ""))
      case "title_asc":
      default:
        return list.sort((a, b) => (a.title || "").localeCompare(b.title || ""))
    }
  }

  function sortCiphers(sortKey) {
    state.activeSortOption = sortKey
    renderCiphersList()
  }

  // ----------------------------------------------------
  // Render Left Master List
  // ----------------------------------------------------
  // Step 2: Tiered Match Section Rendering
  // Step 2.1: Exact Domain, Base Domain & All Items Rendering
  function getCipherItemCategory(c) {
    if (c.type === "SSH_KEY" || c.type === 2 || c.data?.itemType === "ssh") return "ssh"
    const t = c.data?.itemType
    if (t === "note") return "note"
    if (t === "card") return "card"
    if (t === "identity") return "identity"
    return "login"
  }

  function renderCiphersList() {
    const filterKey = state.activeListFilter || "all"
    const trashBanner = document.getElementById("trash-banner")
    if (trashBanner) trashBanner.style.display = filterKey === "trash" ? "flex" : "none"

    let filtered =
      filterKey === "trash"
        ? state.allCiphers.filter((c) => Boolean(c.deletedAt))
        : state.allCiphers.filter((c) => !c.deletedAt)

    if (filterKey === "favorites") {
      filtered = filtered.filter((c) => Boolean(c.favorite))
    } else if (["login", "note", "card", "ssh", "identity"].includes(filterKey)) {
      filtered = filtered.filter((c) => getCipherItemCategory(c) === filterKey)
    }

    // Highlight active category pill
    document.querySelectorAll("[data-vault-cat]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.vaultCat === filterKey)
    })

    // Search query filter with multi-term AND, * wildcards, and prefix support
    const rawQuery = state.currentSearchQuery.trim()
    if (rawQuery) {
      const tokens = (rawQuery.match(/(?:[^\s"]+|"[^"]*")+/g) || []).map((t) => t.replace(/^"(.*)"$/, "$1").toLowerCase()).filter(Boolean)

      const matchesPattern = (haystack, pattern) => {
        if (!pattern) return true
        if (!pattern.includes("*")) return haystack.includes(pattern)
        const parts = pattern.split("*")
        let pos = 0
        for (let i = 0; i < parts.length; i++) {
          const part = parts[i]
          if (!part) continue
          const idx = haystack.indexOf(part, pos)
          if (idx === -1) return false
          pos = idx + part.length
        }
        return true
      }

      if (tokens.length > 0) {
        filtered = filtered.filter((c) => {
          const title = (c.title || "").toLowerCase()
          const username = (c.data?.username || "").toLowerCase()
          const email = (c.data?.email || "").toLowerCase()
          const urisList = (c.data?.uris || c.login?.uris || c.data?.websites || []).map((u) => (typeof u === "string" ? u : u?.uri || "").toLowerCase()).filter(Boolean)
          if (c.data?.passkey?.rpId) urisList.push(String(c.data.passkey.rpId).toLowerCase())
          const notes = (c.data?.notes || c.data?.noteBody || "").toLowerCase()

          return tokens.every((tok) => {
            if (tok.startsWith("user:") || tok.startsWith("username:")) {
              const val = tok.replace(/^user(name)?:/, "")
              return matchesPattern(username, val)
            }
            if (tok.startsWith("email:")) {
              const val = tok.replace(/^email:/, "")
              return matchesPattern(email, val) || matchesPattern(username, val)
            }
            if (tok.startsWith("domain:") || tok.startsWith("url:") || tok.startsWith("host:")) {
              const val = tok.replace(/^(domain|url|host):/, "")
              return !val || urisList.some((u) => matchesPattern(u, val))
            }
            if (tok.startsWith("title:")) {
              const val = tok.replace(/^title:/, "")
              return matchesPattern(title, val)
            }
            if (tok.startsWith("note:") || tok.startsWith("notes:")) {
              const val = tok.replace(/^notes?:/, "")
              return matchesPattern(notes, val)
            }
            return matchesPattern(title, tok) || matchesPattern(username, tok) || matchesPattern(email, tok) || urisList.some((u) => matchesPattern(u, tok)) || matchesPattern(notes, tok)
          })
        })
      }
    }

    filtered = sortCiphersList(filtered, state.activeSortOption)

    // Matching sections for current tab (Exact Domain vs Base Domain vs Rest)
    const exactMatches = state.matchingCiphers.filter((c) => c._matchTier === "exact")
    const baseMatches = state.matchingCiphers.filter((c) => c._matchTier === "base")
    const showMatching = state.matchingCiphers.length > 0 && !rawQuery && (state.activeListFilter === "all" || !state.activeListFilter)

    let currentHostname = "current site"
    let currentBaseDomain = ""
    if (state.currentTab?.url) {
      try {
        const u = new URL(state.currentTab.url)
        currentHostname = u.hostname || "current site"
        if (typeof IrisMatching !== "undefined") {
          currentBaseDomain = IrisMatching.extractBaseDomain(state.currentTab.url)
        }
      } catch {}
    }

    // 1. Exact Host / Domain Matching
    if (showMatching && exactMatches.length > 0) {
      if (sectionMatching) sectionMatching.style.display = "block"
      if (matchingTabLabel) matchingTabLabel.textContent = `Matching ${currentHostname}`
      if (matchingCardsList) {
        matchingCardsList.replaceChildren()
        exactMatches.forEach((c) => matchingCardsList.appendChild(createItemCard(c)))
      }
    } else {
      if (sectionMatching) sectionMatching.style.display = "none"
    }

    // 2. Base Domain Matching
    if (showMatching && baseMatches.length > 0) {
      if (sectionMatchingBase) sectionMatchingBase.style.display = "block"
      if (matchingBaseTabLabel) matchingBaseTabLabel.textContent = `Matching base domain ${currentBaseDomain || currentHostname}`
      if (matchingBaseCardsList) {
        matchingBaseCardsList.replaceChildren()
        baseMatches.forEach((c) => matchingBaseCardsList.appendChild(createItemCard(c)))
      }
    } else {
      if (sectionMatchingBase) sectionMatchingBase.style.display = "none"
    }

    // Vault cards list: remove items already shown under matching sections
    let allList = filtered
    if (showMatching) {
      const matchingIds = new Set(state.matchingCiphers.map((c) => c.id))
      allList = filtered.filter((c) => !matchingIds.has(c.id))
    }

    if (vaultCardsList) {
      vaultCardsList.replaceChildren()
      if (allList.length === 0) {
        if (showMatching) {
          // All vault items match the current site: hide the "All items" section header completely
          if (sectionAll) sectionAll.style.display = "none"
          if (vaultEmptyState) vaultEmptyState.style.display = "none"
        } else {
          if (sectionAll) sectionAll.style.display = "block"
          if (vaultEmptyState) vaultEmptyState.style.display = "flex"
        }
      } else {
        if (sectionAll) sectionAll.style.display = "block"
        if (vaultEmptyState) vaultEmptyState.style.display = "none"
        allList.forEach((c) => {
          vaultCardsList.appendChild(createItemCard(c))
        })
      }
    }

    // Keep active selection in sync with the current filtered list
    if (filtered.length > 0) {
      if (!state.selectedCipherId || !filtered.some((c) => c.id === state.selectedCipherId)) {
        const firstId = (showMatching && state.matchingCiphers[0]?.id) || filtered[0].id
        selectCipher(firstId)
      }
    } else {
      showDetailEmpty()
    }
  }

  function createItemCard(cipher) {
    const card = document.createElement("div")
    card.className = `cipher-item-card ${state.selectedCipherId === cipher.id ? "active" : ""}`
    card.dataset.cipherId = cipher.id

    const data = cipher.data || {}
    const subType = data.itemType || (cipher.type === "SSH_KEY" ? "ssh" : "login")
    const username = data.username || data.email || ""
    const iconSvg = getItemIconSvg(subType)

    const hasPasskey = Boolean(data.passkey || data.itemType === "passkey" || cipher.type === "PASSKEY")
    const rawTotp = data.totpSecret || data.totp || data.totpUri || data.otpauth || cipher.totpSecret || cipher.totp || cipher.login?.totp || ""
    const hasTotp = Boolean(rawTotp && String(rawTotp).trim())

    let badgesHtml = ""
    if (hasTotp || hasPasskey) {
      badgesHtml = '<div class="card-badges">'
      if (hasTotp) {
        badgesHtml += `
          <span class="card-badge-icon badge-totp" title="2FA Authenticator">
            <svg class="tabler-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="9"/>
              <polyline points="12 7 12 12 15 15"/>
            </svg>
          </span>
        `
      }
      if (hasPasskey) {
        badgesHtml += `
          <span class="card-badge-icon badge-passkey" title="Passkey">
            <svg class="tabler-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18.9 7a8 8 0 0 0-13.8 0"/>
              <path d="M3.3 15A13 13 0 0 1 2 12 10 10 0 0 1 21.3 8"/>
              <path d="M2 16c.5 2.3 2 4.1 4 5"/>
              <path d="M8 15a4 4 0 0 1 8 0c0 4-2 6-4 7"/>
              <path d="M12 11v4"/>
            </svg>
          </span>
        `
      }
      badgesHtml += "</div>"
    }

    safeSetTemplate(
      card,
      `
      <div class="card-icon-wrap">
        ${iconSvg}
      </div>
      <div class="card-content">
        <div class="card-title">${escapeHtml(cipher.title || "Untitled")}</div>
        <div class="card-subtitle">${escapeHtml(username || subType.toUpperCase())}</div>
      </div>
      ${badgesHtml}
    `
    )

    card.addEventListener("click", () => {
      selectCipher(cipher.id)
    })

    return card
  }

  function getItemIconSvg(type) {
    const t = (type || "login").toLowerCase()
    switch (t) {
      case "note":
        return `<svg class="tabler-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z"/><line x1="9" y1="9" x2="10" y2="9"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="15" y2="17"/></svg>`
      case "card":
        return `<svg class="tabler-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>`
      case "ssh":
        return `<svg class="tabler-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`
      case "identity":
        return `<svg class="tabler-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="14" x="3" y="5" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M15 9h2M15 13h2M6 16c0-1.5 1.5-2 3-2s3 .5 3 2"/></svg>`
      default:
        return `<svg class="tabler-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4"/><path d="m10.85 12.15 7.65-7.65a1.5 1.5 0 0 1 2.12 0l1.41 1.41a1.5 1.5 0 0 1 0 2.12l-1.03 1.03-2-2-1.5 1.5 2 2-1.5 1.5-2-2-3.15 3.15"/></svg>`
    }
  }

  function selectCipher(id) {
    state.selectedCipherId = id
    if (global.AkaromiEditor?.exitInlineEdit) {
      global.AkaromiEditor.exitInlineEdit()
    }
    document.querySelectorAll(".cipher-item-card").forEach((c) => {
      c.classList.toggle("active", c.dataset.cipherId === id)
    })
    const cipher = state.allCiphers.find((c) => c.id === id)
    if (cipher) {
      const isTrashed = Boolean(cipher.deletedAt)
      const btnRestore = document.getElementById("btn-detail-restore")
      const btnEdit = document.getElementById("btn-detail-edit")
      const btnDelLabel = document.querySelector("#btn-menu-delete span")
      if (btnRestore) btnRestore.style.display = isTrashed ? "inline-flex" : "none"
      if (btnEdit) btnEdit.style.display = isTrashed ? "none" : "inline-flex"
      if (btnDelLabel) btnDelLabel.textContent = isTrashed ? "Delete Permanently" : "Delete Item"

      renderCipherDetail(cipher)
      // Mobile support: make detail pane active
      const detailPane = document.getElementById("item-detail-pane")
      if (detailPane) detailPane.classList.add("active")
    } else {
      showDetailEmpty()
    }
  }

  function showDetailEmpty() {
    if (detailActiveView) detailActiveView.style.display = "none"
    if (detailEmptyPlaceholder) detailEmptyPlaceholder.style.display = "flex"
  }

  function formatDisplayHost(rawUrl) {
    if (!rawUrl) return ""
    try {
      let clean = String(rawUrl).trim()
      if (!clean.includes("://")) {
        clean = "http://" + clean
      }
      const parsed = new URL(clean)
      return parsed.hostname.replace(/^www\./, "") || rawUrl
    } catch {
      return String(rawUrl)
        .replace(/^https?:\/\//i, "")
        .replace(/^www\./i, "")
        .split(/[/?#:]/)[0]
    }
  }

  // ----------------------------------------------------
  // Render Detail Pane
  // ----------------------------------------------------
  function renderCipherDetail(cipher) {
    if (!detailActiveView) return
    if (detailEmptyPlaceholder) detailEmptyPlaceholder.style.display = "none"
    detailActiveView.style.display = "flex"

    const data = cipher.data || {}

    // Title
    if (detailTitle) detailTitle.textContent = cipher.title || "Untitled"

    // Favorite status
    if (labelMenuFavorite) {
      labelMenuFavorite.textContent = cipher.favorite ? "Unfavorite" : "Favorite"
    }

    // Email
    if (rowDetailEmail) {
      if (data.email) {
        rowDetailEmail.style.display = "flex"
        if (detailValEmail) detailValEmail.textContent = data.email
      } else {
        rowDetailEmail.style.display = "none"
      }
    }

    // Username
    if (rowDetailUsername) {
      if (data.username) {
        rowDetailUsername.style.display = "flex"
        if (detailValUsername) detailValUsername.textContent = data.username
      } else {
        rowDetailUsername.style.display = "none"
      }
    }

    // Password
    if (rowDetailPassword) {
      if (data.password) {
        rowDetailPassword.style.display = "flex"
        if (detailValPassword) {
          detailValPassword.textContent = "••••••••••••"
          detailValPassword.dataset.revealed = "false"
          detailValPassword.dataset.secret = data.password
        }
        if (btnToggleDetailEye) {
          IrisIcons.swap(btnToggleDetailEye, "eye")
        }
      } else {
        rowDetailPassword.style.display = "none"
      }
    }

    // Additional Passwords / Codes
    const additional = data.additionalPasswords || []
    if (detailAdditionalPasswordsCard && detailAdditionalPasswordsList) {
      if (additional.length > 0) {
        detailAdditionalPasswordsCard.style.display = "flex"
        detailAdditionalPasswordsList.replaceChildren()

        additional.forEach((entry) => {
          const row = document.createElement("div")
          row.className = "proton-field-row clickable"
          const rowName = entry.name || "Additional Password"
          const rowVal = entry.value || ""
          row.title = `Click to copy ${rowName}`

          safeSetTemplate(
            row,
            `
            <div class="field-icon-cell">
              <svg class="tabler-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="8" cy="15" r="4" />
                <path d="m10.85 12.15 7.65-7.65a1.5 1.5 0 0 1 2.12 0l1.41 1.41a1.5 1.5 0 0 1 0 2.12l-1.03 1.03-2-2-1.5 1.5 2 2-1.5 1.5-2-2-3.15 3.15" />
              </svg>
            </div>
            <div class="field-data-cell">
              <div class="field-label">${escapeHtml(rowName)}</div>
              <div class="field-value font-mono masked-dots val-additional-pass" data-revealed="false">••••••••••••</div>
            </div>
            <div class="field-inline-actions">
              <button type="button" class="icon-btn-round mini btn-toggle-add-eye" title="Reveal password">
                <svg class="tabler-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="2" />
                  <path d="M22 12c-2.667 4.667-6 7-10 7s-7.333-2.333-10-7c2.667-4.667 6-7 10-7s7.333 2.333 10 7" />
                </svg>
              </button>
            </div>
          `
          )

          const valEl = row.querySelector(".val-additional-pass")
          const eyeBtn = row.querySelector(".btn-toggle-add-eye")

          eyeBtn?.addEventListener("click", (e) => {
            e.stopPropagation()
            if (!valEl) return
            const isRevealed = valEl.dataset.revealed === "true"
            if (isRevealed) {
              valEl.textContent = "••••••••••••"
              valEl.dataset.revealed = "false"
              IrisIcons.swap(eyeBtn, "eye")
            } else {
              valEl.textContent = rowVal
              valEl.dataset.revealed = "true"
              IrisIcons.swap(eyeBtn, "eye-off")
            }
          })

          row.addEventListener("click", () => {
            if (rowVal) {
              navigator.clipboard.writeText(rowVal).then(() => {
                showToast(`${rowName} copied`)
              })
            }
          })

          detailAdditionalPasswordsList.appendChild(row)
        })
      } else {
        detailAdditionalPasswordsCard.style.display = "none"
      }
    }

    // Structured item fields (card, ssh, identity) + Custom Fields
    const itemType = data.itemType || (cipher.type === "SSH_KEY" || cipher.type === 2 ? "ssh" : "login")
    const structuredFields = []
    if (itemType === "card") {
      if (data.cardHolder)
        structuredFields.push({
          name: "Cardholder",
          value: data.cardHolder,
          isHidden: false,
        })
      if (data.cardNumber)
        structuredFields.push({
          name: "Card Number",
          value: data.cardNumber,
          isHidden: true,
        })
      if (data.cardExp)
        structuredFields.push({
          name: "Expiration",
          value: data.cardExp,
          isHidden: false,
        })
      if (data.cardCvv)
        structuredFields.push({
          name: "Security Code (CVV)",
          value: data.cardCvv,
          isHidden: true,
        })
      if (data.cardPin)
        structuredFields.push({
          name: "PIN",
          value: data.cardPin,
          isHidden: true,
        })
    } else if (itemType === "ssh") {
      if (data.keyType)
        structuredFields.push({
          name: "Key Type",
          value: data.keyType,
          isHidden: false,
        })
      if (data.publicKey)
        structuredFields.push({
          name: "Public Key",
          value: data.publicKey,
          isHidden: false,
        })
      if (data.fingerprint)
        structuredFields.push({
          name: "Fingerprint",
          value: data.fingerprint,
          isHidden: false,
        })
      if (data.privateKey)
        structuredFields.push({
          name: "Private Key",
          value: data.privateKey,
          isHidden: true,
        })
      if (data.passphrase)
        structuredFields.push({
          name: "Passphrase",
          value: data.passphrase,
          isHidden: true,
        })
    } else if (itemType === "identity") {
      if (data.fullName)
        structuredFields.push({
          name: "Full Name",
          value: data.fullName,
          isHidden: false,
        })
      if (data.company)
        structuredFields.push({
          name: "Company",
          value: data.company,
          isHidden: false,
        })
      if (data.phone)
        structuredFields.push({
          name: "Phone",
          value: data.phone,
          isHidden: false,
        })
      if (data.address)
        structuredFields.push({
          name: "Address",
          value: data.address,
          isHidden: false,
        })
    }

    const customFields = [...structuredFields, ...(data.customFields || [])]
    if (detailCustomFieldsCard && detailCustomFieldsList) {
      const cardHeader = detailCustomFieldsCard.querySelector(".card-subtitle-header")
      if (cardHeader) {
        cardHeader.textContent = itemType === "card" ? "Card Details" : itemType === "ssh" ? "SSH Key" : itemType === "identity" ? "Identity Details" : "Custom Fields"
      }
      if (customFields.length > 0) {
        detailCustomFieldsCard.style.display = "flex"
        detailCustomFieldsList.replaceChildren()

        customFields.forEach((cf) => {
          const row = document.createElement("div")
          row.className = "proton-field-row clickable"
          const cfName = cf.name || "Field"
          const cfVal = cf.value || ""
          const isHidden = Boolean(cf.isHidden)
          row.title = `Click to copy ${cfName}`

          safeSetTemplate(
            row,
            `
            <div class="field-icon-cell">
              <svg class="tabler-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14 3v4a1 1 0 0 0 1 1h4" />
                <path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z" />
                <line x1="9" y1="9" x2="10" y2="9" />
                <line x1="9" y1="13" x2="15" y2="13" />
                <line x1="9" y1="17" x2="15" y2="17" />
              </svg>
            </div>
            <div class="field-data-cell">
              <div class="field-label">${escapeHtml(cfName)}</div>
              <div class="field-value font-mono ${isHidden ? "masked-dots" : ""} val-custom-field" data-revealed="${!isHidden}">${isHidden ? "••••••••••••" : escapeHtml(cfVal)}</div>
            </div>
            ${
              isHidden
                ? `
            <div class="field-inline-actions">
              <button type="button" class="icon-btn-round mini btn-toggle-custom-eye" title="Reveal value">
                <svg class="tabler-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="2" />
                  <path d="M22 12c-2.667 4.667-6 7-10 7s-7.333-2.333-10-7c2.667-4.667 6-7 10-7s7.333 2.333 10 7" />
                </svg>
              </button>
            </div>`
                : ""
            }
          `
          )

          const valEl = row.querySelector(".val-custom-field")
          const eyeBtn = row.querySelector(".btn-toggle-custom-eye")

          eyeBtn?.addEventListener("click", (e) => {
            e.stopPropagation()
            if (!valEl) return
            const isRevealed = valEl.dataset.revealed === "true"
            if (isRevealed) {
              valEl.textContent = "••••••••••••"
              valEl.dataset.revealed = "false"
              valEl.classList.add("masked-dots")
              IrisIcons.swap(eyeBtn, "eye")
            } else {
              valEl.textContent = cfVal
              valEl.dataset.revealed = "true"
              valEl.classList.remove("masked-dots")
              IrisIcons.swap(eyeBtn, "eye-off")
            }
          })

          row.addEventListener("click", () => {
            if (cfVal) {
              navigator.clipboard.writeText(cfVal).then(() => {
                showToast(`${cfName} copied`)
              })
            }
          })

          detailCustomFieldsList.appendChild(row)
        })
      } else {
        detailCustomFieldsCard.style.display = "none"
      }
    }

    // TOTP Authenticator
    if (liveTotpTimer) clearInterval(liveTotpTimer)
    const rawTotpSecret = data.totpSecret || data.totp || data.totpUri || data.otpauth || cipher.totpSecret || cipher.totp || cipher.login?.totp || ""
    const totpSecret = typeof rawTotpSecret === "string" ? rawTotpSecret.trim() : ""

    if (rowDetailTotp) {
      if (totpSecret) {
        rowDetailTotp.style.display = "flex"
        const updateTotp = async () => {
          try {
            const currentCode = await IrisTotp.generateTotp(totpSecret, 30, 0)
            const nextCode = await IrisTotp.generateTotp(totpSecret, 30, 30)

            if (detailValTotp) {
              detailValTotp.textContent = currentCode ? `${currentCode.slice(0, 3)} ${currentCode.slice(3)}` : "--- ---"
              detailValTotp.dataset.code = currentCode || ""
            }

            if (detailValNextTotp) {
              if (nextCode) {
                detailValNextTotp.textContent = `Next: ${nextCode.slice(0, 3)} ${nextCode.slice(3)}`
                detailValNextTotp.dataset.code = nextCode
                detailValNextTotp.style.display = "inline-flex"
              } else {
                detailValNextTotp.dataset.code = ""
                detailValNextTotp.style.display = "none"
              }
            }

            const epoch = Math.floor(Date.now() / 1000)
            const remaining = 30 - (epoch % 30)
            if (detailTotpSeconds) detailTotpSeconds.textContent = String(remaining)
            const ringEl = document.getElementById("detail-totp-ring-progress")
            if (ringEl) {
              const circumference = 94.25
              ringEl.style.strokeDashoffset = String(circumference * (1 - remaining / 30))
              ringEl.style.stroke = remaining <= 5 ? "var(--color-danger)" : "var(--primary)"
            }
          } catch {}
        }
        updateTotp()
        liveTotpTimer = setInterval(updateTotp, 1000)
      } else {
        rowDetailTotp.style.display = "none"
        if (detailValNextTotp) detailValNextTotp.style.display = "none"
      }
    }

    // Websites (in preview show domain and subdomain; full URL kept in href/title)
    if (rowDetailWebsites && detailWebsitesContainer) {
      const uris = data.uris || []
      if (uris.length > 0) {
        rowDetailWebsites.style.display = "flex"
        detailWebsitesContainer.replaceChildren()
        uris.forEach((u) => {
          const urlStr = typeof u === "string" ? u : u.uri
          if (!urlStr) return
          let safeHref = null
          try {
            const candidate = urlStr.includes("://") ? urlStr : `https://${urlStr}`
            const parsed = new URL(candidate)
            if (parsed.protocol === "http:" || parsed.protocol === "https:") {
              safeHref = parsed.href
            }
          } catch {}

          if (safeHref) {
            const link = document.createElement("a")
            link.href = safeHref
            link.target = "_blank"
            link.rel = "noopener noreferrer"
            link.title = urlStr
            link.className = "field-value font-mono"
            link.textContent = formatDisplayHost(urlStr)
            link.style.display = "block"
            link.style.textDecoration = "none"
            detailWebsitesContainer.appendChild(link)
          } else {
            const span = document.createElement("span")
            span.title = urlStr
            span.className = "field-value font-mono"
            span.textContent = urlStr
            span.style.display = "block"
            detailWebsitesContainer.appendChild(span)
          }
        })
      } else {
        rowDetailWebsites.style.display = "none"
      }
    }

    // Passkey
    if (rowDetailPasskey) {
      rowDetailPasskey.style.display = data.passkey ? "flex" : "none"
    }

    // Notes (Sensitive: masked by default, reveals on click or focus)
    if (rowDetailNotes) {
      if (data.notes) {
        rowDetailNotes.style.display = "flex"
        if (detailValNotes) {
          detailValNotes.textContent = data.notes
          detailValNotes.classList.add("sensitive-masked")
          detailValNotes.classList.remove("revealed")
          detailValNotes.title = "Click or focus to reveal sensitive note"
          detailValNotes.setAttribute("tabindex", "0")
        }
      } else {
        rowDetailNotes.style.display = "none"
      }
    }

    // Metadata
    if (detailMetaAutofill) detailMetaAutofill.textContent = cipher.lastUsedAt ? new Date(cipher.lastUsedAt).toLocaleDateString() : "Never"
    if (detailMetaModified) detailMetaModified.textContent = cipher.updatedAt ? new Date(cipher.updatedAt).toLocaleDateString() : "-"
    if (detailMetaCreated) detailMetaCreated.textContent = cipher.createdAt ? new Date(cipher.createdAt).toLocaleDateString() : "-"
  }

  // ----------------------------------------------------
  // Detail Actions
  // ----------------------------------------------------
  btnDetailEdit?.addEventListener("click", () => {
    const cipher = state.allCiphers.find((c) => c.id === state.selectedCipherId)
    if (cipher) global.AkaromiEditor?.enterInlineEdit(cipher)
  })

  btnToggleDetailEye?.addEventListener("click", (e) => {
    e.stopPropagation()
    if (!detailValPassword) return
    const isRevealed = detailValPassword.dataset.revealed === "true"
    const secret = detailValPassword.dataset.secret || ""
    if (isRevealed) {
      detailValPassword.textContent = "••••••••••••"
      detailValPassword.dataset.revealed = "false"
      IrisIcons.swap(btnToggleDetailEye, "eye")
    } else {
      detailValPassword.textContent = secret
      detailValPassword.dataset.revealed = "true"
      IrisIcons.swap(btnToggleDetailEye, "eye-off")
    }
  })

  // Click row to copy values
  rowDetailPassword?.addEventListener("click", () => {
    const secret = detailValPassword?.dataset.secret || ""
    if (secret) {
      navigator.clipboard.writeText(secret).then(() => {
        showToast("Password copied")
      })
    }
  })

  rowDetailUsername?.addEventListener("click", () => {
    const user = detailValUsername?.textContent || ""
    if (user) {
      navigator.clipboard.writeText(user).then(() => showToast("Username copied"))
    }
  })

  rowDetailEmail?.addEventListener("click", () => {
    const email = detailValEmail?.textContent || ""
    if (email) {
      navigator.clipboard.writeText(email).then(() => showToast("Email copied"))
    }
  })

  const handleCopyTotp = () => {
    const cipher = state.allCiphers.find((c) => c.id === state.selectedCipherId)
    const data = cipher?.data || {}
    const rawTotpSecret = data.totpSecret || data.totp || data.totpUri || data.otpauth || cipher?.totpSecret || cipher?.totp || ""
    const totpSecret = typeof rawTotpSecret === "string" ? rawTotpSecret.trim() : ""

    let code = detailValTotp?.dataset.code || detailValTotp?.textContent?.replace(/\s/g, "") || ""
    if ((!code || code === "------" || code === "--- ---") && totpSecret && typeof IrisTotp !== "undefined") {
      code = IrisTotp.generateTotpSync(totpSecret)
    }

    if (code && code !== "------" && code !== "--- ---") {
      navigator.clipboard
        .writeText(code)
        .then(() => {
          showToast("2FA code copied to clipboard")
        })
        .catch(() => {})

      const label = cipher?.title || "2FA Code"

      // Show floating countdown widget and auto-copy next code on active tab (top frame only, never send raw totpSecret)
      if (totpSecret && cipher?.id) {
        ext.tabs
          .query({ active: true, currentWindow: true })
          .then(async (tabs) => {
            if (tabs[0]?.id) {
              await ext.runtime
                .sendMessage({
                  action: "AUTHORIZE_TAB_TOTP",
                  payload: {
                    tabId: tabs[0].id,
                    cipherId: cipher.id,
                    url: tabs[0].url,
                  },
                })
                .catch(() => {})
              ext.tabs
                .sendMessage(
                  tabs[0].id,
                  {
                    action: "SHOW_FLOATING_TOTP_WIDGET",
                    payload: {
                      cipherId: cipher.id,
                      label,
                      initialCode: code,
                    },
                  },
                  { frameId: 0 }
                )
                .catch(() => {})
            }
          })
          .catch(() => {})
      }
    }
  }

  detailValTotp?.addEventListener("click", (e) => {
    e.stopPropagation()
    handleCopyTotp()
  })
  detailValNextTotp?.addEventListener("click", (e) => {
    e.stopPropagation()
    const nextCode = detailValNextTotp?.dataset.code
    if (!nextCode) return
    navigator.clipboard.writeText(nextCode).then(
      () => showToast("Next TOTP code copied"),
      () => showToast("Copy failed")
    )
  })

  // Sensitive note reveal toggle on click
  detailValNotes?.addEventListener("click", () => {
    detailValNotes.classList.toggle("revealed")
  })

  btnDetailShare?.addEventListener("click", () => {
    const cipher = state.allCiphers.find((c) => c.id === state.selectedCipherId)
    if (cipher) autofillCipher(cipher)
  })

  btnDetailMore?.addEventListener("click", (e) => {
    e.stopPropagation()
    if (!detailDropdownMenu) return
    const isShown = detailDropdownMenu.style.display === "block"
    detailDropdownMenu.style.display = isShown ? "none" : "block"
  })

  btnMenuAutofill?.addEventListener("click", () => {
    if (detailDropdownMenu) detailDropdownMenu.style.display = "none"
    const cipher = state.allCiphers.find((c) => c.id === state.selectedCipherId)
    if (cipher) autofillCipher(cipher)
  })

  btnMenuFavorite?.addEventListener("click", async () => {
    if (detailDropdownMenu) detailDropdownMenu.style.display = "none"
    const cipher = state.allCiphers.find((c) => c.id === state.selectedCipherId)
    if (!cipher) return
    try {
      const newFav = !cipher.favorite
      await ext.runtime.sendMessage({
        action: "SAVE_CIPHER",
        payload: {
          id: cipher.id,
          type: cipher.type,
          title: cipher.title,
          favorite: newFav,
          data: cipher.data,
        },
      })
      cipher.favorite = newFav
      if (labelMenuFavorite) labelMenuFavorite.textContent = newFav ? "Unfavorite" : "Favorite"
      showToast(newFav ? "Added to favorites" : "Removed from favorites")
    } catch (err) {
      showToast("Failed to update favorite")
    }
  })

  btnMenuDelete?.addEventListener("click", async () => {
    if (detailDropdownMenu) detailDropdownMenu.style.display = "none"
    if (!state.selectedCipherId) return
    const current = state.allCiphers.find((c) => c.id === state.selectedCipherId)
    const isTrashed = Boolean(current?.deletedAt)
    const msg = isTrashed ? "Permanently delete this item? This cannot be undone." : "Move this item to Trash?"
    if (confirm(msg)) {
      try {
        await ext.runtime.sendMessage({
          action: "DELETE_CIPHER",
          payload: { id: state.selectedCipherId, permanent: isTrashed },
        })
        showToast(isTrashed ? "Item permanently deleted" : "Moved to Trash")
        state.selectedCipherId = null
        await loadVaultData()
      } catch (err) {
        showToast(err.message || "Failed to delete item")
      }
    }
  })

  document.getElementById("btn-detail-restore")?.addEventListener("click", async () => {
    if (!state.selectedCipherId) return
    try {
      await ext.runtime.sendMessage({
        action: "RESTORE_CIPHER",
        payload: { id: state.selectedCipherId },
      })
      showToast("Item restored")
      await loadVaultData()
    } catch (err) {
      showToast(err.message || "Failed to restore item")
    }
  })

  document.getElementById("btn-empty-trash")?.addEventListener("click", async () => {
    if (!confirm("Permanently delete all items in Trash? This cannot be undone.")) return
    try {
      await ext.runtime.sendMessage({ action: "EMPTY_TRASH" })
      showToast("Trash emptied")
      state.selectedCipherId = null
      await loadVaultData()
    } catch (err) {
      showToast(err.message || "Failed to empty trash")
    }
  })

  async function autofillCipher(cipher) {
    const data = cipher.data || {}
    const rawTotpSecret = data.totpSecret || data.totp || data.totpUri || data.otpauth || cipher.totpSecret || cipher.totp || ""
    const totpSecret = typeof rawTotpSecret === "string" ? rawTotpSecret.trim() : ""
    const hasTotp = Boolean(totpSecret)
    let totpCode = ""
    if (hasTotp && typeof IrisTotp !== "undefined" && typeof IrisTotp.generateTotpSync === "function") {
      totpCode = IrisTotp.generateTotpSync(totpSecret)
    }

    try {
      const tabs = await ext.tabs.query({ active: true, currentWindow: true })
      if (tabs[0]?.id) {
        if (hasTotp && cipher.id) {
          await ext.runtime
            .sendMessage({
              action: "AUTHORIZE_TAB_TOTP",
              payload: {
                tabId: tabs[0].id,
                cipherId: cipher.id,
                url: tabs[0].url,
              },
            })
            .catch(() => {})
        }
        ext.tabs
          .sendMessage(
            tabs[0].id,
            {
              action: "FILL_CREDENTIALS",
              payload: {
                cipherId: hasTotp ? cipher.id : "",
                hasTotp,
                totpCode,
                title: cipher.title || data.username || "2FA",
                username: data.username || data.email || "",
                password: data.password || "",
              },
            },
            { frameId: 0 }
          )
          .catch(() => {
            showToast("Could not autofill on this page")
          })
        showToast("Credentials filled")
      }
    } catch {
      showToast("Autofill unavailable")
    }
  }

  function clearDecryptedState() {
    if (liveTotpTimer) {
      clearInterval(liveTotpTimer)
      liveTotpTimer = null
    }
    state.allCiphers = []
    state.matchingCiphers = []
    state.selectedCipherId = null
    if (vaultCardsList) vaultCardsList.replaceChildren()
    if (matchingCardsList) matchingCardsList.replaceChildren()
    if (matchingBaseCardsList) matchingBaseCardsList.replaceChildren()
    if (detailAdditionalPasswordsList) detailAdditionalPasswordsList.replaceChildren()
    if (detailCustomFieldsList) detailCustomFieldsList.replaceChildren()
    if (detailValPassword) {
      detailValPassword.textContent = "••••••••••••"
      detailValPassword.dataset.revealed = "false"
      delete detailValPassword.dataset.secret
    }
    if (detailValTotp) {
      detailValTotp.textContent = "------"
      delete detailValTotp.dataset.code
    }
    if (detailValNotes) {
      detailValNotes.textContent = ""
    }
    global.AkaromiEditor?.clearSensitiveInputs?.()
    global.AkaromiGenerator?.clearSensitiveOutput?.()
    global.AkaromiSettings?.closeSettings?.()
    global.AkaromiSettings?.closeDrawer?.()
    showDetailEmpty()
  }

  global.AkaromiVault = {
    loadVaultData,
    renderCiphersList,
    renderCipherDetail,
    selectCipher,
    showDetailEmpty,
    sortCiphers,
    clearDecryptedState,
  }
})(typeof window !== "undefined" ? window : globalThis)
