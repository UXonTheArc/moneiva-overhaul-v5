"use client"

import type { ReactNode } from "react"
import { Eye, LogOut, UserRound } from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import {
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu"
import { CAN, ROLES, ROLE_HINT, ROLE_LABEL, setRole, useRole, type Role } from "@/lib/moneiva/roles"

function pick(r: Role) {
  setRole(r)
  toast(r === "internal" ? "Viewing as Moneiva Team" : `Viewing as ${ROLE_LABEL[r]}`, { description: ROLE_HINT[r] })
}

/**
 * The account menu, laid out like the real app (Dec 31): who you are, View as (Moneiva / Admin / Viewer), Account, Log out.
 */
export function AccountMenuItems() {
  const role = useRole()
  return (
    <>
      <DropdownMenuLabel className="flex items-center gap-2.5 py-2 font-normal">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-blue-600 text-xs font-semibold text-white">TM</span>
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-[13px] font-medium">Taylor Morgan</span>
          <span className="truncate text-[11px] text-muted-foreground">taylor@example.test</span>
        </span>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <Eye />
          View as
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent className="w-64">
          <DropdownMenuRadioGroup value={role} onValueChange={(v) => pick(v as Role)}>
            {ROLES.map((r) => (
              <DropdownMenuRadioItem key={r} value={r} className="items-start">
                <span className="flex flex-col">
                  <span>{ROLE_LABEL[r]}</span>
                  <span className="text-xs text-muted-foreground">{ROLE_HINT[r].split(". ")[1]}</span>
                </span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <DropdownMenuItem onSelect={() => toast("Account settings aren't part of this mockup.")}>
        <UserRound />
        Account
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => toast("Logging out isn't part of this mockup.")}>
        <LogOut />
        Log out
      </DropdownMenuItem>
    </>
  )
}

/** Only in the Moneiva team view: a purple badge centered in the top bar, so nobody forgets which view they're in. */
export function TeamBadge({ className }: { className?: string }) {
  const role = useRole()
  if (role !== "internal") return null
  return (
    <span
      className={cn(
        "pointer-events-none inline-flex h-7 items-center gap-1.5 rounded-full border border-violet-300 bg-violet-50 px-3 text-[13px] font-medium whitespace-nowrap text-violet-800 dark:border-violet-800 dark:bg-violet-950 dark:text-violet-200",
        className
      )}
    >
      <Eye className="size-3.5" />
      Viewing as Moneiva Team
    </span>
  )
}

/** Shows its children only to roles that can make changes (Viewers only look). */
export function EditOnly({ children }: { children: ReactNode }) {
  return CAN[useRole()].edit ? <>{children}</> : null
}
