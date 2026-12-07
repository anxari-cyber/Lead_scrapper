import { NextResponse } from "next/server";
import { addLog, getLead, transitionLead } from "@/lib/store";

export const dynamic = "force-dynamic";

/** A human approves the drafted email: Drafted → Approved. */
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const lead = await getLead(params.id);
  if (!lead) return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  if (lead.agentStatus === "RUNNING") {
    return NextResponse.json({ error: "The agent is still working on this lead." }, { status: 409 });
  }
  if (!lead.draftSubject || !lead.draftBody) {
    return NextResponse.json({ error: "There is no email draft to approve yet." }, { status: 409 });
  }
  const result = await transitionLead(params.id, "DRAFTED", "APPROVED", { approvedAt: new Date().toISOString() });
  if (result === "not_found") return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  if (result === "conflict") {
    return NextResponse.json({ error: "Only leads in the Drafted stage can be approved." }, { status: 409 });
  }
  await addLog(params.id, "REVIEW", "SUCCEEDED", "Email approved by user.");
  return NextResponse.json({ lead: result });
}
