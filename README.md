# AI Lead Pipeline Agent

Add sales leads (company + website). An AI agent researches, scores and drafts outreach for each one. Leads move across a Kanban board: New → Researched → Drafted → Approved → Sent.

**Phase 1:** the add-lead form, the Kanban board, the lead detail page with a timestamped activity log, and saved data.
**Phase 2 (this build):** the Gemini agent. After you add a lead it runs, in order:
1. **Research**: fetches the website and writes a summary. The lead moves to Researched.
2. **Score**: gives a 1–10 score and a reason, shown on the card and the detail page.
3. **Draft**: writes a personalized email (subject and body). The lead moves to Drafted. You can edit the draft on the detail page.

Every step is logged with a timestamp. If a step fails, the card and the detail page show a red error and a **Retry** button. Retry re-runs only the failed step, keeps the earlier results and logs the new attempt.
If the website can't be read, research falls back to the company name and URL and logs a note.

**Phase 3:** human approval and sending.
- On a Drafted lead, click **Approve email** on the card or in the "Approval and sending" section of the detail page. The card moves to Approved. **Mark as Sent** stays locked until then. The server also rejects it.
- On an Approved lead, click **Copy to clipboard** to copy the subject and body. You'll see a "Copied" confirmation. Send the email from your own mail app, then click **Mark as Sent**. The card moves to Sent.
- The app never sends email itself. After approval the draft is locked. Approvals and sends are logged in the activity log with timestamps.

## Run

```bash
npm install
npm run dev
```

## Storage

Data is saved on the server in `data/db.json`, so it survives page refreshes and restarts. It does not survive a fresh deploy or a reset of the preview VM.
All storage code is in `lib/store.ts`, so a later build can switch it to Prisma + PostgreSQL.

## Environment

See `.env.example`. Add `OPENROUTER_API_KEY` (from openrouter.ai/keys) in the workspace Secrets panel. If it is missing, the research step fails with a clear message, and you can click Retry after you add the key. The app uses the free auto-router `openrouter/free` by default and falls back to other free models automatically. No model name is needed. If a rate limit is hit (429), the step fails with "OpenRouter rate limit reached, wait a minute and click Retry."

## Access

Single-user tool with no login for now. Anyone who opens the app sees all leads, so don't expose it publicly. Authentication can be added later.
