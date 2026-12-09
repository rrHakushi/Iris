"use client"

import { useCallback, useState } from "react"
import type * as React from "react"

export interface UseDragReorderOptions<T> {
  items: T[]
  getKey: (item: T) => string | number
  onReorder: (nextItems: T[]) => void
  enabled?: boolean
}

export interface DragReorderItemProps {
  draggable: boolean
  onDragStart: (e: React.DragEvent<HTMLElement>) => void
  onDragOver: (e: React.DragEvent<HTMLElement>) => void
  onDrop: (e: React.DragEvent<HTMLElement>) => void
  onDragEnd: () => void
}

export function useDragReorder<T>({
  items,
  getKey,
  onReorder,
  enabled = true,
}: UseDragReorderOptions<T>) {
  const [draggedKey, setDraggedKey] = useState<string | number | null>(null)
  const [dragOverKey, setDragOverKey] = useState<string | number | null>(null)

  const resetDrag = useCallback(() => {
    setDraggedKey(null)
    setDragOverKey(null)
  }, [])

  const getDragProps = useCallback(
    (item: T): DragReorderItemProps => {
      const key = getKey(item)

      return {
        draggable: enabled,
        onDragStart: (e) => {
          if (!enabled) return
          e.dataTransfer.effectAllowed = "move"
          e.dataTransfer.setData("text/plain", String(key))
          setDraggedKey(key)
          setDragOverKey(key)
        },
        onDragOver: (e) => {
          if (!enabled || draggedKey === null) return
          e.preventDefault()
          e.dataTransfer.dropEffect = "move"
          setDragOverKey(key)

          if (draggedKey === key) return

          const fromIdx = items.findIndex((entry) => getKey(entry) === draggedKey)
          const toIdx = items.findIndex((entry) => getKey(entry) === key)
          if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return

          const next = [...items]
          const [moved] = next.splice(fromIdx, 1)
          if (moved === undefined) return
          next.splice(toIdx, 0, moved)
          onReorder(next)
        },
        onDrop: (e) => {
          if (!enabled) return
          e.preventDefault()
          resetDrag()
        },
        onDragEnd: () => {
          resetDrag()
        },
      }
    },
    [enabled, draggedKey, items, getKey, onReorder, resetDrag]
  )

  return {
    draggedKey,
    dragOverKey,
    getDragProps,
    resetDrag,
  }
}
