"use client"

import type React from "react"
import { useEffect, useRef, useState } from "react"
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
export function useKeepStepVisible(scroller: React.RefObject<HTMLElement | null>, nodeId: string | null, active: boolean, width = 0) {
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
  }, [scroller, nodeId, active, width])
}

const PANEL_KEY = "moneiva-step-panel-w"
export const PANEL_MIN = 300
export const PANEL_MAX = 640
export const PANEL_DEFAULT = 320

/** The step panel's width: narrow by default, dragged wider or narrower by its left edge, remembered on this device. */
export function usePanelWidth() {
  const [w, setW] = useState(PANEL_DEFAULT)
  useEffect(() => {
    const saved = Number(localStorage.getItem(PANEL_KEY))
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the saved width once after mount (no SSR mismatch)
    if (saved) setW(Math.min(PANEL_MAX, Math.max(PANEL_MIN, saved)))
  }, [])
  const set = (n: number) => {
    const v = Math.round(Math.min(PANEL_MAX, Math.max(PANEL_MIN, n)))
    setW(v)
    localStorage.setItem(PANEL_KEY, String(v))
  }
  return [w, set] as const
}

/** The grab strip on the panel's left edge. Drag to resize, arrow keys for small steps, double-click to reset. */
export function PanelResizer({ width, onWidth }: { width: number; onWidth: (n: number) => void }) {
  const drag = useRef<{ x: number; w: number } | null>(null)
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize step details"
      aria-valuemin={PANEL_MIN}
      aria-valuemax={PANEL_MAX}
      aria-valuenow={width}
      tabIndex={0}
      title="Drag to resize. Double-click to reset."
      onPointerDown={(e) => {
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { x: e.clientX, w: width }
      }}
      onPointerMove={(e) => {
        if (drag.current) onWidth(drag.current.w + (drag.current.x - e.clientX))
      }}
      onPointerUp={() => (drag.current = null)}
      onDoubleClick={() => onWidth(PANEL_DEFAULT)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") onWidth(width + 20)
        if (e.key === "ArrowRight") onWidth(width - 20)
      }}
      className="group absolute inset-y-3 -left-3 z-10 hidden w-3 cursor-col-resize items-center justify-center outline-none lg:flex lg:items-start lg:pt-24"
    >
      <span className="h-10 w-1 rounded-full bg-zinc-300 transition group-hover:h-16 group-hover:bg-blue-500 group-focus-visible:bg-blue-500 dark:bg-zinc-600" />
    </div>
  )
}
