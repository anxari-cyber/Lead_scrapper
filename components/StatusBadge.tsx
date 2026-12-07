import { Loader2, AlertTriangle, CheckCircle2, Circle } from "lucide-react";
import type { AgentStatus } from "@/lib/types";

const STYLES: Record<AgentStatus, { label: string; cls: string; Icon: typeof Circle }> = {
  IDLE: { label: "Idle", cls: "bg-slate-100 text-slate-600", Icon: Circle },
  RUNNING: { label: "Agent running", cls: "bg-blue-100 text-blue-700", Icon: Loader2 },
  FAILED: { label: "Failed", cls: "bg-red-100 text-red-700", Icon: AlertTriangle },
  DONE: { label: "Agent done", cls: "bg-green-100 text-green-700", Icon: CheckCircle2 },
};

export default function StatusBadge({ status }: { status: AgentStatus }) {
  const { label, cls, Icon } = STYLES[status];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>
      <Icon className={`h-3 w-3 ${status === "RUNNING" ? "animate-spin" : ""}`} aria-hidden />
      {label}
    </span>
  );
}

export function ScoreBadge({ score }: { score: number | null }) {
  if (score == null) return <span className="text-xs text-slate-400">No score yet</span>;
  const cls = score >= 7 ? "bg-green-100 text-green-800" : score >= 4 ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-800";
  return <span className={`rounded px-2 py-0.5 text-xs font-semibold ${cls}`}>Score {score}/10</span>;
}
