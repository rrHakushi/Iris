# ==========================================
# Prune Stage (Turborepo)
# ==========================================
FROM oven/bun:latest AS pruner
WORKDIR /app
COPY . .
RUN bun x turbo prune @NamelessLiberty/lynx --docker --use-gitignore=false

# ==========================================
# Builder Stage (bun install + build)
# ==========================================
FROM oven/bun:latest AS builder
WORKDIR /app

COPY --from=pruner /app/out/json/ .
RUN bun install --frozen-lockfile

COPY --from=pruner /app/out/full/ .
RUN ARCH=$(uname -m | sed 's/x86_64/amd64/;s/aarch64/arm64/') && \
    bun -e "const r = await fetch('https://github.com/Infisical/cli/releases/download/v0.45.6/cli_0.45.6_linux_' + process.argv[1] + '.tar.gz'); if (!r.ok) throw new Error('Failed to download infisical CLI: ' + r.statusText); await Bun.write('/tmp/infisical.tar.gz', r);" "$ARCH" && \
    tar -xzf /tmp/infisical.tar.gz -C /usr/local/bin infisical && \
    rm -f /tmp/infisical.tar.gz

ARG INFISICAL_SITE_URL
ENV BUN_ENV=production
ENV INFISICAL_ENV=prod

RUN --mount=type=secret,id=app_env,target=/app/.env \
    --mount=type=secret,id=infisical_token,target=/run/secrets/infisical_token \
    set -a && . /app/.env && set +a && \
    export INFISICAL_TOKEN="$(cat /run/secrets/infisical_token)" && \
    export INFISICAL_API_URL="${INFISICAL_SITE_URL%/}/api" && \
    bun x turbo run build --filter=@NamelessLiberty/lynx

# ==========================================
# Runner Stage
# ==========================================
FROM oven/bun:latest AS runner
WORKDIR /app

ARG APP_VERSION
LABEL org.opencontainers.image.title="NamelessLiberty-Lynx" \
      org.opencontainers.image.version="${APP_VERSION}"

# Install ffmpeg, python3, and latest yt-dlp binary for /video command
RUN apt-get update && \
    apt-get install -y --no-install-recommends ffmpeg python3 curl ca-certificates && \
    ARCH=$(uname -m | sed 's/x86_64/yt-dlp_linux/;s/aarch64/yt-dlp_linux_aarch64/') && \
    curl -fsSL "https://github.com/yt-dlp/yt-dlp/releases/latest/download/${ARCH}" -o /usr/local/bin/yt-dlp && \
    chmod +x /usr/local/bin/yt-dlp && \
    rm -rf /var/lib/apt/lists/*

ENV YOUTUBE_DL_DIR=/usr/local/bin
ENV YOUTUBE_DL_FILENAME=yt-dlp
ENV BUN_ENV=production
ENV APP_VERSION=${APP_VERSION}

RUN groupadd --system --gid 1001 lynx && \
    useradd --system --uid 1001 -g lynx lynx

COPY --from=builder --chown=lynx:lynx /app/node_modules ./node_modules
COPY --from=builder --chown=lynx:lynx /app/packages ./packages
COPY --from=builder --chown=lynx:lynx /app/apps/lynx ./apps/lynx
COPY --from=builder --chown=lynx:lynx /app/package.json ./package.json

WORKDIR /app/apps/lynx
USER lynx

CMD ["bun", "src/index.ts"]
