import type { Metadata } from "next";
import Link from "next/link";
import { ListTabs } from "@/components/recipe-grid";
import { RecipeBrowser } from "@/components/recipe-browser";

export const metadata: Metadata = { title: "All recipes" };

/** Every family's recipes together. */
export default function AllRecipesPage({ searchParams }: PageProps<"/all">) {
  return (
    <>
      <ListTabs current="all" />
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 className="font-serif text-2xl font-bold">All recipes</h1>
        <Link href="/families" className="text-sm text-link underline">
          Browse by family →
        </Link>
      </div>
      <RecipeBrowser searchParams={searchParams} basePath="/all" emptyTitle="The cookbook is empty." showFamilies />
    </>
  );
}
