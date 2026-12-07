import { CheckCircle2, XCircle, PlayCircle, Info } from "lucide-react";
import type { ActivityLog, LogStatus } from "@/lib/types";

const ICONS: Record<LogStatus, { Icon: typeof Info; cls: string; label: string }> = {
  STARTED: { Icon: PlayCircle, cls: "text-blue-600", label: "Started" },
  SUCCEEDED: { Icon: CheckCircle2, cls: "text-green-600", label: "Succeeded" },
  FAILED: { Icon: XCircle, cls: "text-red-600", label: "Failed" },
  INFO: { Icon: Info, cls: "text-slate-500", label: "Info" },
};

const STEP_LABELS: Record<ActivityLog["step"], string> = {
  PIPELINE: "Pipeline",
  RESEARCH: "Research",
  SCORE: "Score",
  DRAFT: "Draft email",
  REVIEW: "Human review",
};

export default function ActivityLogList({ logs }: { logs: ActivityLog[] }) {
  if (logs.length === 0) return <p className="text-sm text-slate-400">No activity yet.</p>;
  return (
    <ol className="space-y-3">
      {logs.map((log) => {
        const { Icon, cls, label } = ICONS[log.status];
        return (
          <li key={log.id} className="flex gap-3">
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${cls}`} aria-hidden />
            <div className="min-w-0 text-sm">
              <p className="font-medium">
                {STEP_LABELS[log.step]} — <span className={cls}>{label}</span>
              </p>
              <time dateTime={log.createdAt} className="block text-xs text-slate-500">
                {new Date(log.createdAt).toLocaleString("en-US", { timeZone: "UTC" })} UTC
              </time>
              <p className="whitespace-pre-wrap text-slate-700">{log.message}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
