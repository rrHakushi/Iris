import { cache } from "react"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { elysia } from "@/lib/elysia"
import { buildBorealisDetailMetadata } from "@/lib/borealis-metadata"
import {
  MediaDetailView,
  toNormalizedMediaOverview,
} from "@NamelessLiberty/borealis"

type Props = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

const getMangaDetail = cache(async (mangaId: number) => {
  return elysia.borealis.manga({ mangaId }).get()
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const numericId = parseInt(id, 10)
  if (isNaN(numericId) || numericId <= 0) {
    return {
      title: "Borealis | Manga > Not Found",
    }
  }

  try {
    const { data } = await getMangaDetail(numericId)
    const mangaData = (data as any)?.media ?? data
    if (!mangaData) {
      return {
        title: `Borealis | Manga > #${numericId}`,
      }
    }

    const title =
      mangaData.titlePrimary ||
      mangaData.titleSecondary ||
      `Manga #${numericId}`
    return buildBorealisDetailMetadata({
      title: `Borealis | Manga > ${title}`,
      description: mangaData.description
        ? mangaData.description.slice(0, 160).replace(/<[^>]*>/g, "")
        : `${title} details on Borealis`,
      image: mangaData.coverImage,
    })
  } catch {
    return {
      title: `Borealis | Manga > #${numericId}`,
    }
  }
}

export default async function DetailPage({ params, searchParams }: Props) {
  const { id } = await params
  const { queuedFetch } = await searchParams
  const isQueued = queuedFetch === "true"

  const numericId = parseInt(id, 10)
  if (isNaN(numericId) || numericId <= 0) {
    notFound()
  }

  // Overview only. Every tab (relations, characters, staff, episodes, images,
  // stats, similar...) fetches its own data client-side and caches it.
  const res = await getMangaDetail(numericId)
  if (res.error || !res.data) {
    notFound()
  }

  const raw = (res.data as any)?.media ?? res.data

  return (
    <MediaDetailView
      media={toNormalizedMediaOverview("manga", raw)}
      isQueuedFetch={isQueued}
    />
  )
}
