"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Notice, inputClass } from "@sottolink/ui";
import { ApiError, apiSend } from "@/lib/client";

export function ExceptionActions({ exceptionId, canResolve }: { exceptionId: string; canResolve: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!canResolve) {
    return <p className="text-[13px] text-muted">Waiting for an accountant or owner to review.</p>;
  }

  async function submit(action: "resolve" | "dismiss") {
    if (note.trim().length < 3) {
      setError("Add a short note explaining the decision.");
      return;
    }
    setError(null);
    setBusy(action);
    try {
      await apiSend(`/api/exceptions/${exceptionId}`, "POST", { action, note });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update the exception.");
    } finally {
      setBusy(null);
    }
  }

  if (!open) {
    return (
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        Review exception
      </Button>
    );
  }
  return (
    <div className="sl-feedback mt-2 space-y-2 rounded-[16px] border border-line bg-cloud/45 p-4">
      <label htmlFor={`note-${exceptionId}`} className="block text-[13px] font-medium">
        Resolution note
      </label>
      <textarea
        id={`note-${exceptionId}`}
        className={inputClass + " py-2"}
        rows={4}
        style={{ minHeight: 112 }}
        aria-describedby={`note-hint-${exceptionId}`}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={300}
      />
      <p id={`note-hint-${exceptionId}`} className="text-[13px] text-muted">
        For example: Contacted customer; excess to be refunded separately.
      </p>
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => submit("resolve")} disabled={busy !== null}>
          {busy === "resolve" ? "Saving…" : "Mark resolved"}
        </Button>
        <Button size="sm" variant="secondary" onClick={() => submit("dismiss")} disabled={busy !== null}>
          {busy === "dismiss" ? "Saving…" : "Dismiss"}
        </Button>
      </div>
    </div>
  );
}
