"use client"

import { useSyncExternalStore } from "react"

/**
 * Who is using the app: someone on the Moneiva team (internal) or a client's user (external).
 * Everything that differs between them is decided by CAN below, so the split is easy to change.
 * Jake, Dec 21: both build with AI and templates; internal building goes deeper (which AI agent
 * runs underneath, models, steps clients never see). More detail expected after a client meeting.
 */
export type Role = "internal" | "external" | "viewer"

/** Same three choices and names as the real app's View as menu (Dec 31): Moneiva, Admin, Viewer. */
export const ROLES: Role[] = ["internal", "external", "viewer"]
export const ROLE_LABEL: Record<Role, string> = { internal: "Moneiva", external: "Admin", viewer: "Viewer" }
export const ROLE_HINT: Record<Role, string> = {
  internal: "Moneiva team. Builds and tunes everything, including the AI underneath",
  external: "Client admin. Builds with AI and templates",
  viewer: "Client viewer. Sees everything, changes nothing",
}

export const CAN: Record<Role, {
  /** Pick the AI agent and model that run underneath an agent or an AI step. */
  pickEngine: boolean
  /** See and use Moneiva's own AI agents in workflow steps. */
  internalAgents: boolean
  /** Add the technical step types (call an API, run a script, search memory). */
  internalSteps: boolean
  /** New workflow: start from a blank canvas. */
  scratch: boolean
  /** New workflow: combine workflows you already have. */
  combine: boolean
  /** Retries, timeouts and other run settings on each step. */
  runSettings: boolean
  /** Create agents and workflows, and edit canvases. Viewers only look. */
  edit: boolean
  /** The Moneiva section of the sidebar (platform pages for the Moneiva team). */
  platform: boolean
}> = {
  internal: { pickEngine: true, internalAgents: true, internalSteps: true, scratch: true, combine: true, runSettings: true, edit: true, platform: true },
  external: { pickEngine: false, internalAgents: false, internalSteps: false, scratch: false, combine: false, runSettings: false, edit: true, platform: false },
  viewer: { pickEngine: false, internalAgents: false, internalSteps: false, scratch: false, combine: false, runSettings: false, edit: false, platform: false },
}

/** Moneiva's own AI agents. Clients never see these; they run under the agents clients do see. */
export const ENGINE_AGENTS = [
  { name: "Email reader", for: "email", sub: "Reads and answers email threads" },
  { name: "Voice S2S", for: "call", sub: "Speech to speech for phone calls" },
  { name: "Document reader", for: "files", sub: "Reads BOLs, PODs and rate sheets" },
  { name: "Load matcher", for: "any", sub: "Matches a message to loads in the TMS" },
  { name: "Classifier", for: "any", sub: "Sorts a message into a situation" },
]
export const MODELS = ["Moneiva default", "Fast (cheaper, simpler jobs)", "Deep (slower, harder jobs)"]

const KEY = "moneiva-role"
const EVENT = "moneiva-role"

export function setRole(r: Role) {
  localStorage.setItem(KEY, r)
  window.dispatchEvent(new Event(EVENT))
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb)
  window.addEventListener("storage", cb)
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener("storage", cb)
  }
}

/** The current view. Admin (a client) by default (V5); switch to Moneiva for the team view. */
export function useRole(): Role {
  return useSyncExternalStore(
    subscribe,
    () => {
      const r = localStorage.getItem(KEY)
      return r === "internal" || r === "viewer" ? r : "external"
    },
    () => "external"
  )
}
