"use client"

import { useEffect, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { Braces, ChevronDown, CircleCheck, Copy, FileStack, History, MoreVertical, Sparkles, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { CAN, useRole } from "@/lib/moneiva/roles"
import { cn } from "@/lib/utils"

export type HistoryEntry = { id: string | number; title: string; when: string; by: string; note: string; record: unknown; live?: boolean }

/** Mock history for a workflow that already exists, from who last changed it and when. */
export function historyFor(o: { name: string; updated?: { when: string; by: string }; draft?: boolean; record: unknown }): HistoryEntry[] {
  const u = o.updated ?? { when: "Dec 12", by: "Jordan Lee" }
  const list: HistoryEntry[] = []
  if (o.draft) list.push({ id: "draft", title: "Saved workflow draft", when: u.when, by: u.by, note: "Changes saved but not published yet.", record: o.record })
  list.push({ id: "pub", title: "Published", when: o.draft ? "Dec 18" : u.when, by: o.draft ? "Jordan Lee" : u.by, note: "The version that runs now.", record: o.record, live: true })
  list.push({ id: "first", title: "Saved workflow draft", when: "Nov 20", by: "Moneiva team", note: "Initial recorded version.", record: { name: o.name, steps: [] } })
  return list
}

/** Puts a control in the top bar's upper right, beside Explain this page, so it sits in the same spot on every page. */
export function TopBarAction({ children }: { children: ReactNode }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  useEffect(() => {
    // The slot lives in TopBar, outside this tree, so it can only be found after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSlot(document.getElementById("topbar-actions"))
  }, [])
  return slot ? createPortal(children, slot) : null
}

/**
 * The client's workflow tools, in our layout: Ask AI for Help, Workflow audit (checkmark), History and a ⋮ menu
 * with Draft revisions, Duplicate, Edit JSON and Delete. Turning a workflow on or off stays with our status control.
 */
export function WorkflowTools({
  name,
  record,
  history,
  onJson,
  onAsk,
  askLead = "Say what to add or change. AI makes the steps on the canvas for you to check before anything runs.",
  onDelete,
  extraMenu,
}: {
  name: string
  record: () => unknown
  history: HistoryEntry[]
  onJson?: (v: unknown) => void
  onAsk?: (ask: string) => void
  askLead?: string
  onDelete?: () => void
  extraMenu?: ReactNode
}) {
  const can = CAN[useRole()]
  const [sheet, setSheet] = useState<null | "audit" | "history" | "ai">(null)
  const [json, setJson] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  return (
    <>
      {can.edit ? (
        <TopBarAction>
          <button
            type="button"
            onClick={() => setSheet("ai")}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
          >
            <Sparkles className="size-3.5 text-blue-600" /> Ask AI for Help
          </button>
        </TopBarAction>
      ) : null}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline" size="icon" onClick={() => setSheet("audit")} aria-label="Workflow audit">
            <CircleCheck />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Workflow audit</TooltipContent>
      </Tooltip>
      <Button variant="outline" onClick={() => setSheet("history")}>
        <History /> History
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" aria-label="More actions" className="data-[state=open]:bg-accent">
            <MoreVertical />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem onSelect={() => setSheet("history")}>
            <FileStack /> Draft revisions
          </DropdownMenuItem>
          {can.edit ? (
            <>
              <DropdownMenuItem onSelect={() => toast.success(`Copy made: ${name} (copy)`, { description: "It opens as a draft, turned off." })}>
                <Copy /> Duplicate
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setJson(JSON.stringify(record(), null, 2))}>
                <Braces /> Edit JSON
              </DropdownMenuItem>
            </>
          ) : null}
          {extraMenu}
          {can.edit ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(true)}>
                <Trash2 /> Delete
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <AuditSheet open={sheet === "audit"} onClose={() => setSheet(null)} />
      <HistorySheet open={sheet === "history"} onClose={() => setSheet(null)} history={history} />
      <AskAiSheet
        open={sheet === "ai"}
        onClose={() => setSheet(null)}
        lead={askLead}
        onAsk={(ask) => {
          setSheet(null)
          if (onAsk) onAsk(ask)
          else toast.success("AI drafted the change", { description: "Press Edit canvas to review it. Nothing changes until you publish." })
        }}
      />

      <Dialog open={json !== null} onOpenChange={(o) => !o && setJson(null)}>
        <DialogContent className="sm:max-w-[640px]">
          <DialogHeader>
            <DialogTitle>Edit JSON</DialogTitle>
            <DialogDescription>The workflow as data, for people who know the format. Most changes are easier on the canvas.</DialogDescription>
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
                  setJson(null)
                  if (onJson) onJson(v)
                  else toast.success("Saved as a draft", { description: "Publish it from Edit canvas when it's ready." })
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
            <DialogDescription>The workflow and its history go away. This can&apos;t be undone. To keep it but stop it running, turn it off instead.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleting(false)}>
              Keep it
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setDeleting(false)
                if (onDelete) onDelete()
                else toast(`${name} would be deleted`, { description: "Deleting isn't part of this mockup." })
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
function HistorySheet({ open, onClose, history }: { open: boolean; onClose: () => void; history: HistoryEntry[] }) {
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
              <p className="flex items-center gap-2 font-medium">
                {h.title}
                {h.live ? <span className="rounded-full border border-green-200 bg-green-50 px-2 text-[11px] font-medium text-green-800 dark:border-green-900 dark:bg-green-950 dark:text-green-200">Live now</span> : null}
              </p>
              <p className="text-[13px] text-muted-foreground">
                {h.when} by {h.by}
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
                  <pre className="max-h-64 overflow-auto rounded-md bg-muted p-3 text-[11px] leading-relaxed">{JSON.stringify(h.record, null, 2)}</pre>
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
function AskAiSheet({ open, onClose, lead, onAsk }: { open: boolean; onClose: () => void; lead: string; onAsk: (ask: string) => void }) {
  const [ask, setAsk] = useState("")
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle className="flex items-center gap-2">
            <Sparkles className="size-5 text-blue-600" /> Ask AI for Help
          </SheetTitle>
          <SheetDescription>{lead}</SheetDescription>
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
              onAsk(ask.trim())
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
