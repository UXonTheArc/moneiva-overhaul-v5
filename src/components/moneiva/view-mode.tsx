"use client"

import { useSyncExternalStore, type ReactNode } from "react"
import { BookOpenText } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * "Explain this page": on ("simple"), each page leads with a plain-language summary and hides the weeds.
 * Off ("deep", the default): everything. The choice is remembered on this device.
 */
export type ViewMode = "simple" | "deep"

const KEY = "moneiva-view"
const listeners = new Set<() => void>()

function read(): ViewMode {
  try {
    return localStorage.getItem(KEY) === "simple" ? "simple" : "deep"
  } catch {
    return "deep"
  }
}

function subscribe(fn: () => void) {
  listeners.add(fn)
  const onStorage = (e: StorageEvent) => e.key === KEY && fn()
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(fn)
    window.removeEventListener("storage", onStorage)
  }
}

export function useViewMode(): ViewMode {
  return useSyncExternalStore(subscribe, read, () => "deep")
}

/** Open or close the explanation. It slides down under the top bar; the page itself never re-renders or restyles. */
export function setViewMode(next: ViewMode) {
  try {
    localStorage.setItem(KEY, next)
  } catch {}
  listeners.forEach((fn) => fn())
  if (next === "simple") window.scrollTo({ top: 0, behavior: "smooth" })
}

/** The real page always shows, also under an explanation, so people see what is being explained. */
export function Deep({ children }: { children: ReactNode }) {
  return <>{children}</>
}

/** Only while Explain this page is on. */
export function Simple({ children }: { children: ReactNode }) {
  return useViewMode() === "simple" ? <>{children}</> : null
}

/**
 * One button in the top bar of every page: "Explain this page".
 * On, a gray explanation sheet slides down from under the top bar and pushes the page down. Off (the default), nothing.
 * The icon is a book, not a sparkle, so it isn't mistaken for an AI feature.
 */
export function ViewModeToggle({ className }: { className?: string }) {
  const on = useViewMode() === "simple"
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-controls="explain-sheet"
      onClick={() => setViewMode(on ? "deep" : "simple")}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors",
        on ? "border-gray-300 bg-[#f5f5f7] text-foreground dark:border-zinc-700 dark:bg-zinc-900" : "border-border bg-background text-foreground hover:bg-muted",
        className
      )}
    >
      <BookOpenText className="size-3.5 text-muted-foreground" />
      {on ? "Hide explanation" : "Explain this page"}
    </button>
  )
}
