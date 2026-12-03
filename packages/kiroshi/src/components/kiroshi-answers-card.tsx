"use client"

import React, { memo, useState } from "react"
import { IconSparkles, IconCopy, IconCheck } from "@tabler/icons-react"
import { toast } from "sonner"
import { cn } from "@workspace/ui/lib/utils"

export interface KiroshiAnswersCardProps {
  answers: string[]
  className?: string
}

export const KiroshiAnswersCard = memo(function KiroshiAnswersCard({
  answers,
  className,
}: KiroshiAnswersCardProps): React.JSX.Element | null {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)

  if (!answers || answers.length === 0) return null

  const handleCopy = (ans: string, index: number) => {
    navigator.clipboard.writeText(ans)
    setCopiedIndex(index)
    toast.success("Quick answer copied to clipboard")
    setTimeout(() => {
      setCopiedIndex(null)
    }, 2000)
  }

  return (
    <div className={cn("w-full min-w-0 space-y-3", className)}>
      {answers.map((ans, idx) => (
        <div
          key={idx}
          className="relative w-full min-w-0 space-y-2 overflow-hidden rounded-2xl border border-primary/25 bg-primary/5 p-4 text-start shadow-xs backdrop-blur-sm transition-all duration-200 hover:border-primary/40 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-primary uppercase">
              <IconSparkles className="size-4 shrink-0" />
              <span>Quick Answer</span>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(ans, idx)}
              className="rounded-lg p-1 text-muted-foreground/70 transition-colors hover:bg-primary/10 hover:text-primary"
              title="Copy answer"
              aria-label="Copy answer"
            >
              {copiedIndex === idx ? (
                <IconCheck className="size-3.5 text-emerald-500" />
              ) : (
                <IconCopy className="size-3.5" />
              )}
            </button>
          </div>
          <p className="text-sm leading-relaxed break-words text-foreground/95 sm:text-base">
            {ans}
          </p>
        </div>
      ))}
    </div>
  )
})
