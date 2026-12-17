import React from "react"
import { BorealisPlayer } from "@NamelessLiberty/borealis/library/borealis-player"

interface WatchPageProps {
  params: Promise<{ fileId: string }>
}

export default async function BorealisWatchPage({ params }: WatchPageProps) {
  const { fileId } = await params
  return <BorealisPlayer fileId={fileId} />
}
