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
  ReliquaryAiGuideView,
  useReliquaryContext,
  type ReliquaryDocDetail,
} from "@NamelessLiberty/reliquary"
import { elysia } from "@/lib/elysia"
import { useTranslations } from "next-intl"

export default function ReliquaryAiGuidePage() {
  const t = useTranslations("reliquary.errors")
  const params = useParams<{ docId: string }>()
  const docId = params?.docId
  const { setActiveDoc } = useReliquaryContext()

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [doc, setDoc] = useState<ReliquaryDocDetail | null>(null)

  useEffect(() => {
    if (!docId) return
    let cancelled = false

    const loadDoc = async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await elysia.reliquary.docs({ docId }).get()
        if (cancelled) return
        if (res.error || !res.data?.doc) {
          setError(extractApiErrorMessage(res.error, "Failed to load document"))
          setDoc(null)
          setActiveDoc(null)
          return
        }
        const loaded = res.data.doc as unknown as ReliquaryDocDetail
        setDoc(loaded)
        setActiveDoc(loaded)
      } catch (err) {
        if (!cancelled) {
          setError(extractApiErrorMessage(err, "Failed to load document"))
          setDoc(null)
          setActiveDoc(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadDoc()
    return () => {
      cancelled = true
    }
  }, [docId, setActiveDoc])

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center p-12">
        <Spinner />
      </div>
    )
  }

  if (error || !doc) {
    return (
      <div className="p-6">
        <Alert priority="high">
          <AlertHeader>{t("unableToLoadAiGuide")}</AlertHeader>
          <AlertBody>{error || "Document not found."}</AlertBody>
        </Alert>
      </div>
    )
  }

  return (
    <ReliquaryAiGuideView
      doc={doc}
      onDocUpdated={(nextDoc) => {
        setDoc(nextDoc)
        setActiveDoc(nextDoc)
      }}
    />
  )
}
