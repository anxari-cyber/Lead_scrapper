"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Send } from "lucide-react";

type Action = "approve" | "send";

const CONFIG: Record<Action, { label: string; busy: string; cls: string; Icon: typeof Send; fail: string }> = {
  approve: {
    label: "Approve email",
    busy: "Approving…",
    cls: "bg-green-600 hover:bg-green-700",
    Icon: CheckCircle2,
    fail: "Could not approve the email.",
  },
  send: {
    label: "Mark as Sent",
    busy: "Saving…",
    cls: "bg-indigo-600 hover:bg-indigo-700",
    Icon: Send,
    fail: "Could not mark the lead as sent.",
  },
};

export default function StageActionButton({
  id,
  action,
  compact = false,
}: {
  id: string;
  action: Action;
  compact?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const c = CONFIG[action];

  async function run() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/leads/${id}/${action}`, { method: "POST" }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res || !res.ok) setError((data as { error?: string }).error ?? c.fail);
    router.refresh();
  }

  return (
    <span className="inline-flex flex-col gap-1">
      <button
        type="button"
        onClick={run}
        disabled={busy}
        className={`inline-flex items-center gap-1 rounded-md font-medium text-white disabled:opacity-60 ${c.cls} ${
          compact ? "px-2 py-1 text-xs" : "px-3 py-1.5 text-sm"
        }`}
      >
        <c.Icon className="h-3.5 w-3.5" aria-hidden />
        {busy ? c.busy : compact && action === "approve" ? "Approve" : c.label}
      </button>
      {error && (
        <span role="alert" className="text-xs text-red-700">
          {error}
        </span>
      )}
    </span>
  );
}
