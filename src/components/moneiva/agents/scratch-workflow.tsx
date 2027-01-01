"use client"

import { useRouter } from "next/navigation"
import { useRef, useState, type CSSProperties } from "react"
import {
  Braces,
  CalendarClock,
  ChevronDown,
  CircleCheck,
  CircleX,
  Clock,
  Copy,
  FileStack,
  FolderInput,
  GitBranch,
  Hand,
  History,
  Mail,
  MoreVertical,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Undo2,
  Workflow,
} from "lucide-react"
import { toast } from "sonner"

import { PanelResizer, useCollapseNavWhile, useKeepStepVisible, usePanelWidth } from "@/components/moneiva/use-collapse-nav"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { FNode, NodeType } from "@/lib/moneiva/flow-nodes"
import { cn } from "@/lib/utils"

import { PartGraph, StepPanel, findNode, mapList, mapNode, newNode, pathTo, removeNode } from "./flow-graph"

/** What can start a workflow. Picking one puts the first step on the blank canvas. */
const STARTERS: { icon: React.ElementType; label: string; when: string; gets: string[] }[] = [
  { icon: Mail, label: "When an email arrives", when: "New email to an inbox", gets: ["Email subject", "Email body", "Sender", "Attachments"] },
  { icon: CalendarClock, label: "On a schedule", when: "Every hour, 6 AM to 8 PM", gets: ["Run time"] },
  { icon: GitBranch, label: "When other workflows call it", when: "Called by another workflow", gets: ["Item from the caller"] },
  { icon: FolderInput, label: "When a file is added", when: "New file in a folder", gets: ["File name", "File link"] },
  { icon: Hand, label: "Run it by hand", when: "Someone presses Run", gets: ["Started by"] },
]

type Saved = { id: number; title: string; at: Date; note: string; nodes: FNode[]; name: string }
const ME = "Taylor Morgan"
const fmt = (d: Date) => d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", second: "2-digit" })

let seq = 0

/**
 * A new workflow from scratch, laid out like the client's editor: draft badges, Cancel edit / Save / Publish,
 * undo, the schedule switch, Workflow audit, History and a menu. The canvas starts empty with "Add your first node".
 */
export function ScratchWorkflow() {
  const router = useRouter()
  const [name, setName] = useState("Untitled workflow")
  const [nodes, setNodes] = useState<FNode[]>([])
  const [undo, setUndo] = useState<FNode[][]>([])
  const [dirty, setDirty] = useState(false)
  const [published, setPublished] = useState(false)
  const [scheduled, setScheduled] = useState(false)
  const [sel, setSel] = useState<string | null>(null)
  const [sheet, setSheet] = useState<null | "audit" | "history" | "ai">(null)
  const [json, setJson] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [history, setHistory] = useState<Saved[]>(() => [{ id: 0, title: "Saved workflow draft", at: new Date(), note: "Initial recorded version.", nodes: [], name: "Untitled workflow" }])

  const change = (fn: (g: FNode[]) => FNode[]) => {
    setUndo((u) => [...u.slice(-19), nodes])
    setNodes(fn)
    setDirty(true)
  }
  const record = (title: string, note: string) => setHistory((h) => [{ id: ++seq, title, at: new Date(), note, nodes, name }, ...h])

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
  const unpublished = dirty || !published

  return (
    <>
      {/* Status rows, as in the client's editor */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-800 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-200">Editing draft</span>
            {unpublished ? (
              <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">Unpublished changes</span>
            ) : null}
            <span className="text-muted-foreground">{dirty ? "Unsaved changes" : "Autosave ready"}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className={cn("size-2 rounded-full", published ? "bg-green-600" : "bg-amber-500")} />
            <span className={cn("font-medium", published ? "text-green-700 dark:text-green-400" : "text-amber-700 dark:text-amber-400")}>{published ? "Live" : "Not active"}</span>
            <span className="text-muted-foreground">Next run: {published && scheduled ? "in 12 minutes" : "Never"}</span>
          </div>
        </div>
        <Button variant="outline" onClick={() => setSheet("ai")}>
          <Sparkles className="text-blue-600" /> Ask AI for Help
        </Button>
      </div>

      <div className="-mt-2 flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <input
            aria-label="Workflow name"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setDirty(true)
            }}
            className="-mx-1 w-[min(420px,100%)] rounded-md bg-transparent px-1 text-2xl font-semibold tracking-tight outline-none hover:bg-muted focus:bg-muted"
          />
          <p className="text-sm text-muted-foreground">A custom workflow built from scratch{steps ? ` · ${steps} step${steps === 1 ? "" : "s"}` : ""}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => router.push("/workflows")}>
            <CircleX /> Cancel edit
          </Button>
          <Button
            variant="outline"
            disabled={!dirty}
            onClick={() => {
              setDirty(false)
              record("Saved workflow draft", `${steps} step${steps === 1 ? "" : "s"}.`)
              toast.success("Draft saved", { description: "Publish it when it's ready to run." })
            }}
          >
            Save
          </Button>
          <Button
            disabled={!nodes.length}
            onClick={() => {
              setDirty(false)
              setPublished(true)
              record("Published", `${steps} step${steps === 1 ? "" : "s"} went live.`)
              toast.success(`${name} is published`, { description: scheduled ? "It runs on its schedule." : "Turn on Scheduled or start it from another workflow." })
            }}
          >
            <Send /> Publish
          </Button>
          <IconTip label="Undo">
            <Button
              variant="outline"
              size="icon"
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
          </IconTip>
          <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm">
            <Clock className="size-4 text-muted-foreground" /> Scheduled
            <Switch checked={scheduled} onCheckedChange={setScheduled} aria-label="Scheduled" />
          </label>
          <IconTip label="Workflow audit">
            <Button variant="outline" size="icon" onClick={() => setSheet("audit")} aria-label="Workflow audit">
              <CircleCheck />
            </Button>
          </IconTip>
          <Button variant="outline" onClick={() => setSheet("history")}>
            <History /> History
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" aria-label="More">
                <MoreVertical />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onSelect={() => setSheet("history")}>
                <FileStack /> Draft revisions
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => toast.success(`Copy made: ${name} (copy)`, { description: "It opens as a draft next to this one." })}>
                <Copy /> Duplicate
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setJson(JSON.stringify({ name, steps: nodes }, null, 2))}>
                <Braces /> Edit JSON
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(true)}>
                <Trash2 /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className={cn("grid items-start gap-4", panelOpen && "lg:grid-cols-[minmax(0,1fr)_var(--panel-w)]")} style={{ "--panel-w": `${panelW}px` } as CSSProperties}>
        <div
          ref={scroller}
          className="relative min-h-[560px] overflow-auto rounded-xl border bg-zinc-50 bg-[radial-gradient(#e4e4e7_1px,transparent_1px)] bg-size-[16px_16px] py-8 [contain:inline-size] dark:bg-zinc-900 dark:bg-[radial-gradient(#3f3f46_1px,transparent_1px)]"
        >
          {nodes.length ? (
            <div className="mx-auto flex w-max flex-col items-center">
              <PartGraph nodes={nodes} parts={[]} editing selected={sel} onSelect={setSel} onInsert={insert} />
              <span className="-mt-1 text-xs text-muted-foreground">Use + to add a step</span>
            </div>
          ) : (
            <div className="grid min-h-[500px] place-items-center">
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

      <AuditSheet open={sheet === "audit"} onClose={() => setSheet(null)} />
      <HistorySheet open={sheet === "history"} onClose={() => setSheet(null)} history={history} />
      <AskAiSheet
        open={sheet === "ai"}
        onClose={() => setSheet(null)}
        empty={!nodes.length}
        onSuggest={(made) => {
          change((g) => (g.length ? [...g, ...made.filter((n) => n.type !== "trigger")] : made))
          setSheet(null)
          toast.success(nodes.length ? "AI added steps to the end" : "AI started your workflow", { description: "Click any step to check or change it." })
        }}
      />

      <Dialog open={json !== null} onOpenChange={(o) => !o && setJson(null)}>
        <DialogContent className="sm:max-w-[640px]">
          <DialogHeader>
            <DialogTitle>Edit JSON</DialogTitle>
            <DialogDescription>The workflow as data. For people who know the format; most changes are easier on the canvas.</DialogDescription>
          </DialogHeader>
          <Textarea aria-label="Workflow JSON" value={json ?? ""} onChange={(e) => setJson(e.target.value)} className="h-[360px] font-mono text-xs" />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setJson(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                try {
                  const v = JSON.parse(json ?? "{}")
                  if (Array.isArray(v.steps)) change(() => v.steps)
                  if (typeof v.name === "string") setName(v.name)
                  setJson(null)
                  toast.success("JSON applied")
                } catch {
                  toast.error("That JSON doesn't parse", { description: "Check for a missing comma or bracket." })
                }
              }}
            >
              Apply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleting} onOpenChange={setDeleting}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Delete {name}?</DialogTitle>
            <DialogDescription>The draft and its history go away. This can&apos;t be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleting(false)}>
              Keep it
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                router.push("/workflows")
                toast(`${name} deleted`)
              }}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function countAll(nodes: FNode[]): number {
  return nodes.reduce((s, n) => s + 1 + (n.branches ?? []).reduce((t, b) => t + countAll(b.nodes), 0), 0)
}

function IconTip({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

/** Checkmark button: when to be alerted about this workflow's runs, and where the alerts go. */
function AuditSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [on, setOn] = useState(false)
  const [quiet, setQuiet] = useState(false)
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-xl">
        <SheetHeader className="border-b">
          <SheetTitle className="flex items-center gap-2">
            <CircleCheck className="size-5 text-blue-600" /> Workflow audit
          </SheetTitle>
          <SheetDescription>Get alerted when a run of this workflow fails, is cancelled, or skips a required step.</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-4 p-4">
          <section className="flex flex-col gap-2 rounded-lg border p-4">
            <Label>When a step errors</Label>
            <Select defaultValue="stop">
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="stop">Stop the workflow (default)</SelectItem>
                <SelectItem value="skip">Skip the step and carry on</SelectItem>
                <SelectItem value="needs">Send it to Needs you</SelectItem>
              </SelectContent>
            </Select>
          </section>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-4">
            <Checkbox checked={on} onCheckedChange={(v) => setOn(!!v)} className="mt-0.5" />
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-medium">Turn on audit monitoring</span>
              <span className="text-[13px] text-muted-foreground">Alerts you when a run fails or is cancelled. Add rules below to also flag finished runs that skip required records.</span>
            </span>
          </label>
          <section className="flex flex-col gap-2 rounded-lg border p-4">
            <Label htmlFor="ticks">Alert after this many skipped scheduled runs in a row</Label>
            <Input id="ticks" placeholder="Off" inputMode="numeric" />
            <span className="text-xs text-muted-foreground">Leave it empty to send no alert.</span>
          </section>
          <p className={cn("text-[13px] text-muted-foreground", on && "hidden")}>The settings below work only while audit monitoring is on.</p>
          <div className={cn("flex flex-col gap-4", !on && "pointer-events-none opacity-50")} aria-disabled={!on}>
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-4">
              <Checkbox checked={quiet} onCheckedChange={(v) => setQuiet(!!v)} className="mt-0.5" disabled={!on} />
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">Alert when there&apos;s no activity</span>
                <span className="text-[13px] text-muted-foreground">Tell you when this workflow has no runs during a time window. Add windows for different times, like business hours, nights or weekends.</span>
              </span>
            </label>
            <section className="flex flex-col gap-3">
              <div>
                <p className="text-sm font-medium">Where alerts go</p>
                <p className="text-[13px] text-muted-foreground">Leave these empty to record problems without telling anyone.</p>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="emails">Email addresses</Label>
                <Textarea id="emails" rows={2} placeholder="ops@example.com" disabled={!on} />
                <span className="text-xs text-muted-foreground">One address per line.</span>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="sms">Text message numbers</Label>
                <Textarea id="sms" rows={2} placeholder="+15551234567" disabled={!on} />
                <span className="text-xs text-muted-foreground">One number per line, like +15551234567.</span>
              </div>
            </section>
            <Collapsible className="rounded-lg border">
              <CollapsibleTrigger className="group flex w-full items-center justify-between gap-3 p-4 text-left" disabled={!on}>
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium">Advanced audit rules</span>
                  <span className="text-[13px] text-muted-foreground">Also flag finished runs that skip required steps.</span>
                </span>
                <ChevronDown className="size-4 transition group-data-[state=open]:rotate-180" />
              </CollapsibleTrigger>
              <CollapsibleContent className="border-t p-4 text-[13px] text-muted-foreground">
                No rules yet. Rules name a step that every finished run must pass through, like &ldquo;Log to Activity&rdquo;.
              </CollapsibleContent>
            </Collapsible>
          </div>
        </div>
        <div className="sticky bottom-0 mt-auto flex justify-end gap-2 border-t bg-background p-4">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              onClose()
              toast.success("Audit settings saved")
            }}
          >
            Save
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}

/** History button (and Draft revisions in the menu): every saved version, newest first. */
function HistorySheet({ open, onClose, history }: { open: boolean; onClose: () => void; history: Saved[] }) {
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-2xl">
        <SheetHeader className="border-b">
          <SheetTitle>Change history</SheetTitle>
          <SheetDescription>Saved versions of this workflow. The first one is the latest.</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-3 p-4">
          {history.map((h) => (
            <section key={h.id} className="rounded-lg border p-4">
              <p className="font-medium">{h.title}</p>
              <p className="text-[13px] text-muted-foreground">
                {fmt(h.at)} by {ME}
              </p>
              <Tabs defaultValue="overview" className="mt-3">
                <TabsList variant="line">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="full">Full record</TabsTrigger>
                </TabsList>
                <TabsContent value="overview" className="pt-2 text-[13px] text-muted-foreground">
                  {h.note}
                </TabsContent>
                <TabsContent value="full" className="pt-2">
                  <pre className="max-h-64 overflow-auto rounded-md bg-muted p-3 text-[11px] leading-relaxed">{JSON.stringify({ name: h.name, steps: h.nodes }, null, 2)}</pre>
                </TabsContent>
              </Tabs>
            </section>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  )
}

const AI_IDEAS = ["When an email asks for a POD, find the load and reply with the POD attached.", "Every morning, list pickups not confirmed yet and send them to Needs you.", "When a load is late, email the customer a new ETA."]

/** "Ask AI for Help": say what you want and AI puts the steps on the canvas for you to check. */
function AskAiSheet({ open, onClose, empty, onSuggest }: { open: boolean; onClose: () => void; empty: boolean; onSuggest: (n: FNode[]) => void }) {
  const [ask, setAsk] = useState("")
  const make = (): FNode[] => {
    const k = ++seq
    const a = ask.toLowerCase()
    const trig: FNode = a.includes("every") || a.includes("morning")
      ? { id: `ai-${k}-t`, type: "trigger", label: "On a schedule", cfg: { when: "Every weekday at 7 AM", gets: ["Run time"] } }
      : { id: `ai-${k}-t`, type: "trigger", label: "When an email arrives", cfg: { when: "New email to an inbox", gets: ["Email subject", "Email body", "Sender", "Attachments"] } }
    return [
      trig,
      { id: `ai-${k}-a`, type: "agent", label: "Work out what's needed", cfg: { agent: "Email and texts", ask: ask.trim() || "Read it and decide what to do", outputs: ["Load", "What to do"] } },
      { id: `ai-${k}-l`, type: "lookup", label: "Find the load", cfg: { action: "Get load by PRO", using: "{Load}", outputs: ["Load status", "Customer contact"] } },
      { id: `ai-${k}-e`, type: "email", label: "Reply to the sender", cfg: { to: "{Sender}", subject: "Re: {Email subject}" } },
    ]
  }
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle className="flex items-center gap-2">
            <Sparkles className="size-5 text-blue-600" /> Ask AI for Help
          </SheetTitle>
          <SheetDescription>{empty ? "Say what this workflow should do. AI puts the first steps on the canvas for you to check." : "Say what to add or change. AI adds the steps to the end of the canvas."}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-3 p-4">
          <Textarea autoFocus rows={5} aria-label="What should it do?" placeholder="When an email asks for a POD…" value={ask} onChange={(e) => setAsk(e.target.value)} />
          <div className="flex flex-col gap-1.5">
            <span className="text-xs text-muted-foreground">Try one of these</span>
            {AI_IDEAS.map((i) => (
              <button key={i} type="button" onClick={() => setAsk(i)} className="rounded-md border px-3 py-2 text-left text-[13px] hover:bg-muted">
                {i}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-auto flex justify-end gap-2 border-t p-4">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!ask.trim()}
            onClick={() => {
              onSuggest(make())
              setAsk("")
            }}
          >
            <Sparkles /> Make the steps
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
