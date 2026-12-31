import { notFound } from "next/navigation"

import { Page, PageHeader } from "@/components/moneiva/page-header"
import { PLATFORM_NAV } from "@/lib/moneiva/platform-nav"

export function generateStaticParams() {
  return PLATFORM_NAV.map((p) => ({ page: p.slug }))
}

/** A Moneiva team page. Not designed in this mockup, so it only says what it's for. */
export default async function PlatformPage({ params }: { params: Promise<{ page: string }> }) {
  const { page } = await params
  const p = PLATFORM_NAV.find((x) => x.slug === page)
  if (!p) notFound()
  const Icon = p.icon
  return (
    <Page title={p.title}>
      <PageHeader title={p.title} description={p.about} crumbs={[{ label: "Moneiva" }, { label: p.title }]} />
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-16 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
          <Icon className="size-6" />
        </span>
        <p className="font-medium">Only the Moneiva team sees this page</p>
        <p className="max-w-md text-sm text-muted-foreground">It stays as it is in today&apos;s app. It isn&apos;t redesigned in this mockup.</p>
      </div>
    </Page>
  )
}
