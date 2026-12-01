import type { Metadata } from "next";
import { Suspense } from "react";
import { familiesEnabled } from "@/lib/mealie-admin";
import { currentUser } from "@/lib/session";
import { InviteForm } from "./invite-form";

export const metadata: Metadata = { title: "Invite family" };

export default function InvitePage() {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-serif text-3xl font-bold">Invite family</h1>
      <p className="mt-1 text-muted">
        Make a link, send it by text or email, and they can join the cookbook with their own
        account.
      </p>
      <Suspense fallback={<p className="mt-6 text-muted">Loading…</p>}>
        <Form />
      </Suspense>
    </div>
  );
}

async function Form() {
  const self = await currentUser();
  return <InviteForm familyName={self.household ?? "your family"} canStartFamily={familiesEnabled()} />;
}
