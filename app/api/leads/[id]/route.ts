import { NextResponse } from "next/server";
import { addLog, deleteLead, getLead, getLogs, updateLead } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const lead = await getLead(params.id);
  if (!lead) return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  return NextResponse.json({ lead, logs: await getLogs(params.id) });
}

/** Edit the email draft (subject and body). */
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const lead = await getLead(params.id);
  if (!lead) return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  if (!lead.draftBody) return NextResponse.json({ error: "This lead has no draft to edit yet." }, { status: 409 });
  if (lead.stage === "SENT") return NextResponse.json({ error: "Sent emails can no longer be edited." }, { status: 409 });
  if (lead.stage === "APPROVED") {
    return NextResponse.json({ error: "Approved emails are locked. They can no longer be edited." }, { status: 409 });
  }

  let body: { draftSubject?: unknown; draftBody?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const subject = typeof body.draftSubject === "string" ? body.draftSubject.trim() : "";
  const text = typeof body.draftBody === "string" ? body.draftBody.trim() : "";
  if (!subject) return NextResponse.json({ error: "Subject is required." }, { status: 400 });
  if (!text) return NextResponse.json({ error: "Email body is required." }, { status: 400 });
  if (subject.length > 300 || text.length > 10000) {
    return NextResponse.json({ error: "The draft is too long." }, { status: 400 });
  }
  const updated = await updateLead(params.id, { draftSubject: subject, draftBody: text });
  await addLog(params.id, "DRAFT", "INFO", "Draft edited by user.");
  return NextResponse.json({ lead: updated });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const ok = await deleteLead(params.id);
  if (!ok) return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
