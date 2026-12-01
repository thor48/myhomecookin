import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ListTabs } from "@/components/recipe-grid";
import { listFamilies, listRecipes } from "@/lib/mealie";
import { currentUser, withMealie } from "@/lib/session";

export const metadata: Metadata = { title: "Families" };

export default function FamiliesPage() {
  return (
    <>
      <ListTabs current={null} />
      <h1 className="font-serif text-2xl font-bold">Families</h1>
      <p className="mb-4 text-sm text-muted">Every family in the cookbook. Tap one to see what they cook.</p>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <FamilyList />
      </Suspense>
    </>
  );
}

async function FamilyList() {
  const self = await currentUser();
  const families = await withMealie(async (t) => {
    const all = await listFamilies(t);
    // Newest recipe for the cover photo, and the count.
    return Promise.all(
      all.map(async (f) => {
        const res = await listRecipes(t, { family: f.id, perPage: 1 });
        return { ...f, recipes: res.total, cover: res.items[0] };
      }),
    );
  });
  // Yours first, then the busiest kitchens.
  families.sort(
    (a, b) =>
      Number(b.id === self.householdId) - Number(a.id === self.householdId) ||
      b.recipes - a.recipes ||
      a.name.localeCompare(b.name),
  );

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {families.map((f) => (
        <li key={f.id}>
          <Link
            href={`/families/${f.slug}`}
            className="group block h-full overflow-hidden rounded-xl bg-surface shadow-card transition active:scale-[0.99]"
          >
            <div className="aspect-[4/3] bg-accent-soft">
              {f.cover?.image ? (
                // eslint-disable-next-line @next/next/no-img-element -- served via /img proxy
                <img
                  src={`/img/${f.cover.id}?size=min-original&v=${f.cover.image}`}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover transition group-hover:scale-[1.02]"
                />
              ) : (
                <div className="grid size-full place-items-center text-4xl opacity-60">🏡</div>
              )}
            </div>
            <div className="p-3">
              <h2 className="line-clamp-2 font-serif text-[1.05rem] leading-snug font-bold">{f.name}</h2>
              <p className="text-xs text-muted">
                {f.recipes} {f.recipes === 1 ? "recipe" : "recipes"}
                {f.id === self.householdId && " · Your family"}
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
