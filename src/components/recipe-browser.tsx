import Link from "next/link";
import { Suspense } from "react";
import { ensureCategories, getFavoriteIds, listFamilies, listRecipes, madeCounts } from "@/lib/mealie";
import { CATEGORY_EMOJI, type CategoryName } from "@/lib/site";
import { withMealie } from "@/lib/session";
import { GridSkeleton, RecipeGrid } from "./recipe-grid";

/**
 * Search, category chips, sort and the recipe grid. Used by My Family (/),
 * All recipes (/all) and each family's page (/families/[slug]).
 */
type SP = Promise<Record<string, string | string[] | undefined>>;

type Scope = {
  /** Where links (search, chips, pages) go: "/", "/all", "/families/smiths". */
  basePath: string;
  /** Only this family's recipes: returns its household id. Omit for the whole cookbook. */
  family?: () => Promise<string | undefined>;
  /** What to say when there's nothing at all (no search, no category). */
  emptyTitle: string;
  /** Show each recipe's family on its card (only useful in mixed lists). */
  showFamilies?: boolean;
};

export function RecipeBrowser({ searchParams, ...scope }: Scope & { searchParams: SP }) {
  return (
    <>
      <Suspense fallback={<SearchBox basePath={scope.basePath} />}>
        <SearchBoxWithQuery searchParams={searchParams} basePath={scope.basePath} />
      </Suspense>
      <Suspense fallback={<div className="mb-4 h-[8.5rem] sm:h-16" />}>
        <CategoryChips searchParams={searchParams} basePath={scope.basePath} />
      </Suspense>
      <Suspense fallback={<GridSkeleton />}>
        <RecipeList searchParams={searchParams} {...scope} />
      </Suspense>
    </>
  );
}

export function one(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

function at(basePath: string, params: Record<string, string>) {
  const query = new URLSearchParams(params).toString();
  return query ? `${basePath}?${query}` : basePath;
}

/**
 * Category buttons: 3 across on phones (2 rows), one row on wider screens. No sideways scrolling.
 * There's no "All" button; tapping the selected category again clears the filter.
 */
async function CategoryChips({ searchParams, basePath }: { searchParams: SP; basePath: string }) {
  const sp = await searchParams;
  const current = one(sp.cat);
  const categories = await withMealie(ensureCategories);
  const href = (cat?: string) =>
    at(basePath, {
      ...(one(sp.q) ? { q: one(sp.q)! } : {}),
      ...(one(sp.sort) ? { sort: one(sp.sort)! } : {}),
      ...(cat ? { cat } : {}),
    });
  const button = (key: string, emoji: string, label: string, active: boolean, to: string) => (
    <Link
      key={key}
      href={to}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-xl border px-1.5 py-2 text-center text-[0.8rem] leading-tight transition active:scale-[0.97] ${
        active
          ? "border-accent bg-accent font-bold text-white shadow-card"
          : "border-border bg-surface text-foreground hover:border-terracotta"
      }`}
    >
      <span aria-hidden className="text-xl leading-none">
        {emoji}
      </span>
      <span>{label}</span>
    </Link>
  );
  return (
    <nav aria-label="Categories" className="mb-4 grid auto-rows-fr grid-cols-3 gap-2 sm:grid-cols-6">
      {categories.map((c) =>
        button(
          c.slug,
          CATEGORY_EMOJI[c.name as CategoryName] ?? "🍴",
          c.name,
          current === c.slug,
          href(current === c.slug ? undefined : c.slug),
        ),
      )}
    </nav>
  );
}

async function SearchBoxWithQuery({ searchParams, basePath }: { searchParams: SP; basePath: string }) {
  const sp = await searchParams;
  return <SearchBox q={one(sp.q)} cat={one(sp.cat)} basePath={basePath} />;
}

function SearchBox({ q, cat, basePath }: { q?: string; cat?: string; basePath: string }) {
  return (
    <form action={basePath} className="mb-3" role="search">
      {cat && <input type="hidden" name="cat" value={cat} />}
      <input
        key={q}
        name="q"
        type="search"
        defaultValue={q}
        placeholder="Search recipes, ingredients…"
        aria-label="Search recipes"
        className="field"
      />
    </form>
  );
}

async function RecipeList({ searchParams, basePath, family: getFamily, emptyTitle, showFamilies }: Scope & { searchParams: SP }) {
  const sp = await searchParams;
  const family = await getFamily?.();
  const q = one(sp.q)?.trim();
  const byMade = one(sp.sort) === "made";
  const cat = one(sp.cat);
  const page = byMade ? 1 : Math.max(1, Number(one(sp.page)) || 1);
  const [data, favorites, counts, families] = await withMealie((t) =>
    Promise.all([
      // "Most made" sorts the whole list here, so fetch it all at once.
      listRecipes(t, byMade ? { search: q, category: cat, family, perPage: 1000 } : { search: q, category: cat, family, page }),
      getFavoriteIds(t),
      madeCounts(t),
      showFamilies ? listFamilies(t) : Promise.resolve([]),
    ]),
  );
  if (byMade) {
    data.items.sort(
      (a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0) || a.name.localeCompare(b.name),
    );
    data.total_pages = 1;
  }

  if (data.items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-background/85 px-6 py-16 text-center">
        <p className="font-serif text-xl">
          {q ? `Nothing matches “${q}”.` : cat ? "No recipes in this category yet." : emptyTitle}
        </p>
        <p className="mt-2 text-muted">
          {q
            ? "Try a different word."
            : cat
              ? "Pick a category when you add or edit a recipe and it will show up here."
              : "Add a recipe from a link, a photo, or type one in."}
        </p>
        <Link href="/add" className="btn mt-6">
          + Add a recipe
        </Link>
      </div>
    );
  }

  const keep = { ...(q ? { q } : {}), ...(cat ? { cat } : {}) };
  const href = (p: number) => at(basePath, { ...keep, ...(p > 1 ? { page: String(p) } : {}) });
  const sortHref = (made: boolean) => at(basePath, { ...keep, ...(made ? { sort: "made" } : {}) });

  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-3 text-sm">
        <p className="text-muted">
          {data.total} {data.total === 1 ? "recipe" : "recipes"}
          {q ? ` matching “${q}”` : ""}
        </p>
        <nav aria-label="Sort" className="flex shrink-0 gap-3">
          <Link href={sortHref(false)} className={byMade ? "text-muted" : "font-bold text-link"}>
            Newest
          </Link>
          <Link href={sortHref(true)} className={byMade ? "font-bold text-link" : "text-muted"}>
            🍳 Most made
          </Link>
        </nav>
      </div>
      <RecipeGrid
        recipes={data.items}
        favorites={favorites}
        madeCounts={counts}
        families={families.length > 1 ? families : undefined}
      />
      {data.total_pages > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Pages">
          {page > 1 && (
            <Link href={href(page - 1)} className="btn-quiet">
              ← Newer
            </Link>
          )}
          <span className="text-sm text-muted">
            Page {page} of {data.total_pages}
          </span>
          {page < data.total_pages && (
            <Link href={href(page + 1)} className="btn-quiet">
              Older →
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
