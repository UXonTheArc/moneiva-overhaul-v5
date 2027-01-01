"use client"

import type React from "react"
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

/**
 * When the step panel opens (and the nav folds), the canvas gets narrower and the clicked step can end up
 * under the panel or off the edge. Once the layout settles, scroll the canvas so that step is in view.
 */
export function useKeepStepVisible(scroller: React.RefObject<HTMLElement | null>, nodeId: string | null, active: boolean) {
  useEffect(() => {
    if (!active || !nodeId) return
    const t = setTimeout(() => {
      const box = scroller.current
      const el = box?.querySelector<HTMLElement>(`[data-node-id="${CSS.escape(nodeId)}"]`)
      if (!box || !el) return
      const b = box.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      const pad = 32
      let dx = 0
      let dy = 0
      if (r.left < b.left + pad || r.right > b.right - pad) dx = r.left + r.width / 2 - (b.left + b.width / 2)
      if (r.top < b.top + pad || r.bottom > b.bottom - pad) dy = r.top + r.height / 2 - (b.top + b.height / 2)
      if (dx || dy) box.scrollBy({ left: dx, top: dy, behavior: "smooth" })
      // The page itself may also need to move for a step below the fold.
      const vr = el.getBoundingClientRect()
      if (vr.bottom > window.innerHeight || vr.top < 0) el.scrollIntoView({ block: "center", behavior: "smooth" })
    }, 320) // the nav and the panel column animate for ~200ms
    return () => clearTimeout(t)
  }, [scroller, nodeId, active])
}
