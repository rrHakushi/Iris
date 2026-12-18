import React from "react"
import { Card, Grid, Skeleton } from "@NamelessLiberty/hephaestus"

export function DiscoverSkeleton() {
  return (
    <div className="gap-6 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 mx-auto flex w-full max-w-[84rem] flex-1 flex-col">
      {/* Status Card Skeleton */}
      <Card variant="primary" size="m" className="gap-3 p-4 sm:p-5">
        <div className="no-scrollbar gap-1.5 py-0.5 flex items-center justify-center overflow-x-auto">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-7 w-20 shrink-0" />
          ))}
        </div>

        <div className="gap-3 pt-3 lg:flex-row lg:items-center lg:justify-between flex flex-col border-t border-(--border)">
          <Skeleton className="h-9 max-w-md w-full" />
          <div className="gap-2 flex flex-wrap">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-7 w-24" />
            ))}
            <Skeleton className="h-7 w-28" />
            <Skeleton className="size-7" />
          </div>
        </div>
      </Card>

      {/* Media Grid Skeleton */}
      <div className="max-w-6xl mx-auto w-full">
        <Grid mode="auto-fill" minColumnWidth="10rem" gap="m">
          {Array.from({ length: 24 }).map((_, i) => (
            <Card key={i} variant="primary" size="s" className="gap-2 p-2">
              <Skeleton className="aspect-[2/3] w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-full" />
            </Card>
          ))}
        </Grid>
      </div>
    </div>
  )
}
