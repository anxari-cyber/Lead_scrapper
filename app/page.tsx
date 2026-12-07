import { listLeads } from "@/lib/store";
import { reconcileLead } from "@/lib/agent";
import AddLeadForm from "@/components/AddLeadForm";
import KanbanBoard from "@/components/KanbanBoard";
import AutoRefresh from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const leads = await Promise.all((await listLeads()).map(reconcileLead));
  const anyRunning = leads.some((l) => l.agentStatus === "RUNNING");
  return (
    <div className="space-y-6">
      <AddLeadForm />
      <KanbanBoard leads={leads} />
      <AutoRefresh active={anyRunning} />
    </div>
  );
}
