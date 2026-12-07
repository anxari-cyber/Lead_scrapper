import "server-only";
import { AgentError, askAI, parseJsonObject } from "./openrouter";
import { fetchWebsiteText } from "./website";
import type { Lead } from "./types";

const SYSTEM =
  "You are a concise, accurate B2B sales research assistant. Never invent specific facts you were not given; say when something is unclear.";

/** Step 1: read the website and summarize the company. */
export async function runResearch(lead: Lead): Promise<{ summary: string; note?: string }> {
  let siteText = "";
  let note: string | undefined;
  try {
    siteText = await fetchWebsiteText(lead.website);
  } catch (err) {
    note = `${err instanceof Error ? err.message : "Website could not be read."} Summarizing from the company name and URL only.`;
  }
  const prompt = [
    `Company: ${lead.company}`,
    `Website: ${lead.website}`,
    siteText ? `Website content (truncated):\n"""\n${siteText}\n"""` : "The website content was not available.",
    "",
    "Write a short company summary (4-6 sentences, plain text, no headings) covering: what they do, who their customers are, notable products or signals, and anything relevant for a sales conversation.",
  ].join("\n");
  const summary = await askAI(SYSTEM, prompt, 600);
  return { summary, note };
}

/** Step 2: score the lead 1-10 with a short reason. */
export async function runScore(lead: Lead): Promise<{ score: number; reason: string }> {
  if (!lead.summary) throw new AgentError("There is no research summary to score yet.");
  const prompt = [
    `Company: ${lead.company} (${lead.website})`,
    `Research summary:\n${lead.summary}`,
    "",
    "Score this company as a B2B sales lead from 1 (poor fit) to 10 (excellent fit), considering size signals, clarity of need, and likely buying intent.",
    'Reply with ONLY a JSON object: {"score": <integer 1-10>, "reason": "<one or two sentences>"}',
  ].join("\n");
  const reply = await askAI(SYSTEM, prompt, 300);
  const parsed = parseJsonObject<{ score?: unknown; reason?: unknown }>(reply);
  const score = Math.round(Number(parsed.score));
  if (!Number.isFinite(score) || score < 1 || score > 10) {
    throw new AgentError("The model did not return a valid score between 1 and 10.");
  }
  const reason = typeof parsed.reason === "string" && parsed.reason.trim() ? parsed.reason.trim() : "No reason given.";
  return { score, reason };
}

/** Step 3: draft a personalized outreach email. */
export async function runDraft(lead: Lead): Promise<{ subject: string; body: string }> {
  if (!lead.summary) throw new AgentError("There is no research summary to base the email on.");
  const prompt = [
    `Company: ${lead.company} (${lead.website})`,
    `Research summary:\n${lead.summary}`,
    lead.score != null ? `Lead score: ${lead.score}/10 — ${lead.scoreReason ?? ""}` : "",
    "",
    "Draft a short, personalized cold outreach email (under 150 words) to a decision maker at this company. Reference something specific from the research. Friendly, no hype, one clear call to action. Use [Your Name] as the sender signature and 'Hi there,' if no name is known.",
    'Reply with ONLY a JSON object: {"subject": "<subject line>", "body": "<email body with \\n line breaks>"}',
  ].join("\n");
  const reply = await askAI(SYSTEM, prompt, 800);
  const parsed = parseJsonObject<{ subject?: unknown; body?: unknown }>(reply);
  const subject = typeof parsed.subject === "string" ? parsed.subject.trim() : "";
  const body = typeof parsed.body === "string" ? parsed.body.trim() : "";
  if (!subject || !body) throw new AgentError("The model's draft was missing a subject or body.");
  return { subject, body };
}
