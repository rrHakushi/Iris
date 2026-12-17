export interface ReliquarySlot {
  $slot: ReliquaryNode | ReliquaryNode[]
}

export type ReliquaryPropValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | ReliquarySlot
  | ReliquaryPropValue[]
  | { [key: string]: ReliquaryPropValue }

export type ReliquaryChild = ReliquaryNode | string | number

export interface ReliquaryNode {
  id?: string
  type: string
  props?: Record<string, ReliquaryPropValue>
  children?: ReliquaryChild[]
}

export interface ReliquaryMeta {
  title?: string
  description?: string
  icon?: string
}

export interface ReliquarySchema {
  version: 1
  meta?: ReliquaryMeta
  root: ReliquaryNode
}

export type NodePath = number[]
