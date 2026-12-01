"use client";

import { useActionState } from "react";
import { renameFamilyAction } from "../../../actions";
import { safeFormAction } from "@/lib/safe-action";

const renameSafely = safeFormAction(renameFamilyAction);

export function RenameFamily({ familyId, name }: { familyId: string; name: string }) {
  const [state, action, pending] = useActionState(renameSafely, undefined);
  return (
    <details className="mt-2 text-sm" open={Boolean(state?.error)}>
      <summary className="cursor-pointer text-link underline">Rename family</summary>
      <form action={action} className="mt-2 flex flex-wrap gap-2">
        <input type="hidden" name="familyId" value={familyId} />
        <input
          name="name"
          required
          minLength={2}
          maxLength={40}
          key={state?.name ?? name}
          defaultValue={state?.name ?? name}
          aria-label="Family name"
          className="field min-w-0 flex-1"
        />
        <button type="submit" disabled={pending} className="btn shrink-0">
          {pending ? "Saving…" : "Save"}
        </button>
        {state?.error && (
          <p role="alert" className="w-full text-danger">
            {state.error}
          </p>
        )}
      </form>
    </details>
  );
}
