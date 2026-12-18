import React from "react"
import { LibraryItemDetailView } from "@NamelessLiberty/borealis/library/library-item-detail-view"

interface LibraryItemPageProps {
  params: Promise<{ libraryId: string; itemId: string }>
}

export default async function BorealisLibraryItemPage({ params }: LibraryItemPageProps) {
  const { libraryId, itemId } = await params
  return <LibraryItemDetailView libraryId={libraryId} itemId={itemId} />
}
