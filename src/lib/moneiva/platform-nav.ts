import {
  Activity,
  BrainCircuit,
  Building2,
  ChartLine,
  CircleHelp,
  FileText,
  Gauge,
  Mail,
  Network,
  Package,
  Phone,
  PhoneForwarded,
  Radar,
  ScrollText,
  SlidersHorizontal,
  Snowflake,
  Sparkle,
  Wrench,
  type LucideIcon,
} from "lucide-react"

/**
 * The Moneiva section of the sidebar: platform pages only the Moneiva team sees.
 * Same pages, order and names as the real app (Jake's screenshot, Dec 31). None are designed in this mockup.
 */
export const PLATFORM_NAV: { slug: string; title: string; icon: LucideIcon; about: string }[] = [
  { slug: "system-status", title: "System Status", icon: Activity, about: "Health of every service the agents run on." },
  { slug: "platform-activity", title: "Platform Activity", icon: ScrollText, about: "Everything that ran, across every client." },
  { slug: "llm-analytics", title: "LLM Analytics", icon: ChartLine, about: "Model calls, cost and speed." },
  { slug: "ask-ai-shares", title: "Ask AI shares", icon: Sparkle, about: "Answers people shared from Ask AI." },
  { slug: "memory-graph", title: "Memory Graph", icon: Network, about: "What the Operator knows and how it connects." },
  { slug: "monitors", title: "Monitors", icon: Radar, about: "Alerts that watch for problems." },
  { slug: "transaction-counters", title: "Transaction Counters", icon: Gauge, about: "Usage counted for billing." },
  { slug: "transfer", title: "Transfer", icon: Package, about: "Move agents and workflows between clients." },
  { slug: "business-transactions", title: "Business Transactions", icon: Mail, about: "Every business message sent and received." },
  { slug: "catalog", title: "Catalog", icon: FileText, about: "Templates, step types and agents clients can use." },
  { slug: "organizations", title: "Organizations", icon: Building2, about: "Every client account." },
  { slug: "config-secrets", title: "Config / Secrets", icon: SlidersHorizontal, about: "Platform settings and keys." },
  { slug: "phone-numbers", title: "Phone Numbers", icon: Phone, about: "Numbers the voice agents answer and call from." },
  { slug: "destination-phones", title: "Destination Phones", icon: PhoneForwarded, about: "Where calls get handed to a person." },
  { slug: "voice-s2s-help", title: "Voice S2S Help", icon: CircleHelp, about: "Help for the speech-to-speech voice engine." },
  { slug: "ers-test", title: "ERS Test", icon: Wrench, about: "Test bench." },
  { slug: "dot-brain", title: "DOT Brain", icon: BrainCircuit, about: "Carrier and DOT data lookups." },
  { slug: "snowflake", title: "Snowflake", icon: Snowflake, about: "Data warehouse export." },
]
