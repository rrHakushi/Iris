"use client"

import React from "react"
import { SharedByOthersPanel, SharedByYouPanel, ShelfApprovalDialog } from "@NamelessLiberty/tesseract"

export default function TesseractPage() {
  return (
    <div className="p-4 sm:p-6 flex w-full flex-1 flex-col">
      <div className="gap-4 lg:grid-cols-2 grid flex-1 grid-cols-1">
        <SharedByYouPanel />
        <SharedByOthersPanel />
      </div>

      <ShelfApprovalDialog />
    </div>
  )
}
