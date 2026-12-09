/**
 * Akaromi for Firefox — Home Dashboard, Local Security Tools & PasswordStrength UI
 */
;(function (global) {
  "use strict"

  const { safeSetTemplate, escapeHtml, showToast } = global.AkaromiUtils
  const state = global.AkaromiState

  function copyWithToast(text, label = "Copied to clipboard") {
    if (!text) return
    navigator.clipboard.writeText(text).then(
      () => showToast(label),
      () => showToast("Copy failed")
    )
  }

  /**
   * Shared strict 5-segment PasswordStrength bar + active-only checklist tips
   */
  function renderStrengthCardHtml(password, isFocused = false) {
    const info = IrisCrypto.evaluatePasswordStrength(password || "")
    const levelClass = info.level > 0 ? `level-${info.level}` : ""
    let barsHtml = ""
    for (let i = 1; i <= 5; i++) {
      const active = info.level >= i ? `active ${levelClass}` : ""
      barsHtml += `<div class="pw-strength-seg ${active}"></div>`
    }

    const tipsHtml = isFocused
      ? `
      <div class="pw-strength-tips">
        <div class="pw-strength-tip ${info.rules.minLength ? "met" : ""}">${info.rules.minLength ? "✓" : "○"} 14+ characters</div>
        <div class="pw-strength-tip ${info.rules.hasUpper ? "met" : ""}">${info.rules.hasUpper ? "✓" : "○"} Uppercase (A-Z)</div>
        <div class="pw-strength-tip ${info.rules.hasLower ? "met" : ""}">${info.rules.hasLower ? "✓" : "○"} Lowercase (a-z)</div>
        <div class="pw-strength-tip ${info.rules.hasTwoDigits ? "met" : ""}">${info.rules.hasTwoDigits ? "✓" : "○"} 2+ numbers (0-9)</div>
        <div class="pw-strength-tip ${info.rules.hasSymbol ? "met" : ""}">${info.rules.hasSymbol ? "✓" : "○"} Special symbol</div>
        <div class="pw-strength-tip ${info.rules.noRepeat3 ? "met" : ""}">${info.rules.noRepeat3 ? "✓" : "○"} No 3+ repeats</div>
      </div>`
      : ""

    return `
      <div class="pw-strength-card">
        <div class="pw-strength-head">
          <span>Password strength · ${info.score100}/100</span>
          <span style="font-weight:700;color:var(--fg)">${escapeHtml(info.label)}</span>
        </div>
        <div class="pw-strength-bars">${barsHtml}</div>
        ${tipsHtml}
      </div>
    `
  }

  // ----------------------------------------------------
  // Home Dashboard
  // ----------------------------------------------------
  function getCipherCategory(c) {
    if (c.deletedAt) return "trash"
    if (c.type === "SSH_KEY" || c.type === 2 || c.data?.itemType === "ssh") return "ssh"
    const t = c.data?.itemType
    if (t === "note") return "note"
    if (t === "card") return "card"
    if (t === "identity") return "identity"
    return "login"
  }

  function renderHomeDashboard(onNavigateVault) {
    const root = document.getElementById("home-dashboard-root")
    if (!root) return

    const activeCiphers = (state.allCiphers || []).filter((c) => !c.deletedAt)
    const favs = activeCiphers.filter((c) => c.favorite)
    const counts = {
      all: activeCiphers.length,
      favorites: favs.length,
      login: activeCiphers.filter((c) => getCipherCategory(c) === "login").length,
      note: activeCiphers.filter((c) => getCipherCategory(c) === "note").length,
      card: activeCiphers.filter((c) => getCipherCategory(c) === "card").length,
      ssh: activeCiphers.filter((c) => getCipherCategory(c) === "ssh").length,
    }

    const recent = [...activeCiphers]
      .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))
      .slice(0, 5)

    const favList = favs.slice(0, 5)

    const metrics = [
      { key: "all", label: "All Items", val: counts.all },
      { key: "favorites", label: "Favorites", val: counts.favorites },
      { key: "login", label: "Logins", val: counts.login },
      { key: "note", label: "Notes", val: counts.note },
      { key: "card", label: "Cards", val: counts.card },
      { key: "ssh", label: "SSH Keys", val: counts.ssh },
    ]

    const metricsHtml = metrics
      .map(
        (m) => `
      <button type="button" class="home-metric-card" data-home-cat="${m.key}">
        <span class="home-metric-label">${m.label}</span>
        <span class="home-metric-value">${m.val}</span>
      </button>
    `
      )
      .join("")

    const renderListItems = (items, emptyText) => {
      if (!items.length) {
        return `<div style="padding:14px;font-size:11px;color:var(--fg-muted);text-align:center">${emptyText}</div>`
      }
      return items
        .map((c) => {
          const title = escapeHtml(c.data?.title || "Untitled")
          const sub = escapeHtml(c.data?.username || c.data?.email || c.data?.itemType || "login")
          return `
          <button type="button" class="home-panel-item" data-home-cipher="${escapeHtml(c.id)}">
            <div style="min-width:0;flex:1">
              <div class="home-panel-item-title">${title}</div>
              <div class="home-panel-item-sub">${sub}</div>
            </div>
            <span style="font-size:10px;color:var(--fg-subtle)">→</span>
          </button>
        `
        })
        .join("")
    }

    const html = `
      <div class="home-metrics-grid">${metricsHtml}</div>
      <div class="home-section-grid">
        <div class="home-panel">
          <div class="home-panel-header">
            <span>Favorites</span>
            <span style="color:var(--fg-muted);font-weight:500">${favs.length}</span>
          </div>
          <div class="home-panel-list">${renderListItems(favList, "No favorite items")}</div>
        </div>
        <div class="home-panel">
          <div class="home-panel-header">
            <span>Recently Modified</span>
            <span style="color:var(--fg-muted);font-weight:500">${recent.length}</span>
          </div>
          <div class="home-panel-list">${renderListItems(recent, "No items yet")}</div>
        </div>
      </div>
    `

    safeSetTemplate(root, html)

    root.querySelectorAll("[data-home-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (onNavigateVault) onNavigateVault(btn.dataset.homeCat, null)
      })
    })

    root.querySelectorAll("[data-home-cipher]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (onNavigateVault) onNavigateVault("all", btn.dataset.homeCipher)
      })
    })
  }

  // ----------------------------------------------------
  // Local Security Tools
  // ----------------------------------------------------
  const toolState = {
    pw: { length: 24, upper: true, lower: true, numbers: true, symbols: true, ambiguous: true, exclude: "", value: "" },
    pp: { words: 5, sep: "-", cap: true, num: true, value: "" },
    b64: { mode: "encode", urlSafe: false, input: "", output: "" },
    rsa: { bits: 2048, pub: "", priv: "", busy: false },
    ssl: { mode: "encrypt", passphrase: "", input: "", output: "", error: "" },
    hash: { alg: "SHA-256", key: "", input: "", output: "" },
    ssh: { alg: "ED25519", comment: "user@iris", pub: "", priv: "", busy: false },
  }

  function renderToolsView() {
    const body = document.getElementById("tools-body")
    const subnav = document.getElementById("tools-subnav")
    if (!body) return

    if (subnav) {
      subnav.querySelectorAll("[data-tool]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.tool === state.activeTool)
      })
    }

    const active = state.activeTool || "password"

    if (active === "password") {
      if (!toolState.pw.value) {
        toolState.pw.value = IrisCrypto.generatePassword({
          length: toolState.pw.length,
          uppercase: toolState.pw.upper,
          lowercase: toolState.pw.lower,
          numbers: toolState.pw.numbers,
          symbols: toolState.pw.symbols,
          avoidAmbiguous: toolState.pw.ambiguous,
          excludeChars: toolState.pw.exclude,
        })
      }
      const html = `
        <div class="tool-card">
          <div class="tool-output-box" id="tool-pw-output" title="Click to copy">${escapeHtml(toolState.pw.value)}</div>
          ${renderStrengthCardHtml(toolState.pw.value, false)}
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px">
            <span style="font-size:11px;font-weight:600">Length: <strong id="tool-pw-len-val">${toolState.pw.length}</strong></span>
            <button type="button" class="btn-secondary mini" id="tool-pw-regen">Regenerate</button>
          </div>
          <input type="range" id="tool-pw-len" min="8" max="256" value="${toolState.pw.length}" class="range-slider" />
          <div class="tool-grid-2">
            <label class="checkbox-row"><input type="checkbox" id="tool-pw-upper" ${toolState.pw.upper ? "checked" : ""} /> <span>Uppercase (A-Z)</span></label>
            <label class="checkbox-row"><input type="checkbox" id="tool-pw-lower" ${toolState.pw.lower ? "checked" : ""} /> <span>Lowercase (a-z)</span></label>
            <label class="checkbox-row"><input type="checkbox" id="tool-pw-num" ${toolState.pw.numbers ? "checked" : ""} /> <span>Numbers (0-9)</span></label>
            <label class="checkbox-row"><input type="checkbox" id="tool-pw-sym" ${toolState.pw.symbols ? "checked" : ""} /> <span>Symbols (!@#$)</span></label>
          </div>
          <label class="checkbox-row"><input type="checkbox" id="tool-pw-ambig" ${toolState.pw.ambiguous ? "checked" : ""} /> <span>Avoid ambiguous (o, O, 0, 1, l, I)</span></label>
          <input type="text" id="tool-pw-exclude" class="form-input" placeholder="Exclude specific characters..." value="${escapeHtml(toolState.pw.exclude)}" />
        </div>
      `
      safeSetTemplate(body, html)

      const regenPw = () => {
        toolState.pw.value = IrisCrypto.generatePassword({
          length: toolState.pw.length,
          uppercase: toolState.pw.upper,
          lowercase: toolState.pw.lower,
          numbers: toolState.pw.numbers,
          symbols: toolState.pw.symbols,
          avoidAmbiguous: toolState.pw.ambiguous,
          excludeChars: toolState.pw.exclude,
        })
        renderToolsView()
      }

      document.getElementById("tool-pw-output")?.addEventListener("click", () => copyWithToast(toolState.pw.value, "Password copied"))
      document.getElementById("tool-pw-regen")?.addEventListener("click", regenPw)
      document.getElementById("tool-pw-len")?.addEventListener("input", (e) => {
        toolState.pw.length = Math.max(8, Math.min(256, parseInt(e.target.value, 10) || 24))
        regenPw()
      })
      ;[
        ["tool-pw-upper", "upper"],
        ["tool-pw-lower", "lower"],
        ["tool-pw-num", "numbers"],
        ["tool-pw-sym", "symbols"],
        ["tool-pw-ambig", "ambiguous"],
      ].forEach(([id, key]) => {
        document.getElementById(id)?.addEventListener("change", (e) => {
          toolState.pw[key] = e.target.checked
          regenPw()
        })
      })
      document.getElementById("tool-pw-exclude")?.addEventListener("input", (e) => {
        toolState.pw.exclude = e.target.value
        regenPw()
      })
      return
    }

    if (active === "passphrase") {
      if (!toolState.pp.value) {
        toolState.pp.value = IrisCrypto.generatePassphrase({
          wordCount: toolState.pp.words,
          separator: toolState.pp.sep,
          capitalize: toolState.pp.cap,
          includeNumber: toolState.pp.num,
        })
      }
      const html = `
        <div class="tool-card">
          <div class="tool-output-box" id="tool-pp-output" title="Click to copy">${escapeHtml(toolState.pp.value)}</div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <span style="font-size:11px;font-weight:600">Words: <strong>${toolState.pp.words}</strong></span>
            <button type="button" class="btn-secondary mini" id="tool-pp-regen">Regenerate</button>
          </div>
          <input type="range" id="tool-pp-words" min="3" max="12" value="${toolState.pp.words}" class="range-slider" />
          <div class="tool-grid-2">
            <select id="tool-pp-sep" class="form-select">
              <option value="-" ${toolState.pp.sep === "-" ? "selected" : ""}>Hyphen (-)</option>
              <option value="_" ${toolState.pp.sep === "_" ? "selected" : ""}>Underscore (_)</option>
              <option value="." ${toolState.pp.sep === "." ? "selected" : ""}>Dot (.)</option>
              <option value=" " ${toolState.pp.sep === " " ? "selected" : ""}>Space</option>
            </select>
            <label class="checkbox-row"><input type="checkbox" id="tool-pp-cap" ${toolState.pp.cap ? "checked" : ""} /> <span>Capitalize</span></label>
          </div>
          <label class="checkbox-row"><input type="checkbox" id="tool-pp-num" ${toolState.pp.num ? "checked" : ""} /> <span>Include number</span></label>
        </div>
      `
      safeSetTemplate(body, html)

      const regenPp = () => {
        toolState.pp.value = IrisCrypto.generatePassphrase({
          wordCount: toolState.pp.words,
          separator: toolState.pp.sep,
          capitalize: toolState.pp.cap,
          includeNumber: toolState.pp.num,
        })
        renderToolsView()
      }

      document.getElementById("tool-pp-output")?.addEventListener("click", () => copyWithToast(toolState.pp.value, "Passphrase copied"))
      document.getElementById("tool-pp-regen")?.addEventListener("click", regenPp)
      document.getElementById("tool-pp-words")?.addEventListener("input", (e) => {
        toolState.pp.words = parseInt(e.target.value, 10) || 5
        regenPp()
      })
      document.getElementById("tool-pp-sep")?.addEventListener("change", (e) => {
        toolState.pp.sep = e.target.value
        regenPp()
      })
      document.getElementById("tool-pp-cap")?.addEventListener("change", (e) => {
        toolState.pp.cap = e.target.checked
        regenPp()
      })
      document.getElementById("tool-pp-num")?.addEventListener("change", (e) => {
        toolState.pp.num = e.target.checked
        regenPp()
      })
      return
    }

    if (active === "base64") {
      const computeB64 = () => {
        try {
          if (toolState.b64.mode === "encode") {
            const bytes = new TextEncoder().encode(toolState.b64.input)
            let bin = ""
            bytes.forEach((b) => (bin += String.fromCharCode(b)))
            let res = btoa(bin)
            if (toolState.b64.urlSafe) res = res.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
            toolState.b64.output = res
          } else {
            let clean = toolState.b64.input.trim().replace(/-/g, "+").replace(/_/g, "/")
            while (clean.length % 4) clean += "="
            const bin = atob(clean)
            const bytes = new Uint8Array(bin.length)
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
            toolState.b64.output = new TextDecoder().decode(bytes)
          }
        } catch {
          toolState.b64.output = "Invalid input for Base64 decoding"
        }
      }
      computeB64()

      const html = `
        <div class="tool-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <div style="display:flex;gap:6px">
              <button type="button" class="tools-tab-btn ${toolState.b64.mode === "encode" ? "active" : ""}" id="tool-b64-enc">Encode</button>
              <button type="button" class="tools-tab-btn ${toolState.b64.mode === "decode" ? "active" : ""}" id="tool-b64-dec">Decode</button>
            </div>
            <label class="checkbox-row"><input type="checkbox" id="tool-b64-urlsafe" ${toolState.b64.urlSafe ? "checked" : ""} /> <span>URL-safe</span></label>
          </div>
          <textarea id="tool-b64-in" class="tool-textarea" placeholder="Enter text or Base64...">${escapeHtml(toolState.b64.input)}</textarea>
          <div class="tool-output-box" id="tool-b64-out" title="Click to copy">${escapeHtml(toolState.b64.output || "Result appears here...")}</div>
        </div>
      `
      safeSetTemplate(body, html)

      document.getElementById("tool-b64-enc")?.addEventListener("click", () => {
        toolState.b64.mode = "encode"
        renderToolsView()
      })
      document.getElementById("tool-b64-dec")?.addEventListener("click", () => {
        toolState.b64.mode = "decode"
        renderToolsView()
      })
      document.getElementById("tool-b64-urlsafe")?.addEventListener("change", (e) => {
        toolState.b64.urlSafe = e.target.checked
        renderToolsView()
      })
      document.getElementById("tool-b64-in")?.addEventListener("input", (e) => {
        toolState.b64.input = e.target.value
        computeB64()
        const out = document.getElementById("tool-b64-out")
        if (out) out.textContent = toolState.b64.output || "Result appears here..."
      })
      document.getElementById("tool-b64-out")?.addEventListener("click", () => copyWithToast(toolState.b64.output, "Output copied"))
      return
    }

    if (active === "rsa") {
      const html = `
        <div class="tool-card">
          <div style="display:flex;align-items:center;gap:8px">
            <select id="tool-rsa-bits" class="form-select" style="flex:1">
              <option value="2048" ${toolState.rsa.bits === 2048 ? "selected" : ""}>RSA-2048 (OAEP SHA-256)</option>
              <option value="4096" ${toolState.rsa.bits === 4096 ? "selected" : ""}>RSA-4096 (OAEP SHA-256)</option>
            </select>
            <button type="button" class="btn-primary mini" id="tool-rsa-gen" ${toolState.rsa.busy ? "disabled" : ""}>${toolState.rsa.busy ? "Generating..." : "Generate"}</button>
          </div>
          ${toolState.rsa.pub ? `<div style="font-size:10.5px;color:var(--fg-muted)">Public Key (click to copy)</div><div class="tool-output-box" id="tool-rsa-pub" style="max-height:110px;overflow:auto">${escapeHtml(toolState.rsa.pub)}</div>` : ""}
          ${toolState.rsa.priv ? `<div style="font-size:10.5px;color:var(--fg-muted)">Private Key (click to copy)</div><div class="tool-output-box" id="tool-rsa-priv" style="max-height:110px;overflow:auto">${escapeHtml(toolState.rsa.priv)}</div>` : ""}
        </div>
      `
      safeSetTemplate(body, html)

      document.getElementById("tool-rsa-bits")?.addEventListener("change", (e) => {
        toolState.rsa.bits = parseInt(e.target.value, 10) || 2048
      })
      document.getElementById("tool-rsa-gen")?.addEventListener("click", async () => {
        toolState.rsa.busy = true
        renderToolsView()
        try {
          const pair = await IrisCrypto.generateRsaKeypair(toolState.rsa.bits)
          toolState.rsa.pub = pair.publicKey
          toolState.rsa.priv = pair.privateKey
          showToast("RSA keypair generated")
        } catch (err) {
          showToast(err.message || "RSA generation failed")
        } finally {
          toolState.rsa.busy = false
          renderToolsView()
        }
      })
      document.getElementById("tool-rsa-pub")?.addEventListener("click", () => copyWithToast(toolState.rsa.pub, "Public key copied"))
      document.getElementById("tool-rsa-priv")?.addEventListener("click", () => copyWithToast(toolState.rsa.priv, "Private key copied"))
      return
    }

    if (active === "openssl") {
      const html = `
        <div class="tool-card">
          <div style="display:flex;gap:6px">
            <button type="button" class="tools-tab-btn ${toolState.ssl.mode === "encrypt" ? "active" : ""}" id="tool-ssl-enc">Encrypt</button>
            <button type="button" class="tools-tab-btn ${toolState.ssl.mode === "decrypt" ? "active" : ""}" id="tool-ssl-dec">Decrypt</button>
          </div>
          <input type="password" id="tool-ssl-pass" class="form-input secret-reveal-input" placeholder="Passphrase..." value="${escapeHtml(toolState.ssl.passphrase)}" />
          <textarea id="tool-ssl-in" class="tool-textarea" placeholder="${toolState.ssl.mode === "encrypt" ? "Plaintext to encrypt..." : "Base64 AES-GCM payload to decrypt..."}">${escapeHtml(toolState.ssl.input)}</textarea>
          <button type="button" class="btn-primary mini" id="tool-ssl-run">${toolState.ssl.mode === "encrypt" ? "Encrypt (AES-256-GCM)" : "Decrypt (AES-256-GCM)"}</button>
          ${toolState.ssl.error ? `<div class="error-badge">${escapeHtml(toolState.ssl.error)}</div>` : ""}
          <div class="tool-output-box" id="tool-ssl-out" title="Click to copy">${escapeHtml(toolState.ssl.output || "Output appears here...")}</div>
        </div>
      `
      safeSetTemplate(body, html)

      document.getElementById("tool-ssl-enc")?.addEventListener("click", () => {
        toolState.ssl.mode = "encrypt"
        toolState.ssl.error = ""
        renderToolsView()
      })
      document.getElementById("tool-ssl-dec")?.addEventListener("click", () => {
        toolState.ssl.mode = "decrypt"
        toolState.ssl.error = ""
        renderToolsView()
      })
      document.getElementById("tool-ssl-pass")?.addEventListener("input", (e) => (toolState.ssl.passphrase = e.target.value))
      document.getElementById("tool-ssl-in")?.addEventListener("input", (e) => (toolState.ssl.input = e.target.value))
      document.getElementById("tool-ssl-run")?.addEventListener("click", async () => {
        toolState.ssl.error = ""
        try {
          if (!toolState.ssl.passphrase) throw new Error("Passphrase is required")
          const enc = new TextEncoder()
          if (toolState.ssl.mode === "encrypt") {
            const salt = crypto.getRandomValues(new Uint8Array(16))
            const iv = crypto.getRandomValues(new Uint8Array(12))
            const baseKey = await crypto.subtle.importKey("raw", enc.encode(toolState.ssl.passphrase), "PBKDF2", false, ["deriveKey"])
            const key = await crypto.subtle.deriveKey(
              { name: "PBKDF2", salt, iterations: 250000, hash: "SHA-256" },
              baseKey,
              { name: "AES-GCM", length: 256 },
              false,
              ["encrypt"]
            )
            const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(toolState.ssl.input))
            const payload = { s: btoa(String.fromCharCode(...salt)), i: btoa(String.fromCharCode(...iv)), c: btoa(String.fromCharCode(...new Uint8Array(ct))) }
            toolState.ssl.output = btoa(JSON.stringify(payload))
          } else {
            const parsed = JSON.parse(atob(toolState.ssl.input.trim()))
            const decodeB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
            const salt = decodeB64(parsed.s)
            const iv = decodeB64(parsed.i)
            const ct = decodeB64(parsed.c)
            const baseKey = await crypto.subtle.importKey("raw", enc.encode(toolState.ssl.passphrase), "PBKDF2", false, ["deriveKey"])
            const key = await crypto.subtle.deriveKey(
              { name: "PBKDF2", salt, iterations: 250000, hash: "SHA-256" },
              baseKey,
              { name: "AES-GCM", length: 256 },
              false,
              ["decrypt"]
            )
            const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct)
            toolState.ssl.output = new TextDecoder().decode(pt)
          }
        } catch (err) {
          toolState.ssl.error = err.message || "Operation failed"
        }
        renderToolsView()
      })
      document.getElementById("tool-ssl-out")?.addEventListener("click", () => copyWithToast(toolState.ssl.output, "Output copied"))
      return
    }

    if (active === "hash") {
      const html = `
        <div class="tool-card">
          <div class="tool-grid-2">
            <select id="tool-hash-alg" class="form-select">
              <option value="SHA-256" ${toolState.hash.alg === "SHA-256" ? "selected" : ""}>SHA-256</option>
              <option value="SHA-512" ${toolState.hash.alg === "SHA-512" ? "selected" : ""}>SHA-512</option>
              <option value="SHA-384" ${toolState.hash.alg === "SHA-384" ? "selected" : ""}>SHA-384</option>
              <option value="SHA-1" ${toolState.hash.alg === "SHA-1" ? "selected" : ""}>SHA-1</option>
            </select>
            <input type="text" id="tool-hash-key" class="form-input" placeholder="Optional HMAC key..." value="${escapeHtml(toolState.hash.key)}" />
          </div>
          <textarea id="tool-hash-in" class="tool-textarea" placeholder="Enter text to hash...">${escapeHtml(toolState.hash.input)}</textarea>
          <div class="tool-output-box" id="tool-hash-out" title="Click to copy">${escapeHtml(toolState.hash.output || "Hex digest appears here...")}</div>
        </div>
      `
      safeSetTemplate(body, html)

      const runHash = async () => {
        toolState.hash.output = toolState.hash.input ? await IrisCrypto.computeHash(toolState.hash.alg, toolState.hash.input, toolState.hash.key) : ""
        const out = document.getElementById("tool-hash-out")
        if (out) out.textContent = toolState.hash.output || "Hex digest appears here..."
      }
      document.getElementById("tool-hash-alg")?.addEventListener("change", (e) => {
        toolState.hash.alg = e.target.value
        runHash()
      })
      document.getElementById("tool-hash-key")?.addEventListener("input", (e) => {
        toolState.hash.key = e.target.value
        runHash()
      })
      document.getElementById("tool-hash-in")?.addEventListener("input", (e) => {
        toolState.hash.input = e.target.value
        runHash()
      })
      document.getElementById("tool-hash-out")?.addEventListener("click", () => copyWithToast(toolState.hash.output, "Hash copied"))
      return
    }

    if (active === "ssh") {
      const html = `
        <div class="tool-card">
          <div class="tool-grid-2">
            <select id="tool-ssh-alg" class="form-select">
              <option value="ED25519" ${toolState.ssh.alg === "ED25519" ? "selected" : ""}>Ed25519</option>
              <option value="RSA" ${toolState.ssh.alg === "RSA" ? "selected" : ""}>RSA-4096</option>
            </select>
            <input type="text" id="tool-ssh-comment" class="form-input" placeholder="Comment (user@iris)" value="${escapeHtml(toolState.ssh.comment)}" />
          </div>
          <button type="button" class="btn-primary mini" id="tool-ssh-gen" ${toolState.ssh.busy ? "disabled" : ""}>${toolState.ssh.busy ? "Generating..." : "Generate SSH Keypair"}</button>
          ${toolState.ssh.pub ? `<div style="font-size:10.5px;color:var(--fg-muted)">Public Key (click to copy)</div><div class="tool-output-box" id="tool-ssh-pub" style="max-height:95px;overflow:auto">${escapeHtml(toolState.ssh.pub)}</div>` : ""}
          ${toolState.ssh.priv ? `<div style="font-size:10.5px;color:var(--fg-muted)">Private Key (click to copy)</div><div class="tool-output-box" id="tool-ssh-priv" style="max-height:95px;overflow:auto">${escapeHtml(toolState.ssh.priv)}</div>` : ""}
        </div>
      `
      safeSetTemplate(body, html)

      document.getElementById("tool-ssh-alg")?.addEventListener("change", (e) => (toolState.ssh.alg = e.target.value))
      document.getElementById("tool-ssh-comment")?.addEventListener("input", (e) => (toolState.ssh.comment = e.target.value))
      document.getElementById("tool-ssh-gen")?.addEventListener("click", async () => {
        toolState.ssh.busy = true
        renderToolsView()
        try {
          const kp = await IrisCrypto.generateSshKeypair(toolState.ssh.alg, toolState.ssh.comment || "user@iris")
          toolState.ssh.pub = kp.publicKey
          toolState.ssh.priv = kp.privateKey
          showToast("SSH keypair generated")
        } catch (err) {
          showToast(err.message || "SSH generation failed")
        } finally {
          toolState.ssh.busy = false
          renderToolsView()
        }
      })
      document.getElementById("tool-ssh-pub")?.addEventListener("click", () => copyWithToast(toolState.ssh.pub, "Public SSH key copied"))
      document.getElementById("tool-ssh-priv")?.addEventListener("click", () => copyWithToast(toolState.ssh.priv, "Private SSH key copied"))
    }
  }

  document.getElementById("tools-subnav")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tool]")
    if (!btn) return
    state.activeTool = btn.dataset.tool
    renderToolsView()
  })

  global.AkaromiTools = {
    renderHomeDashboard,
    renderToolsView,
    renderStrengthCardHtml,
  }
})(typeof window !== "undefined" ? window : globalThis)
