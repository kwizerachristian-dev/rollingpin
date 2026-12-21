import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Clock, ExternalLink, MapPin, MessageCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { bakeryPhotos } from "@/assets/bakery";
import { categoryImage, getCategory, photos, recipeImage, recipes } from "@/data/book";
import { useSiteConfig } from "@/hooks/use-site-config";
import {
  buildWhatsAppOrderUrl,
  MAPS_URL_DEFAULT,
  PICKUP_ADDRESS,
  PICKUP_LANDMARK,
} from "@/lib/contact";
import { resolveSiteImage } from "@/lib/site-config";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/atelier")({
  head: () => ({
    meta: [
      { title: "The Atelier — Chef Eric's Story, Journal & Contact" },
      {
        name: "description",
        content:
          "Inside our 4:30 AM lamination craft, Chef Eric's Master Recipe Book, bakery journal, and Gikondo pickup concierge.",
      },
    ],
  }),
  component: AtelierPage,
});

function AtelierPage() {
  const { doc } = useSiteConfig(false);
  const [tab, setTab] = useState<"all" | "journal" | "recipes">("all");
  const publishedPosts = useMemo(
    () => doc.blogPosts.filter((p) => p.status === "published"),
    [doc.blogPosts],
  );
  const featuredRecipes = useMemo(() => recipes.slice(0, 6), []);
  const address = doc.business.address || PICKUP_ADDRESS;
  const landmark = doc.business.pickupLandmark || PICKUP_LANDMARK;
  const mapUrl = doc.business.googleMapsUrl || MAPS_URL_DEFAULT;

  return (
    <div className="min-h-screen bg-[#FAF6F0] pt-24 pb-24 text-[#1D120C] dark:bg-[#130D0A] dark:text-[#F7EFE6]">
      {/* Editorial Narrative */}
      <section className="mx-auto max-w-7xl px-5 pb-16 md:px-10">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="eyebrow text-[#C68343]">The Atelier · 04:30 AM Lamination Craft</p>
            <h1 className="mt-3 font-display text-5xl font-semibold leading-[1.02] sm:text-6xl">
              Chef Eric&apos;s <em className="font-normal text-[#5E172E] dark:text-[#E6B177]">Craft &amp; Journal</em>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[#6E5648] dark:text-[#BCA89B]">
              Every morning before Kigali wakes, our pastry team folds cultured butter through cold-fermented doughs, reduces fresh orchard berries, and tempers 70% dark chocolate couverture inside our Gikondo bakehouse.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/master-book"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#1D120C] px-6 text-xs font-bold text-[#FAF6F0] dark:bg-[#C68343] dark:text-[#130D0A]"
              >
                <BookOpen className="size-4" /> Explore 2026 Master Book
              </Link>
              <a
                href={buildWhatsAppOrderUrl("Hello The Rolling Pin Atelier!", doc.business.whatsappPhone)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E5D9CB] bg-[#FDFBF8] px-5 text-xs font-semibold hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#1B130F]"
              >
                <MessageCircle className="size-4 text-[#2D6A4F]" /> Concierge Chat
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-[#E5D9CB] bg-[#FDFBF8] p-2 shadow-xl dark:border-[#33261F] dark:bg-[#1B130F]">
              <img
                src={photos.team.src}
                alt="Head Chef Eric and The Rolling Pin pastry team"
                className="aspect-[16/10] w-full rounded-2xl object-cover object-top"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Filterable Journal & Recipes Grid */}
      <section className="mx-auto max-w-7xl px-5 py-10 md:px-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#E5D9CB] pb-4 dark:border-[#33261F]">
          <h2 className="font-display text-3xl font-bold">Journal &amp; Master Recipes</h2>
          <div className="flex gap-1.5">
            {(["all", "journal", "recipes"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition",
                  tab === t
                    ? "bg-[#1D120C] text-[#FAF6F0] dark:bg-[#C68343] dark:text-[#130D0A]"
                    : "bg-[#F2EAE0] text-[#6E5648] dark:bg-[#1B130F] dark:text-[#BCA89B]",
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {(tab === "all" || tab === "journal") &&
            publishedPosts.map((post) => {
              const img = resolveSiteImage(post.coverKey, post.coverUrl);
              return (
                <Link
                  key={post.id}
                  to="/blog/$slug"
                  params={{ slug: post.slug }}
                  className="group overflow-hidden rounded-3xl border border-[#E5D9CB] bg-[#FDFBF8] shadow-2xs transition hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#1B130F]"
                >
                  {img && (
                    <img
                      src={img.src}
                      alt={post.title}
                      loading="lazy"
                      className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  )}
                  <div className="p-5">
                    <span className="eyebrow text-[#C68343]">{post.category}</span>
                    <h3 className="mt-1 font-display text-2xl font-bold leading-snug group-hover:text-[#5E172E]">
                      {post.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-xs text-[#6E5648] dark:text-[#BCA89B]">{post.excerpt}</p>
                  </div>
                </Link>
              );
            })}

          {(tab === "all" || tab === "recipes") &&
            featuredRecipes.map((rec) => {
              const photo = recipeImage(rec) ?? categoryImage(rec.category);
              const catName = getCategory(rec.category)?.name ?? "Master Recipe";
              return (
                <Link
                  key={rec.id}
                  to="/recipes/$id"
                  params={{ id: rec.id }}
                  className="group overflow-hidden rounded-3xl border border-[#E5D9CB] bg-[#FDFBF8] shadow-2xs transition hover:border-[#C68343] dark:border-[#33261F] dark:bg-[#1B130F]"
                >
                  <img
                    src={photo?.src || bakeryPhotos.collectionCakes.src}
                    alt={rec.name}
                    loading="lazy"
                    className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="p-5">
                    <span className="eyebrow text-[#5E172E] dark:text-[#E6B177]">Master Recipe</span>
                    <h3 className="mt-1 font-display text-2xl font-bold leading-snug">{rec.name}</h3>
                    <p className="mt-2 line-clamp-2 text-xs text-[#6E5648] dark:text-[#BCA89B]">
                      {catName} · Verified Chef Eric formula
                    </p>
                  </div>
                </Link>
              );
            })}
        </div>
      </section>

      {/* Gikondo Atelier Concierge Card */}
      <section className="mx-auto max-w-7xl px-5 pt-12 md:px-10">
        <div className="grid items-center gap-6 rounded-3xl border border-[#E5D9CB] bg-[#1D120C] p-8 text-[#FAF6F0] lg:grid-cols-12 md:p-10">
          <div className="lg:col-span-7">
            <p className="eyebrow text-[#E6B177]">Gikondo Atelier &amp; Concierge</p>
            <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">{address}</h2>
            <p className="mt-2 text-sm text-[#D8C9BC]">{landmark}</p>
            <div className="mt-5 flex flex-wrap gap-5 text-xs text-[#E7D8CA]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-4 text-[#C68343]" /> Online &amp; WhatsApp 24/7
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4 text-[#C68343]" /> Counter Pickup 07:00 – 21:00
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 lg:col-span-5 lg:justify-end">
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#C68343] px-6 text-xs font-bold text-[#1D120C]"
            >
              <ExternalLink className="size-4" /> Google Maps
            </a>
            <a
              href={buildWhatsAppOrderUrl("Hello The Rolling Pin! I have a question for the Atelier.")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#2D6A4F] px-6 text-xs font-bold text-white"
            >
              <MessageCircle className="size-4" /> WhatsApp +250 783 354 419
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
