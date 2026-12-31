"use client"

import Link from "next/link"
import { Area, AreaChart, Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

import { cn } from "@/lib/utils"
import { useHydrated } from "@/lib/moneiva/use-hydrated"

/**
 * Home KPIs, compact (Jake, Dec 31: charts from Recharts, without the wasted space of the pies).
 * Each card: the week's number, a day-by-day trend, and a thin split bar.
 *   Blue = Moneiva did it on its own. Orange = someone had to step in, or it didn't finish.
 * Hovering the split bar shows what each side was made of. Synthetic numbers.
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
  /** One number per day, Mon to Sun. */
  days: number[]
  inner: [Slice, Slice]
  outer: [Slice[], Slice[]]
}

const KPIS: Kpi[] = [
  {
    id: "email",
    days: [38, 46, 44, 41, 39, 52, 52],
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
    days: [48, 61, 57, 22, 14, 70, 95],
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
    days: [18, 22, 21, 9, 6, 30, 34],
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
    days: [12, 14, 15, 8, 6, 19, 22],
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

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
// Fills are CSS variables (globals.css), so dark mode gets its own validated steps.
const A = "var(--kpi-a)"
const B = "var(--kpi-b)"

function pct(n: number, of: number) {
  return `${Math.round((n / of) * 100)}%`
}

function Tip({ children }: { children: React.ReactNode }) {
  return <div className="rounded-lg border bg-popover px-2.5 py-1.5 text-xs shadow-md">{children}</div>
}

/** The week, day by day: a small area chart with a hover tooltip and no axes. */
function Trend({ k }: { k: Kpi }) {
  const data = k.days.map((v, i) => ({ day: DAYS[i], v }))
  return (
    <ResponsiveContainer width="100%" height={56}>
      <AreaChart data={data} margin={{ top: 4, right: 2, bottom: 0, left: 2 }} accessibilityLayer>
        <defs>
          <linearGradient id={`fill-${k.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={A} stopOpacity={0.25} />
            <stop offset="100%" stopColor={A} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Tooltip
          cursor={{ stroke: "var(--border)" }}
          content={({ active, payload }) =>
            active && payload?.[0] ? (
              <Tip>
                <span className="font-medium">{payload[0].payload.day}</span>
                <span className="ml-2 tabular-nums text-muted-foreground">{payload[0].value}</span>
              </Tip>
            ) : null
          }
        />
        <Area type="monotone" dataKey="v" stroke={A} strokeWidth={2} fill={`url(#fill-${k.id})`} isAnimationActive={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

/** The split: one thin stacked bar, blue = on its own, orange = someone stepped in. Hover a part for its breakdown. */
function Split({ k }: { k: Kpi }) {
  const all = k.inner[0].value + k.inner[1].value
  const data = [{ a: k.inner[0].value, b: k.inner[1].value }]
  return (
    <div className="flex flex-col gap-1.5">
      <ResponsiveContainer width="100%" height={10}>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 0, bottom: 0, left: 0 }} barCategoryGap={0}>
          <XAxis type="number" hide domain={[0, all]} />
          <YAxis type="category" hide />
          <Tooltip
            cursor={false}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              return (
                <Tip>
                  {k.inner.map((s, g) => (
                    <div key={s.name} className="flex flex-col gap-0.5 py-0.5">
                      <span className="flex items-center gap-1.5 font-medium">
                        <i className="size-2 rounded-full" style={{ background: g ? B : A }} />
                        {s.name}
                        <span className="ml-auto pl-3 tabular-nums">{s.value}</span>
                      </span>
                      {k.outer[g].map((o) => (
                        <span key={o.name} className="flex pl-3.5 text-muted-foreground">
                          {o.name}
                          <span className="ml-auto pl-3 tabular-nums">{o.value}</span>
                        </span>
                      ))}
                    </div>
                  ))}
                </Tip>
              )
            }}
          />
          <Bar dataKey="a" stackId="s" fill={A} radius={[5, 0, 0, 5]} stroke="var(--card)" strokeWidth={1} isAnimationActive={false} />
          <Bar dataKey="b" stackId="s" fill={B} radius={[0, 5, 5, 0]} stroke="var(--card)" strokeWidth={1} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
      <span className="flex justify-between gap-2 text-xs text-muted-foreground">
        <span>
          <b className="font-semibold text-foreground">{pct(k.inner[0].value, all)}</b> {k.inner[0].name.toLowerCase()}
        </span>
        <span>
          {k.inner[1].value} {k.inner[1].name.toLowerCase()}
        </span>
      </span>
    </div>
  )
}

function KpiCard({ k }: { k: Kpi }) {
  const hydrated = useHydrated()
  return (
    <Link href={k.href} className="flex flex-col gap-2 rounded-2xl border bg-card px-4 py-3.5 transition hover:shadow-md">
      <span className="flex items-baseline justify-between gap-2">
        <span className="truncate text-sm font-medium">{k.title}</span>
        <span className="flex-none text-xs text-muted-foreground">{k.source}</span>
      </span>
      <span className="flex items-baseline gap-2">
        <span className="text-[28px] leading-none font-bold tracking-tight tabular-nums">{k.total}</span>
        <span className={cn("text-xs font-medium", k.good ? "text-green-700 dark:text-green-400" : "text-amber-700")}>{k.delta}</span>
      </span>
      <div className="h-14">{hydrated ? <Trend k={k} /> : null}</div>
      <div className="min-h-[34px]">{hydrated ? <Split k={k} /> : null}</div>
    </Link>
  )
}

/** Four KPIs, four across: the number, the week's trend, and how much Moneiva did on its own. Built with Recharts. */
export function KpiCards() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {KPIS.map((k) => (
        <KpiCard key={k.id} k={k} />
      ))}
    </div>
  )
}
