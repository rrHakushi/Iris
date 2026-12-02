# NamelessLiberty
    - 

# Borealis [Media tracker]
    - Stremio plugin for borealis
    - Link manga list entries to books since its kinda the same
    - 

# Akaromi [Password manager]
    - 
    
# Kiroshi [Web search]
    - 

# Eleuthia [Account management]
    - Web extension for managing and using bookmarks
    - 

# Lynx [Discord bot]
    - Copy from Runa and update
    - Borealis integration

# Apertune [Music player]
    - 

# Reliquary [Docs, guides etc]  !! Priority
    - 

# Spica [Chatting]
    - 

# Astra [Email client]
    - 

# Amadeus [Cloud storage and stuff]
    -

# Tesseract [Local network file sharing]
    - 

# Vex [Link shortener]
    -

# Nyxis [Financial tracking]
    - scan receipts and extract place, items and its prices, date, total, tax
    - banknote counter (eur, usd, cad, jpy, rmb, czk) [use their images and values]

# Elysia 
    --- Elysia 2 docs https://next.elysiajs.com/at-glance/

    - RE existing elysia openapi plugin and create custom version of it

# Next
    - : Warning: Dynamic filesystem access causes tracing of the whole project
#21 42.10 @******/next:build:   22 |   ]
#21 42.10 @******/next:build:   23 |   for (const candidate of candidates) {
#21 42.10 @******/next:build: > 24 |     if (fs.existsSync(candidate)) {
#21 42.10 @******/next:build:      |         ^^^^^^^^^^^^^^^^^^^^^^^^
#21 42.10 @******/next:build:   25 |       return candidate
#21 42.10 @******/next:build:   26 |     }
#21 42.10 @******/next:build:   27 |   }
#21 42.10 @******/next:build: 
#21 42.10 @******/next:build: Static analysis determined that this filesystem access causes the whole project to be traced and included in the output.
#21 42.10 @******/next:build: This is usually unintentional and leads to all source files (including the public folder) to be deployed as part of the server code.
#21 42.10 @******/next:build: This can slow down deployments or lead to failures when size limits are exceeded.
#21 42.10 @******/next:build: To resolve this, you can
#21 42.10 @******/next:build: - make sure the path is statically scoped to some subfolder, for example path.join(process.cwd(), 'data', bar), or
#21 42.10 @******/next:build: - only use them in development, or
#21 42.10 @******/next:build: - opt out by adding an ignore comment to the highlighted call: fs.existsSync(/*turbopackIgnore: true*/ ...), or
#21 42.10 @******/next:build: - remove them.
#21 42.10 @******/next:build: 
#21 42.10 @******/next:build: Import trace:
#21 42.10 @******/next:build:   Server Component:
#21 42.10 @******/next:build:     ./apps/next/lib/docs-loader.ts
#21 42.10 @******/next:build:     ./apps/next/app/docs/[...slug]/page.tsx
#21 42.10 @******/next:build: 
#21 42.10 @******/next:build: 
#21 42.10 @******/next:build: ./apps/next/lib/docs-loader.ts:44:19
#21 42.10 @******/next:build: Warning: Dynamic filesystem access causes tracing of the whole project
#21 42.10 @******/next:build:   42 |   if (slugParts.length === 0) return null
#21 42.10 @******/next:build:   43 |
#21 42.10 @******/next:build: > 44 |   const docsDir = path.resolve(resolveIrisDocsDir())
#21 42.10 @******/next:build:      |                   ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
#21 42.10 @******/next:build:   45 |   const joined = `${slugParts.join("/")}.json`
#21 42.10 @******/next:build:   46 |   const resolved = path.resolve(docsDir, joined)
#21 42.10 @******/next:build:   47 |
#21 42.10 @******/next:build: 

# Tauri
    - automatic updates
    - OS notifications


### Plugins

# JellyEleuthia
    - OIDC plugin for jellyfin
    - https://github.com/jellyfin/jellyfin-plugin-template

# JellyBorealis 
    - Add support for other list (idk we'll see)


# BorealisReader
    - cross-platform epub reader
    - folders
    - sync reading progress with borealis
        - when a book is opened, prompt with a search to link it to a borealis entry (if not already)
        - select on which chapters/page to actually increment progress
        - when finished reading show a popup to either increment volume or set status to finished
        - if a folder is linked to entry instead then all books in that folder will be linked to the same entry 

# Akaromi For Firefox
    - 

