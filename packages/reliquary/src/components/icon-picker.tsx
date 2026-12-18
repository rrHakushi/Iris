"use client"

import React from "react"
import { IconSelector } from "@NamelessLiberty/hephaestus"

export interface ReliquaryIconPickerProps {
  value: string
  onChange: (icon: string) => void
  placeholder?: string
  className?: string
}

export function ReliquaryIconPicker({ value, onChange, placeholder, className }: ReliquaryIconPickerProps) {
  return (
    <IconSelector
      value={value}
      onValueChange={onChange}
      placeholder={placeholder}
      className={className}
    />
  )
}
