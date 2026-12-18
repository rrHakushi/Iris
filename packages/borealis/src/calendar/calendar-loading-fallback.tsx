import React from "react"
import { Card, Separator, Skeleton } from "@NamelessLiberty/hephaestus"

export function CalendarLoadingFallback() {
  return (
    <div className="flex w-full flex-1 flex-col bg-(--background) text-(--foreground)">
      <div className="gap-5 px-4 py-4 sm:gap-6 sm:px-6 sm:py-6 lg:px-8 mx-auto flex w-full max-w-[84rem] flex-1 flex-col">
        {/* Header Card Skeleton matching Browse/Discover */}
        <Card className="gap-3 p-4 sm:p-5">
          <div className="gap-1.5 py-0.5 flex items-center justify-center overflow-hidden">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-7 w-20 shrink-0" />
            ))}
          </div>

          <Separator />

          <div className="gap-3 lg:flex-row lg:items-center lg:justify-between flex flex-col">
            <Skeleton className="h-9 lg:max-w-md w-full" />
            <div className="gap-2 lg:justify-end flex flex-wrap items-center justify-between">
              <div className="gap-2 flex items-center">
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-7 w-28" />
              </div>
              <div className="gap-2 flex items-center">
                <Skeleton className="h-8 w-44" />
                <Skeleton className="h-7 w-28" />
              </div>
            </div>
          </div>
        </Card>

        {/* Grid Skeleton */}
        <div className="gap-2 flex flex-1 flex-col">
          <div className="gap-2 grid grid-cols-7">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={i} className="h-7 w-full" />
            ))}
          </div>
          <div className="gap-2 grid grid-cols-7">
            {Array.from({ length: 35 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
