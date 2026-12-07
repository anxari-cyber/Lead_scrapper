import { NextResponse } from "next/server";
import { retryAgent } from "@/lib/agent";
import { getLead } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const result = await retryAgent(params.id);
  if (!result.ok) {
    const status = result.error === "Lead not found." ? 404 : 409;
    return NextResponse.json({ error: result.error }, { status });
  }
  return NextResponse.json({ lead: await getLead(params.id) });
}
