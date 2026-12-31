"use client"

import Link from "next/link"
import { useState, type ReactNode } from "react"
import { ArrowRight } from "lucide-react"

import { cn } from "@/lib/utils"

export type CardTab = { id: string; label: string; sub: string; link?: { label: string; href: string }; content: ReactNode }

/**
 * One card, several related sections as tabs (Home, Dec 31). The first tab is open by default.
 * Each tab keeps its own one-line description and "see all" link, so nothing is lost by grouping.
 */
export function TabCard({ tabs, label }: { tabs: CardTab[]; label: string }) {
  const [open, setOpen] = useState(tabs[0].id)
  const t = tabs.find((x) => x.id === open) ?? tabs[0]
  return (
    <section aria-label={label} className="flex flex-col rounded-2xl border bg-card shadow-xs">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b px-5 pt-2">
        <div role="tablist" aria-label={label} className="-mb-px flex gap-5 overflow-x-auto scrollbar-none">
          {tabs.map((x) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              id={`tab-${x.id}`}
              aria-selected={x.id === t.id}
              aria-controls={`panel-${x.id}`}
              onClick={() => setOpen(x.id)}
              className={cn(
                "border-b-2 py-3 text-[17px] font-semibold tracking-tight whitespace-nowrap transition-colors",
                x.id === t.id ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {x.label}
            </button>
          ))}
        </div>
        {t.link ? (
          <Link href={t.link.href} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
            {t.link.label} <ArrowRight className="size-3.5" />
          </Link>
        ) : null}
      </div>
      <div role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} className="flex flex-col gap-3 p-5">
        <span className="text-muted-foreground">{t.sub}</span>
        {t.content}
      </div>
    </section>
  )
}
