"use client"

import { ArrowRight, ChevronDown, CircleAlert, CircleDashed, Ellipsis, Layers3, PenLine, Plus, Search, Share2, Sparkles, TriangleAlert, Workflow, X, Zap } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { PageHeader } from "@/components/moneiva/page-header"
import { StatusDot, ToneBadge } from "@/components/moneiva/status"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AUTOMATIONS, AUTOMATION_FILTERS, HEALTH, type AutomationFilter, type AutomationRow, type Health } from "@/lib/moneiva/automations-data"
import type { AgentStatus } from "@/lib/moneiva/data"

import { MenuItem } from "./menus"
import { useQuery } from "./use-query"
import { NewWorkflowDialog, type Made } from "./new-workflow"
import { SUGGESTION } from "@/lib/moneiva/workflow-parts-data"
import { CAN, useRole } from "@/lib/moneiva/roles"
import { EditOnly } from "@/components/moneiva/role-switch"
import { LayoutToggle, useLayout } from "@/components/moneiva/view-toggle"
import { stepsFor, stepsOfIds } from "@/lib/moneiva/workflow-steps"
import { cn } from "@/lib/utils"

const COUNT_CLASS = "ml-1 rounded-md bg-muted px-1.5 text-xs leading-[18px] text-muted-foreground"

export function AutomationsList() {
  const q = useQuery()
  const router = useRouter()
  const raw = q.get("filter") as AutomationFilter | null
  const filter: AutomationFilter = raw && AUTOMATION_FILTERS.some((f) => f.value === raw) ? raw : "all"
  const [moved, setMoved] = useState<Record<string, AgentStatus>>({})
  const [search, setSearch] = useState("")
  // Health filter: nothing picked = every workflow. "Show all" clears it in one click.
  const [health, setHealth] = useState<Health[]>([])
  const [dialog, setDialog] = useState<null | "new" | "group">(null)
  const [made, setMade] = useState<Made[]>([])
  const [hideTip, setHideTip] = useState(false)
  // Admins and the Moneiva team see the suggestion; Viewers can't make changes, so they don't.
  const canJoin = CAN[useRole()].edit
  const [layout, setLayout] = useLayout("workflows")
  const joined = made.some((m) => SUGGESTION.ids.every((id) => m.ids.includes(id)))
  // Workflows joined into a new one become its parts, so they leave the list.
  const madeRows: AutomationRow[] = made.map((m) => ({
    id: `made-${m.name}`,
    name: m.name,
    desc: `Joined from ${m.ids.map((id) => AUTOMATIONS.find((a) => a.id === id)?.name).join(" and ")}`,
    agents: [...new Set(m.ids.flatMap((id) => (AUTOMATIONS.find((a) => a.id === id)?.agents ?? "").split(", ")))].join(", "),
    trigger: "Each part keeps its own start",
    updated: { when: "Just now", by: "Taylor Morgan" },
    status: "live",
    last: "Just created",
    parts: m.ids.length,
    steps: stepsOfIds(m.ids),
  }))
  const all = [...madeRows, ...AUTOMATIONS.filter((r) => !made.some((m) => m.ids.includes(r.id)))]

  const statusOf = (r: AutomationRow) => moved[r.id] ?? r.status
  const inFilter = (r: AutomationRow, f: AutomationFilter) =>
    f === "archived" ? statusOf(r) === "archived" : statusOf(r) !== "archived" && (f === "all" || statusOf(r) === "live")
  const shown = all.filter((r) => inFilter(r, filter)).filter((r) =>
    `${r.name} ${r.desc} ${r.agents}`.toLowerCase().includes(search.trim().toLowerCase())
  )
  const healthOf = (r: AutomationRow): Health | null => (statusOf(r) === "archived" ? null : (r.health?.level ?? "healthy"))
  const rows = health.length ? shown.filter((r) => health.includes(healthOf(r)!)) : shown
  const healthCount = (h: Health) => shown.filter((r) => healthOf(r) === h).length

  const move = (r: AutomationRow, to: AgentStatus, msg: string) => {
    const was = statusOf(r)
    setMoved((m) => ({ ...m, [r.id]: to }))
    toast(msg, { action: { label: "Undo", onClick: () => setMoved((m) => ({ ...m, [r.id]: was })) } })
  }
  const open = (r: AutomationRow, extra = "") => {
    if (r.href) router.push(r.href + extra)
    else toast(`${r.name} is not part of this mockup. Open Damage report follow-up to see a workflow.`)
  }

  return (
    <>
      <PageHeader
        title="Workflows"
        description="Workflows move work along when something happens or on a schedule. They can hand work between agents, use one agent, or run with no agent at all."
        actions={
          <EditOnly>
            <Button onClick={() => setDialog("new")}>
              <Plus /> New workflow
            </Button>
          </EditOnly>
        }
      />

      {canJoin && !hideTip && !joined ? (
        // Moneiva noticed two workflows that already hand work to each other.
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-100">
          <Sparkles className="size-4 flex-none" />
          <span className="min-w-0 flex-1">
            <b className="font-medium">2 workflows work together.</b> {SUGGESTION.why} Join them into one workflow, so you see them and turn them on as one?
          </span>
          <Button size="sm" variant="outline" className="border-blue-300 bg-white text-blue-800 hover:bg-blue-100 dark:bg-transparent dark:text-blue-100" onClick={() => setDialog("group")}>
            Join them
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setHideTip(true)}>
            Not now
          </Button>
        </div>
      ) : null}

      <NewWorkflowDialog
        open={dialog !== null}
        onOpenChange={(o) => !o && setDialog(null)}
        startWith={dialog === "group" ? "group" : undefined}
        onMade={(m) => setMade((x) => [...x, m])}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative mr-auto max-w-[360px] flex-[1_1_260px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search workflows"
            aria-label="Search workflows"
            className="pl-9"
          />
        </div>
        <Tabs value={filter} onValueChange={(v) => q.set({ filter: v === "all" ? null : v })}>
          <TabsList aria-label="Filter workflows">
            {AUTOMATION_FILTERS.map((f) => (
              <TabsTrigger key={f.value} value={f.value}>
                {f.label}
                <span className={COUNT_CLASS}>{all.filter((r) => inFilter(r, f.value)).length}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {filter !== "archived" ? <HealthFilter picked={health} onChange={setHealth} count={healthCount} /> : null}
        <LayoutToggle value={layout} onChange={setLayout} className="hidden md:inline-flex" />
      </div>

      {filter === "archived" ? (
        <p className="-mt-2 text-[13px] text-muted-foreground">Archived workflows never run. Restore one to edit it or turn it back on.</p>
      ) : null}

      {/* Cards: always on phones; on wider screens when Cards is picked. Same look as the Task agents cards. */}
      <div className={cn("grid grid-cols-1 gap-4", layout === "cards" ? "md:grid-cols-2 xl:grid-cols-3" : "md:hidden")}>
        {rows.map((r) => {
          const s = statusOf(r)
          return (
            <Card key={r.id} className={cn("gap-3 p-[18px]", s === "archived" && "bg-muted/30 shadow-none")}>
              <div className="flex items-start gap-3">
                <span className="grid size-[38px] flex-none place-items-center rounded-[10px] bg-indigo-50 text-blue-800 dark:bg-indigo-950 dark:text-blue-200">
                  <Workflow className="size-[18px]" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5 leading-snug">
                  {r.href ? (
                    <Link href={r.href} className="text-[15px] font-semibold hover:underline">
                      {r.name}
                    </Link>
                  ) : (
                    <span className="text-[15px] font-semibold">{r.name}</span>
                  )}
                  <span title={r.desc} className="line-clamp-2 cursor-default text-[13px] text-muted-foreground">{r.desc}</span>
                </span>
                <StatusDot status={s} className={cn("pt-0.5 text-[13px]", s === "archived" && "text-muted-foreground")} />
                <RowMenu r={r} status={s} onOpen={open} onMove={move} />
              </div>
              {/* Pills span the full card width, lined up with the title (icon 36px + 12px gap). */}
              <div className="-mt-2 pl-[50px]">
                <RowChips r={r} status={s} />
              </div>
              {/* Same shape as a task agent card: one short block of facts, then a footer with today's count and one action. */}
              <div className="flex flex-col gap-1 text-[13px] text-zinc-700 dark:text-zinc-300">
                <p className="truncate" title={r.trigger}>
                  <span className="text-muted-foreground">Starts</span> {r.trigger.charAt(0).toLowerCase() + r.trigger.slice(1)}
                </p>
                <p className="truncate" title={r.agents}>
                  <span className="text-muted-foreground">{r.agents === "No agent" ? "No agent" : "Agents"}</span>
                  {r.agents === "No agent" ? null : ` ${r.agents}`}
                </p>
                <p className="truncate text-muted-foreground">
                  Updated {r.updated.when.charAt(0).toLowerCase() === "t" || r.updated.when.charAt(0).toLowerCase() === "y" ? r.updated.when.charAt(0).toLowerCase() + r.updated.when.slice(1) : r.updated.when} by {r.updated.by}
                </p>
              </div>
              <div className="mt-auto flex items-center justify-between gap-2 border-t pt-2.5 text-[13px]">
                {s === "archived" ? (
                  <span className="text-muted-foreground">{r.archivedOn ?? "Archived today"}</span>
                ) : (
                  <span title={`Last run: ${r.last}`}>
                    <span className="font-semibold tabular-nums">{r.today ?? 0}</span>
                    <span className="text-muted-foreground"> {r.today === 1 ? "run" : "runs"} today</span>
                  </span>
                )}
                {s === "archived" ? null : r.last.startsWith("Couldn't finish") ? (
                  <button type="button" onClick={() => open(r)} className="inline-flex items-center gap-1 font-medium text-red-700 hover:underline dark:text-red-300">
                    <CircleAlert className="size-3.5" /> Last run couldn&apos;t finish
                  </button>
                ) : (
                  <button type="button" onClick={() => open(r)} className="inline-flex items-center gap-1 font-medium text-foreground hover:underline">
                    View canvas <ArrowRight className="size-3.5" />
                  </button>
                )}
              </div>
            </Card>
          )
        })}
        {rows.length === 0 ? <p className="col-span-full py-8 text-center text-muted-foreground">No workflows match.</p> : null}
      </div>

      <Card className={cn("hidden gap-0 py-0 [contain:inline-size]", layout === "list" && "md:flex")}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">Name</TableHead>
              <TableHead>Starts when</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Agents</TableHead>
              <TableHead>{filter === "archived" ? "Archived" : "Last run"}</TableHead>
              <TableHead>Last updated</TableHead>
              <TableHead className="w-14">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => {
              const s = statusOf(r)
              return (
                <TableRow key={r.id}>
                  <TableCell className="max-w-[280px] py-3 pl-4 whitespace-normal">
                    <div className="flex flex-col gap-0.5">
                      {r.href ? (
                        <Link href={r.href} className="font-medium hover:underline">
                          {r.name}
                        </Link>
                      ) : (
                        <span className="font-medium">{r.name}</span>
                      )}
                      <span className="text-xs text-muted-foreground">{r.desc}</span>
                      <RowChips r={r} status={s} list />
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[220px] whitespace-normal text-muted-foreground">
                    {r.trigger}
                  </TableCell>
                  <TableCell>
                    <span className="flex flex-col items-start gap-1.5">
                      <StatusDot status={s} className={s === "archived" ? "text-muted-foreground" : undefined} />
                      {r.health && s !== "archived" ? <HealthBadge r={r} /> : null}
                      {r.draft && s !== "archived" ? <Unpublished r={r} /> : null}
                    </span>
                  </TableCell>
                  <TableCell className={`text-[13px] whitespace-normal ${r.agents === "No agent" ? "text-muted-foreground" : ""}`}>{r.agents}</TableCell>
                  <TableCell className="max-w-[160px] whitespace-normal text-muted-foreground">{s === "archived" ? (r.archivedOn ?? "Archived today") : r.last}</TableCell>
                  <TableCell className="text-[13px] whitespace-nowrap">
                    <span className="flex flex-col leading-snug">
                      <span>{r.updated.when}</span>
                      <span className="text-xs text-muted-foreground">by {r.updated.by}</span>
                    </span>
                  </TableCell>
                  <TableCell className="pr-4 text-right whitespace-nowrap">
                    {s !== "archived" ? (
                      <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => open(r)}>
                        <Workflow /> View canvas
                      </Button>
                    ) : null}
                    <RowMenu r={r} status={s} onOpen={open} onMove={move} />
                  </TableCell>
                </TableRow>
              )
            })}
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                  No workflows match.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </Card>
    </>
  )
}

/** Saved edits that aren't live yet. The published version keeps running until someone publishes. */
function Unpublished({ r }: { r: AutomationRow }) {
  return (
    <ToneBadge tone="amber" className="gap-1 rounded-full text-[11px]">
      <span title={`${r.updated.by} saved changes ${r.updated.when.toLowerCase().startsWith("today") || r.updated.when.toLowerCase().startsWith("yesterday") ? r.updated.when.toLowerCase() : `on ${r.updated.when}`}. The published version keeps running until someone publishes.`} className="inline-flex items-center gap-1">
        <PenLine className="size-3" /> Unpublished changes
      </span>
    </ToneBadge>
  )
}

const HEALTH_LOOK = {
  invalid: { tone: "red", icon: CircleAlert, label: "Invalid" },
  warning: { tone: "amber", icon: TriangleAlert, label: "Warning" },
  unchecked: { tone: "muted", icon: CircleDashed, label: "Unchecked" },
} as const

/** Shown only when something is off. Healthy workflows get no badge, so problems stand out. */
function HealthBadge({ r }: { r: AutomationRow }) {
  if (!r.health) return null
  const { tone, icon: Icon, label } = HEALTH_LOOK[r.health.level]
  return (
    <ToneBadge tone={tone} className="gap-1 rounded-full text-[11px]">
      <span title={r.health.why} className="inline-flex items-center gap-1">
        <Icon className="size-3" /> {label}
        {r.health.count ? ` (${r.health.count})` : null}
      </span>
    </ToneBadge>
  )
}

function HealthFilter({ picked, onChange, count }: { picked: Health[]; onChange: (h: Health[]) => void; count: (h: Health) => number }) {
  const label = picked.length === 0 ? "All health" : picked.length === 1 ? HEALTH.find((h) => h.value === picked[0])!.label : `Health: ${picked.length}`
  return (
    <span className="inline-flex items-center">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className={cn("gap-1.5 data-[state=open]:bg-accent", picked.length && "rounded-r-none border-r-0 border-blue-300 bg-blue-50 text-blue-800 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-100")}>
            {label} <ChevronDown className="size-4 opacity-60" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[200px]">
          <DropdownMenuItem disabled={picked.length === 0} onSelect={() => onChange([])}>
            Show all
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {HEALTH.map((h) => (
            <DropdownMenuCheckboxItem
              key={h.value}
              checked={picked.includes(h.value)}
              // Stay open so several can be picked.
              onSelect={(e) => e.preventDefault()}
              onCheckedChange={(on) => onChange(on ? [...picked, h.value] : picked.filter((x) => x !== h.value))}
            >
              {h.label}
              <span className="ml-auto text-xs text-muted-foreground tabular-nums">{count(h.value)}</span>
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {picked.length ? (
        <Button variant="outline" size="icon" aria-label="Clear health filter" title="Clear" className="rounded-l-none border-blue-300 bg-blue-50 text-blue-800 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-100" onClick={() => onChange([])}>
          <X />
        </Button>
      ) : null}
    </span>
  )
}

const PILL = "inline-flex h-5 w-fit items-center gap-1 whitespace-nowrap rounded-full border px-2 text-[11px] font-medium"

/** The client's steps pill: white, thin grey border, round ends, lightning icon. */
function StepsPill({ n, className }: { n: number; className?: string }) {
  return (
    <span className={cn(PILL, "bg-background font-normal text-foreground tabular-nums", className)}>
      <Zap className="size-3 text-muted-foreground" /> {n} steps
    </span>
  )
}

/** Row 1: how the workflow is built (its parts, or the workflow it's a part of). Row 2: everything else. */
function RowChips({ r, status, list }: { r: AutomationRow; status: AgentStatus; list?: boolean }) {
  const steps = stepsFor(r)
  const live = status !== "archived"
  return (
    <span className="mt-1 flex flex-col gap-1">
      {/* In the list, steps share the first row with parts (Jake). On cards that row is parts and "Also part of" only. */}
      {r.parts || r.partOf || (list && steps) ? (
        <span className="flex flex-wrap items-center gap-1">
          {r.parts ? (
            <span className={cn(PILL, "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-200")}>
              <Layers3 className="size-3" /> {r.parts} parts
            </span>
          ) : null}
          {list && steps ? <StepsPill n={steps} /> : null}
          {r.partOf ? (
            <Link href={r.partOf.href} className={cn(PILL, "border-transparent bg-muted text-muted-foreground hover:underline")}>
              Also part {r.partOf.n} of {r.partOf.name}
            </Link>
          ) : null}
        </span>
      ) : null}
      <span className="flex flex-wrap items-center gap-1">
        {steps && !list ? <StepsPill n={steps} /> : null}
        {r.common ? (
          <span title="Other workflows can start this one" className={cn(PILL, "cursor-default border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-900 dark:bg-violet-950 dark:text-violet-200")}>
            <Share2 className="size-3" /> Common
          </span>
        ) : null}
        {live && r.health && !list ? <HealthBadge r={r} /> : null}
        {live && r.draft && !list ? <Unpublished r={r} /> : null}
        {r.last === "Just created" ? <ToneBadge tone="blue" className="rounded-full text-[11px]">Just created</ToneBadge> : null}
      </span>
    </span>
  )
}

function RowMenu({
  r,
  status: s,
  onOpen: open,
  onMove: move,
}: {
  r: AutomationRow
  status: AgentStatus
  onOpen: (r: AutomationRow, extra?: string) => void
  onMove: (r: AutomationRow, to: AgentStatus, msg: string) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`More actions for ${r.name}`} className="data-[state=open]:bg-accent">
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[220px]">
        {s === "archived" ? (
          <>
            <MenuItem label="Restore" sub="Comes back as Off" onSelect={() => move(r, "off", `${r.name} restored. It is off until you turn it on.`)} />
            <MenuItem label="Duplicate" />
            <DropdownMenuSeparator />
            <MenuItem label="Delete forever" sub="Its run history is deleted too" danger />
          </>
        ) : (
          <>
            <MenuItem label="View canvas" sub="See every step, without editing" onSelect={() => open(r)} />
            <MenuItem label="Edit canvas" onSelect={() => open(r, r.id === "osd" ? "?tab=canvas&edit=1" : r.parts ? "?edit=1" : "")} />
            <MenuItem label="Duplicate" />
            <MenuItem label="Rename" />
            {s === "live" ? (
              <MenuItem label="Turn off" sub="Stops new runs. Runs in progress finish." onSelect={() => move(r, "off", `${r.name} turned off.`)} />
            ) : (
              <MenuItem label="Turn on" sub="Uses the published version" onSelect={() => move(r, "live", `${r.name} is live.`)} />
            )}
            <DropdownMenuSeparator />
            <MenuItem label="Archive" sub="Turns it off and hides it here" danger onSelect={() => move(r, "archived", `${r.name} archived.`)} />
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
