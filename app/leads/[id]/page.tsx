import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { getLead, getLogs } from "@/lib/store";
import { STAGE_LABELS } from "@/lib/types";
import StatusBadge, { ScoreBadge } from "@/components/StatusBadge";
import ActivityLogList from "@/components/ActivityLogList";
import AutoRefresh from "@/components/AutoRefresh";
import DeleteLeadButton from "@/components/DeleteLeadButton";
import RetryButton from "@/components/RetryButton";
import DraftEditor from "@/components/DraftEditor";
import ApprovalPanel from "@/components/ApprovalPanel";
import { reconcileLead } from "@/lib/agent";

export const dynamic = "force-dynamic";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</h2>
      {children}
    </section>
  );
}

const Empty = ({ text }: { text: string }) => <p className="text-sm text-slate-400">{text}</p>;

export default async function LeadPage({ params }: { params: { id: string } }) {
  const found = await getLead(params.id);
  if (!found) notFound();
  const lead = await reconcileLead(found);
  const logs = await getLogs(lead.id);

  return (
    <div className="space-y-4">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-indigo-600 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to board
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{lead.company}</h1>
          <a
            href={lead.website}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm text-slate-500 hover:underline"
          >
            {lead.website} <ExternalLink className="h-3 w-3" aria-hidden />
          </a>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-800">
              Stage: {STAGE_LABELS[lead.stage]}
            </span>
            <StatusBadge status={lead.agentStatus} />
            <ScoreBadge score={lead.score} />
          </div>
        </div>
        <DeleteLeadButton id={lead.id} />
      </div>

      {lead.agentStatus === "FAILED" && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          <span>{lead.lastError ?? "An agent step failed."}</span>
          <RetryButton id={lead.id} />
        </div>
      )}
      {lead.agentStatus === "RUNNING" && (
        <p role="status" className="rounded-md border border-indigo-200 bg-indigo-50 p-3 text-sm text-indigo-800">
          The agent is working on this lead. This page updates automatically.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <Section title="Research summary">
            {lead.summary ? <p className="whitespace-pre-wrap text-sm">{lead.summary}</p> : <Empty text="Not researched yet." />}
          </Section>
          <Section title="Lead score">
            {lead.score != null ? (
              <div className="space-y-1 text-sm">
                <ScoreBadge score={lead.score} />
                {lead.scoreReason && <p className="whitespace-pre-wrap">{lead.scoreReason}</p>}
              </div>
            ) : (
              <Empty text="Not scored yet." />
            )}
          </Section>
          <Section title="Draft email">
            {lead.draftBody ? (
              <DraftEditor
                key={`${lead.draftSubject}|${lead.draftBody}`}
                id={lead.id}
                subject={lead.draftSubject ?? ""}
                body={lead.draftBody}
                editable={lead.stage === "DRAFTED" && lead.agentStatus !== "RUNNING"}
              />
            ) : (
              <Empty text="No draft yet." />
            )}
          </Section>
          <Section title="Approval and sending">
            <ApprovalPanel lead={lead} />
          </Section>
        </div>
        <Section title="Agent activity log">
          <ActivityLogList logs={logs} />
        </Section>
      </div>
      <AutoRefresh active={lead.agentStatus === "RUNNING"} />
    </div>
  );
}
