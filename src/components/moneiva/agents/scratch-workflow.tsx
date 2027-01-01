"use client"

import { useRouter } from "next/navigation"
import { useRef, useState, type CSSProperties } from "react"
import { CalendarClock, Check, FolderInput, GitBranch, Hand, Mail, Pencil, Plus, Undo2, Workflow } from "lucide-react"
import { toast } from "sonner"

import { PanelResizer, useCollapseNavWhile, useKeepStepVisible, usePanelWidth } from "@/components/moneiva/use-collapse-nav"
import { PageHeader } from "@/components/moneiva/page-header"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { FNode, NodeType } from "@/lib/moneiva/flow-nodes"
import { cn } from "@/lib/utils"

import { PartGraph, StepPanel, findNode, mapList, mapNode, newNode, pathTo, removeNode } from "./flow-graph"
import { WorkflowTools, type HistoryEntry } from "./workflow-tools"

/** What can start a workflow. Picking one puts the first step on the blank canvas. */
const STARTERS: { icon: React.ElementType; label: string; when: string; gets: string[] }[] = [
  { icon: Mail, label: "When an email arrives", when: "New email to an inbox", gets: ["Email subject", "Email body", "Sender", "Attachments"] },
  { icon: CalendarClock, label: "On a schedule", when: "Every hour, 6 AM to 8 PM", gets: ["Run time"] },
  { icon: GitBranch, label: "When other workflows call it", when: "Called by another workflow", gets: ["Item from the caller"] },
  { icon: FolderInput, label: "When a file is added", when: "New file in a folder", gets: ["File name", "File link"] },
  { icon: Hand, label: "Run it by hand", when: "Someone presses Run", gets: ["Started by"] },
]

const ME = "Taylor Morgan"
const fmt = (d: Date) => d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", second: "2-digit" })

let seq = 0

/**
 * A new workflow from scratch, in our workflow page layout: the page header with our status and the client's tools
 * (Ask AI for Help, Workflow audit, History, ⋮), the amber editing bar with Discard and Publish, and the canvas.
 * The canvas starts empty with "Add your first node".
 */
export function ScratchWorkflow() {
  const router = useRouter()
  const [name, setName] = useState("Untitled workflow")
  const [nodes, setNodes] = useState<FNode[]>([])
  const [undo, setUndo] = useState<FNode[][]>([])
  const [dirty, setDirty] = useState(false)
  const [published, setPublished] = useState(false)
  const [sel, setSel] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>(() => [
    { id: 0, title: "Saved workflow draft", when: fmt(new Date()), by: ME, note: "Initial recorded version.", record: { name: "Untitled workflow", steps: [] } },
  ])

  const change = (fn: (g: FNode[]) => FNode[]) => {
    setUndo((u) => [...u.slice(-19), nodes])
    setNodes(fn)
    setDirty(true)
  }
  const record = (title: string, note: string) => setHistory((h) => [{ id: ++seq, title, when: fmt(new Date()), by: ME, note, record: { name, steps: nodes } }, ...h])

  const insert = (list: string, index: number, type: NodeType) => {
    let current: FNode[] = []
    mapList(nodes, list, (l) => ((current = l), l))
    const { node, keepRest } = newNode(type, current.slice(index), "scratch")
    change((g) => mapList(g, list, (l) => (keepRest ? [...l.slice(0, index), node, ...l.slice(index)] : [...l.slice(0, index), node])))
    setSel(node.id)
  }
  const start = (s: (typeof STARTERS)[number]) => {
    const node: FNode = { id: `scratch-start-${++seq}`, type: "trigger", label: s.label, cfg: { when: s.when, gets: s.gets } }
    change(() => [node])
    setSel(node.id)
  }

  const selNode = sel ? findNode(nodes, sel) : undefined
  const panelOpen = !!selNode
  useCollapseNavWhile(panelOpen)
  const scroller = useRef<HTMLDivElement>(null)
  const [panelW, setPanelW] = usePanelWidth()
  useKeepStepVisible(scroller, sel, panelOpen, panelW)

  const steps = countAll(nodes)

  return (
    <>
      <PageHeader
        crumbs={[{ label: "Workflows", href: "/workflows" }, { label: "New workflow" }]}
        title={
          <input
            aria-label="Workflow name"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setDirty(true)
            }}
            className="-mx-1 w-[min(460px,100%)] rounded-md bg-transparent px-1 outline-none hover:bg-muted focus:bg-muted"
          />
        }
        description={`A custom workflow built from scratch${steps ? `. ${steps} step${steps === 1 ? "" : "s"} so far.` : "."}`}
        actions={
          <>
            <span className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm">
              <i className="size-2 rounded-full bg-zinc-400" /> Off{published ? "" : " · Draft"}
            </span>
            <WorkflowTools
              name={name}
              record={() => ({ name, steps: nodes })}
              history={history}
              askLead={nodes.length ? "Say what to add. AI adds the steps to the end of the canvas for you to check." : "Say what this workflow should do. AI puts the first steps on the canvas for you to check."}
              onAsk={(ask) => {
                const made = aiSteps(ask)
                change((g) => (g.length ? [...g, ...made.filter((n) => n.type !== "trigger")] : made))
                toast.success(nodes.length ? "AI added steps to the end" : "AI started your workflow", { description: "Click any step to check or change it." })
              }}
              onJson={(v) => {
                const o = v as { name?: unknown; steps?: unknown }
                if (Array.isArray(o.steps)) change(() => o.steps as FNode[])
                if (typeof o.name === "string") setName(o.name)
                toast.success("JSON applied")
              }}
              onDelete={() => {
                router.push("/workflows")
                toast(`${name} deleted`)
              }}
            />
          </>
        }
      />

      {/* Our editing bar: the one primary action is Publish. */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
        <Pencil className="size-4 flex-none" />
        <span className="min-w-0 flex-1">
          <b className="font-medium">Editing a new workflow.</b> {nodes.length ? "Click any step to change it. Use + between steps to add one." : "Pick what starts it, then add steps with +."}{" "}
          <span className="text-amber-800/80 dark:text-amber-200/80">{dirty ? "Unsaved changes." : published ? "Published." : "Draft saved."}</span>
        </span>
        <Button size="sm" variant="ghost" onClick={() => router.push("/workflows")}>
          Discard
        </Button>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="sm"
              variant="ghost"
              aria-label="Undo"
              disabled={!undo.length}
              onClick={() => {
                setNodes(undo[undo.length - 1])
                setUndo((u) => u.slice(0, -1))
                setSel(null)
                setDirty(true)
              }}
            >
              <Undo2 />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Undo</TooltipContent>
        </Tooltip>
        <Button
          size="sm"
          variant="outline"
          disabled={!dirty}
          onClick={() => {
            setDirty(false)
            record("Saved workflow draft", `${steps} step${steps === 1 ? "" : "s"}.`)
            toast.success("Draft saved", { description: "Publish it when it's ready." })
          }}
        >
          Save draft
        </Button>
        <Button
          size="sm"
          disabled={!nodes.length}
          onClick={() => {
            setDirty(false)
            setPublished(true)
            record("Published", `${steps} step${steps === 1 ? "" : "s"}. Off until someone turns it on.`)
            toast.success(`${name} is published`, { description: "It's off. Turn it on from the Workflows list when you're ready." })
          }}
        >
          <Check /> Publish
        </Button>
      </div>

      <div className={cn("grid items-start gap-4", panelOpen && "lg:grid-cols-[minmax(0,1fr)_var(--panel-w)]")} style={{ "--panel-w": `${panelW}px` } as CSSProperties}>
        <div
          ref={scroller}
          className="relative min-h-[520px] overflow-auto rounded-xl border border-amber-300 bg-zinc-50 bg-[radial-gradient(#e4e4e7_1px,transparent_1px)] bg-size-[16px_16px] py-8 [contain:inline-size] dark:border-amber-800 dark:bg-zinc-900 dark:bg-[radial-gradient(#3f3f46_1px,transparent_1px)]"
        >
          {nodes.length ? (
            <div className="mx-auto flex w-max flex-col items-center">
              <PartGraph nodes={nodes} parts={[]} editing selected={sel} onSelect={setSel} onInsert={insert} />
              <span className="-mt-1 text-xs text-muted-foreground">Use + to add a step</span>
            </div>
          ) : (
            <div className="grid min-h-[460px] place-items-center">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex w-[300px] flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-blue-300 bg-background/80 px-6 py-8 text-center transition hover:border-blue-500 hover:bg-background dark:border-blue-800"
                  >
                    <span className="grid size-14 place-items-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-300">
                      <Plus className="size-7" />
                    </span>
                    <span className="flex items-center gap-1.5 text-[15px] font-semibold">
                      <Workflow className="size-4 text-blue-600" /> Add your first node
                    </span>
                    <span className="text-[13px] text-muted-foreground">Pick a starter to begin your workflow</span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-64">
                  <DropdownMenuLabel>What starts it?</DropdownMenuLabel>
                  {STARTERS.map((s) => (
                    <DropdownMenuItem key={s.label} onSelect={() => start(s)}>
                      <s.icon /> {s.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
        {selNode ? (
          <div className="relative lg:sticky lg:top-4" data-tour-panel>
            <PanelResizer width={panelW} onWidth={setPanelW} />
            <StepPanel
              key={selNode.id}
              node={selNode}
              before={pathTo(nodes, selNode.id) ?? []}
              parts={[]}
              readOnly={false}
              onChange={(n) => change((g) => mapNode(g, n.id, () => n))}
              onDelete={() => {
                change((g) => removeNode(g, selNode.id))
                setSel(null)
              }}
              onClose={() => setSel(null)}
            />
          </div>
        ) : null}
      </div>
    </>
  )
}

/** Stand-in for AI: a reasonable first set of steps for what was asked. */
function aiSteps(ask: string): FNode[] {
  const k = ++seq
  const a = ask.toLowerCase()
  const trig: FNode =
    a.includes("every") || a.includes("morning")
      ? { id: `ai-${k}-t`, type: "trigger", label: "On a schedule", cfg: { when: "Every weekday at 7 AM", gets: ["Run time"] } }
      : { id: `ai-${k}-t`, type: "trigger", label: "When an email arrives", cfg: { when: "New email to an inbox", gets: ["Email subject", "Email body", "Sender", "Attachments"] } }
  return [
    trig,
    { id: `ai-${k}-a`, type: "agent", label: "Work out what's needed", cfg: { agent: "Email and texts", ask: ask || "Read it and decide what to do", outputs: ["Load", "What to do"] } },
    { id: `ai-${k}-l`, type: "lookup", label: "Find the load", cfg: { action: "Get load by PRO", using: "{Load}", outputs: ["Load status", "Customer contact"] } },
    { id: `ai-${k}-e`, type: "email", label: "Reply to the sender", cfg: { to: "{Sender}", subject: "Re: {Email subject}" } },
  ]
}

function countAll(nodes: FNode[]): number {
  return nodes.reduce((s, n) => s + 1 + (n.branches ?? []).reduce((t, b) => t + countAll(b.nodes), 0), 0)
}
