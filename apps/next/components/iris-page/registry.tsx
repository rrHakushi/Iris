"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import { IconAlertCircle, IconAlertTriangle, IconBulb, IconCheck, IconCode, IconCopy, IconInfoCircle, IconNote } from "@NamelessLiberty/hephaestus/icons"
import { cn } from "@NamelessLiberty/hephaestus"
import { TABLER_ICON_MAP, ALL_TABLER_ICON_NAMES, loadTablerIconCatalog, useTablerIconCatalogLoaded, resolveTablerIcon } from "./tabler-icons-catalog"

const AlgoBuilder = dynamic(() => import("@NamelessLiberty/reliquary").then((m) => m.AlgoBuilder), { ssr: false })

// Import all UI primitives and components from @NamelessLiberty/hephaestus
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@NamelessLiberty/hephaestus"
import { Alert, AlertHeader, AlertBody } from "@NamelessLiberty/hephaestus"
import { AspectRatio } from "@NamelessLiberty/hephaestus"
import { Attachment, AttachmentGroup, AttachmentMedia, AttachmentContent, AttachmentTitle, AttachmentDescription, AttachmentActions, AttachmentAction, AttachmentTrigger } from "@NamelessLiberty/hephaestus"
import { Avatar, AvatarImage, AvatarFallback } from "@NamelessLiberty/hephaestus"
import { Badge } from "@NamelessLiberty/hephaestus"
import { Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage, BreadcrumbEllipsis } from "@NamelessLiberty/hephaestus"
import { Bubble, BubbleGroup, BubbleContent, BubbleReactions } from "@NamelessLiberty/hephaestus"
import { Button } from "@NamelessLiberty/hephaestus"
import { ButtonGroup, ButtonGroupText } from "@NamelessLiberty/hephaestus"
const Calendar = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.Calendar), { ssr: false })
import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent, CardFooter } from "@NamelessLiberty/hephaestus"
const Carousel = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.Carousel), { ssr: false })
const CarouselContent = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.CarouselContent), { ssr: false })
const CarouselItem = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.CarouselItem), { ssr: false })
const CarouselPrevious = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.CarouselPrevious), { ssr: false })
const CarouselNext = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.CarouselNext), { ssr: false })
const ChartContainer = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.ChartContainer), { ssr: false })
const ChartTooltip = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.ChartTooltip), { ssr: false })
const ChartTooltipContent = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.ChartTooltipContent), { ssr: false })
const ChartLegend = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.ChartLegend), { ssr: false })
const ChartLegendContent = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.ChartLegendContent), { ssr: false })
const ChartStyle = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.ChartStyle), { ssr: false })
import { Checkbox } from "@NamelessLiberty/hephaestus"
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@NamelessLiberty/hephaestus"
import {
  Combobox,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  ComboboxGroup,
  ComboboxLabel,
  ComboboxCollection,
  ComboboxEmpty,
  ComboboxSeparator,
  ComboboxChips,
  ComboboxChip,
  ComboboxChipList,
  ComboboxChipsInput,
  ComboboxTrigger,
  ComboboxValue,
} from "@NamelessLiberty/hephaestus"
const Command = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.Command), { ssr: false })
const CommandDialog = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.CommandDialog), { ssr: false })
const CommandInput = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.CommandInput), { ssr: false })
const CommandList = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.CommandList), { ssr: false })
const CommandEmpty = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.CommandEmpty), { ssr: false })
const CommandGroup = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.CommandGroup), { ssr: false })
const CommandItem = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.CommandItem), { ssr: false })
const CommandShortcut = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.CommandShortcut), { ssr: false })
const CommandSeparator = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.CommandSeparator), { ssr: false })
import {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuGroup,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
} from "@NamelessLiberty/hephaestus"
import { Dialog, DialogTrigger, DialogHeader, DialogFooter, DialogTitle, DialogDescription, DialogAction, DialogCancel } from "@NamelessLiberty/hephaestus"
import { Drawer, DrawerTrigger, DrawerContent, DrawerHeader, DrawerFooter, DrawerTitle, DrawerDescription, DrawerClose } from "@NamelessLiberty/hephaestus"
import { Dropdown, DropdownTrigger, DropdownItem, DropdownLabel, DropdownSeparator, DropdownGroup, DropdownShortcut } from "@NamelessLiberty/hephaestus"
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyContent, EmptyMedia } from "@NamelessLiberty/hephaestus"
import { Field, FieldGroup, FieldLabel, FieldDescription, FieldError, FieldSeparator, FieldSet, FieldLegend, FieldContent, FieldTitle } from "@NamelessLiberty/hephaestus"
import { HoverCard, HoverCardTrigger } from "@NamelessLiberty/hephaestus"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, InputGroupTextarea } from "@NamelessLiberty/hephaestus"
import { InputCode, InputCodeGroup, InputCodeSlot, InputCodeSeparator } from "@NamelessLiberty/hephaestus"
import { Input } from "@NamelessLiberty/hephaestus"
import { Item, ItemHeader, ItemTitle, ItemDescription, ItemActions, ItemContent, ItemMedia } from "@NamelessLiberty/hephaestus"
import { Kbd, KbdGroup } from "@NamelessLiberty/hephaestus"
import { Label } from "@NamelessLiberty/hephaestus"
import { Marker, MarkerIcon, MarkerContent } from "@NamelessLiberty/hephaestus"
import { Message, MessageGroup, MessageAvatar, MessageContent, MessageHeader, MessageFooter } from "@NamelessLiberty/hephaestus"
import { MessageScroller, MessageScrollerProvider, MessageScrollerViewport, MessageScrollerContent, MessageScrollerItem, MessageScrollerButton } from "@NamelessLiberty/hephaestus"
import { NativeSelect, NativeSelectOption, NativeSelectOptGroup } from "@NamelessLiberty/hephaestus"
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@NamelessLiberty/hephaestus"
import { Popover, PopoverTrigger, PopoverHeader, PopoverTitle, PopoverDescription } from "@NamelessLiberty/hephaestus"
import { Progress, ProgressTrack, ProgressIndicator, ProgressLabel, ProgressValue } from "@NamelessLiberty/hephaestus"
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@NamelessLiberty/hephaestus"
import { RadioGroup, RadioGroupItem } from "@NamelessLiberty/hephaestus"
const ResizablePanelGroup = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.ResizablePanelGroup), { ssr: false })
const ResizablePanel = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.ResizablePanel), { ssr: false })
const ResizableHandle = dynamic(() => import("@NamelessLiberty/hephaestus").then((m) => m.ResizableHandle), { ssr: false })
import { ScrollContainer } from "@NamelessLiberty/hephaestus"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem, SelectGroup, SelectLabel, SelectSeparator } from "@NamelessLiberty/hephaestus"
import { Separator } from "@NamelessLiberty/hephaestus"
import { Sheet, SheetTrigger, SheetClose, SheetContent, SheetHeader, SheetFooter, SheetTitle, SheetDescription } from "@NamelessLiberty/hephaestus"
import { Skeleton } from "@NamelessLiberty/hephaestus"
import { Slider } from "@NamelessLiberty/hephaestus"
import { Spinner } from "@NamelessLiberty/hephaestus"
import { Switch } from "@NamelessLiberty/hephaestus"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@NamelessLiberty/hephaestus"
import { Textarea } from "@NamelessLiberty/hephaestus"
import { Toggle } from "@NamelessLiberty/hephaestus"
import { ToggleGroup, ToggleGroupItem } from "@NamelessLiberty/hephaestus"
import { Tooltip, TooltipTrigger } from "@NamelessLiberty/hephaestus"

// ============================================================================
// Tabler Icons Universal Registry (Curated Fast Path + On-Demand Async Catalog)
// ============================================================================

export { TABLER_ICON_MAP, ALL_TABLER_ICON_NAMES, loadTablerIconCatalog, useTablerIconCatalogLoaded, resolveTablerIcon }

const lazyIconComponentCache = new Map<string, React.ComponentType<any>>()

function getLazyTablerIcon(name: string): React.ComponentType<any> {
  let cached = lazyIconComponentCache.get(name)
  if (!cached) {
    cached = function LazyTablerIcon(props: Record<string, any>) {
      return <DynamicIcon name={name} {...props} />
    }
    lazyIconComponentCache.set(name, cached)
  }
  return cached
}

/**
 * Universal Dynamic Tabler Icon component that resolves curated icons synchronously
 * and lazy-loads the full @tabler/icons-react catalog on demand for any other icon.
 */
export function DynamicIcon({ name, className, size = 20, stroke = 2, ...props }: { name: string; className?: string; size?: number | string; stroke?: number | string; [key: string]: any }) {
  const initialIcon = resolveTablerIcon(name)
  const catalogLoaded = useTablerIconCatalogLoaded(!initialIcon && Boolean(name))
  const IconComponent = initialIcon || (catalogLoaded ? resolveTablerIcon(name) : undefined)

  if (!IconComponent) {
    return (
      <span className={`inline-flex size-4 items-center justify-center rounded bg-accent text-[10px] text-grey-vibrant ${className || ""}`} title={catalogLoaded ? `Icon "${name}" not found` : undefined}>
        {catalogLoaded ? "?" : ""}
      </span>
    )
  }

  return React.createElement(IconComponent, {
    className,
    size,
    stroke,
    ...props,
  })
}

// ============================================================================
// Standard Vanilla HTML Elements Coverage
// ============================================================================

export const VOID_HTML_TAGS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"])

export const HTML_TAGS = new Set([
  "a",
  "abbr",
  "address",
  "area",
  "article",
  "aside",
  "audio",
  "b",
  "base",
  "bdi",
  "bdo",
  "blockquote",
  "body",
  "br",
  "button",
  "canvas",
  "caption",
  "cite",
  "code",
  "col",
  "colgroup",
  "data",
  "datalist",
  "dd",
  "del",
  "details",
  "dfn",
  "dialog",
  "div",
  "dl",
  "dt",
  "em",
  "embed",
  "fieldset",
  "figcaption",
  "figure",
  "footer",
  "form",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "head",
  "header",
  "hgroup",
  "hr",
  "html",
  "i",
  "iframe",
  "img",
  "input",
  "ins",
  "kbd",
  "label",
  "legend",
  "li",
  "link",
  "main",
  "map",
  "mark",
  "menu",
  "meta",
  "meter",
  "nav",
  "noscript",
  "object",
  "ol",
  "optgroup",
  "option",
  "output",
  "p",
  "picture",
  "pre",
  "progress",
  "q",
  "rp",
  "rt",
  "ruby",
  "s",
  "samp",
  "script",
  "section",
  "select",
  "slot",
  "small",
  "source",
  "span",
  "strong",
  "style",
  "sub",
  "summary",
  "sup",
  "svg",
  "table",
  "tbody",
  "td",
  "template",
  "textarea",
  "tfoot",
  "th",
  "thead",
  "time",
  "title",
  "tr",
  "track",
  "u",
  "ul",
  "var",
  "video",
  "wbr",
])

// ============================================================================
// Specialized Documentation Primitives
// ============================================================================

export interface CalloutProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "info" | "tip" | "warning" | "danger" | "destructive" | "note"
  title?: string
  icon?: string
}

export const Callout: React.FC<CalloutProps> = ({ variant = "info", title, icon, className, children, ...props }) => {
  const variantStyles: Record<string, string> = {
    info: "border-blue-500/30 bg-blue-500/10 text-blue-950 dark:text-blue-200",
    tip: "border-emerald-500/30 bg-emerald-500/10 text-emerald-950 dark:text-emerald-200",
    warning: "border-amber-500/30 bg-amber-500/10 text-amber-950 dark:text-amber-200",
    danger: "border-rose-500/30 bg-rose-500/10 text-rose-950 dark:text-rose-200",
    destructive: "border-destructive/40 bg-negative-vibrant/10 text-negative-vibrant",
    note: "border-border/80 bg-accent/50 text-foreground",
  }

  const defaultIcons: Record<string, React.ComponentType<any>> = {
    info: IconInfoCircle,
    tip: IconBulb,
    warning: IconAlertTriangle,
    danger: IconAlertCircle,
    destructive: IconAlertCircle,
    note: IconNote,
  }

  const IconComp: React.ComponentType<any> = (icon ? resolveTablerIcon(icon) || getLazyTablerIcon(icon) : undefined) || defaultIcons[variant] || IconInfoCircle

  return (
    <div className={`my-4 flex items-start gap-3 rounded-2xl border p-4 text-sm leading-relaxed ${variantStyles[variant] || variantStyles.info} ${className || ""}`} {...props}>
      <IconComp className="mt-0.5 size-5 shrink-0 opacity-90" />
      <div className="flex-1 space-y-1">
        {title && <div className="font-semibold tracking-tight">{title}</div>}
        <div className="text-xs opacity-90 md:text-sm">{children}</div>
      </div>
    </div>
  )
}
Callout.displayName = "Callout"

export interface CodeBlockProps extends React.HTMLAttributes<HTMLDivElement> {
  code?: string
  language?: string
  filename?: string
  children?: React.ReactNode
}

export const CodeBlock: React.FC<CodeBlockProps> = ({ code, language = "typescript", filename, className, children, ...props }) => {
  const displayedCode = code !== undefined && code !== "" ? code : (children ?? code)
  const textContent = typeof displayedCode === "string" ? displayedCode : typeof code === "string" ? code : ""
  const [copied, setCopied] = React.useState(false)
  const copyTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const handleCopy = () => {
    if (!textContent) return
    try {
      void navigator.clipboard?.writeText?.(textContent)
      setCopied(true)
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      // Ignore clipboard permission errors in restricted contexts
    }
  }

  return (
    <div className={`my-4 overflow-hidden rounded-2xl border border-border/80 bg-accent/40 shadow-xs ${className || ""}`} {...props}>
      {(filename || language) && (
        <div className="flex items-center justify-between border-b border-border/60 bg-accent/60 px-4 py-2 font-mono text-xs text-grey-vibrant">
          <div className="flex items-center gap-2">
            <IconCode className="size-3.5" />
            <span className="font-semibold text-foreground">{filename || language}</span>
          </div>
          {textContent && (
            <button type="button" onClick={handleCopy} className="flex items-center gap-1 rounded-md px-2 py-1 font-sans text-[11px] transition-colors hover:bg-background/80 hover:text-foreground">
              {copied ? (
                <>
                  <IconCheck className="size-3.5 text-emerald-500" />
                  <span className="font-medium text-emerald-500">Copied</span>
                </>
              ) : (
                <>
                  <IconCopy className="size-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          )}
        </div>
      )}
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed whitespace-pre text-foreground">
        <code>{displayedCode}</code>
      </pre>
    </div>
  )
}
CodeBlock.displayName = "CodeBlock"

export const DocTable: React.FC<React.HTMLAttributes<HTMLTableElement>> = ({ className, ...props }) => (
  <div className="relative my-4 w-full overflow-x-auto rounded-2xl border border-border/60 bg-surface/60 shadow-xs">
    <table className={cn("w-full caption-bottom border-collapse text-start text-sm", className)} {...props} />
  </div>
)
DocTable.displayName = "DocTable"

export const DocTableHeader: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = ({ className, ...props }) => <thead className={cn("border-border/60 bg-accent/40 [&_tr]:border-b", className)} {...props} />
DocTableHeader.displayName = "DocTableHeader"

export const DocTableBody: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = ({ className, ...props }) => <tbody className={cn("divide-y divide-border/40 [&_tr:last-child]:border-0", className)} {...props} />
DocTableBody.displayName = "DocTableBody"

export const DocTableRow: React.FC<React.HTMLAttributes<HTMLTableRowElement>> = ({ className, ...props }) => <tr className={cn("border-b border-border/40 transition-colors hover:bg-accent/30", className)} {...props} />
DocTableRow.displayName = "DocTableRow"

export const DocTableHead: React.FC<React.ThHTMLAttributes<HTMLTableCellElement>> = ({ className, ...props }) => (
  <th className={cn("h-10 px-4 text-start align-middle font-mono text-xs font-semibold tracking-wider text-grey-vibrant uppercase", className)} {...props} />
)
DocTableHead.displayName = "DocTableHead"

export const DocTableCell: React.FC<React.TdHTMLAttributes<HTMLTableCellElement>> = ({ className, ...props }) => <td className={cn("p-4 align-middle text-sm", className)} {...props} />
DocTableCell.displayName = "DocTableCell"

export const DocTableFooter: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = ({ className, ...props }) => <tfoot className={cn("border-t bg-accent/50 font-medium", className)} {...props} />
DocTableFooter.displayName = "DocTableFooter"

export const DocTableCaption: React.FC<React.HTMLAttributes<HTMLTableCaptionElement>> = ({ className, ...props }) => <caption className={cn("mt-4 text-center text-sm text-grey-vibrant", className)} {...props} />
DocTableCaption.displayName = "DocTableCaption"

// ============================================================================
// Master UI Component Registry
// ============================================================================

export const COMPONENT_REGISTRY: Record<string, React.ComponentType<any> | string> = {
  // Documentation Specialized Primitives
  Callout,
  CodeBlock,
  AlgoBuilder,

  // Generic Icon Resolver
  Icon: DynamicIcon,

  // Accordion
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
  "Accordion.Item": AccordionItem,
  "Accordion.Trigger": AccordionTrigger,
  "Accordion.Content": AccordionContent,

  // Alert Dialog
  AlertDialog: Dialog,
  AlertDialogTrigger: DialogTrigger,
  AlertDialogContent: DialogContent,
  AlertDialogHeader: DialogHeader,
  AlertDialogFooter: DialogFooter,
  AlertDialogTitle: DialogTitle,
  AlertDialogDescription: DialogDescription,
  AlertDialogAction: DialogAction,
  AlertDialogCancel: DialogCancel,

  // Alert
  Alert,
  AlertTitle: AlertHeader,
  AlertDescription: AlertBody,
  "Alert.Title": AlertHeader,
  "Alert.Description": AlertBody,

  // Aspect Ratio
  AspectRatio,

  // Attachment
  Attachment,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentContent,
  AttachmentTitle,
  AttachmentDescription,
  AttachmentActions,
  AttachmentAction,
  AttachmentTrigger,

  // Avatar
  Avatar,
  AvatarImage,
  AvatarFallback,
  "Avatar.Image": AvatarImage,
  "Avatar.Fallback": AvatarFallback,

  // Badge
  Badge,

  // Breadcrumb
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbEllipsis,

  // Bubble
  Bubble,
  BubbleGroup,
  BubbleContent,
  BubbleReactions,

  // Button & Button Group
  Button,
  ButtonGroup,
  ButtonGroupText,

  // Calendar
  Calendar,

  // Card
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardAction,
  CardContent,
  CardFooter,
  "Card.Header": CardHeader,
  "Card.Title": CardTitle,
  "Card.Description": CardDescription,
  "Card.Action": CardAction,
  "Card.Content": CardContent,
  "Card.Footer": CardFooter,

  // Carousel
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,

  // Chart
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  ChartStyle,

  // Checkbox
  Checkbox,

  // Collapsible
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,

  // Combobox
  Combobox,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  ComboboxGroup,
  ComboboxLabel,
  ComboboxCollection,
  ComboboxEmpty,
  ComboboxSeparator,
  ComboboxChips,
  ComboboxChip,
  ComboboxChipList,
  ComboboxChipsInput,
  ComboboxTrigger,
  ComboboxValue,

  // Command
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,

  // Context Menu
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent: ContextMenu,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuGroup,
  ContextMenuSub,
  ContextMenuSubTrigger,
  ContextMenuSubContent: ContextMenu,

  // Dialog
  Dialog,
  DialogTrigger,
  DialogContent: Dialog,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  DialogAction,
  DialogCancel,
  "Dialog.Trigger": DialogTrigger,
  "Dialog.Content": Dialog,
  "Dialog.Header": DialogHeader,
  "Dialog.Footer": DialogFooter,
  "Dialog.Title": DialogTitle,
  "Dialog.Description": DialogDescription,
  "Dialog.Close": DialogCancel,

  // Drawer
  Drawer,
  DrawerTrigger,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
  DrawerClose,

  // Dropdown Menu
  Dropdown,
  DropdownTrigger,
  DropdownItem,
  DropdownLabel,
  DropdownSeparator,
  DropdownGroup,
  DropdownShortcut,

  // Empty
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
  EmptyMedia,

  // Field
  Field,
  FieldGroup,
  FieldLabel,
  FieldDescription,
  FieldError,
  FieldSeparator,
  FieldSet,
  FieldLegend,
  FieldContent,
  FieldTitle,
  "Field.Group": FieldGroup,
  "Field.Label": FieldLabel,
  "Field.Description": FieldDescription,
  "Field.Error": FieldError,

  // Hover Card
  HoverCard,
  HoverCardTrigger,
  HoverCardContent: HoverCard,

  // Input & Input Group
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupTextarea,

  // Input OTP
  InputOTP: InputCode,
  InputOTPGroup: InputCodeGroup,
  InputOTPSlot: InputCodeSlot,
  InputOTPSeparator: InputCodeSeparator,

  // Item
  Item,
  ItemHeader,
  ItemTitle,
  ItemDescription,
  ItemActions,
  ItemAction: ItemActions,
  ItemContent,
  ItemMedia,

  // Kbd
  Kbd,
  KbdGroup,

  // Label
  Label,

  // Marker
  Marker,
  MarkerIcon,
  MarkerContent,

  // Message & Message Scroller
  Message,
  MessageGroup,
  MessageAvatar,
  MessageContent,
  MessageHeader,
  MessageFooter,
  MessageScroller,
  MessageScrollerProvider,
  MessageScrollerViewport,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerButton,

  // Native Select
  NativeSelect,
  NativeSelectOption,
  NativeSelectOptGroup,

  // Pagination
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,

  // Popover
  Popover,
  PopoverTrigger,
  PopoverContent: Popover,
  PopoverHeader,
  PopoverTitle,
  PopoverDescription,

  // Progress
  Progress,
  ProgressTrack,
  ProgressIndicator,
  ProgressLabel,
  ProgressValue,

  // Questionnaire
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,

  // Radio Group
  RadioGroup,
  RadioGroupItem,

  // Resizable
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,

  // Scroll Area
  ScrollContainer,

  // Select
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  SelectGroup,
  SelectLabel,
  SelectSeparator,
  SelectInput: Input,
  SelectList: SelectContent,
  SelectPopover: SelectContent,
  SelectEmpty: Empty,

  // Separator
  Separator,

  // Sheet
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,

  // Skeleton
  Skeleton,

  // Slider
  Slider,

  // Spinner
  Spinner,

  // Switch
  Switch,

  // Table (Documentation-first robust table primitives)
  Table: DocTable,
  TableHeader: DocTableHeader,
  TableBody: DocTableBody,
  TableFooter: DocTableFooter,
  TableHead: DocTableHead,
  TableRow: DocTableRow,
  TableCell: DocTableCell,
  TableCaption: DocTableCaption,

  // Tabs (supports both React Aria and shadcn names)
  Tabs,
  TabList: TabsList,
  TabsList,
  Tab: TabsTrigger,
  TabTrigger: TabsTrigger,
  TabsTrigger,
  TabPanel: TabsContent,
  TabsContent,
  "Tabs.List": TabsList,
  "Tabs.Trigger": TabsTrigger,
  "Tabs.Content": TabsContent,

  // Textarea
  Textarea,

  // Toggle & Toggle Group
  Toggle,
  ToggleGroup,
  ToggleGroupItem,

  // Tooltip
  Tooltip,
  TooltipTrigger,
  TooltipContent: Tooltip,
}

/**
 * Resolves a component from the registry by its string name.
 * Supports:
 * 1. Registered @NamelessLiberty/hephaestus components
 * 2. Dot-notation (e.g. "Card.Header")
 * 3. All vanilla HTML elements (e.g. "div", "span", "table", "video", "img", "iframe")
 * 4. All Tabler Icons (e.g. "IconSparkles", "Sparkles", "heart", "icon-chevron-right")
 */
export function resolveComponent(type: string): React.ComponentType<any> | string | undefined {
  if (!type) return undefined

  // 1. Direct registry lookup
  if (COMPONENT_REGISTRY[type]) {
    return COMPONENT_REGISTRY[type]
  }

  // 2. Handle dot notation (e.g. "Card.Header" -> "CardHeader")
  const normalized = type.replace(/\./g, "")
  if (COMPONENT_REGISTRY[normalized]) {
    return COMPONENT_REGISTRY[normalized]
  }

  // 3. Check vanilla HTML tag match (case-insensitive)
  const lowerType = type.toLowerCase()
  if (HTML_TAGS.has(lowerType)) {
    return lowerType
  }

  // 4. Universal Tabler Icon lookup (before custom elements so "sparkles" / "arrow-right" resolve)
  const icon = resolveTablerIcon(type)
  if (icon) {
    return icon
  }

  // 5. Check hyphenated custom web component tags (e.g. "my-widget")
  if (/^[a-z][a-z0-9]*-[a-z0-9-]+$/.test(type) && !type.startsWith("icon-")) {
    return type
  }

  // 6. Lazy Tabler Icon fallback for un-curated icon names (e.g. "IconBrandGithub", "icon-rocket")
  if (/^Icon[A-Z]/.test(type) || type.startsWith("icon-")) {
    return getLazyTablerIcon(type)
  }

  return undefined
}
