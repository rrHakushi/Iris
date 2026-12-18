"use client"

import React, { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { toast } from "@NamelessLiberty/hephaestus"
import { IconBook, IconCompass, IconFolder, IconLogin, IconPlus } from "@NamelessLiberty/hephaestus/icons"
import { Button } from "@NamelessLiberty/hephaestus"
import { useSession } from "@NamelessLiberty/eleuthia/context/session-context"
import { elysia } from "@/lib/elysia"
import { CreateDocDialog } from "@NamelessLiberty/reliquary"
import { DocSummaryCard } from "@NamelessLiberty/reliquary"
import { useReliquaryContext } from "@NamelessLiberty/reliquary"
import { extractApiErrorMessage, type ReliquaryDocSummary } from "@NamelessLiberty/reliquary"

export default function ReliquaryHomePage() {
  const router = useRouter()
  const t = useTranslations("reliquary")
  const { data: session, status } = useSession()
  const { setActiveDoc } = useReliquaryContext()

  const [createOpen, setCreateOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [myDocs, setMyDocs] = useState<ReliquaryDocSummary[]>([])

  useEffect(() => {
    setActiveDoc(null)
  }, [setActiveDoc])

  useEffect(() => {
    if (status !== "authenticated" || !session?.user) return
    let cancelled = false

    const loadHome = async () => {
      setLoading(true)
      try {
        const res = await elysia.reliquary.home.get()
        if (cancelled) return
        if (res.error || !res.data) {
          toast.error(extractApiErrorMessage(res.error, t("errors.saveFailed")))
          return
        }
        setMyDocs(res.data.myDocs as ReliquaryDocSummary[])
      } catch (err) {
        if (!cancelled) {
          toast.error(extractApiErrorMessage(err, t("errors.saveFailed")))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadHome()
    return () => {
      cancelled = true
    }
  }, [session?.user, status, t])

  if (status === "loading") {
    return (
      <div className="gap-6 px-4 py-6 sm:px-6 lg:px-8 flex w-full flex-1 flex-col">
        <div className="h-10 w-64 animate-pulse rounded-xl bg-accent/60" />
        <div className="gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 grid grid-cols-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-36 animate-pulse rounded-xl bg-accent/50" />
          ))}
        </div>
      </div>
    )
  }

  if (!session?.user) {
    return (
      <div className="p-6 flex min-h-full w-full items-center justify-center">
        <div className="max-w-lg gap-5 rounded-2xl p-8 flex w-full flex-col items-center border border-border/70 bg-surface text-center shadow-sm">
          <div className="size-12 rounded-xl flex items-center justify-center border border-border/70 bg-accent/60 text-foreground">
            <IconBook className="size-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t("signInTitle")}</h1>
            <p className="text-sm leading-relaxed text-grey-vibrant">{t("signInDescription")}</p>
          </div>
          <div className="gap-3 pt-1 flex flex-wrap items-center justify-center">
            <Button onClick={() => router.push("/eleuthia/auth/login")} className="gap-2">
              <IconLogin className="size-4" />
              <span>{t("signInButton")}</span>
            </Button>
            <Button variant="outline" onClick={() => router.push("/reliquary/browse")} className="gap-2">
              <IconCompass className="size-4" />
              <span>{t("browsePublic")}</span>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="gap-6 px-4 py-6 sm:px-6 lg:px-8 flex w-full flex-1 flex-col">
      <div className="gap-4 flex flex-wrap items-center justify-between">
        <div className="gap-2 text-lg font-semibold flex items-center text-foreground">
          <IconFolder className="size-5 text-grey-vibrant" />
          <h1>{t("myDocuments")}</h1>
        </div>

        <Button onClick={() => setCreateOpen(true)} className="gap-2">
          <IconPlus className="size-4" />
          <span>{t("newDocument")}</span>
        </Button>
      </div>

      {loading ? (
        <div className="gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 grid grid-cols-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-36 animate-pulse rounded-xl bg-accent/50" />
          ))}
        </div>
      ) : myDocs.length === 0 ? (
        <div className="gap-2 rounded-2xl p-12 flex w-full flex-col items-center justify-center border border-dashed border-border/70 text-center">
          <IconFolder className="size-8 text-grey-vibrant" />
          <p className="text-sm text-grey-vibrant">{t("emptyMyDocs")}</p>
        </div>
      ) : (
        <div className="gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 grid grid-cols-1">
          {myDocs.map((doc) => (
            <DocSummaryCard key={doc.id} doc={doc} showVisibilityBadge />
          ))}
        </div>
      )}

      <CreateDocDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  )
}
