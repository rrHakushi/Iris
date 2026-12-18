"use client"

import React from "react"
import { useTranslations } from "next-intl"
import { Badge, Button, cn, Dropdown, DropdownContent, DropdownGroup, DropdownItem, DropdownLabel, DropdownSeparator, DropdownTrigger } from "@NamelessLiberty/hephaestus"
import { IconChevronDown, IconPlus, IconPencil, IconTrash } from "@NamelessLiberty/hephaestus/icons"
import type { SidebarItem, SidebarItemChild, DockPositions } from "@/types/sidebar-config"
import type { CustomDockGroup } from "@NamelessLiberty/shared"
import { renderDockGroupIcon } from "@/config/dock-group-icons"

export interface DockShortcutsGridProps {
  groupedItems: Record<string, SidebarItem[]>
  tempPositions: DockPositions
  focusedSlot: string | null
  onSelectItem: (itemKey: string) => void
  customGroups?: CustomDockGroup[]
  onCreateGroup?: () => void
  onEditGroup?: (group: CustomDockGroup) => void
  onDeleteGroup?: (groupId: string) => void
}

/**
 * Grid rendering categorized navigation shortcuts available to be assigned to mobile dock slots.
 */
export function DockShortcutsGrid({ groupedItems, tempPositions, focusedSlot, onSelectItem, customGroups = [], onCreateGroup, onEditGroup, onDeleteGroup }: DockShortcutsGridProps): React.JSX.Element {
  const t = useTranslations("navigation.dockSettings")

  return (
    <div className="gap-5 flex flex-col">
      {/* Custom Groups Section */}
      <div className="gap-2.5 flex flex-col">
        <div className="px-1 flex items-center justify-between">
          <span className="font-bold tracking-wider text-[11px] text-(--color-grey-vibrant) uppercase">{t("customGroups")}</span>
          {onCreateGroup && (
            <Button type="button" variant="outline" size="xs" onClick={onCreateGroup} className="gap-1 text-[11px] text-primary-vibrant hover:bg-primary-vibrant/10 hover:text-primary-vibrant">
              <IconPlus data-icon="inline-start" className="size-3" />
              <span>{t("createGroup")}</span>
            </Button>
          )}
        </div>

        {customGroups.length === 0 ? (
          onCreateGroup ? (
            <button
              type="button"
              onClick={onCreateGroup}
              className="min-h-12 gap-2 rounded-2xl p-3 text-xs font-medium hover:border-primary/50 flex w-full cursor-pointer items-center justify-center border border-dashed border-border/80 bg-(--surface)/40 text-(--color-grey-vibrant) transition-colors select-none hover:bg-primary-vibrant/5 hover:text-primary-vibrant"
            >
              <IconPlus className="size-4" />
              <span>{t("createFirstGroupPrompt")}</span>
            </button>
          ) : null
        ) : (
          <div className="gap-2 sm:grid-cols-2 grid grid-cols-1">
            {customGroups.map((group) => {
              const itemKey = `group:${group.id}`
              const assignedPos = Object.keys(tempPositions).find((key) => tempPositions[key] === itemKey)
              const isAssigned = !!assignedPos

              return (
                <div
                  key={group.id}
                  className={cn(
                    "group min-h-12 gap-2 rounded-2xl p-2 text-xs font-medium flex w-full items-center justify-between border transition-all select-none",
                    isAssigned ? "border-primary/40 shadow-2xs bg-primary-vibrant/5 text-primary-vibrant" : "border-border/70 bg-(--surface)/60 text-foreground hover:border-border hover:bg-(--accent)/40"
                  )}
                >
                  <button
                    type="button"
                    disabled={!focusedSlot}
                    onClick={() => onSelectItem(itemKey)}
                    className="min-w-0 gap-2.5 flex flex-1 cursor-pointer items-center text-start outline-none disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="size-7 rounded-xl [&>svg]:size-4 flex shrink-0 items-center justify-center border border-border/50 bg-(--accent)/40 text-primary-vibrant">{renderDockGroupIcon(group.icon, "size-4")}</span>
                    <div className="min-w-0 flex flex-1 flex-col">
                      <span className="font-semibold truncate text-foreground">{group.label}</span>
                      <span className="truncate text-[10px] text-(--color-grey-vibrant)">{t("itemsCount", { count: group.itemKeys.length })}</span>
                    </div>
                  </button>

                  <div className="gap-1 flex shrink-0 items-center">
                    {isAssigned && (
                      <Badge variant="secondary" className="h-4.5 border-primary/20 px-1.5 font-bold shrink-0 bg-primary-vibrant/10 text-[10px] text-primary-vibrant">
                        {t("posLabel")} {assignedPos}
                      </Badge>
                    )}

                    {onEditGroup && (
                      <Button variant="ghost" iconOnly onClick={() => onEditGroup(group)} className="size-6 text-(--color-grey-vibrant) hover:text-foreground" aria-label={t("editGroup")}>
                        <IconPencil className="size-3" />
                      </Button>
                    )}

                    {onDeleteGroup && (
                      <Button variant="ghost" iconOnly onClick={() => onDeleteGroup(group.id)} className="size-6 text-(--color-grey-vibrant) hover:text-negative-vibrant" aria-label={t("deleteGroup")}>
                        <IconTrash className="size-3" />
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* App Navigation Sections */}
      {Object.entries(groupedItems).map(([secName, items]) => {
        if (!items || items.length === 0) return null

        return (
          <div key={secName} className="gap-2.5 flex flex-col">
            <div className="px-1 font-bold tracking-wider text-[11px] text-(--color-grey-vibrant) uppercase">{secName}</div>

            <div className="gap-2 sm:grid-cols-2 grid grid-cols-1">
              {items.map((item) => {
                const itemKey = item.href || item.dataKey || (item.component ? `label:${item.label}` : undefined)
                const hasChildren = item.children && item.children.length > 0
                const visibleChildren: SidebarItemChild[] = (item.children || []).filter(Boolean)

                if (!itemKey && visibleChildren.length === 0) return null

                // Item with dropdown children (e.g. Browse, Library)
                if (hasChildren && visibleChildren.length > 0) {
                  const parentAssignedPos = itemKey ? Object.keys(tempPositions).find((key) => tempPositions[key] === itemKey) : undefined

                  const assignedChildren = visibleChildren
                    .map((child: SidebarItemChild) => {
                      const childKey = child.href || (child as any).dataKey || (child.component ? `label:${child.label}` : undefined)
                      const pos = childKey ? Object.keys(tempPositions).find((key) => tempPositions[key] === childKey) : undefined
                      return pos ? { label: child.label, pos } : null
                    })
                    .filter((c): c is { label: string; pos: string } => c !== null)

                  const isAnyAssigned = !!parentAssignedPos || assignedChildren.length > 0

                  let badgeText = ""
                  if (parentAssignedPos && assignedChildren.length > 0) {
                    badgeText = `${t("posLabel")} ${parentAssignedPos}, ${assignedChildren.map((c) => c.pos).join(", ")}`
                  } else if (parentAssignedPos) {
                    badgeText = `${t("posLabel")} ${parentAssignedPos}`
                  } else if (assignedChildren.length > 0) {
                    badgeText = `${t("posLabel")} ${assignedChildren.map((c) => c.pos).join(", ")}`
                  }

                  return (
                    <Dropdown key={itemKey || `group:${item.label}`}>
                      <DropdownTrigger
                        variant="outline"
                        disabled={!focusedSlot}
                        className={cn(
                          "group min-h-12 gap-2.5 rounded-2xl p-2.5 text-xs font-medium flex h-auto w-full items-center justify-between border text-start transition-all select-none",
                          isAnyAssigned ? "border-primary/40 font-semibold shadow-2xs bg-primary-vibrant/5 text-primary-vibrant" : "border-border/70 bg-(--surface)/60 text-foreground hover:border-border hover:bg-(--accent)/50"
                        )}
                      >
                        <span className="min-w-0 gap-2.5 flex flex-1 items-center">
                          <span className="size-7 rounded-xl [&>svg]:size-4 flex shrink-0 items-center justify-center border border-border/50 bg-(--accent)/40 text-(--color-grey-vibrant) group-hover:text-foreground">{item.icon}</span>
                          <span className="font-semibold truncate text-foreground">{item.label}</span>
                        </span>

                        <span className="ms-1 gap-1.5 flex shrink-0 items-center">
                          {badgeText && (
                            <Badge variant="secondary" className="h-4.5 border-primary/20 px-1.5 font-bold bg-primary-vibrant/10 text-[10px] text-primary-vibrant">
                              {badgeText}
                            </Badge>
                          )}
                          <IconChevronDown className="size-3.5 opacity-60 transition-transform group-data-[state=open]:rotate-180" />
                        </span>
                      </DropdownTrigger>

                      <DropdownContent align="start" className="w-56">
                        <DropdownLabel>{t("addToPosition", { pos: focusedSlot || "1" })}</DropdownLabel>
                        <DropdownSeparator />

                        <DropdownGroup>
                          {itemKey && (
                            <DropdownItem onSelect={() => onSelectItem(itemKey)} className="text-xs font-medium justify-between">
                              <span className="font-semibold text-foreground">
                                {item.label} ({t("main")})
                              </span>
                              {parentAssignedPos && (
                                <Badge variant="secondary" className="h-4 border-primary/20 px-1.5 font-bold bg-primary-vibrant/10 text-[9px] text-primary-vibrant">
                                  {t("posLabel")} {parentAssignedPos}
                                </Badge>
                              )}
                            </DropdownItem>
                          )}

                          {itemKey && visibleChildren.length > 0 && <DropdownSeparator />}

                          {visibleChildren.map((child: SidebarItemChild) => {
                            const childKey = child.href || (child as any).dataKey || (child.component ? `label:${child.label}` : undefined)
                            if (!childKey) return null

                            const childAssignedPos = Object.keys(tempPositions).find((key) => tempPositions[key] === childKey)

                            return (
                              <DropdownItem key={childKey} onSelect={() => onSelectItem(childKey)} className="text-xs font-medium justify-between">
                                <span className="min-w-0 gap-2 flex items-center">
                                  <span className="size-5 [&>svg]:size-3 flex shrink-0 items-center justify-center rounded-lg border border-border/40 bg-(--accent)/40 text-(--color-grey-vibrant)">{child.icon}</span>
                                  <span className="truncate">{child.label}</span>
                                </span>
                                {childAssignedPos && (
                                  <Badge variant="secondary" className="h-4 border-primary/20 px-1.5 font-bold bg-primary-vibrant/10 text-[9px] text-primary-vibrant">
                                    {t("posLabel")} {childAssignedPos}
                                  </Badge>
                                )}
                              </DropdownItem>
                            )
                          })}
                        </DropdownGroup>
                      </DropdownContent>
                    </Dropdown>
                  )
                }

                // Single item without children
                if (itemKey) {
                  const assignedPos = Object.keys(tempPositions).find((key) => tempPositions[key] === itemKey)
                  const isAssigned = !!assignedPos

                  return (
                    <Button
                      key={itemKey}
                      variant="outline"
                      disabled={!focusedSlot}
                      onClick={() => onSelectItem(itemKey)}
                      className={cn(
                        "group min-h-12 gap-2.5 rounded-2xl p-2.5 text-xs font-medium flex h-auto w-full items-center justify-between border text-start transition-all select-none",
                        isAssigned ? "border-primary/40 font-semibold shadow-2xs bg-primary-vibrant/5 text-primary-vibrant" : "border-border/70 bg-(--surface)/60 text-foreground hover:border-border hover:bg-(--accent)/50"
                      )}
                    >
                      <span className="min-w-0 gap-2.5 flex flex-1 items-center">
                        <span className="size-7 rounded-xl [&>svg]:size-4 flex shrink-0 items-center justify-center border border-border/50 bg-(--accent)/40 text-(--color-grey-vibrant) group-hover:text-foreground">{item.icon}</span>
                        <span className="font-semibold truncate text-foreground">{item.label}</span>
                      </span>

                      {isAssigned && (
                        <Badge variant="secondary" className="h-4.5 border-primary/20 px-1.5 font-bold shrink-0 bg-primary-vibrant/10 text-[10px] text-primary-vibrant">
                          {t("posLabel")} {assignedPos}
                        </Badge>
                      )}
                    </Button>
                  )
                }

                return null
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}
