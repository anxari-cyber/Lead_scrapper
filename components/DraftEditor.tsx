"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Save } from "lucide-react";

interface Props {
  id: string;
  subject: string;
  body: string;
  editable: boolean;
}

export default function DraftEditor({ id, subject, body, editable }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [s, setS] = useState(subject);
  const [b, setB] = useState(body);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function startEdit() {
    setS(subject);
    setB(body);
    setError(null);
    setSaved(false);
    setEditing(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/leads/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ draftSubject: s, draftBody: b }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res || !res.ok) {
      setError((data as { error?: string }).error ?? "Could not save the draft.");
      return;
    }
    setEditing(false);
    setSaved(true);
    router.refresh();
  }

  if (!editing) {
    return (
      <div className="space-y-2 text-sm">
        <p>
          <span className="font-medium">Subject:</span> {subject}
        </p>
        <p className="whitespace-pre-wrap rounded bg-slate-50 p-3">{body}</p>
        <div className="flex items-center gap-3">
          {editable && (
            <button
              type="button"
              onClick={startEdit}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100"
            >
              <Pencil className="h-4 w-4" aria-hidden /> Edit draft
            </button>
          )}
          {saved && <span className="text-xs text-green-700" role="status">Draft saved.</span>}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={save} className="space-y-3 text-sm">
      <div>
        <label htmlFor="draft-subject" className="mb-1 block font-medium">
          Subject
        </label>
        <input
          id="draft-subject"
          value={s}
          onChange={(e) => setS(e.target.value)}
          className="w-full rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>
      <div>
        <label htmlFor="draft-body" className="mb-1 block font-medium">
          Body
        </label>
        <textarea
          id="draft-body"
          value={b}
          onChange={(e) => setB(e.target.value)}
          rows={10}
          className="w-full rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-3 py-1.5 text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          <Save className="h-4 w-4" aria-hidden /> {busy ? "Saving…" : "Save draft"}
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-100"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
