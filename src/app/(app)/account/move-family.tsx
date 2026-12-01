"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { moveToFamilyAction } from "../../actions";
import { callSafely } from "@/lib/safe-action";

/** Admin: move someone (and their recipes) to another family. */
export function MoveFamily({
  userId,
  name,
  current,
  families,
}: {
  userId: string;
  name: string;
  current?: string;
  families: { id: string; name: string }[];
}) {
  const [target, setTarget] = useState(current ?? "");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const router = useRouter();

  function move() {
    setError(undefined);
    start(async () => {
      const result = await callSafely(() => moveToFamilyAction(userId, target));
      if (result.error) setError(result.error);
      else router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <label className="flex items-center gap-2">
        <span>Family</span>
        <select
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          aria-label={`${name}'s family`}
          className="field w-auto py-1.5"
        >
          {families.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </label>
      {target !== current && (
        <button type="button" onClick={move} disabled={pending} className="btn-quiet px-3 py-1.5">
          {pending ? "Moving…" : `Move ${name.split(" ")[0]}`}
        </button>
      )}
      {error && (
        <p role="alert" className="w-full text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
