import { Suspense } from "react"
import type { Metadata } from "next"
import { BrowsePageClient } from "@NamelessLiberty/borealis"
import { Card, Grid, Skeleton } from "@NamelessLiberty/hephaestus"

export const metadata: Metadata = {
  title: "Borealis | Browse",
  description: "Browse and discover media across Anime, Manga, Movies, TV, Games, Books, Music, Characters, People, and Studios.",
}

function BrowseLoadingFallback() {
  return (
    <div className="flex w-full flex-1 flex-col bg-(--background)">
      <div className="mx-auto flex w-full max-w-[84rem] flex-1 flex-col gap-6 px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
        <Card variant="default" size="m" borderRadius="xl" className="gap-3 p-4 sm:p-5">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto py-0.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-7 w-20 shrink-0" borderRadius="full" />
            ))}
          </div>
          <Skeleton className="h-10 w-full" borderRadius="xl" />
        </Card>

        <div className="mx-auto w-full max-w-6xl">
          <Grid mode="auto-fill" minColumnWidth="10rem" gap="m">
            {Array.from({ length: 18 }).map((_, i) => (
              <Card key={i} variant="default" size="s" borderRadius="xl" className="gap-2 p-2">
                <Skeleton className="aspect-[2/3] w-full" borderRadius="l" />
                <Skeleton className="h-4 w-3/4" borderRadius="m" />
              </Card>
            ))}
          </Grid>
        </div>
      </div>
    </div>
  )
}

export default function BrowsePage() {
  return (
    <Suspense fallback={<BrowseLoadingFallback />}>
      <BrowsePageClient />
    </Suspense>
  )
}
