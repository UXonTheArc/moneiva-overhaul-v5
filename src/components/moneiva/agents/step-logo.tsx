import {
  Bot,
  CheckCircle2,
  CircleDot,
  Database,
  GitFork,
  Inbox,
  MessageSquare,
  Phone,
  Repeat,
  Search,
  Split,
  UserCheck,
  Variable,
  Zap,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * Step icons on the canvas, the way today's app shows them (client ask, Dec 31): the logo of the app a step uses
 * (Outlook, the Acme TMS, phone, texts), and a plain icon for the type of step when it uses no outside app.
 * These replace the colored step numbers; the number now sits quietly in gray on the step.
 */
export type App = "outlook" | "tms" | "phone" | "sms"

export const APP_NAME: Record<App, string> = { outlook: "Outlook", tms: "Acme TMS", phone: "Phone", sms: "Texts" }

/** Which app a step uses, read from its words. Mockup shortcut: real steps would store their integration. */
export function appFromText(text: string): App | undefined {
  const t = text.toLowerCase()
  if (/\b(text|texts|sms)\b/.test(t) && !/email/.test(t)) return "sms"
  if (/\bemail|e-mail|reply|replies|inbox|@example/.test(t)) return "outlook"
  if (/\bacme\b|\btms\b/.test(t)) return "tms"
  if (/\bcall(s|ed|ing)?\b|phone/.test(t)) return "phone"
  return undefined
}

const KIND_ICON: Record<string, LucideIcon> = {
  "Starts when": Zap,
  Agent: Bot,
  Check: GitFork,
  Question: GitFork,
  "Choose a path": Split,
  Approval: UserCheck,
  Action: CheckCircle2,
  Record: Database,
  Remember: Variable,
  "Look up": Search,
  "Send a text": MessageSquare,
  Checkpoint: CircleDot,
  Finish: CheckCircle2,
  Loop: Repeat,
  "Needs you": Inbox,
}

/** The four-square mark Outlook steps carry in today's app. */
function OutlookMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden>
      <rect x="1" y="1" width="6.5" height="6.5" fill="#f25022" />
      <rect x="8.5" y="1" width="6.5" height="6.5" fill="#7fba00" />
      <rect x="1" y="8.5" width="6.5" height="6.5" fill="#00a4ef" />
      <rect x="8.5" y="8.5" width="6.5" height="6.5" fill="#ffb900" />
    </svg>
  )
}

export function AppLogo({ app, className }: { app: App; className?: string }) {
  const box = cn("grid size-7 flex-none place-items-center rounded-md border bg-white dark:bg-zinc-900", className)
  if (app === "outlook")
    return (
      <span className={box} title={APP_NAME[app]}>
        <OutlookMark className="size-3.5" />
      </span>
    )
  if (app === "tms")
    return (
      <span className={cn(box, "border-transparent bg-[#9f1d20] text-[9px] font-bold tracking-tight text-white dark:bg-[#9f1d20]")} title={APP_NAME[app]}>
        ACME
      </span>
    )
  const Icon = app === "phone" ? Phone : MessageSquare
  return (
    <span className={cn(box, "border-transparent bg-[#16a34a] text-white dark:bg-[#16a34a]")} title={APP_NAME[app]}>
      <Icon className="size-3.5" />
    </span>
  )
}

/** App logo when the step uses an outside app, otherwise a quiet icon for the kind of step. */
export function StepIcon({ kind, text, className }: { kind: string; text: string; className?: string }) {
  const app = kind === "Agent" || kind === "Check" || kind === "Question" || kind === "Record" || kind === "Checkpoint" || kind === "Remember" ? undefined : appFromText(text)
  if (app) return <AppLogo app={app} className={className} />
  const Icon = KIND_ICON[kind] ?? CircleDot
  return (
    <span
      className={cn(
        "grid size-7 flex-none place-items-center rounded-md",
        kind === "Starts when" ? "bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900" : "bg-muted text-muted-foreground",
        className
      )}
    >
      <Icon className="size-3.5" />
    </span>
  )
}
