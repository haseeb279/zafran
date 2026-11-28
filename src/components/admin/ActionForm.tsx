"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/admin/actions";

export function SubmitButton({ children = "Save changes", className = "" }: { children?: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-60 ${className}`}
    >
      {pending && <span className="size-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />}
      {children}
    </button>
  );
}

export function ActionForm({
  action,
  children,
  className = "",
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  const [toast, setToast] = useState<FormState>(null);
  useEffect(() => {
    if (!state) return;
    setToast(state);
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [state]);

  return (
    <form action={formAction} className={className}>
      {children}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 end-6 z-50 rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${toast.error ? "bg-red-600 text-white" : "bg-stone-900 text-white"}`}
        >
          {toast.error ?? "Saved ✓"}
        </div>
      )}
    </form>
  );
}
