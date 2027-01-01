"use client"

import { useEffect, useRef } from "react"
import { useSidebar } from "@/components/ui/sidebar"

/**
 * While a canvas step's side panel is open, fold the main nav to icons so the canvas keeps its room.
 * When the panel closes, the nav comes back only if it was open before (and we were the ones who closed it).
 */
export function useCollapseNavWhile(active: boolean) {
  const { open, setOpen } = useSidebar()
  const closedByUs = useRef(false)
  // setOpen changes identity whenever open changes, so keep both in refs and key the effects on `active` only.
  const nav = useRef({ open, setOpen })
  useEffect(() => {
    nav.current = { open, setOpen }
  }, [open, setOpen])

  useEffect(() => {
    if (active) {
      if (nav.current.open) {
        closedByUs.current = true
        nav.current.setOpen(false)
      }
    } else if (closedByUs.current) {
      closedByUs.current = false
      nav.current.setOpen(true)
    }
  }, [active])

  // Leaving the page with the panel open still gives the nav back.
  useEffect(
    () => () => {
      if (closedByUs.current) nav.current.setOpen(true)
    },
    []
  )
}
