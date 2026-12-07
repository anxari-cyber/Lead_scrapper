import { NextResponse } from "next/server";
import { createLead, getLead, listLeads } from "@/lib/store";
import { startAgent } from "@/lib/agent";
import { normalizeWebsite } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ leads: await listLeads() });
}

export async function POST(req: Request) {
  let body: { company?: unknown; website?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const company = typeof body.company === "string" ? body.company.trim() : "";
  const websiteRaw = typeof body.website === "string" ? body.website : "";
  if (!company) {
    return NextResponse.json({ error: "Company name is required." }, { status: 400 });
  }
  if (company.length > 200) {
    return NextResponse.json({ error: "Company name is too long." }, { status: 400 });
  }
  const website = normalizeWebsite(websiteRaw);
  if (!website) {
    return NextResponse.json({ error: "Please enter a valid website, e.g. example.com." }, { status: 400 });
  }
  const lead = await createLead(company, website);
  await startAgent(lead.id);
  return NextResponse.json({ lead: await getLead(lead.id) }, { status: 201 });
}
