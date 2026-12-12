import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { BakeryBreadcrumbs } from "@/components/site/BakeryBreadcrumbs";
import { CustomSectionsRenderer } from "@/components/site/CustomSections";
import { useSiteConfig } from "@/hooks/use-site-config";
import { useI18n } from "@/lib/i18n";
import { resolveSiteImage } from "@/lib/site-config";
import { cn } from "@/lib/utils";

export const BLOG_CATEGORIES = [
  "Baking Tips",
  "Recipes",
  "Cakes & Celebrations",
  "Bread & Pastry",
  "Bakery News",
  "Behind the Scenes",
] as const;

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title: "From Our Bakery Journal — Blog & Recipes | The Rolling Pin Bakery" },
      {
        name: "description",
        content:
          "Baking tips, recipes, celebration cake stories, and behind-the-scenes articles from The Rolling Pin Bakery in Kigali.",
      },
    ],
  }),
  component: BlogIndexPage,
});

function estimateReadingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2, Math.ceil(words / 180));
}

function BlogIndexPage() {
  const { doc } = useSiteConfig(false);
  const { t } = useI18n();
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(6);

  const published = useMemo(
    () =>
      doc.blogPosts
        .filter((post) => post.status === "published")
        .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()),
    [doc.blogPosts],
  );

  const featuredPost = published[0];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return published.filter((post) => {
      if (selectedCategory !== "All" && post.category !== selectedCategory) return false;
      if (q) {
        const hay = `${post.title} ${post.excerpt} ${post.body} ${post.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [published, selectedCategory, query]);

  const shownPosts = filtered.slice(0, visibleCount);

  return (
    <div className="bg-ivory text-[#281A17]">
      <section className="border-b border-border bg-cream/75 pt-28 pb-12 md:pt-36 md:pb-16">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <BakeryBreadcrumbs items={[{ label: t("nav.blog") }]} />
          <p className="eyebrow text-[#8c6313]">{t("nav.blog")}</p>
          <h1 className="mt-3 font-display text-4xl text-[#281A17] sm:text-6xl">
            {t("blog.title")}
          </h1>
          <p className="mt-4 max-w-2xl text-base text-[#74645B] sm:text-lg">
            {t("blog.subtitle")}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-12 md:px-10 md:py-16">
        {/* Featured Editorial Lead */}
        {featuredPost && selectedCategory === "All" && !query.trim() && (
          <article className="mb-14 grid overflow-hidden rounded-lg border border-border bg-white shadow-sm lg:grid-cols-12">
            <div className="aspect-[16/10] overflow-hidden bg-cream lg:col-span-7 lg:aspect-auto">
              {(() => {
                const img = resolveSiteImage(featuredPost.coverKey, featuredPost.coverUrl);
                return img ? (
                  <img src={img.src} alt={featuredPost.title} className="h-full w-full object-cover" />
                ) : null;
              })()}
            </div>
            <div className="flex flex-col justify-center p-7 md:p-10 lg:col-span-5">
              <span className="eyebrow text-[#8c6313]">Featured Story · {featuredPost.category}</span>
              <h2 className="mt-3 font-display text-3xl leading-snug text-[#281A17] sm:text-4xl">
                {featuredPost.title}
              </h2>
              <p className="mt-3 text-xs text-[#74645B]">
                By {featuredPost.author} ·{" "}
                {new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(
                  new Date(featuredPost.publishedAt),
                )}{" "}
                · {estimateReadingMinutes(featuredPost.body)} {t("blog.minRead")}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[#74645B]">{featuredPost.excerpt}</p>
              <Link
                to="/blog/$slug"
                params={{ slug: featuredPost.slug }}
                className="mt-7 inline-flex w-fit items-center gap-2 rounded bg-burgundy px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-burgundy-dark"
              >
                {t("home.blog.readMore")} <ArrowRight className="size-4 text-gold-warm" />
              </Link>
            </div>
          </article>
        )}

        {/* Search & 6 Category Filters */}
        <div className="flex flex-col gap-4 border-y border-border py-5 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            <button
              type="button"
              onClick={() => setSelectedCategory("All")}
              className={cn(
                "shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium transition",
                selectedCategory === "All"
                  ? "border-burgundy bg-burgundy text-white"
                  : "border-border bg-white hover:border-burgundy",
              )}
            >
              {t("blog.all")}
            </button>
            {BLOG_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  "shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium transition",
                  selectedCategory === cat
                    ? "border-burgundy bg-burgundy text-white"
                    : "border-border bg-white hover:border-burgundy",
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 rounded border border-border bg-white px-3 py-2 md:w-72">
            <Search className="size-4 text-[#8c6313]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search articles…"
              className="w-full bg-transparent text-xs outline-none"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear">
                <X className="size-3.5" />
              </button>
            )}
          </label>
        </div>

        {/* Articles Grid */}
        {shownPosts.length === 0 ? (
          <div className="mt-12 rounded-md border border-border bg-white p-14 text-center">
            <BookOpen className="mx-auto size-8 text-burgundy" />
            <p className="mt-4 font-display text-3xl text-[#281A17]">No stories match your filter.</p>
          </div>
        ) : (
          <div className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {shownPosts.map((post) => {
              const img = resolveSiteImage(post.coverKey, post.coverUrl);
              return (
                <article
                  key={post.id}
                  className="group flex flex-col overflow-hidden rounded-md border border-border bg-white shadow-2xs transition hover:border-gold hover:shadow-md"
                >
                  {img && (
                    <Link
                      to="/blog/$slug"
                      params={{ slug: post.slug }}
                      className="block aspect-[16/10] overflow-hidden bg-cream"
                    >
                      <img
                        src={img.src}
                        alt={post.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    </Link>
                  )}
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#74645B]">
                      <span className="font-semibold uppercase tracking-wider text-burgundy">{post.category}</span>
                      <span>
                        {new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(
                          new Date(post.publishedAt),
                        )}
                      </span>
                    </div>
                    <Link to="/blog/$slug" params={{ slug: post.slug }} className="mt-3 block">
                      <h2 className="font-display text-2xl leading-snug text-[#281A17] group-hover:text-burgundy">
                        {post.title}
                      </h2>
                    </Link>
                    <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#74645B]">{post.excerpt}</p>
                    <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-xs">
                      <span className="text-[#74645B]">By {post.author}</span>
                      <Link
                        to="/blog/$slug"
                        params={{ slug: post.slug }}
                        className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-burgundy hover:text-[#8c6313]"
                      >
                        {t("home.blog.readMore")} <ArrowRight className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {visibleCount < filtered.length && (
          <div className="mt-12 text-center">
            <button
              type="button"
              onClick={() => setVisibleCount((n) => n + 6)}
              className="rounded border border-burgundy bg-white px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-burgundy transition hover:bg-burgundy hover:text-white"
            >
              {t("blog.loadMore")}
            </button>
          </div>
        )}

        <div className="mt-16 rounded-md border border-border bg-cream p-8 text-center">
          <p className="eyebrow text-[#8c6313]">Chef Eric’s Archive</p>
          <p className="mt-2 font-display text-3xl text-[#281A17]">
            Explore all 44 verified pastry formulas in the Master Recipe Book.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              to="/recipes"
              className="rounded bg-burgundy px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white"
            >
              Browse Recipe Library
            </Link>
            <Link
              to="/master-book"
              className="rounded border border-burgundy bg-white px-6 py-3 text-xs font-semibold uppercase tracking-wider text-burgundy"
            >
              Master Book Gallery
            </Link>
          </div>
        </div>
      </section>
      <CustomSectionsRenderer sections={doc.pages.blog} />
    </div>
  );
}
