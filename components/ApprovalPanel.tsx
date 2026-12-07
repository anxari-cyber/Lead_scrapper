import { Lock } from "lucide-react";
import type { Lead } from "@/lib/types";
import CopyEmailButton from "./CopyEmailButton";
import StageActionButton from "./StageActionButton";

function fmt(iso?: string | null) {
  return iso ? `${new Date(iso).toLocaleString("en-US", { timeZone: "UTC" })} UTC` : "";
}

/** Human review controls: Approve (Drafted), Copy + Mark as Sent (Approved), summary (Sent). */
export default function ApprovalPanel({ lead }: { lead: Lead }) {
  const hasDraft = !!lead.draftSubject && !!lead.draftBody;
  if (!hasDraft) {
    return <p className="text-sm text-slate-400">Approval becomes available once the agent has drafted an email.</p>;
  }

  if (lead.stage === "DRAFTED") {
    const running = lead.agentStatus === "RUNNING";
    return (
      <div className="space-y-3 text-sm">
        <p>Read the draft above, edit it if needed, then approve it. Only approved emails can be marked as sent.</p>
        <div className="flex flex-wrap items-start gap-3">
          {running ? (
            <span className="text-slate-500">Wait for the agent to finish before approving.</span>
          ) : (
            <StageActionButton id={lead.id} action="approve" />
          )}
          <button
            type="button"
            disabled
            aria-disabled="true"
            title="Approve the email first"
            className="inline-flex cursor-not-allowed items-center gap-1 rounded-md bg-slate-200 px-3 py-1.5 text-sm font-medium text-slate-500"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden /> Mark as Sent
          </button>
        </div>
        <p className="text-xs text-slate-500">Mark as Sent unlocks after approval.</p>
      </div>
    );
  }

  if (lead.stage === "APPROVED") {
    return (
      <div className="space-y-3 text-sm">
        <p className="text-green-700">Approved{lead.approvedAt ? ` on ${fmt(lead.approvedAt)}` : ""}.</p>
        <p>
          Copy the email, send it from your own mail app, then mark it as sent. The app does not send email itself.
        </p>
        <div className="flex flex-wrap items-start gap-3">
          <CopyEmailButton subject={lead.draftSubject!} body={lead.draftBody!} />
          <StageActionButton id={lead.id} action="send" />
        </div>
      </div>
    );
  }

  if (lead.stage === "SENT") {
    return (
      <div className="space-y-3 text-sm">
        <p className="text-indigo-700">Marked as sent{lead.sentAt ? ` on ${fmt(lead.sentAt)}` : ""}.</p>
        <CopyEmailButton subject={lead.draftSubject!} body={lead.draftBody!} />
      </div>
    );
  }

  return <p className="text-sm text-slate-400">Waiting for the agent to finish drafting.</p>;
}
