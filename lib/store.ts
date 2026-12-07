import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { ActivityLog, AgentStep, Lead, LogStatus } from "./types";

/**
 * File-backed storage (data/db.json). All reads/writes go through this module
 * so it can be swapped for Prisma + PostgreSQL without touching the UI.
 */
interface DbShape {
  leads: Lead[];
  logs: ActivityLog[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

let queue: Promise<unknown> = Promise.resolve();

async function readDb(): Promise<DbShape> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<DbShape>;
    return { leads: parsed.leads ?? [], logs: parsed.logs ?? [] };
  } catch {
    return { leads: [], logs: [] };
  }
}

async function writeDb(db: DbShape): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = DB_FILE + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmp, DB_FILE);
}

/** Serialize mutations so concurrent requests don't overwrite each other. */
function mutate<T>(fn: (db: DbShape) => T): Promise<T> {
  const run = queue.then(async () => {
    const db = await readDb();
    const result = fn(db);
    await writeDb(db);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

export async function listLeads(): Promise<Lead[]> {
  await queue;
  const db = await readDb();
  return db.leads.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getLead(id: string): Promise<Lead | null> {
  await queue;
  const db = await readDb();
  return db.leads.find((l) => l.id === id) ?? null;
}

export async function getLogs(leadId: string): Promise<ActivityLog[]> {
  await queue;
  const db = await readDb();
  return db.logs
    .filter((l) => l.leadId === leadId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function createLead(company: string, website: string): Promise<Lead> {
  return mutate((db) => {
    const now = new Date().toISOString();
    const lead: Lead = {
      id: randomUUID(),
      company,
      website,
      stage: "NEW",
      agentStatus: "IDLE",
      summary: null,
      score: null,
      scoreReason: null,
      draftSubject: null,
      draftBody: null,
      lastError: null,
      createdAt: now,
      updatedAt: now,
    };
    db.leads.push(lead);
    return lead;
  });
}

export function updateLead(
  id: string,
  patch: Partial<Omit<Lead, "id" | "createdAt">>,
): Promise<Lead | null> {
  return mutate((db) => {
    const lead = db.leads.find((l) => l.id === id);
    if (!lead) return null;
    Object.assign(lead, patch, { updatedAt: new Date().toISOString() });
    return lead;
  });
}

/**
 * Atomically move a lead from one stage to another. Returns the updated lead,
 * "not_found", or "conflict" when the lead is not in the `from` stage.
 */
export function transitionLead(
  id: string,
  from: Lead["stage"],
  to: Lead["stage"],
  patch: Partial<Omit<Lead, "id" | "createdAt" | "stage">> = {},
): Promise<Lead | "not_found" | "conflict"> {
  return mutate((db) => {
    const lead = db.leads.find((l) => l.id === id);
    if (!lead) return "not_found" as const;
    if (lead.stage !== from) return "conflict" as const;
    Object.assign(lead, patch, { stage: to, updatedAt: new Date().toISOString() });
    return lead;
  });
}

export function deleteLead(id: string): Promise<boolean> {
  return mutate((db) => {
    const before = db.leads.length;
    db.leads = db.leads.filter((l) => l.id !== id);
    db.logs = db.logs.filter((l) => l.leadId !== id);
    return db.leads.length < before;
  });
}

export function addLog(
  leadId: string,
  step: AgentStep,
  status: LogStatus,
  message: string,
): Promise<ActivityLog> {
  return mutate((db) => {
    const log: ActivityLog = {
      id: randomUUID(),
      leadId,
      step,
      status,
      message,
      createdAt: new Date().toISOString(),
    };
    db.logs.push(log);
    return log;
  });
}
