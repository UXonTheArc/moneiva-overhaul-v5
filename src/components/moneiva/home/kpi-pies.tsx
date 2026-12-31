"use client"

import Link from "next/link"
import { Pie, PieChart, Tooltip } from "recharts"

import { cn } from "@/lib/utils"
import { useHydrated } from "@/lib/moneiva/use-hydrated"

/**
 * Home KPIs as two-level pie charts (Recharts TwoLevelPieChart, as Jake asked, Dec 31).
 * Inner pie: the main split, always the same two colors on every card.
 *   Blue = Moneiva did it on its own. Orange = someone had to step in, or it didn't finish.
 * Outer ring: what each of those was made of, in lighter and darker steps of the same color.
 * Synthetic numbers.
 */

type Slice = { name: string; value: number }
type Kpi = {
  id: string
  title: string
  total: string
  unit: string
  delta: string
  good: boolean
  source: string
  href: string
  inner: [Slice, Slice]
  outer: [Slice[], Slice[]]
}

const KPIS: Kpi[] = [
  {
    id: "email",
    title: "Emails and texts handled",
    total: "312",
    unit: "this week",
    delta: "Up 9% from last week",
    good: true,
    source: "Email and texts",
    href: "/activity?agent=Email%20and%20texts",
    inner: [
      { name: "Sent on its own", value: 268 },
      { name: "Needed your team", value: 44 },
    ],
    outer: [
      [
        { name: "ETA or status request", value: 120 },
        { name: "PRO tracking request", value: 82 },
        { name: "Rate questions", value: 66 },
      ],
      [
        { name: "Approved as written", value: 26 },
        { name: "Edited first", value: 12 },
        { name: "Rejected", value: 6 },
      ],
    ],
  },
  {
    id: "calls",
    title: "Calls answered",
    total: "367",
    unit: "this week",
    delta: "Up 12% from last week",
    good: true,
    source: "Inbound phone line",
    href: "/activity?agent=Inbound%20phone%20line",
    inner: [
      { name: "Answered on its own", value: 352 },
      { name: "Handed to a person", value: 15 },
    ],
    outer: [
      [
        { name: "Load status", value: 210 },
        { name: "Appointments", value: 92 },
        { name: "Everything else", value: 50 },
      ],
      [
        { name: "Asked for a person", value: 7 },
        { name: "Couldn't find the load", value: 5 },
        { name: "Billing question", value: 3 },
      ],
    ],
  },
  {
    id: "check",
    title: "Carrier check calls",
    total: "140",
    unit: "this week",
    delta: "80% reached, up from 74%",
    good: true,
    source: "Carrier check calls",
    href: "/agents/check",
    inner: [
      { name: "Carrier reached", value: 112 },
      { name: "No answer", value: 28 },
    ],
    outer: [
      [
        { name: "ETA collected", value: 96 },
        { name: "Already delivered", value: 16 },
      ],
      [
        { name: "Sent a text instead", value: 20 },
        { name: "Will call again", value: 8 },
      ],
    ],
  },
  {
    id: "runs",
    title: "Workflow runs",
    total: "96",
    unit: "this week",
    delta: "7 couldn't finish, down from 11",
    good: true,
    source: "All workflows",
    href: "/workflows",
    inner: [
      { name: "Finished", value: 89 },
      { name: "Couldn't finish", value: 7 },
    ],
    outer: [
      [
        { name: "Email classification", value: 41 },
        { name: "Late load updates", value: 26 },
        { name: "Grouping BOLs", value: 22 },
      ],
      [
        { name: "Missing data", value: 4 },
        { name: "Carrier didn't reply", value: 3 },
      ],
    ],
  },
]

// Fills are CSS variables (globals.css), so dark mode gets its own validated steps.
const INNER = ["var(--kpi-a)", "var(--kpi-b)"]
const OUTER = [
  ["var(--kpi-a-1)", "var(--kpi-a-2)", "var(--kpi-a-3)"],
  ["var(--kpi-b-1)", "var(--kpi-b-2)", "var(--kpi-b-3)"],
]

function pct(n: number, of: number) {
  return `${Math.round((n / of) * 100)}%`
}

function TwoLevelPie({ k }: { k: Kpi }) {
  const all = k.inner[0].value + k.inner[1].value
  const inner = k.inner.map((s, i) => ({ ...s, fill: INNER[i] }))
  const outer = k.outer.flatMap((group, g) => group.map((s, i) => ({ ...s, fill: OUTER[g][i] })))
  return (
    <PieChart width={148} height={148} accessibilityLayer>
      <Pie data={inner} dataKey="value" cx="50%" cy="50%" outerRadius={46} stroke="var(--card)" strokeWidth={2} isAnimationActive={false} />
      <Pie data={outer} dataKey="value" cx="50%" cy="50%" innerRadius={52} outerRadius={70} stroke="var(--card)" strokeWidth={2} isAnimationActive={false} />
      <Tooltip
        cursor={false}
        content={({ active, payload }) => {
          const p = active ? payload?.[0] : undefined
          if (!p) return null
          return (
            <div className="rounded-lg border bg-popover px-2.5 py-1.5 text-xs shadow-md">
              <span className="font-medium">{p.name}</span>
              <span className="ml-2 tabular-nums text-muted-foreground">
                {Number(p.value)} · {pct(Number(p.value), all)}
              </span>
            </div>
          )
        }}
      />
    </PieChart>
  )
}

function KpiPieCard({ k }: { k: Kpi }) {
  const hydrated = useHydrated()
  const all = k.inner[0].value + k.inner[1].value
  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-card px-5 py-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-sm font-medium">{k.title}</span>
          <span className="flex items-baseline gap-1.5">
            <span className="text-[30px] leading-none font-bold tracking-tight tabular-nums">{k.total}</span>
            <span className="text-sm text-muted-foreground">{k.unit}</span>
          </span>
        </div>
        <span className={cn("mt-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold", k.good ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" : "bg-amber-100 text-amber-800")}>
          {k.delta}
        </span>
      </div>
      <div className="flex items-center gap-4">
        <div className="size-[148px] flex-none" aria-hidden={!hydrated}>
          {hydrated ? <TwoLevelPie k={k} /> : null}
        </div>
        {/* Legend doubles as the table view: every slice, its count and share. */}
        <dl className="flex min-w-0 flex-1 flex-col gap-2.5 text-xs">
          {k.inner.map((s, g) => (
            <div key={s.name} className="flex flex-col gap-1">
              <dt className="flex items-center gap-1.5 font-semibold text-foreground">
                <i className="size-2.5 flex-none rounded-full" style={{ background: INNER[g] }} />
                <span className="truncate">{s.name}</span>
                <span className="ml-auto tabular-nums">{pct(s.value, all)}</span>
              </dt>
              {k.outer[g].map((o, i) => (
                <dd key={o.name} className="flex items-center gap-1.5 pl-4 text-muted-foreground">
                  <i className="size-2 flex-none rounded-[3px]" style={{ background: OUTER[g][i] }} />
                  <span className="truncate">{o.name}</span>
                  <span className="ml-auto tabular-nums">{o.value}</span>
                </dd>
              ))}
            </div>
          ))}
        </dl>
      </div>
      <Link href={k.href} className="mt-auto text-xs text-muted-foreground hover:text-foreground hover:underline">
        From {k.source}
      </Link>
    </div>
  )
}

export function KpiPies() {
  return (
    <div className="flex flex-col gap-3">
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <i className="size-2.5 rounded-full" style={{ background: INNER[0] }} /> Moneiva did it on its own
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="size-2.5 rounded-full" style={{ background: INNER[1] }} /> Someone stepped in, or it didn&apos;t finish
        </span>
        <span>Inner circle is the split, outer ring is what each part was made of.</span>
      </p>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-4">
        {KPIS.map((k) => (
          <KpiPieCard key={k.id} k={k} />
        ))}
      </div>
    </div>
  )
}
