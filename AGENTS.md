# AGENTS.md

## Stack
- Next.js 14 (App Router) + TypeScript + Tailwind CSS 3
- lucide-react for icons
- Storage: file-backed JSON (`data/db.json`) via `lib/store.ts` (temporary; target is Prisma + PostgreSQL)

## Conventions
- `app/` pages and API route handlers (`app/api/leads`, `app/api/leads/[id]`)
- `components/` UI components (server components by default; `"use client"` only when interactive)
- `lib/types.ts` shared types: `Lead`, `ActivityLog`, `STAGES` (NEW, RESEARCHED, DRAFTED, APPROVED, SENT)
- `lib/store.ts` is the ONLY data access layer. Keep its function signatures when moving it to Prisma.
- `lib/agent.ts` is the pipeline orchestrator: `startAgent`, `retryAgent`, `nextStep` (first missing of summary/score/draft), `reconcileLead` (marks orphaned RUNNING leads FAILED after a restart). Runs in the background inside the Node process (in-memory `running` set on globalThis).
- `lib/agentSteps.ts` holds the three AI steps; `lib/openrouter.ts` is a fetch-based chat completions client with `AgentError`; `lib/website.ts` fetches and strips a site to text. All are `server-only`.
- API: `POST /api/leads/[id]/retry` re-runs the failed step; `PATCH /api/leads/[id]` edits the draft (subject/body).
- Pages read data on the server (`dynamic = "force-dynamic"`). `AutoRefresh` polls with router.refresh() while the agent is RUNNING.
- Styling: Tailwind utility classes only.

## Run
- `npm install`, `npm run dev`, `npm run build`
- No tests yet.

## Decisions
- No database was provisioned in Phase 1, so a JSON file with serialized writes stands in for persistence.
- Agent status fields on Lead: `agentStatus` (IDLE/RUNNING/FAILED/DONE) and `lastError`. Use them for the Phase 2 error banner and Retry.
- Log steps: PIPELINE, RESEARCH, SCORE, DRAFT. Log statuses: STARTED, SUCCEEDED, FAILED, INFO.
- AI provider is OpenRouter (`lib/openrouter.ts`, `askAI`). OPENROUTER_API_KEY is server-only; OPENROUTER_MODEL is NOT listed in .env.example (the Secrets panel would ask for it); the code reads it only as an optional hidden override, default openrouter/free. 429 -> rate-limit message. lib/claude.ts and lib/gemini.ts are empty leftovers.
- Retry = re-run the first missing step, then continue; earlier results are kept. Stages only move forward (`advance`).
- Website fetch failure is not fatal: research falls back to name+URL and logs an INFO note.
- No auth (single user). No email provider.
- Phase 3 (done): `POST /api/leads/[id]/approve` (DRAFTED→APPROVED, human only, blocked while agent RUNNING) and `POST /api/leads/[id]/send` (APPROVED→SENT). Both use `transitionLead` in `lib/store.ts` (atomic stage check) and log step `REVIEW`. Lead has optional `approvedAt` / `sentAt`. The agent never advances past DRAFTED.
- Drafts are editable only in DRAFTED; approved/sent drafts are locked (PATCH returns 409).
- UI: `ApprovalPanel` (detail page), `StageActionButton` (approve/send), `CopyEmailButton` (clipboard with execCommand fallback); board cards show the same actions.
