import { NextResponse } from "next/server";
import { addLog, transitionLead } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Mark an approved email as sent by hand: Approved → Sent. No email is sent. */
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const result = await transitionLead(params.id, "APPROVED", "SENT", { sentAt: new Date().toISOString() });
  if (result === "not_found") return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  if (result === "conflict") {
    return NextResponse.json(
      { error: "Only approved emails can be marked as sent. Approve the email first." },
      { status: 409 },
    );
  }
  await addLog(params.id, "REVIEW", "SUCCEEDED", "Marked as sent by user (sent manually, outside the app).");
  return NextResponse.json({ lead: result });
}
