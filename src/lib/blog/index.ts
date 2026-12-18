export type { BlogCategory, BlogCategorySlug, BlogPost, BlogTemplate } from "@/lib/blog/types";
export { aiMonitorPost } from "@/lib/blog/ai-monitor-layer";
export { marginLeakPost } from "@/lib/blog/margin-leak";
export { originRoulettePost } from "@/lib/blog/origin-roulette";
export { documentMismatchesPost } from "@/lib/blog/document-mismatches";
export { supplierUpdatesPost } from "@/lib/blog/supplier-updates";

import { aiMonitorPost } from "@/lib/blog/ai-monitor-layer";
import { marginLeakPost } from "@/lib/blog/margin-leak";
import { originRoulettePost } from "@/lib/blog/origin-roulette";
import { documentMismatchesPost } from "@/lib/blog/document-mismatches";
import { supplierUpdatesPost } from "@/lib/blog/supplier-updates";
import type { BlogCategory, BlogCategorySlug, BlogPost } from "@/lib/blog/types";

export const blogCategories: BlogCategory[] = [
  {
    slug: "food",
    label: "Food",
    description: "Sourcing, margin, and workflow notes from the food trade desk.",
    emptyState: "Published food Trade Notes will appear here."
  },
  {
    slug: "seafood",
    parent: "food",
    label: "Seafood",
    description: "Sourcing, margin, and workflow notes from the seafood trade desk.",
    emptyState: "Published seafood Trade Notes will appear here."
  },
  {
    slug: "agri",
    parent: "food",
    label: "Agri",
    description: "Trade notes for agricultural supply chains.",
    emptyState: "No Agri Trade Notes are published yet."
  },
  {
    slug: "dairy",
    parent: "food",
    label: "Dairy",
    description: "Trade notes for dairy operators and buyers.",
    emptyState: "No Dairy Trade Notes are published yet."
  },
  {
    slug: "poultry",
    parent: "food",
    label: "Poultry",
    description: "Trade notes for poultry supply chains.",
    emptyState: "No Poultry Trade Notes are published yet."
  },
  {
    slug: "importers",
    label: "Importers",
    description: "Import operations notes for food importers: documents, supplier updates, customs holds.",
    emptyState: "Published notes for importers will appear here."
  },
  // Main categories ready for future notes. A tab shows once a note is filed under it; add
  // subcategories (with parent) once a category holds two or three notes on one theme.
  {
    slug: "operations",
    label: "Operations",
    description: "How trade desks run: workflows, handoffs, exceptions.",
    emptyState: "Published operations notes will appear here."
  },
  {
    slug: "ontology",
    label: "Ontology",
    description: "Industry 101s: the documents, terms and records cross-border trade runs on.",
    emptyState: "Published industry 101s will appear here."
  },
  {
    slug: "research",
    label: "Research",
    description: "Data-led notes on markets, origins and margins.",
    emptyState: "Published research notes will appear here."
  }
];

export const blogPosts = [documentMismatchesPost, supplierUpdatesPost, aiMonitorPost, marginLeakPost, originRoulettePost];
export const featuredBlogPost = blogPosts.find((post) => post.featured) ?? blogPosts[0];

const seafoodSignals = /\b(seafood|shrimp|shellfish|vannamei|hslo)\b/i;

export function getBlogPostCategorySlugs(post: BlogPost): BlogCategorySlug[] {
  if (post.categorySlugs?.length) {
    return post.categorySlugs;
  }

  // Every Trade Note is filed under Food; the commodity is a label inside it.
  const searchablePostText = [post.category, post.title, post.excerpt, post.seoTitle, post.seoDescription].join(" ");
  return seafoodSignals.test(searchablePostText) ? ["food", "seafood"] : ["food"];
}

/** "Food · Seafood": the post's category and its labels, for card and article meta. */
export function getBlogPostCategoryTrail(post: BlogPost) {
  return getBlogPostCategorySlugs(post)
    .map((slug) => getBlogCategory(slug)?.label)
    .filter(Boolean)
    .join(" · ");
}

export function getBlogCategory(slug: BlogCategorySlug) {
  return blogCategories.find((category) => category.slug === slug) ?? null;
}

export function getBlogPostBySlug(slug: string) {
  return blogPosts.find((post) => post.slug === slug) ?? null;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-06" → "6 Dec '26". Parsed by hand so the server render and the browser agree in every time zone. */
export function formatNoteDate(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return iso;
  return `${day} ${MONTHS[month - 1]} '${String(year).slice(-2)}`;
}
