"use client"

import * as React from "react"
import {
  CardGroup,
  type CardGroupControlsPlacement,
  type CardGroupOrientation,
  type CardGroupProps,
  type CardGroupTitlePosition,
  type CardGroupVariant,
} from "@NamelessLiberty/hephaestus"

export type BorealisCardGroupOrientation = CardGroupOrientation
export type BorealisCardGroupVariant = CardGroupVariant
export type BorealisCardGroupTitlePosition = CardGroupTitlePosition
export type BorealisCardGroupControlsPlacement = CardGroupControlsPlacement

export interface BorealisCardGroupProps extends Omit<CardGroupProps, "opts"> {
  opts?: Record<string, any>
}

export function BorealisCardGroup({ opts, ...props }: BorealisCardGroupProps) {
  return <CardGroup opts={opts} {...props} />
}

BorealisCardGroup.Controls = CardGroup.Controls
