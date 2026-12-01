import Link from "next/link";
import type { Family, RecipeSummary } from "@/lib/mealie";
import { FavoriteButton } from "./favorite-button";
import { SourceCredit } from "./source-credit";
import { CATEGORIES, CATEGORY_EMOJI, type CategoryName } from "@/lib/site";

/** Grid of recipe cards with a ♥ on each. Used by the home page and My Recipes. */
export function RecipeGrid({
  recipes,
  favorites,
  madeCounts,
  refreshOnFavorite = false,
  families,
}: {
  recipes: RecipeSummary[];
  favorites: Set<string>;
  /** How many times each recipe has been made ("I made this"), for the badge. */
  madeCounts?: Map<string, number>;
  refreshOnFavorite?: boolean;
  /** Show which family each recipe is from (lists that mix families). */
  families?: Family[];
}) {
  const familyOf = new Map(families?.map((f) => [f.id, f.name]));
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {recipes.map((r) => (
        <li key={r.id} className="relative">
          <RecipeCard recipe={r} made={madeCounts?.get(r.id) ?? 0} family={r.householdId ? familyOf.get(r.householdId) : undefined} />
          {/* Outside the link, so tapping the heart doesn't open the recipe. */}
          <div className="absolute top-2 right-2">
            <FavoriteButton
              slug={r.slug}
              name={r.name}
              initial={favorites.has(r.id)}
              variant="card"
              refresh={refreshOnFavorite}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** The recipe's first app category, in the usual order, e.g. "🍽️ Dinner / Mains". */
function categoryLabel(recipe: RecipeSummary) {
  const names = (recipe.recipeCategory ?? []).map((c) => c.name);
  const name = CATEGORIES.find((c) => names.some((n) => n.toLowerCase() === c.toLowerCase()));
  return name ? `${CATEGORY_EMOJI[name as CategoryName]} ${name}` : null;
}

function RecipeCard({ recipe, made, family }: { recipe: RecipeSummary; made: number; family?: string }) {
  const category = categoryLabel(recipe);
  return (
    <Link
      href={`/recipes/${recipe.slug}`}
      className="group block h-full overflow-hidden rounded-xl bg-surface shadow-card transition active:scale-[0.99]"
    >
      <div className="relative aspect-[4/3] bg-accent-soft">
        {made > 0 && (
          <span className="absolute bottom-2 left-2 z-[1] rounded-full bg-surface/90 px-2 py-0.5 text-xs font-bold shadow-card backdrop-blur">
            🍳 Made {made}×
          </span>
        )}
        {recipe.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- served via /img proxy
          <img
            src={`/img/${recipe.id}?size=min-original&v=${recipe.image}`}
            alt=""
            loading="lazy"
            className="size-full object-cover transition group-hover:scale-[1.02]"
          />
        ) : (
          <div className="grid size-full place-items-center text-4xl opacity-60">🍽️</div>
        )}
      </div>
      <div className="flex flex-col gap-0.5 p-3">
        <h2 className="line-clamp-2 font-serif text-[1.05rem] font-bold leading-snug">{recipe.name}</h2>
        {category && <span className="truncate text-xs text-muted">{category}</span>}
        {family && <span className="truncate text-xs text-muted">🏠 {family}</span>}
        <SourceCredit url={recipe.orgURL} compact />
      </div>
    </Link>
  );
}

export function GridSkeleton() {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-busy>
      {Array.from({ length: 8 }, (_, i) => (
        <li key={i} className="overflow-hidden rounded-xl bg-surface shadow-card">
          <div className="aspect-[4/3] animate-pulse bg-accent-soft" />
          <div className="m-3 h-4 w-3/4 animate-pulse rounded bg-accent-soft" />
        </li>
      ))}
    </ul>
  );
}

type ListTab = "family" | "all" | "mine";

/** "My Family | All | ♥ Mine" switch at the top of the recipe lists. */
export function ListTabs({ current }: { current: ListTab | null }) {
  const tab = (id: ListTab, href: string, label: string) => (
    <Link
      href={href}
      aria-current={current === id ? "page" : undefined}
      className={`rounded-lg py-2 text-center text-sm font-bold transition ${
        current === id ? "bg-surface shadow-sm" : "text-muted"
      }`}
    >
      {label}
    </Link>
  );
  return (
    <nav aria-label="Recipe lists" className="mb-4 grid grid-cols-3 rounded-xl bg-accent-soft p-1">
      {tab("family", "/", "🏠 My Family")}
      {tab("all", "/all", "All recipes")}
      {tab("mine", "/my-recipes", "♥ Mine")}
    </nav>
  );
}
