import { Suspense } from "react"

import { ScratchWorkflow } from "@/components/moneiva/agents/scratch-workflow"
import { Page } from "@/components/moneiva/page-header"

export default function NewWorkflowPage() {
  return (
    <Page title="New workflow">
      {/* Suspense: the draft's first history entry is stamped with the time you opened it. */}
      <Suspense>
        <ScratchWorkflow />
      </Suspense>
    </Page>
  )
}
