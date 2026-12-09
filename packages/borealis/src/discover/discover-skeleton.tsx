import React from "react"
import { Card, Grid, Skeleton } from "@NamelessLiberty/hephaestus"

export function DiscoverSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-[84rem] flex-1 flex-col gap-6 px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
      {/* Status Card Skeleton */}
      <Card variant="default" size="m" borderRadius="xl" className="gap-3 p-4 sm:p-5">
        <div className="no-scrollbar flex items-center justify-center gap-1.5 overflow-x-auto py-0.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-7 w-20 shrink-0" borderRadius="full" />
          ))}
        </div>

        <div className="flex flex-col gap-3 border-t border-(--border) pt-3 lg:flex-row lg:items-center lg:justify-between">
          <Skeleton className="h-9 w-full max-w-md" borderRadius="xl" />
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-7 w-24" borderRadius="xl" />
            ))}
            <Skeleton className="h-7 w-28" borderRadius="xl" />
            <Skeleton className="size-7" borderRadius="xl" />
          </div>
        </div>
      </Card>

      {/* Media Grid Skeleton */}
      <div className="mx-auto w-full max-w-6xl">
        <Grid mode="auto-fill" minColumnWidth="10rem" gap="m">
          {Array.from({ length: 24 }).map((_, i) => (
            <Card key={i} variant="default" size="s" borderRadius="xl" className="gap-2 p-2">
              <Skeleton className="aspect-[2/3] w-full" borderRadius="l" />
              <Skeleton className="h-4 w-3/4" borderRadius="m" />
              <Skeleton className="h-3 w-full" borderRadius="m" />
            </Card>
          ))}
        </Grid>
      </div>
    </div>
  )
}
