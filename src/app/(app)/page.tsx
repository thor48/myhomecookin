import Link from "next/link";
import { Suspense } from "react";
import { ListTabs } from "@/components/recipe-grid";
import { one, RecipeBrowser } from "@/components/recipe-browser";
import { listFamilies } from "@/lib/mealie";
import { currentUser, withMealie } from "@/lib/session";

/** Home: My Family, the recipes added by the signed-in person's family. */
export default function MyFamilyPage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <Suspense>
        <Welcome searchParams={searchParams} />
      </Suspense>
      <ListTabs current="family" />
      <Suspense fallback={<div className="mb-3 h-7" />}>
        <FamilyHeading />
      </Suspense>
      <RecipeBrowser
        searchParams={searchParams}
        basePath="/"
        family={async () => (await currentUser()).householdId}
        emptyTitle="Your family hasn't added any recipes yet."
      />
    </>
  );
}

type SP = PageProps<"/">["searchParams"];

async function Welcome({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const deleted = one(sp.deleted);
  if (deleted) {
    return (
      <p className="mb-5 rounded-xl bg-accent-soft px-4 py-3 text-sm">
        Deleted &ldquo;{deleted}&rdquo;.
      </p>
    );
  }
  if (!sp.welcome) return null;
  return (
    <div className="mb-5 rounded-xl bg-accent-soft px-4 py-3">
      <p className="font-serif text-lg font-bold">Welcome to the family cookbook!</p>
      <p className="mt-0.5 text-sm">
        This is your family&apos;s page. Have a look around, peek at what other families cook
        under All recipes, and add a recipe you love.
      </p>
    </div>
  );
}

/** "🏠 The Thorbergs · Family page · Invite" above the list. */
async function FamilyHeading() {
  const self = await currentUser();
  const family = (await withMealie(listFamilies)).find((f) => f.id === self.householdId);
  if (!family) return null;
  return (
    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h1 className="font-serif text-2xl font-bold">🏠 {family.name}</h1>
      <p className="flex gap-4 text-sm">
        <Link href={`/families/${family.slug}`} className="text-link underline">
          Family page
        </Link>
        <Link href="/invite" className="text-link underline">
          Invite
        </Link>
      </p>
    </div>
  );
}
