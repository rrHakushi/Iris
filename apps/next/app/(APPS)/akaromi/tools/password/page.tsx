"use client"

import React from "react"
import { IconKey } from "@NamelessLiberty/hephaestus/icons"
import { AkaromiPasswordGenerator, AkaromiToolShell } from "@NamelessLiberty/akaromi"

export default function PasswordToolPage() {
  return (
    <AkaromiToolShell title="Password Generator" icon={IconKey}>
      <AkaromiPasswordGenerator />
    </AkaromiToolShell>
  )
}
