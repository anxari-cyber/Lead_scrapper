export const STAGES = ["NEW", "RESEARCHED", "DRAFTED", "APPROVED", "SENT"] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_LABELS: Record<Stage, string> = {
  NEW: "New",
  RESEARCHED: "Researched",
  DRAFTED: "Drafted",
  APPROVED: "Approved",
  SENT: "Sent",
};

export type AgentStatus = "IDLE" | "RUNNING" | "FAILED" | "DONE";
export type AgentStep = "PIPELINE" | "RESEARCH" | "SCORE" | "DRAFT" | "REVIEW";
export type LogStatus = "STARTED" | "SUCCEEDED" | "FAILED" | "INFO";

export interface Lead {
  id: string;
  company: string;
  website: string;
  stage: Stage;
  agentStatus: AgentStatus;
  summary: string | null;
  score: number | null;
  scoreReason: string | null;
  draftSubject: string | null;
  draftBody: string | null;
  lastError: string | null;
  /** Set when a human approves the email (Phase 3). */
  approvedAt?: string | null;
  /** Set when a human marks the email as sent by hand (Phase 3). */
  sentAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  leadId: string;
  step: AgentStep;
  status: LogStatus;
  message: string;
  createdAt: string;
}
