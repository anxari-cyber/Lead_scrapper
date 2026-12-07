"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy approach */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export default function CopyEmailButton({
  subject,
  body,
  compact = false,
}: {
  subject: string;
  body: string;
  compact?: boolean;
}) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const t = setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(t);
  }, [state]);

  async function onCopy() {
    const ok = await copyText(`Subject: ${subject}\n\n${body}`);
    setState(ok ? "copied" : "error");
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={onCopy}
        className={`inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white font-medium hover:bg-slate-100 ${
          compact ? "px-2 py-1 text-xs" : "px-3 py-1.5 text-sm"
        }`}
      >
        {state === "copied" ? (
          <Check className="h-3.5 w-3.5 text-green-600" aria-hidden />
        ) : (
          <Copy className="h-3.5 w-3.5" aria-hidden />
        )}
        {state === "copied" ? "Copied" : compact ? "Copy" : "Copy to clipboard"}
      </button>
      <span role="status" aria-live="polite" className="text-xs">
        {state === "copied" && <span className="text-green-700">Copied!</span>}
        {state === "error" && <span className="text-red-700">Copy failed. Select the text and copy it by hand.</span>}
      </span>
    </span>
  );
}
