import Link from "next/link";
import { STAGES, STAGE_LABELS, type Lead } from "@/lib/types";
import StatusBadge, { ScoreBadge } from "./StatusBadge";
import RetryButton from "./RetryButton";
import StageActionButton from "./StageActionButton";
import CopyEmailButton from "./CopyEmailButton";

export default function KanbanBoard({ leads }: { leads: Lead[] }) {
  return (
    <section aria-label="Lead pipeline board" className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-5">
      {STAGES.map((stage) => {
        const items = leads.filter((l) => l.stage === stage);
        return (
          <div key={stage} className="flex flex-col rounded-lg bg-slate-100 p-3">
            <h2 className="mb-3 flex items-center justify-between text-sm font-semibold uppercase tracking-wide text-slate-600">
              {STAGE_LABELS[stage]}
              <span className="rounded-full bg-white px-2 text-xs text-slate-500">{items.length}</span>
            </h2>
            <ul className="flex flex-col gap-2">
              {items.length === 0 && <li className="text-sm text-slate-400">No leads</li>}
              {items.map((lead) => (
                <li
                  key={lead.id}
                  className={`rounded-md border bg-white shadow-sm ${
                    lead.agentStatus === "FAILED" ? "border-red-300" : "border-slate-200 hover:border-indigo-400"
                  }`}
                >
                  <Link
                    href={`/leads/${lead.id}`}
                    className="block rounded-md p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <p className="font-medium text-slate-900">{lead.company}</p>
                    <p className="truncate text-xs text-slate-500">{lead.website.replace(/^https?:\/\//, "")}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <ScoreBadge score={lead.score} />
                      <StatusBadge status={lead.agentStatus} />
                    </div>
                  </Link>
                  {lead.agentStatus === "FAILED" && (
                    <div className="space-y-2 border-t border-red-200 bg-red-50 p-3">
                      <p role="alert" className="line-clamp-3 text-xs text-red-700">
                        {lead.lastError ?? "An agent step failed."}
                      </p>
                      <RetryButton id={lead.id} compact />
                    </div>
                  )}
                  {lead.stage === "DRAFTED" && lead.agentStatus !== "RUNNING" && lead.draftBody && (
                    <div className="border-t border-slate-200 p-3">
                      <StageActionButton id={lead.id} action="approve" compact />
                    </div>
                  )}
                  {lead.stage === "APPROVED" && lead.draftBody && (
                    <div className="flex flex-wrap items-start gap-2 border-t border-slate-200 p-3">
                      <CopyEmailButton subject={lead.draftSubject ?? ""} body={lead.draftBody} compact />
                      <StageActionButton id={lead.id} action="send" compact />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
