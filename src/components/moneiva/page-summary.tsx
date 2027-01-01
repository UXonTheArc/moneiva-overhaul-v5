"use client"

import { usePathname } from "next/navigation"
import { BookOpenText, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { setViewMode, useViewMode } from "@/components/moneiva/view-mode"
import { GuideMeButton } from "@/components/moneiva/guide-me"
import { AUTOMATIONS, SIMPLE_FLOWS } from "@/lib/moneiva/automations-data"
import { summaryFor, type PageSummary as Summary } from "@/lib/moneiva/page-summaries"
import { multiFlowById } from "@/lib/moneiva/workflow-parts-data"

function fromParts(path: string): Summary | null {
  if (!path.startsWith("/workflows/")) return null
  const sol = multiFlowById(path.split("/")[2])
  if (!sol) return null
  const roots = sol.parts.filter((p) => p.start.kind !== "called")
  return {
    purpose: sol.desc,
    stats: sol.today.map((t) => ({ n: t.n, label: t.label, tone: "blue" as const })),
    points: roots.map((r) => {
      const calls = (r.calls ?? []).map((c) => sol.parts.find((p) => p.id === c.id)!)
      const start = r.start.kind === "schedule" ? r.start.text.toLowerCase() : `when there's a ${r.start.text.toLowerCase()}`
      return calls.length > 2
        ? `Part ${r.n}, ${r.name}, runs ${start}, then hands each one to the right part (${calls.length} kinds).`
        : calls.length
          ? `Part ${r.n}, ${r.name}, runs ${start}, then starts part ${calls.map((c) => c.n).join(", ")} ${r.calls![0].how}.`
          : `Part ${r.n}, ${r.name}, runs ${start}.`
    }),
    deep: "The full page shows the canvas of every part, where you can edit them, turn it on in order or roll it back.",
  }
}

function fromFlow(path: string): Summary | null {
  const id = path.split("/")[2]
  const flow = SIMPLE_FLOWS[id]
  const row = AUTOMATIONS.find((a) => a.id === id)
  if (!flow || !row) return null
  const steps = [...flow.steps, ...(flow.branch ? [flow.branch.question] : []), ...(flow.tail ?? [])]
  return {
    purpose: row.desc + ".",
    points: steps.map((s, i) => `${i + 1}. ${s.title}.`),
    deep: "The full page shows the canvas with every branch.",
  }
}

/**
 * Explain this page: a gray sheet that slides down from the top bar's divider and pushes the page down.
 * The page under it stays exactly as it is (no restyle, no refresh), so people see what is being explained.
 */
export function ExplainSheet() {
  const path = usePathname()
  const open = useViewMode() === "simple"
  const s = fromParts(path) ?? fromFlow(path) ?? summaryFor(path)
  return (
    <div
      id="explain-sheet"
      aria-hidden={!open}
      inert={!open}
      className={cn(
        "grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
        open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
      )}
    >
      <div className="min-h-0 overflow-hidden">
        <section
          aria-label="About this page"
          className={cn(
            "border-b border-black/[0.06] bg-[#f5f5f7] shadow-[inset_0_6px_8px_-8px_rgb(0_0_0/0.15)] transition-[opacity,translate] duration-300 dark:border-white/10 dark:bg-zinc-900",
            open ? "translate-y-0 opacity-100" : "-translate-y-3 opacity-0"
          )}
        >
          <div className="flex flex-col gap-5 px-6 py-6 md:px-8">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="mb-1 inline-flex items-center gap-1.5 text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
                  <BookOpenText className="size-3.5" /> About this page
                </p>
                <p className="max-w-3xl text-[24px] leading-tight font-bold tracking-tight text-[#1d1d1f] sm:text-[28px] dark:text-gray-50">
                  {s?.purpose ?? "This page isn't explained yet."}
                </p>
              </div>
              {/* Guide me lives here. Starting it closes the sheet, so the tour points at the page itself. */}
              <div className="flex flex-none items-center gap-1">
                <GuideMeButton onStart={() => setViewMode("deep")} />
                <button
                  type="button"
                  onClick={() => setViewMode("deep")}
                  aria-label="Hide explanation"
                  className="grid size-8 flex-none place-items-center rounded-full text-muted-foreground hover:bg-black/5 hover:text-foreground dark:hover:bg-white/10"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {s?.stats?.length ? (
              <div className={cn("grid gap-3", s.stats.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3")}>
                {s.stats.map((x) => (
                  <div key={x.label} className="rounded-2xl bg-white p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] dark:bg-zinc-950">
                    <div className={cn("text-[40px] leading-none font-bold tracking-tight tabular-nums", x.tone === "red" ? "text-[#d93025]" : x.tone === "amber" ? "text-[#b25e09]" : x.tone === "green" ? "text-[#1e8e3e]" : "text-[#1d1d1f] dark:text-gray-50")}>
                      {x.n}
                    </div>
                    <p className="mt-2 text-[15px] text-muted-foreground">{x.label}</p>
                  </div>
                ))}
              </div>
            ) : null}

            {s?.points.length ? (
              <ol className="divide-y divide-black/5 overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04)] dark:divide-white/10 dark:bg-zinc-950">
                {s.points.map((p, i) => (
                  <li key={p} className="flex min-h-12 items-center gap-3.5 px-5 py-2.5 text-[15px]">
                    <span className="grid size-7 flex-none place-items-center rounded-full bg-[#2f6fd0]/10 text-[13px] font-semibold text-[#2f6fd0]">{i + 1}</span>
                    <span>{p.replace(/^\d+\.\s*/, "")}</span>
                  </li>
                ))}
              </ol>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  )
}
