import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { ListTabs } from "@/components/recipe-grid";
import { one, RecipeBrowser } from "@/components/recipe-browser";
import { listFamilies } from "@/lib/mealie";
import { familiesEnabled, familyMembers } from "@/lib/mealie-admin";
import { currentUser, withMealie } from "@/lib/session";
import { RenameFamily } from "./rename-family";

type Props = PageProps<"/families/[slug]">;

const loadFamily = cache(async (slug: string) => {
  const family = (await withMealie(listFamilies)).find((f) => f.slug === slug);
  if (!family) notFound();
  return family;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await loadFamily((await params).slug)).name };
}

export default function FamilyPage({ params, searchParams }: Props) {
  return (
    <>
      <Suspense fallback={<ListTabs current={null} />}>
        <Tabs params={params} />
      </Suspense>
      <Suspense fallback={<div className="mb-4 h-16" />}>
        <Heading params={params} searchParams={searchParams} />
      </Suspense>
      <Suspense>
        <Browser params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Tabs({ params }: { params: Props["params"] }) {
  const [family, self] = await Promise.all([loadFamily((await params).slug), currentUser()]);
  return <ListTabs current={family.id === self.householdId ? "family" : null} />;
}

async function Browser({ params, searchParams }: Props) {
  const { slug } = await params;
  return (
    <RecipeBrowser
      searchParams={searchParams}
      basePath={`/families/${slug}`}
      family={async () => (await loadFamily(slug)).id}
      emptyTitle="This family hasn't added any recipes yet."
    />
  );
}

async function Heading({ params, searchParams }: Props) {
  const [family, self, sp] = await Promise.all([loadFamily((await params).slug), currentUser(), searchParams]);
  const mine = family.id === self.householdId;
  // Member names need the admin token: other families' members are hidden from everyone else in Mealie.
  const members = familiesEnabled() ? await familyMembers(family.id).catch(() => null) : null;

  return (
    <div className="mb-4">
      {one(sp.renamed) && (
        <p className="mb-3 rounded-xl bg-accent-soft px-4 py-3 text-sm">Family renamed.</p>
      )}
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 className="font-serif text-2xl font-bold">🏠 {family.name}</h1>
        <p className="flex gap-4 text-sm">
          {mine && (
            <Link href="/invite" className="text-link underline">
              Invite
            </Link>
          )}
          <Link href="/families" className="text-link underline">
            All families
          </Link>
        </p>
      </div>
      {members && (
        <p className="mt-1 text-sm text-muted">
          {members.length === 0
            ? "No one has joined yet."
            : `${members.length === 1 ? "Member" : `${members.length} members`}: ${members.map((m) => m.name).join(", ")}`}
        </p>
      )}
      {mine && <p className="mt-1 text-sm text-muted">Your family. Anyone in it can edit these recipes.</p>}
      {(mine || self.admin) && familiesEnabled() && <RenameFamily familyId={family.id} name={family.name} />}
    </div>
  );
}
