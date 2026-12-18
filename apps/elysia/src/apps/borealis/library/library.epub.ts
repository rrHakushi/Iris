import path from "node:path"
import zlib from "node:zlib"

export interface ExtractedEpubMetadata {
  title?: string
  author?: string
  publisher?: string
  description?: string
  year?: number
  totalChapters?: number
  totalPages?: number
  coverBuffer?: Buffer
  coverMimeType?: string
  coverExt?: string
}

interface ZipEntry {
  name: string
  method: number
  compSize: number
  locOff: number
}

function parseZipDirectory(buf: Buffer): Map<string, ZipEntry> {
  const entries = new Map<string, ZipEntry>()
  let eocd = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i
      break
    }
  }
  if (eocd === -1) return entries

  const cdOffset = buf.readUInt32LE(eocd + 16)
  const cdCount = buf.readUInt16LE(eocd + 10)
  let off = cdOffset

  for (let i = 0; i < cdCount && off + 46 <= buf.length; i++) {
    if (buf.readUInt32LE(off) !== 0x02014b50) break
    const method = buf.readUInt16LE(off + 10)
    const compSize = buf.readUInt32LE(off + 20)
    const fnLen = buf.readUInt16LE(off + 28)
    const exLen = buf.readUInt16LE(off + 30)
    const cmtLen = buf.readUInt16LE(off + 32)
    const locOff = buf.readUInt32LE(off + 42)
    const name = buf.toString("utf8", off + 46, off + 46 + fnLen)
    entries.set(name, { name, method, compSize, locOff })
    off += 46 + fnLen + exLen + cmtLen
  }

  return entries
}

function readZipEntry(buf: Buffer, entry: ZipEntry): Buffer {
  const lFn = buf.readUInt16LE(entry.locOff + 26)
  const lEx = buf.readUInt16LE(entry.locOff + 28)
  const start = entry.locOff + 30 + lFn + lEx
  const compressed = buf.subarray(start, start + entry.compSize)
  if (entry.method === 8) return zlib.inflateRawSync(compressed)
  return Buffer.from(compressed)
}

function decodeXmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function extractTag(xml: string, tagName: string): string | undefined {
  const re = new RegExp(`<(?:[a-zA-Z0-9_-]+:)?${tagName}[^>]*>([\\s\\S]*?)<\\/(?:[a-zA-Z0-9_-]+:)?${tagName}>`, "i")
  const m = xml.match(re)
  return m?.[1] ? decodeXmlEntities(m[1]) : undefined
}

function extAndMimeFromPath(filePath: string): { ext: string; mime: string } {
  const ext = path.posix.extname(filePath).toLowerCase()
  if (ext === ".png") return { ext: "png", mime: "image/png" }
  if (ext === ".webp") return { ext: "webp", mime: "image/webp" }
  if (ext === ".gif") return { ext: "gif", mime: "image/gif" }
  return { ext: "jpg", mime: "image/jpeg" }
}

export function extractEpubMetadata(buf: Buffer): ExtractedEpubMetadata {
  const entries = parseZipDirectory(buf)
  if (entries.size === 0) return {}

  const containerEntry = entries.get("META-INF/container.xml")
  let opfPath: string | undefined
  if (containerEntry) {
    const containerXml = readZipEntry(buf, containerEntry).toString("utf8")
    const m = containerXml.match(/full-path=["']([^"']+)["']/i)
    opfPath = m?.[1]
  }
  if (!opfPath) {
    for (const name of entries.keys()) {
      if (name.toLowerCase().endsWith(".opf")) {
        opfPath = name
        break
      }
    }
  }
  if (!opfPath) return {}

  const opfEntry = entries.get(opfPath)
  if (!opfEntry) return {}

  const opfXml = readZipEntry(buf, opfEntry).toString("utf8")
  const opfDir = path.posix.dirname(opfPath)

  const title = extractTag(opfXml, "title")
  const author = extractTag(opfXml, "creator")
  const publisher = extractTag(opfXml, "publisher")
  const description = extractTag(opfXml, "description")
  const dateStr = extractTag(opfXml, "date")
  const yearMatch = dateStr?.match(/\b(19\d{2}|20\d{2})\b/)
  const year = yearMatch ? Number(yearMatch[1]) : undefined

  // Count actual chapters from TOC (toc.ncx <navPoint> or EPUB 3 nav <li), fallback to spine <itemref>
  let totalChapters: number | undefined
  const ncxEntry = [...entries.values()].find((e) => e.name.toLowerCase().endsWith(".ncx"))
  if (ncxEntry) {
    try {
      const ncxXml = readZipEntry(buf, ncxEntry).toString("utf8")
      const navPoints = ncxXml.match(/<navPoint\b/gi)
      if (navPoints && navPoints.length > 0) totalChapters = navPoints.length
    } catch {
      /* ignored */
    }
  }
  if (!totalChapters) {
    for (const m of [...opfXml.matchAll(/<item\b([^>]+)\/?\s*>/gi)]) {
      const attrs = m[1] ?? ""
      if (/properties=["'][^"']*\bnav\b[^"']*["']/i.test(attrs)) {
        const href = attrs.match(/href=["']([^"']+)["']/i)?.[1]
        if (href) {
          const navPath = opfDir && opfDir !== "." ? path.posix.normalize(path.posix.join(opfDir, href)) : href
          const navEntry = entries.get(navPath)
          if (navEntry) {
            try {
              const navHtml = readZipEntry(buf, navEntry).toString("utf8")
              const tocSection = navHtml.match(/<nav\b[^>]*epub:type=["']toc["'][^>]*>([\s\S]*?)<\/nav>/i)?.[1] ?? navHtml
              const lis = tocSection.match(/<li\b/gi)
              if (lis && lis.length > 0) totalChapters = lis.length
            } catch {
              /* ignored */
            }
          }
          break
        }
      }
    }
  }
  if (!totalChapters) {
    const spineMatches = [...opfXml.matchAll(/<itemref\b[^>]*>/gi)]
    totalChapters = spineMatches.length > 0 ? spineMatches.length : undefined
  }
  let htmlTextBytes = 0
  for (const [name, entry] of entries) {
    if (/\.(xhtml|html|htm)$/i.test(name) && !/cover|toc|nav|copyright|titlepage/i.test(name)) {
      try {
        const text = readZipEntry(buf, entry)
          .toString("utf8")
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim()
        htmlTextBytes += text.length
      } catch {
        /* ignored */
      }
    }
  }
  const totalPages = htmlTextBytes > 0 ? Math.max(1, Math.round(htmlTextBytes / 1800)) : undefined

  const resolveRel = (baseDir: string, rel: string): string => {
    const clean = decodeURIComponent(rel).split("#")[0] ?? rel
    if (!baseDir || baseDir === ".") return clean.replace(/^\/+/, "")
    return path.posix.normalize(path.posix.join(baseDir, clean))
  }

  let coverEntry: ZipEntry | undefined

  // 1. EPUB 3: <item ... properties="cover-image" ...>
  const itemMatches = [...opfXml.matchAll(/<item\b([^>]+)\/?\s*>/gi)]
  for (const m of itemMatches) {
    const attrs = m[1] ?? ""
    if (/properties=["'][^"']*\bcover-image\b[^"']*["']/i.test(attrs)) {
      const href = attrs.match(/href=["']([^"']+)["']/i)?.[1]
      if (href) {
        coverEntry = entries.get(resolveRel(opfDir, href))
        if (coverEntry) break
      }
    }
  }

  // 2. EPUB 2: <meta name="cover" content="cover-id" />
  if (!coverEntry) {
    const metaCover =
      opfXml.match(/<meta\b[^>]*name=["']cover["'][^>]*content=["']([^"']+)["'][^>]*>/i)?.[1] ??
      opfXml.match(/<meta\b[^>]*content=["']([^"']+)["'][^>]*name=["']cover["'][^>]*>/i)?.[1]
    if (metaCover) {
      for (const m of itemMatches) {
        const attrs = m[1] ?? ""
        const id = attrs.match(/\bid=["']([^"']+)["']/i)?.[1]
        if (id === metaCover) {
          const href = attrs.match(/href=["']([^"']+)["']/i)?.[1]
          if (href) {
            coverEntry = entries.get(resolveRel(opfDir, href))
            break
          }
        }
      }
    }
  }

  // 3. Cover XHTML page (e.g. Text/cover.xhtml containing <img src="../Images/cover.jpg" />)
  if (!coverEntry) {
    for (const m of itemMatches) {
      const attrs = m[1] ?? ""
      const id = attrs.match(/\bid=["']([^"']+)["']/i)?.[1] ?? ""
      const href = attrs.match(/href=["']([^"']+)["']/i)?.[1] ?? ""
      if ((id.toLowerCase() === "cover" || href.toLowerCase().includes("cover")) && href.toLowerCase().endsWith("html")) {
        const xhtmlPath = resolveRel(opfDir, href)
        const xhtmlEntry = entries.get(xhtmlPath)
        if (xhtmlEntry) {
          const xhtml = readZipEntry(buf, xhtmlEntry).toString("utf8")
          const imgSrc =
            xhtml.match(/<img\b[^>]*src=["']([^"']+)["']/i)?.[1] ??
            xhtml.match(/<image\b[^>]*xlink:href=["']([^"']+)["']/i)?.[1]
          if (imgSrc) {
            coverEntry = entries.get(resolveRel(path.posix.dirname(xhtmlPath), imgSrc))
            if (coverEntry) break
          }
        }
      }
    }
  }

  // 4. Fallback: any image entry with "cover" in its name
  if (!coverEntry) {
    for (const [name, entry] of entries) {
      if (/cover.*\.(jpe?g|png|webp)$/i.test(name)) {
        coverEntry = entry
        break
      }
    }
  }

  let coverBuffer: Buffer | undefined
  let coverMimeType: string | undefined
  let coverExt: string | undefined
  if (coverEntry) {
    coverBuffer = readZipEntry(buf, coverEntry)
    const info = extAndMimeFromPath(coverEntry.name)
    coverExt = info.ext
    coverMimeType = info.mime
  }

  return {
    title,
    author,
    publisher,
    description,
    year,
    totalChapters,
    totalPages,
    coverBuffer,
    coverMimeType,
    coverExt,
  }
}
