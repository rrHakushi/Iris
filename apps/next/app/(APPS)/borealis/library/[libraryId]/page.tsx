import React from "react"
import { LibraryView } from "@NamelessLiberty/borealis/library/library-view"

interface LibraryPageProps {
  params: Promise<{ libraryId: string }>
}

export default async function BorealisLibraryPage({ params }: LibraryPageProps) {
  const { libraryId } = await params
  return <LibraryView libraryId={libraryId} />
}
