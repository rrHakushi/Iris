"use client"

import React, { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import {
  Alert,
  AlertBody,
  AlertHeader,
  Spinner,
} from "@NamelessLiberty/hephaestus"
import {
  extractApiErrorMessage,
  ReliquaryDocView,
  useReliquaryContext,
  type ReliquaryDocDetail,
  type ReliquaryPageDetail,
  type ReliquarySchema,
} from "@NamelessLiberty/reliquary"
import { elysia } from "@/lib/elysia"
import { useTranslations } from "next-intl"

export default function ReliquarySubPage() {
  const t = useTranslations("reliquary.errors")
  const params = useParams<{ docId: string; pageId: string }>()
  const docId = params?.docId
  const pageId = params?.pageId
  const { setActiveDoc } = useReliquaryContext()

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [doc, setDoc] = useState<ReliquaryDocDetail | null>(null)
  const [page, setPage] = useState<ReliquaryPageDetail | null>(null)

  useEffect(() => {
    if (!docId || !pageId) return
    let cancelled = false

    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const [docRes, pageRes] = await Promise.all([
          elysia.reliquary.docs({ docId }).get(),
          elysia.reliquary.docs({ docId }).pages({ pageId }).get(),
        ])
        if (cancelled) return

        if (docRes.error || !docRes.data?.doc) {
          setError(extractApiErrorMessage(docRes.error, "Failed to load document"))
          setDoc(null)
          setPage(null)
          setActiveDoc(null)
          return
        }
        const loadedDoc = docRes.data.doc as unknown as ReliquaryDocDetail
        setDoc(loadedDoc)
        setActiveDoc(loadedDoc)

        if (pageRes.error || !pageRes.data?.page) {
          setError(extractApiErrorMessage(pageRes.error, "Failed to load page"))
          setPage(null)
          return
        }
        setPage(pageRes.data.page as unknown as ReliquaryPageDetail)
      } catch (err) {
        if (!cancelled) {
          setError(extractApiErrorMessage(err, "Failed to load page"))
          setPage(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [docId, pageId, setActiveDoc])

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center p-12">
        <Spinner />
      </div>
    )
  }

  if (error || !doc || !page) {
    return (
      <div className="p-6">
        <Alert priority="high">
          <AlertHeader>{t("unableToLoadPage")}</AlertHeader>
          <AlertBody>{error || "Page not found."}</AlertBody>
        </Alert>
      </div>
    )
  }

  return (
    <ReliquaryDocView
      doc={doc}
      pageId={page.id}
      schema={page.schema}
      initialLock={page.lock}
      canEdit={page.canEdit}
      canManage={page.canManage}
      onSavedSchema={(updated: ReliquarySchema) => {
        setPage((prev) => (prev ? { ...prev, schema: updated } : prev))
      }}
    />
  )
}
