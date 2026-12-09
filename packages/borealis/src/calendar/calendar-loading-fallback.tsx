import React from "react"
import { Card, Separator, Skeleton } from "@NamelessLiberty/hephaestus"

export function CalendarLoadingFallback() {
  return (
    <div className="flex w-full flex-1 flex-col bg-(--background) text-(--foreground)">
      <div className="mx-auto flex w-full max-w-[84rem] flex-1 flex-col gap-5 px-4 py-4 sm:gap-6 sm:px-6 sm:py-6 lg:px-8">
        {/* Header Card Skeleton matching Browse/Discover */}
        <Card borderRadius="xl" className="gap-3 p-4 sm:p-5">
          <div className="flex items-center justify-center gap-1.5 overflow-hidden py-0.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} borderRadius="full" className="h-7 w-20 shrink-0" />
            ))}
          </div>

          <Separator />

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <Skeleton borderRadius="xl" className="h-9 w-full lg:max-w-md" />
            <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
              <div className="flex items-center gap-2">
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-7 w-28" />
              </div>
              <div className="flex items-center gap-2">
                <Skeleton className="h-8 w-44" />
                <Skeleton borderRadius="full" className="h-7 w-28" />
              </div>
            </div>
          </div>
        </Card>

        {/* Grid Skeleton */}
        <div className="flex flex-1 flex-col gap-2">
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={i} borderRadius="l" className="h-7 w-full" />
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 35 }).map((_, i) => (
              <Skeleton key={i} borderRadius="xl" className="h-28 w-full" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
