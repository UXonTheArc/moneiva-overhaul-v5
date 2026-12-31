"use client"

import { ArrowRight, Brain, Plus } from "lucide-react"
import Link from "next/link"

import { PageHeader } from "@/components/moneiva/page-header"
import { EditOnly } from "@/components/moneiva/role-switch"
import { Button } from "@/components/ui/button"
import { LEARNING_AGENTS, TASK_AGENTS, type Agent } from "@/lib/moneiva/agents-data"
import { addNewAgent, useNewAgents } from "@/lib/moneiva/new-agents-store"

import { AgentsTable } from "./agents-table"
import { CreateAgentDialog, type CreatedAgent } from "./create-agent-dialog"
import { useQuery } from "./use-query"

export function AgentsList() {
  const q = useQuery()
  const createOpen = q.get("create") === "1"
  // Agents made on this visit. Mockup only: they go away when you leave the agent pages.
  const created = useNewAgents().map((n) => n.agent)
  const onCreated = (c: CreatedAgent) => {
    const id = `new-${Date.now().toString(36)}`
    addNewAgent({
      agent: {
        ...TASK_AGENTS[0],
        id: id as Agent["id"],
        name: c.name,
        kind: c.kind,
        status: "off",
        team: c.team,
        address: c.address,
        channel: `${{ email: "Email", inbound: "Inbound calls", outbound: "Outbound calls", files: "Files" }[c.kind]} · ${c.address}`,
        desc: c.desc,
        error: undefined,
        today: "0",
        todayLabel: { email: "emails today", inbound: "calls today", outbound: "calls today", files: "files today" }[c.kind],
        needs: "",
        workflow: c.start,
        href: `/agents/new?id=${id}`,
        who: c.job.who,
        goal: c.job.goal,
        may: c.job.may,
        mayNot: c.job.mayNot,
      },
      flow: c.steps,
    })
  }

  return (
    <>
      <PageHeader
        title="Task agents"
        description="Task agents follow a script you set, and workflows decide when they run. Open one to change who it is, what it says, and how it runs."
        actions={
          <EditOnly>
            <Button onClick={() => q.set({ create: "1" })}>
              <Plus /> Create agent
            </Button>
          </EditOnly>
        }
      />
      <AgentsTable
        extra={created.map((a) => ({
          id: a.id,
          name: a.name,
          kind: a.kind,
          status: a.status,
          channel: a.channel,
          team: a.team,
          today: 0,
          todayLabel: a.todayLabel,
          runs: a.workflow,
          href: a.href,
          fresh: true,
        }))}
      />
      <Link
        href="/operator"
        className="flex flex-wrap items-center gap-3 rounded-xl border bg-muted/40 px-5 py-4 transition-colors hover:bg-muted"
      >
        <Brain className="size-5 flex-none text-muted-foreground" aria-hidden />
        <span className="min-w-0 flex-[1_1_320px] text-[13px] text-muted-foreground">
          <span className="font-medium text-foreground">Looking for {LEARNING_AGENTS.map((a) => a.name).join(" or ")}?</span> Those are
          learning agents. They belong to the Operator and learn from your team, so they live under Operator.
        </span>
        <span className="inline-flex items-center gap-1 text-[13px] font-medium">
          Open the Operator <ArrowRight className="size-3.5" />
        </span>
      </Link>
      <CreateAgentDialog open={createOpen} onOpenChange={(o) => q.set({ create: o ? "1" : null })} onCreated={onCreated} />
    </>
  )
}
