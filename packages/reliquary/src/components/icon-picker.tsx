"use client"

import React from "react"
import { IconSelector } from "@NamelessLiberty/hephaestus"

export interface ReliquaryIconPickerProps {
  value: string
  onChange: (icon: string) => void
  className?: string
}

export function ReliquaryIconPicker({ value, onChange, className }: ReliquaryIconPickerProps) {
  return (
    <IconSelector
      value={value}
      onValueChange={onChange}
      className={className}
    />
  )
}
