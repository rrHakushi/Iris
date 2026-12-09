import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "wxt"

export default defineConfig({
  srcDir: "src",
  modules: ["@wxt-dev/module-react"],
  manifest: ({ browser, manifestVersion }) => {
    const baseManifest: Record<string, unknown> = {
      name: "NamelessLiberty's Akaromi",
      version: "3.0.0",
      description: "Self hosted zero-knowledge password manager powered by IRIS & Hephaestus.",
      permissions: ["activeTab", "tabs", "storage", "clipboardWrite", "alarms"],
      host_permissions: ["<all_urls>"],
      web_accessible_resources:
        manifestVersion === 3
          ? [
            {
              resources: ["icons/*.png", "content/*.css"],
              matches: ["<all_urls>"],
            },
          ]
          : ["icons/*.png", "content/*.css"],
      icons: {
        16: "icons/icon-16.png",
        48: "icons/icon-48.png",
        128: "icons/icon-128.png",
      },
      action: {
        default_title: "Akaromi",
        default_icon: {
          16: "icons/icon-16.png",
          48: "icons/icon-48.png",
          128: "icons/icon-128.png",
        },
      },
    }

    if (browser === "firefox") {
      baseManifest.browser_specific_settings = {
        gecko: {
          id: "akaromi@namelessliberty",
          strict_min_version: "142.0",
          data_collection_permissions: {
            required: ["none"],
          },
        },
        gecko_android: {
          strict_min_version: "142.0",
        },
      }
      baseManifest.incognito = "spanning"
    }

    return baseManifest
  },
  vite: () => ({
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        "@NamelessLiberty/eleuthia/auth/login-form": resolve(__dirname, "../../packages/eleuthia/src/auth/login/login-form.tsx"),
        "@NamelessLiberty/eleuthia/auth/login-card": resolve(__dirname, "../../packages/eleuthia/src/auth/login/login-card.tsx"),
        "next/link": resolve(__dirname, "src/shims/next-link.tsx"),
        "next/navigation": resolve(__dirname, "src/shims/next-navigation.ts"),
        "next/image": resolve(__dirname, "src/shims/next-image.tsx"),
        "next/dynamic": resolve(__dirname, "src/shims/next-dynamic.tsx"),
        "next-intl": resolve(__dirname, "src/shims/next-intl.ts"),
        "@/context/session-context": resolve(__dirname, "src/shims/session-context.ts"),
        "@/context/encryption-context": resolve(__dirname, "src/shims/encryption-context.ts"),
        "@/lib/elysia": resolve(__dirname, "src/shims/elysia-shim.ts"),
        "@/lib/pass-crypto": resolve(__dirname, "src/shims/pass-crypto.ts"),
        "@/lib/encryption-vault": resolve(__dirname, "src/shims/encryption-vault.ts"),
        "@/components/reactive-backgrounds/cancer": resolve(__dirname, "../../apps/next/components/reactive-backgrounds/cancer.tsx"),
        "@/components/navigation/iris-sidebar-user-card": resolve(__dirname, "../../apps/next/components/navigation/iris-sidebar-user-card.tsx"),
        "@/components/navigation/iris-sidebar": resolve(__dirname, "src/shims/noop.ts"),
        "@/components/navigation/sidebar-provider": resolve(__dirname, "src/shims/noop.ts"),
        "@/lib/navigation": resolve(__dirname, "src/shims/noop.ts"),
        "@akaromi-tools": resolve(__dirname, "../../apps/next/app/(APPS)/akaromi/tools"),
        "@workspace/ui/lib/utils": resolve(__dirname, "src/shims/cn.ts"),
        cn: resolve(__dirname, "src/shims/cn.ts"),
        sonner: resolve(__dirname, "src/shims/sonner.ts"),
      },
    },
  }),
})
