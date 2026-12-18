import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const APP_ROOT = path.resolve(__dirname, "..")
const REPO_ROOT = path.resolve(APP_ROOT, "../..")
const PACKAGES_DIR = path.resolve(REPO_ROOT, "packages")
const LOCALES_DIR = path.resolve(APP_ROOT, "locales")
const PACKAGE_LOCALE_DIRS = fs.existsSync(PACKAGES_DIR)
  ? fs
      .readdirSync(PACKAGES_DIR, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => path.resolve(PACKAGES_DIR, d.name, "locales"))
      .filter((p) => fs.existsSync(p))
  : []
const ALL_LOCALE_DIRS = [LOCALES_DIR, ...PACKAGE_LOCALE_DIRS]
const PACKAGE_SOURCE_DIRS = fs.existsSync(PACKAGES_DIR)
  ? fs
      .readdirSync(PACKAGES_DIR, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => path.resolve(PACKAGES_DIR, d.name, "src"))
      .filter((p) => fs.existsSync(p))
  : []
const SOURCE_DIRS = [
  path.resolve(APP_ROOT, "app"),
  path.resolve(APP_ROOT, "components"),
  path.resolve(APP_ROOT, "lib"),
  path.resolve(APP_ROOT, "hooks"),
  path.resolve(APP_ROOT, "context"),
  path.resolve(APP_ROOT, "config"),
  ...PACKAGE_SOURCE_DIRS,
]
const BASE_LOCALE = "en"

interface TranslationObject {
  [key: string]: string | TranslationObject
}

interface CodeKeyReference {
  fullKey: string
  subKey: string
  namespace: string
  file: string
  line: number
}

interface CodeDefaultValueViolation {
  fullKey: string
  subKey: string
  file: string
  line: number
  defaultValue: string
}

interface DictPlaceholderViolation {
  locale: string
  key: string
  value: string
  reason: string
}

/**
 * Flattens a nested object into dot-separated paths (e.g., "auth.login.welcomeBack").
 */
function flattenKeys(obj: TranslationObject, prefix = ""): Record<string, string> {
  const result: Record<string, string> = {}
  for (const [key, value] of Object.entries(obj)) {
    const fullPath = prefix ? `${prefix}.${key}` : key
    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      Object.assign(result, flattenKeys(value as TranslationObject, fullPath))
    } else if (typeof value === "string") {
      result[fullPath] = value
    }
  }
  return result
}

/**
 * Unflattens dot-separated paths back into a structured nested JSON object.
 */
function unflattenKeys(flat: Record<string, string>): TranslationObject {
  const result: TranslationObject = {}
  for (const [pathKey, value] of Object.entries(flat)) {
    const segments = pathKey.split(".")
    let current: any = result
    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i]!
      if (i === segments.length - 1) {
        current[segment] = value
      } else {
        current[segment] = current[segment] || {}
        current = current[segment]
      }
    }
  }
  return result
}

/**
 * Recursively scans directory for TypeScript / TSX files.
 */
function getSourceFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return []
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    const res = path.resolve(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...getSourceFiles(res))
    } else if (entry.isFile() && /\.(tsx?|jsx?)$/.test(entry.name)) {
      files.push(res)
    }
  }
  return files
}

/**
 * Parses each code file to find exact translation key calls, their namespaces,
 * and detects forbidden default values passed in code.
 */
interface DynamicKeyPrefix {
  prefix: string
  kind: "template" | "variable"
  file: string
  line: number
}

function extractKeysFromCode(sourceFiles: string[]): {
  references: CodeKeyReference[]
  defaultViolations: CodeDefaultValueViolation[]
  dynamicPrefixes: DynamicKeyPrefix[]
} {
  const references: CodeKeyReference[] = []
  const defaultViolations: CodeDefaultValueViolation[] = []
  const dynamicPrefixes: DynamicKeyPrefix[] = []

  for (const file of sourceFiles) {
    const content = fs.readFileSync(file, "utf-8")
    const lines = content.split("\n")
    const relativePath = path.relative(REPO_ROOT, file).replace(/\\/g, "/")

    // 1. Detect translation hook bindings in the file
    // e.g.: const t = useTranslations("auth.register");
    // e.g.: const t = await getTranslations("auth.login");
    // e.g.: const authT = useTranslations("auth");
    const varNamespaces: Record<string, string> = {}

    // Standard pattern: const varName = useTranslations("namespace")
    const bindingRegex = /(?:const|let|var)\s+([a-zA-Z0-9_$]+)\s*=\s*(?:await\s+)?(?:useTranslations|getTranslations)\s*\(\s*(?:["'`]([^"'`]+)["'`])?\s*\)/g
    let bMatch
    while ((bMatch = bindingRegex.exec(content)) !== null) {
      const varName = bMatch[1]!
      const ns = bMatch[2] || ""
      varNamespaces[varName] = ns
    }

    // Default fallback if "t" is used with useTranslations
    if (!Object.keys(varNamespaces).length && /useTranslations|getTranslations/.test(content)) {
      varNamespaces["t"] = ""
    }

    // 2. Scan lines for variable invocations like t("key") or varName("key")
    lines.forEach((lineText, lineIdx) => {
      const lineNum = lineIdx + 1

      for (const [varName, ns] of Object.entries(varNamespaces)) {
        // Matches varName("key") or varName('key') or varName(`key`) or varName.rich("key") etc. (skipping dynamic ${...} templates)
        const callRegex = new RegExp(`\\b${varName}(?:\\.(?:rich|raw|has|markup))?\\(\\s*["'\`]([^"'\`]+)["'\`]`, "g")
        let cMatch
        while ((cMatch = callRegex.exec(lineText)) !== null) {
          const subKey = cMatch[1]!
          if (subKey.includes("${")) {
            // Dynamic template key such as t(`sort.${key}`): everything under that prefix counts as used
            const prefix = subKey.split("${")[0]!
            dynamicPrefixes.push({ prefix: ns ? `${ns}.${prefix}` : prefix, kind: "template", file: relativePath, line: lineNum })
            continue
          }
          const fullKey = ns ? `${ns}.${subKey}` : subKey
          references.push({
            fullKey,
            subKey,
            namespace: ns,
            file: relativePath,
            line: lineNum,
          })
        }

        // Non-literal key such as t(item.labelKey) or t(key as any): treat the whole namespace as used
        const variableCallRegex = new RegExp(`\\b${varName}(?:\\.(?:rich|raw|has|markup))?\\(\\s*([A-Za-z_$][\\w$]*(?:\\??\\.[\\w$]+|\\[[^\\]]+\\])*)(?:\\s+as\\s+[^,)]+)?\\s*[,)]`, "g")
        let vMatch
        while ((vMatch = variableCallRegex.exec(lineText)) !== null) {
          dynamicPrefixes.push({ prefix: ns ? `${ns}.` : "", kind: "variable", file: relativePath, line: lineNum })
        }

        // Check for disallowed default values:
        // A) Second argument is a string literal: t("key", "Default value")
        const stringDefaultRegex = new RegExp(`\\b${varName}(?:\\.(?:rich|raw|has|markup))?\\(\\s*["'\`]([^"'\`]+)["'\`]\\s*,\\s*(["'\`])((?:\\\\.|(?!\\2)[^\\\\])*)\\2`, "g")
        let sMatch
        while ((sMatch = stringDefaultRegex.exec(lineText)) !== null) {
          const subKey = sMatch[1]!
          const defaultVal = sMatch[3] || ""
          const fullKey = ns ? `${ns}.${subKey}` : subKey
          defaultViolations.push({
            fullKey,
            subKey,
            file: relativePath,
            line: lineNum,
            defaultValue: defaultVal,
          })
        }

        // B) Options object with defaultMessage / default / fallback: t("key", { defaultMessage: "..." })
        const objDefaultRegex = new RegExp(`\\b${varName}(?:\\.(?:rich|raw|has|markup))?\\(\\s*["'\`]([^"'\`]+)["'\`]\\s*,\\s*\\{[^}]*\\b(?:defaultMessage|default|fallback)\\s*:\\s*(["'\`])((?:\\\\.|(?!\\1)[^\\\\])*)\\1`, "g")
        let oMatch
        while ((oMatch = objDefaultRegex.exec(lineText)) !== null) {
          const subKey = oMatch[1]!
          const defaultVal = oMatch[2] || ""
          const fullKey = ns ? `${ns}.${subKey}` : subKey
          defaultViolations.push({
            fullKey,
            subKey,
            file: relativePath,
            line: lineNum,
            defaultValue: defaultVal,
          })
        }
      }

      // Also support direct inline calls like useTranslations("ns")("key")
      const inlineRegex = /(?:useTranslations|getTranslations)\s*\(\s*(?:["'`]([^"'`]+)["'`])?\s*\)\s*(?:\.(?:rich|raw|has|markup))?\s*\(\s*["'`]([^"'`]+)["'`]/g
      let inlineMatch
      while ((inlineMatch = inlineRegex.exec(lineText)) !== null) {
        const ns = inlineMatch[1] || ""
        const subKey = inlineMatch[2]!
        const fullKey = ns ? `${ns}.${subKey}` : subKey
        references.push({
          fullKey,
          subKey,
          namespace: ns,
          file: relativePath,
          line: lineNum,
        })
      }
    })
  }

  return { references, defaultViolations, dynamicPrefixes }
}

interface HardcodedStringFinding {
  file: string
  line: number
  kind: "attr" | "text" | "expr"
  value: string
}

const UI_ATTR_NAMES = new Set([
  "placeholder",
  "aria-label",
  "title",
  "label",
  "description",
  "emptyTitle",
  "emptyDescription",
  "loadingText",
])

const IGNORED_UI_VALUES = new Set([
  "Kiroshi",
  "AniList",
  "MyAnimeList",
  "AniDB",
  "TheTVDB",
  "Bangumi",
  "Deezer",
  "Last.fm",
  "Spotify",
  "IMDb",
  "Apple Music",
  "YouTube Music",
  "MusicBrainz",
  "Steam",
  "Giant Bomb",
  "TVmaze",
  "Google Books",
  "Open Library",
  "Simkl",
  "Kitsu",
  "Rotten Tomatoes",
  "Faker#KR1",
  "XXXX-XXXX",
  "A1B2C3D4E5",
  "john@example.com",
  "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5...",
])

function isLikelyUiText(raw: string): boolean {
  const val = raw.trim()
  if (val.length < 2) return false
  if (!/[A-Za-z]{2,}/.test(val)) return false
  if (IGNORED_UI_VALUES.has(val) || val.startsWith("e.g. \\")) return false
  if (/^(https?:|\/|#|\.[a-z0-9-]+|rgba?\(|hsl|var\(--|linear-gradient|#[0-9a-fA-F]{3,8}$)/.test(val)) return false
  if (/^[a-z0-9_-]+$/.test(val) || /^[A-Z0-9_]+$/.test(val)) return false
  if (/^[a-z][a-zA-Z0-9]*\.[a-zA-Z0-9_.]+$/.test(val)) return false
  if (val === "Promise" || /^Promise</.test(val)) return false
  if (val.includes("className") || val.includes("flex ") || val.includes("text-(")) return false
  return true
}

/**
 * Scans .tsx UI files across apps and packages for likely hardcoded English UI strings
 * (single/multi-line JSX text, UI attributes, JSX ternary/fallback strings, and label/title/description properties).
 */
function findHardcodedStrings(sourceFiles: string[]): HardcodedStringFinding[] {
  const findings: HardcodedStringFinding[] = []
  const attrRegex = new RegExp(`\\b(${Array.from(UI_ATTR_NAMES).join("|")})=(["'])([^"'{}$]+)\\2`, "g")
  const propRegex = /\b(label|title|description|placeholder|emptyTitle|emptyDescription)\s*:\s*(["'])([^"'\n{}]+)\2/g
  const jsxTextRegex = />\s*([A-Z][A-Za-z0-9\s,&'!?./:()-]{1,}?)\s*</gs
  const jsxTernaryRegex = /\{\s*[^}\n]*\?\s*(["'])([A-Z][^"'\n{}]+)\1\s*:\s*(["'])([A-Z][^"'\n{}]+)\3\s*\}/g

  for (const file of sourceFiles) {
    if (!file.endsWith(".tsx")) continue
    const relativePath = path.relative(REPO_ROOT, file).replace(/\\/g, "/")
    if (
      relativePath.startsWith("packages/hephaestus/") ||
      relativePath.includes("/(APPS)/hephaestus/") ||
      relativePath.includes("/icons/") ||
      relativePath.includes("/algo-builder/") ||
      relativePath.startsWith("packages/iris/src/dev/") ||
      relativePath.startsWith("apps/next/config/") ||
      relativePath === "apps/next/app/global-error.tsx" ||
      relativePath === "apps/next/app/layout.tsx"
    ) {
      continue
    }

    const content = fs.readFileSync(file, "utf-8")
    // Strip static Next.js metadata exports (not rendered React UI)
    const scanContent = content.replace(/export\s+const\s+metadata\b[\s\S]*?\n\}/g, (m) => "\n".repeat(m.split("\n").length - 1))
    const getLine = (idx: number) => scanContent.slice(0, idx).split("\n").length

    // 1. UI attributes
    let m: RegExpExecArray | null
    while ((m = attrRegex.exec(scanContent)) !== null) {
      const val = m[3]!.trim()
      if (isLikelyUiText(val)) findings.push({ file: relativePath, line: getLine(m.index), kind: "attr", value: `${m[1]}="${val}"` })
    }

    // 2. Object properties like { label: "Overview" }
    while ((m = propRegex.exec(scanContent)) !== null) {
      const val = m[3]!.trim()
      if (isLikelyUiText(val) && !/^[a-z]/.test(val)) findings.push({ file: relativePath, line: getLine(m.index), kind: "expr", value: `${m[1]}: "${val}"` })
    }

    // 3. JSX ternary string literals like {cond ? "Yes" : "No"}
    while ((m = jsxTernaryRegex.exec(scanContent)) !== null) {
      const a = m[2]!.trim()
      const b = m[4]!.trim()
      if (isLikelyUiText(a)) findings.push({ file: relativePath, line: getLine(m.index), kind: "expr", value: `"${a}"` })
      if (isLikelyUiText(b)) findings.push({ file: relativePath, line: getLine(m.index), kind: "expr", value: `"${b}"` })
    }

    // 4. Single & multi-line JSX text nodes
    while ((m = jsxTextRegex.exec(scanContent)) !== null) {
      const raw = m[1]!.replace(/\s+/g, " ").trim()
      if (raw.includes("=>") || raw.includes("&&") || raw.includes("===")) continue
      if (isLikelyUiText(raw)) findings.push({ file: relativePath, line: getLine(m.index), kind: "text", value: raw })
    }
  }

  return findings
}

function loadLocaleFile(
  locale: string,
  dir: string = LOCALES_DIR,
): {
  filePath: string
  data: TranslationObject
  flat: Record<string, string>
} {
  const filePath = path.join(dir, `${locale}.json`)
  if (!fs.existsSync(filePath)) {
    throw new Error(`Locale file not found: ${filePath}`)
  }
  const content = fs.readFileSync(filePath, "utf-8")
  const data = JSON.parse(content)
  return { filePath, data, flat: flattenKeys(data) }
}

function loadMergedLocaleFlat(locale: string): Record<string, string> {
  const merged: Record<string, string> = {}
  for (const dir of ALL_LOCALE_DIRS) {
    const filePath = path.join(dir, `${locale}.json`)
    if (!fs.existsSync(filePath)) continue
    const data = JSON.parse(fs.readFileSync(filePath, "utf-8"))
    Object.assign(merged, flattenKeys(data))
  }
  return merged
}

function saveLocaleFile(filePath: string, data: TranslationObject) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + "\n", "utf-8")
}

export function runI18nManager() {
  const args = process.argv.slice(2)
  const isSync = args.includes("--sync")
  const isPrune = args.includes("--prune")
  const showHardcoded = args.includes("--hardcoded")
  const showAllHardcoded = args.includes("--all")
  const addLangIndex = args.indexOf("--add-lang")
  const addLang = addLangIndex !== -1 ? args[addLangIndex + 1] : null

  console.log("🌐 [IRIS i18n Manager] Starting translation audit...\n")

  if (!fs.existsSync(LOCALES_DIR)) {
    fs.mkdirSync(LOCALES_DIR, { recursive: true })
  }

  // Find all locale files in locales dir
  const localeFiles = fs
    .readdirSync(LOCALES_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => path.basename(f, ".json"))

  if (!localeFiles.includes(BASE_LOCALE)) {
    console.error(`❌ Base locale '${BASE_LOCALE}.json' not found in ${LOCALES_DIR}`)
    process.exit(1)
  }

  // Handle adding new languages
  if (addLang) {
    const newLangs = addLang.split(",").map((l) => l.trim().toLowerCase())
    const base = loadLocaleFile(BASE_LOCALE)

    for (const lang of newLangs) {
      const targetPath = path.join(LOCALES_DIR, `${lang}.json`)
      if (fs.existsSync(targetPath)) {
        console.log(`ℹ️ Language file already exists: ${lang}.json`)
        continue
      }
      const newFlat: Record<string, string> = {}
      for (const [k, v] of Object.entries(base.flat)) {
        newFlat[k] = `[${lang.toUpperCase()}] ${v}`
      }
      saveLocaleFile(targetPath, unflattenKeys(newFlat))
      console.log(`✅ Created new language file: ${lang}.json with ${Object.keys(newFlat).length} keys.`)
      localeFiles.push(lang)
    }
  }

  const base = loadLocaleFile(BASE_LOCALE)
  const mergedBaseFlat = loadMergedLocaleFlat(BASE_LOCALE)
  const baseKeys = Object.keys(mergedBaseFlat)
  console.log(`📖 Base dictionary (${BASE_LOCALE}.json across ${ALL_LOCALE_DIRS.length} locale dirs): ${baseKeys.length} keys loaded.`)

  // 1. Scan source code and verify all called keys exist in base dictionary
  console.log("\n🔍 Scanning source code for translation calls...")
  const sourceFiles = Array.from(new Set(SOURCE_DIRS.flatMap(getSourceFiles)))
  console.log(`📁 Scanned ${sourceFiles.length} source code files.`)

  const { references: codeReferences, defaultViolations, dynamicPrefixes } = extractKeysFromCode(sourceFiles)
  const usedKeySet = new Set<string>()

  // Keys looked up dynamically (template literals / variables) are protected from pruning
  // and template prefixes without any dictionary entry are reported as errors.
  const dynamicKeyPrefixes = [
    ...dynamicPrefixes.map((d) => d.prefix),
    // Keys resolved outside of useTranslations bindings (helpers receiving a `t` function)
    "borealis.components.media.status.",
    "borealis.components.media.list.status.",
  ]
  for (const k of baseKeys) {
    if (dynamicKeyPrefixes.some((p) => p && k.startsWith(p))) usedKeySet.add(k)
  }
  const emptyDynamicPrefixes = dynamicPrefixes.filter((d) => d.kind === "template" && d.prefix && !baseKeys.some((k) => k.startsWith(d.prefix)))
  let dynamicErrorCount = 0
  if (emptyDynamicPrefixes.length > 0) {
    dynamicErrorCount = emptyDynamicPrefixes.length
    console.log(`\n❌ ERROR: Found ${dynamicErrorCount} dynamic translation key prefix(es) with no dictionary entries:`)
    for (const d of emptyDynamicPrefixes) console.log(`   🔑 "${d.prefix}*" called at ${d.file}:${d.line}`)
  }

  // Deduplicate and group missing keys
  const missingFromBase: Record<string, CodeKeyReference[]> = {}

  for (const ref of codeReferences) {
    usedKeySet.add(ref.fullKey)
    if (!(ref.fullKey in mergedBaseFlat)) {
      if (!missingFromBase[ref.fullKey]) {
        missingFromBase[ref.fullKey] = []
      }
      missingFromBase[ref.fullKey]!.push(ref)
    }
  }

  let codeErrorCount = 0
  const missingKeyEntries = Object.entries(missingFromBase)
  if (missingKeyEntries.length > 0) {
    codeErrorCount = missingKeyEntries.length
    console.log(`\n❌ ERROR: Found ${codeErrorCount} missing translation key(s) called in code:`)
    for (const [missingKey, refs] of missingKeyEntries) {
      console.log(`\n   🔑 "${missingKey}"`)
      for (const r of refs) {
        console.log(`      ↳ called at ${r.file}:${r.line} via t("${r.subKey}")`)
      }

      if (isSync) {
        // Auto-add key to base dictionary
        base.flat[missingKey] = `[TODO] ${missingKey.split(".").pop()}`
      }
    }

    if (isSync) {
      saveLocaleFile(base.filePath, unflattenKeys(base.flat))
      console.log(`\n   ✅ Automatically stubbed missing keys in ${BASE_LOCALE}.json!`)
    } else {
      console.log(`\n   💡 Run with '--sync' to automatically add placeholders for these keys.`)
    }
  } else {
    console.log("✅ All keys called in source code exist in base dictionary!")
  }

  // 2. Check for disallowed default values in code calls
  let codeDefaultErrorCount = 0
  if (defaultViolations.length > 0) {
    codeDefaultErrorCount = defaultViolations.length
    console.log(`\n❌ ERROR: Found ${codeDefaultErrorCount} translation call(s) with disallowed default values in code:`)
    for (const v of defaultViolations) {
      console.log(`   🚫 "${v.fullKey}" at ${v.file}:${v.line} has default value: "${v.defaultValue}"`)
    }
  } else {
    console.log("✅ No default values found in source code translation calls!")
  }

  // 3. Check & Sync other languages against base dictionary
  let totalMissingInLocales = 0
  const refreshedBaseFlat = loadMergedLocaleFlat(BASE_LOCALE)
  const currentBaseKeys = Object.keys(refreshedBaseFlat)

  for (const locale of localeFiles) {
    if (locale === BASE_LOCALE) continue
    const targetFlat = loadMergedLocaleFlat(locale)
    const missingKeys = currentBaseKeys.filter((k) => !(k in targetFlat))
    const extraKeys = Object.keys(targetFlat).filter((k) => !(k in refreshedBaseFlat))

    if (missingKeys.length > 0) {
      totalMissingInLocales += missingKeys.length
      console.log(`\n⚠️  [${locale}.json] Missing ${missingKeys.length} translation keys:`)
      missingKeys.slice(0, 10).forEach((k) => console.log(`   - ${k}`))
      if (missingKeys.length > 10) console.log(`   ...and ${missingKeys.length - 10} more`)

      if (isSync) {
        const target = loadLocaleFile(locale)
        for (const k of missingKeys) {
          target.flat[k] = `[${locale.toUpperCase()}] ${refreshedBaseFlat[k]}`
        }
        saveLocaleFile(target.filePath, unflattenKeys(target.flat))
        console.log(`   ✅ Synced missing keys to ${locale}.json.`)
      }
    } else {
      console.log(`✅ [${locale}.json] 100% complete (0 missing keys).`)
    }

    if (extraKeys.length > 0) {
      console.log(`ℹ️  [${locale}.json] Has ${extraKeys.length} extra keys not in base.`)
      if (isPrune) {
        for (const dir of ALL_LOCALE_DIRS) {
          const p = path.join(dir, `${locale}.json`)
          if (!fs.existsSync(p)) continue
          const item = loadLocaleFile(locale, dir)
          let changed = false
          for (const k of extraKeys) {
            if (k in item.flat) {
              delete item.flat[k]
              changed = true
            }
          }
          if (changed) saveLocaleFile(item.filePath, unflattenKeys(item.flat))
        }
        console.log(`   ✂️ Pruned extra keys from ${locale}.json.`)
      }
    }
  }

  // 4. Check for placeholder / default values in all dictionary files
  const dictPlaceholderViolations: DictPlaceholderViolation[] = []
  const placeholderPrefixRegex = /^\[(TODO|[A-Z]{2,}|UNTRANSLATED)\]/i
  const todoPrefixRegex = /^(TODO|FIXME):/i

  for (const locale of localeFiles) {
    const locFlat = loadMergedLocaleFlat(locale)
    for (const [key, val] of Object.entries(locFlat)) {
      if (typeof val !== "string") continue
      const trimmed = val.trim()
      if (trimmed === "") {
        dictPlaceholderViolations.push({
          locale,
          key,
          value: val,
          reason: "Empty translation value",
        })
      } else if (placeholderPrefixRegex.test(trimmed)) {
        dictPlaceholderViolations.push({
          locale,
          key,
          value: val,
          reason: "Contains placeholder prefix (e.g. [TODO], [JA], [EN])",
        })
      } else if (todoPrefixRegex.test(trimmed)) {
        dictPlaceholderViolations.push({
          locale,
          key,
          value: val,
          reason: "Contains TODO/FIXME prefix",
        })
      }
    }
  }

  let dictPlaceholderErrorCount = 0
  if (dictPlaceholderViolations.length > 0) {
    dictPlaceholderErrorCount = dictPlaceholderViolations.length
    console.log(`\n❌ ERROR: Found ${dictPlaceholderErrorCount} placeholder/default value(s) in dictionary files:`)
    for (const p of dictPlaceholderViolations) {
      console.log(`   ⚠️ [${p.locale}.json] "${p.key}" => "${p.value}" (${p.reason})`)
    }
  } else {
    console.log("✅ All dictionary entries are fully translated with no placeholder/default values!")
  }

  // 5. Detect and optionally prune unused keys
  const unusedKeys = currentBaseKeys.filter((k) => !usedKeySet.has(k))
  if (unusedKeys.length > 0) {
    console.log(`\n⚠️  Found ${unusedKeys.length} unused translation keys in dictionary:`)
    unusedKeys.slice(0, 15).forEach((k) => console.log(`   - ${k}`))
    if (unusedKeys.length > 15) console.log(`   ...and ${unusedKeys.length - 15} more`)

    if (isPrune) {
      for (const locale of localeFiles) {
        for (const dir of ALL_LOCALE_DIRS) {
          const p = path.join(dir, `${locale}.json`)
          if (!fs.existsSync(p)) continue
          const item = loadLocaleFile(locale, dir)
          let changed = false
          for (const k of unusedKeys) {
            if (k in item.flat) {
              delete item.flat[k]
              changed = true
            }
          }
          if (changed) saveLocaleFile(item.filePath, unflattenKeys(item.flat))
        }
      }
      console.log(`✂️ Successfully pruned ${unusedKeys.length} unused keys from all locale files.`)
    } else {
      console.log("\n💡 Run with '--prune' to automatically remove unused keys.")
    }
  } else {
    console.log("✅ All dictionary keys are actively in use!")
  }

  // 6. Report likely hardcoded English UI strings across app & package .tsx files
  const hardcoded = findHardcodedStrings(sourceFiles)
  if (hardcoded.length > 0) {
    console.log(`\nℹ️  Found ${hardcoded.length} potential hardcoded UI string(s) across .tsx files.`)
    if (showHardcoded) {
      const limit = showAllHardcoded ? hardcoded.length : 50
      for (const h of hardcoded.slice(0, limit)) {
        console.log(`   - ${h.file}:${h.line} [${h.kind}] ${h.value}`)
      }
      if (hardcoded.length > limit) console.log(`   ...and ${hardcoded.length - limit} more (pass --all to list all)`)
    } else {
      console.log("   💡 Run with '--hardcoded' to list them.")
    }
  } else {
    console.log("✅ No obvious hardcoded UI strings found in .tsx files!")
  }

  console.log("\n✨ [IRIS i18n Manager] Finished.")

  // Exit with failure code if there are missing keys in code, code default values, or dict placeholders
  const totalErrors = codeErrorCount + dynamicErrorCount + codeDefaultErrorCount + dictPlaceholderErrorCount + totalMissingInLocales
  if (totalErrors > 0 && !isSync) {
    process.exit(1)
  }
}

// Run directly
runI18nManager()
