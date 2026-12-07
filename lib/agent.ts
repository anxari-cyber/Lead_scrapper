import "server-only";
import { addLog, getLead, updateLead } from "./store";
import { STAGES, type AgentStep, type Lead, type Stage } from "./types";
import { runDraft, runResearch, runScore } from "./agentSteps";

const STEP_LABEL: Record<AgentStep, string> = {
  PIPELINE: "Pipeline",
  RESEARCH: "Research",
  SCORE: "Scoring",
  DRAFT: "Drafting",
  REVIEW: "Human review",
};

/** Lead ids whose pipeline is currently executing in this server process. */
const g = globalThis as unknown as { __leadAgentRunning?: Set<string> };
const running: Set<string> = (g.__leadAgentRunning ??= new Set<string>());

export function isAgentActive(leadId: string): boolean {
  return running.has(leadId);
}

/** The next step that still has to run, based on what the lead already has. */
export function nextStep(lead: Lead): Exclude<AgentStep, "PIPELINE"> | null {
  if (!lead.summary) return "RESEARCH";
  if (lead.score == null) return "SCORE";
  if (!lead.draftBody) return "DRAFT";
  return null;
}

/** Move forward only — never pull a lead back from a later stage. */
function advance(current: Stage, target: Stage): Stage {
  return STAGES.indexOf(target) > STAGES.indexOf(current) ? target : current;
}

function errorMessage(err: unknown): string {
  return err instanceof Error && err.message ? err.message : "Unexpected error.";
}

async function executeStep(lead: Lead, step: Exclude<AgentStep, "PIPELINE">): Promise<Lead | null> {
  if (step === "RESEARCH") {
    const { summary, note } = await runResearch(lead);
    if (note) await addLog(lead.id, "RESEARCH", "INFO", note);
    await addLog(lead.id, "RESEARCH", "SUCCEEDED", "Company summary written. Lead moved to Researched.");
    return updateLead(lead.id, { summary, stage: advance(lead.stage, "RESEARCHED") });
  }
  if (step === "SCORE") {
    const { score, reason } = await runScore(lead);
    await addLog(lead.id, "SCORE", "SUCCEEDED", `Scored ${score}/10: ${reason}`);
    return updateLead(lead.id, { score, scoreReason: reason });
  }
  const { subject, body } = await runDraft(lead);
  await addLog(lead.id, "DRAFT", "SUCCEEDED", `Email drafted: "${subject}". Lead moved to Drafted.`);
  return updateLead(lead.id, { draftSubject: subject, draftBody: body, stage: advance(lead.stage, "DRAFTED") });
}

async function runPipeline(leadId: string): Promise<void> {
  let lead = await getLead(leadId);
  while (lead) {
    const step = nextStep(lead);
    if (!step) {
      await updateLead(leadId, { agentStatus: "DONE", lastError: null });
      await addLog(leadId, "PIPELINE", "SUCCEEDED", "All agent steps finished.");
      return;
    }
    await addLog(leadId, step, "STARTED", `${STEP_LABEL[step]} started.`);
    try {
      lead = await executeStep(lead, step);
    } catch (err) {
      const msg = errorMessage(err);
      await addLog(leadId, step, "FAILED", msg);
      await updateLead(leadId, {
        agentStatus: "FAILED",
        lastError: `${STEP_LABEL[step]} step failed: ${msg}`,
      });
      return;
    }
  }
}

function launch(leadId: string): void {
  running.add(leadId);
  runPipeline(leadId)
    .catch(async (err) => {
      await updateLead(leadId, { agentStatus: "FAILED", lastError: `Agent crashed: ${errorMessage(err)}` }).catch(
        () => null,
      );
    })
    .finally(() => running.delete(leadId));
}

/** Starts the pipeline for a new lead. Runs in the background; the request returns immediately. */
export async function startAgent(leadId: string): Promise<void> {
  await updateLead(leadId, { agentStatus: "RUNNING", lastError: null });
  await addLog(leadId, "PIPELINE", "STARTED", "Agent pipeline started for this lead.");
  launch(leadId);
}

/**
 * Re-runs only the step that failed (the first missing one), then continues
 * with any steps that never ran. Earlier successful results are kept.
 */
export async function retryAgent(leadId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const lead = await getLead(leadId);
  if (!lead) return { ok: false, error: "Lead not found." };
  if (running.has(leadId)) return { ok: false, error: "The agent is already working on this lead." };
  const step = nextStep(lead);
  if (!step) return { ok: false, error: "All agent steps are already complete." };
  await updateLead(leadId, { agentStatus: "RUNNING", lastError: null });
  await addLog(leadId, "PIPELINE", "INFO", `Retry requested: re-running the ${STEP_LABEL[step].toLowerCase()} step.`);
  launch(leadId);
  return { ok: true };
}

/**
 * If a lead says RUNNING but no pipeline is active in this process (e.g. the
 * server restarted mid-step), mark it FAILED so the user can Retry.
 */
export async function reconcileLead(lead: Lead): Promise<Lead> {
  if (lead.agentStatus !== "RUNNING" || running.has(lead.id)) return lead;
  const step = nextStep(lead);
  const msg = "The agent was interrupted (the server restarted). Click Retry to continue.";
  await addLog(lead.id, step ?? "PIPELINE", "FAILED", msg);
  return (await updateLead(lead.id, { agentStatus: "FAILED", lastError: msg })) ?? lead;
}
