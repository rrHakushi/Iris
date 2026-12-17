"use client"

import { useMemo } from "react"
import {
  IconAdjustmentsHorizontal,
  IconAppWindow,
  IconBadge,
  IconBell,
  IconCalendar,
  IconCarouselHorizontal,
  IconCheckbox,
  IconChevronDown,
  IconClick,
  IconCode,
  IconForms,
  IconId,
  IconInputSearch,
  IconLayoutBottombar,
  IconLayoutColumns,
  IconLayoutGrid,
  IconLayoutList,
  IconLayoutNavbar,
  IconLayoutSidebar,
  IconLayoutSidebarRight,
  IconLibrary,
  IconLink,
  IconListDetails,
  IconListNumbers,
  IconLoader,
  IconLoader2,
  IconMenu2,
  IconMessageDots,
  IconMinus,
  IconNotes,
  IconPassword,
  IconRectangle,
  IconSelector,
  IconStack2,
  IconTextSize,
  IconToggleLeft,
  IconToggleRight,
  IconTooltip,
  IconUserCircle,
} from "@NamelessLiberty/hephaestus/icons"
import type { Session } from "@NamelessLiberty/eleuthia/context/session-context"
import type { SidebarConfig, SidebarItem } from "@/types/sidebar-config"

/**
 * Component showcase routes for Hephaestus, sorted alphabetically by label.
 */
const HEPHAESTUS_COMPONENT_ITEMS: SidebarItem[] = [
  {
    label: "Alert",
    dataKey: "hephaestus-alert",
    href: "/hephaestus/alert",
    icon: <IconBell className="size-4 shrink-0" />,
  },
  {
    label: "Alert Bus",
    dataKey: "hephaestus-alert-bus",
    href: "/hephaestus/alert-bus",
    icon: <IconStack2 className="size-4 shrink-0" />,
  },
  {
    label: "Button",
    dataKey: "hephaestus-button",
    href: "/hephaestus/button",
    icon: <IconClick className="size-4 shrink-0" />,
  },
  {
    label: "Button Group",
    dataKey: "hephaestus-button-group",
    href: "/hephaestus/button-group",
    icon: <IconLayoutColumns className="size-4 shrink-0" />,
  },
  {
    label: "Dialog",
    dataKey: "hephaestus-dialog",
    href: "/hephaestus/dialog",
    icon: <IconAppWindow className="size-4 shrink-0" />,
  },
  {
    label: "Dock",
    dataKey: "hephaestus-dock",
    href: "/hephaestus/dock",
    icon: <IconLayoutBottombar className="size-4 shrink-0" />,
  },
  {
    label: "Grid",
    dataKey: "hephaestus-grid",
    href: "/hephaestus/grid",
    icon: <IconLayoutGrid className="size-4 shrink-0" />,
  },
  {
    label: "Input",
    dataKey: "hephaestus-input",
    href: "/hephaestus/input",
    icon: <IconForms className="size-4 shrink-0" />,
  },
  {
    label: "Input Group",
    dataKey: "hephaestus-input-group",
    href: "/hephaestus/input-group",
    icon: <IconInputSearch className="size-4 shrink-0" />,
  },
  {
    label: "Input Code",
    dataKey: "hephaestus-input-code",
    href: "/hephaestus/input-code",
    icon: <IconPassword className="size-4 shrink-0" />,
  },
  {
    label: "Rich Link",
    dataKey: "hephaestus-rich-link",
    href: "/hephaestus/rich-link",
    icon: <IconLink className="size-4 shrink-0" />,
  },
  {
    label: "Scroll Container",
    dataKey: "hephaestus-scroll-container",
    href: "/hephaestus/scroll-container",
    icon: <IconLayoutList className="size-4 shrink-0" />,
  },
  {
    label: "Separator",
    dataKey: "hephaestus-separator",
    href: "/hephaestus/separator",
    icon: <IconMinus className="size-4 shrink-0" />,
  },
  {
    label: "Sheet",
    dataKey: "hephaestus-sheet",
    href: "/hephaestus/sheet",
    icon: <IconLayoutSidebarRight className="size-4 shrink-0" />,
  },
  {
    label: "Sidebar",
    dataKey: "hephaestus-sidebar",
    href: "/hephaestus/sidebar",
    icon: <IconLayoutSidebar className="size-4 shrink-0" />,
  },
  {
    label: "Slider",
    dataKey: "hephaestus-slider",
    href: "/hephaestus/slider",
    icon: <IconAdjustmentsHorizontal className="size-4 shrink-0" />,
  },
  {
    label: "Avatar",
    dataKey: "hephaestus-avatar",
    href: "/hephaestus/avatar",
    icon: <IconUserCircle className="size-4 shrink-0" />,
  },
  {
    label: "Badge",
    dataKey: "hephaestus-badge",
    href: "/hephaestus/badge",
    icon: <IconBadge className="size-4 shrink-0" />,
  },
  {
    label: "Dropdown",
    dataKey: "hephaestus-dropdown",
    href: "/hephaestus/dropdown",
    icon: <IconMenu2 className="size-4 shrink-0" />,
  },
  {
    label: "Progress",
    dataKey: "hephaestus-progress",
    href: "/hephaestus/progress",
    icon: <IconLoader className="size-4 shrink-0" />,
  },
  {
    label: "Calendar",
    dataKey: "hephaestus-calendar",
    href: "/hephaestus/calendar",
    icon: <IconCalendar className="size-4 shrink-0" />,
  },
  {
    label: "Card",
    dataKey: "hephaestus-card",
    href: "/hephaestus/card",
    icon: <IconId className="size-4 shrink-0" />,
  },
  {
    label: "Card Group",
    dataKey: "hephaestus-card-group",
    href: "/hephaestus/card-group",
    icon: <IconLayoutGrid className="size-4 shrink-0" />,
  },
  {
    label: "Carousel",
    dataKey: "hephaestus-carousel",
    href: "/hephaestus/carousel",
    icon: <IconCarouselHorizontal className="size-4 shrink-0" />,
  },
  {
    label: "Checkbox",
    dataKey: "hephaestus-checkbox",
    href: "/hephaestus/checkbox",
    icon: <IconCheckbox className="size-4 shrink-0" />,
  },
  {
    label: "Code Block",
    dataKey: "hephaestus-code-block",
    href: "/hephaestus/code-block",
    icon: <IconCode className="size-4 shrink-0" />,
  },
  {
    label: "Collapsible",
    dataKey: "hephaestus-collapsible",
    href: "/hephaestus/collapsible",
    icon: <IconChevronDown className="size-4 shrink-0" />,
  },
  {
    label: "Field",
    dataKey: "hephaestus-field",
    href: "/hephaestus/field",
    icon: <IconListDetails className="size-4 shrink-0" />,
  },
  {
    label: "Label",
    dataKey: "hephaestus-label",
    href: "/hephaestus/label",
    icon: <IconLibrary className="size-4 shrink-0" />,
  },
  {
    label: "Pagination",
    dataKey: "hephaestus-pagination",
    href: "/hephaestus/pagination",
    icon: <IconListNumbers className="size-4 shrink-0" />,
  },
  {
    label: "Popover",
    dataKey: "hephaestus-popover",
    href: "/hephaestus/popover",
    icon: <IconMessageDots className="size-4 shrink-0" />,
  },
  {
    label: "Select",
    dataKey: "hephaestus-select",
    href: "/hephaestus/select",
    icon: <IconSelector className="size-4 shrink-0" />,
  },
  {
    label: "Skeleton",
    dataKey: "hephaestus-skeleton",
    href: "/hephaestus/skeleton",
    icon: <IconRectangle className="size-4 shrink-0" />,
  },
  {
    label: "Spinner",
    dataKey: "hephaestus-spinner",
    href: "/hephaestus/spinner",
    icon: <IconLoader2 className="size-4 shrink-0" />,
  },
  {
    label: "Switch",
    dataKey: "hephaestus-switch",
    href: "/hephaestus/switch",
    icon: <IconToggleRight className="size-4 shrink-0" />,
  },
  {
    label: "Tabs",
    dataKey: "hephaestus-tabs",
    href: "/hephaestus/tabs",
    icon: <IconLayoutNavbar className="size-4 shrink-0" />,
  },
  {
    label: "Text",
    dataKey: "hephaestus-text",
    href: "/hephaestus/text",
    icon: <IconTextSize className="size-4 shrink-0" />,
  },
  {
    label: "Textarea",
    dataKey: "hephaestus-textarea",
    href: "/hephaestus/textarea",
    icon: <IconNotes className="size-4 shrink-0" />,
  },
  {
    label: "Toggle",
    dataKey: "hephaestus-toggle",
    href: "/hephaestus/toggle",
    icon: <IconToggleLeft className="size-4 shrink-0" />,
  },
  {
    label: "Tooltip",
    dataKey: "hephaestus-tooltip",
    href: "/hephaestus/tooltip",
    icon: <IconTooltip className="size-4 shrink-0" />,
  },
].sort((a, b) => a.label.localeCompare(b.label))

const MAX_PHONE_DOCK_ITEMS = 3

/**
 * Returns the Hephaestus sidebar navigation configuration with component pages sorted alphabetically.
 */
export function getHephaestusSidebarConfig(_session?: Session | null): SidebarConfig {
  return [
    {
      section: "#$Phone",
      dataKey: "hephaestus-phone",
      items: HEPHAESTUS_COMPONENT_ITEMS.slice(0, MAX_PHONE_DOCK_ITEMS).map((item, index) => ({
        ...item,
        dataKey: `${item.dataKey}-phone`,
        position: index + 1,
      })),
    },
    {
      section: "Components",
      dataKey: "hephaestus-components",
      items: HEPHAESTUS_COMPONENT_ITEMS,
    },
  ]
}

/**
 * React hook returning the memoized Hephaestus sidebar configuration.
 */
export function useHephaestusSidebarConfig(session?: Session | null): SidebarConfig {
  return useMemo(() => getHephaestusSidebarConfig(session), [session])
}

export const hephaestusSidebarConfig: SidebarConfig = getHephaestusSidebarConfig()
