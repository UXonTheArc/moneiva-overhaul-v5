import { Page } from "@/components/moneiva/page-header"
import { LEARNING_AGENTS, TASK_AGENTS } from "@/lib/moneiva/agents-data"
import { AgentStrip } from "@/components/moneiva/home/agent-strip"
import { PeriodMenu } from "@/components/moneiva/home/period-menu"
import { Goals, NeedsYou, ReadyForAutopilot, WhatGotDone } from "@/components/moneiva/home/today"
import { KpiCards } from "@/components/moneiva/home/kpi-cards"
import { TabCard } from "@/components/moneiva/home/tab-card"

export default function HomePage() {
  const op = LEARNING_AGENTS.find((a) => a.id === "op")!
  const phone = LEARNING_AGENTS.find((a) => a.id === "phone")!
  const taskCalls = TASK_AGENTS.filter((a) => a.kind === "outbound" || a.kind === "inbound").reduce((n, a) => n + Number(a.today), 0)
  return (
    <Page title="Home">
      {/* Welcome, styled like Minimal's Today: date, greeting, then one line with the day's numbers. */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="mb-1 text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">Friday, October 16</p>
          <h1 className="text-[34px] leading-tight font-bold tracking-tight text-gray-900 sm:text-[40px] dark:text-gray-50">Good morning, Taylor.</h1>
          <p className="mt-2 max-w-2xl text-[17px] leading-relaxed text-muted-foreground">
            The Operator handled <b className="font-semibold text-foreground">{op.today} emails and texts</b> and{" "}
            <b className="font-semibold text-foreground">{phone.today} calls</b> today, and task agents made{" "}
            <b className="font-semibold text-foreground">{taskCalls} calls</b>. <b className="font-semibold text-foreground">86%</b> needed no one, and <b className="font-semibold text-foreground">2 of your 4 goals</b> are on track.
          </p>
        </div>
        <PeriodMenu />
      </div>

      <NeedsYou />

      {/* Are things going well: KPIs first, then the goals your team set. */}
      <TabCard
        label="How it's going"
        tabs={[
          { id: "kpis", label: "KPIs", sub: "This week. Blue is what Moneiva did on its own, orange is where someone stepped in.", link: { label: "Trends and KPIs", href: "/trends" }, content: <KpiCards /> },
          { id: "goals", label: "Your goals", sub: "This week, against the targets your team set.", link: { label: "Edit goals", href: "/trends" }, content: <Goals /> },
        ]}
      />

      {/* What happened: the work, who did it, and what's ready to move up. */}
      <TabCard
        label="The work"
        tabs={[
          { id: "done", label: "What got done", sub: "This week. Up 18% from the week before.", link: { label: "See all activity", href: "/activity" }, content: <WhatGotDone /> },
          { id: "agents", label: "Your agents", sub: "Who did the work. Open one to see how it runs.", content: <AgentStrip /> },
          {
            id: "ready",
            label: "Ready for Autopilot",
            sub: "Situations and workflows climb the same steps. Each one moves up when it reaches its goal and your team says so.",
            link: { label: "See all 23 jobs", href: "/operator" },
            content: <ReadyForAutopilot />,
          },
        ]}
      />
    </Page>
  )
}
