import { AUTOMATIONS, NODES, SIMPLE_FLOWS, type AutomationRow } from "./automations-data"
import { countNodes, graphOf } from "./flow-nodes"
import { PHONE_CHECK, type FlowItem } from "./phone-check-data"
import { multiFlowById } from "./workflow-parts-data"

/** How many steps a workflow has, counted from the same data its canvas draws, so the two always agree. */
const countItems = (items: FlowItem[]): number =>
  items.reduce((n, it) => n + ("step" in it ? 1 : it.split.branches.reduce((t, b) => t + countItems(b.path), 0)), 0)

/** Workflows with no canvas in this mockup (old or archived ones). */
const NO_CANVAS: Record<string, number> = { "bol-old": 4, dedup: 3, holiday: 2 }

export function stepsFor(r: AutomationRow): number {
  if (r.steps !== undefined) return r.steps
  const multi = multiFlowById(r.id)
  if (multi) return multi.parts.reduce((n, p) => n + countNodes(graphOf(multi.id, p, multi.parts)), 0)
  if (r.id === "osd") return Object.keys(NODES).length
  if (r.id === "phonecheck") return countItems(PHONE_CHECK)
  const f = SIMPLE_FLOWS[r.id]
  if (f) return f.steps.length + (f.branch ? 1 + f.branch.yes.length + f.branch.no.length : 0) + (f.tail?.length ?? 0)
  return NO_CANVAS[r.id] ?? 0
}

/** For workflows joined in this visit: the parts' steps added up. */
export const stepsOfIds = (ids: string[]) => ids.reduce((n, id) => n + stepsFor(AUTOMATIONS.find((a) => a.id === id)!), 0)
