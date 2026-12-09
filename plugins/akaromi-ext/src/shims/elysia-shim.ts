import { browser } from "wxt/browser"
import { createCipher, deleteCipher, emptyTrash, fetchCiphers, restoreCipher, updateCipher } from "../lib/api"

async function wrapEden<T>(fn: () => Promise<T>): Promise<{ data: T | null; error: { value: { message: string } } | null }> {
  try {
    const data = await fn()
    return { data, error: null }
  } catch (err) {
    return { data: null, error: { value: { message: err instanceof Error ? err.message : String(err) } } }
  }
}

export const elysia = {
  eleuthia: {
    auth: {
      oauth: {
        providers: {
          get: async () => ({ data: { providers: [] }, error: null }),
        },
      },
      twofactor: {
        email: {
          send: {
            post: async (body: { mfaTicket: string }) => {
              const res = (await browser.runtime.sendMessage({
                action: "SEND_MFA_EMAIL",
                payload: body,
              })) as { success?: boolean; error?: string }
              return res?.success ? { data: res, error: null } : { data: null, error: { value: { message: res?.error || "Failed to send email" } } }
            },
          },
        },
        passkeys: {
          login: {
            post: async () => ({ data: null, error: { value: { message: "Passkey login not supported in popup" } } }),
          },
        },
      },
      qc: {
        generate: { post: async () => ({ data: null, error: { value: { message: "Quick Connect not available" } } }) },
        status: { get: async () => ({ data: null, error: null }) },
      },
    },
  },
  akaromi: {
    ciphers: Object.assign(
      ({ cipherId }: { cipherId: string }) => ({
        put: (body: any) => wrapEden(() => updateCipher(cipherId, body)),
        patch: (body: any) => wrapEden(() => updateCipher(cipherId, body)),
        delete: (opts?: { query?: { permanent?: string } }) =>
          wrapEden(() => deleteCipher(cipherId, opts?.query?.permanent === "true")),
        restore: {
          post: () => wrapEden(() => restoreCipher(cipherId)),
        },
      }),
      {
        get: () => wrapEden(() => fetchCiphers()),
        post: (body: any) => wrapEden(() => createCipher(body)),
        trash: {
          delete: () => wrapEden(() => emptyTrash()),
        },
      }
    ),
  },
}
