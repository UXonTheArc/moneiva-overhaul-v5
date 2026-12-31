"use client"

import { useSyncExternalStore } from "react"
import { LayoutGrid, List } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * Cards or List, for pages that show many things (Task agents, Workflows).
 * Cards by default; the choice is remembered per page on this device.
 */
export type Layout = "cards" | "list"

const EVENT = "moneiva-layout"

export function useLayout(page: string): [Layout, (l: Layout) => void] {
  const key = `moneiva-layout-${page}`
  const layout = useSyncExternalStore(
    (cb) => {
      window.addEventListener(EVENT, cb)
      window.addEventListener("storage", cb)
      return () => {
        window.removeEventListener(EVENT, cb)
        window.removeEventListener("storage", cb)
      }
    },
    () => (localStorage.getItem(key) === "list" ? "list" : "cards"),
    () => "cards" as Layout
  )
  const set = (l: Layout) => {
    localStorage.setItem(key, l)
    window.dispatchEvent(new Event(EVENT))
  }
  return [layout, set]
}

export function LayoutToggle({ value, onChange, className }: { value: Layout; onChange: (l: Layout) => void; className?: string }) {
  return (
    <div role="radiogroup" aria-label="Show as" className={cn("inline-flex h-9 items-center rounded-lg bg-muted p-[3px]", className)}>
      {(
        [
          ["cards", "Cards", LayoutGrid],
          ["list", "List", List],
        ] as const
      ).map(([v, label, Icon]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={cn(
            "inline-flex h-full items-center gap-1.5 rounded-md px-2.5 text-sm font-medium transition-colors",
            value === v ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Icon className="size-4" />
          {label}
        </button>
      ))}
    </div>
  )
}
