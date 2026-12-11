import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BakeryBreadcrumbs } from "@/components/site/BakeryBreadcrumbs";
import { useSiteConfig } from "@/hooks/use-site-config";
import { submitContactEnquiry } from "@/lib/catalog.functions";
import { useI18n } from "@/lib/i18n";
import { resolveSiteImage } from "@/lib/site-config";

export const Route = createFileRoute("/blog/$slug")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.slug.replace(/-/g, " ")} — Bakery Journal | The Rolling Pin Bakery` },
      { name: "description", content: "Editorial article from The Rolling Pin Bakery Journal." },
    ],
  }),
  component: BlogArticlePage,
});

function BlogArticlePage() {
  const { slug } = Route.useParams();
  const { doc } = useSiteConfig(false);
  const { t } = useI18n();
  const subscribeFn = useServerFn(submitContactEnquiry);
  const [subEmail, setSubEmail] = useState("");
  const [subBusy, setSubBusy] = useState(false);
  const [subDone, setSubDone] = useState(false);

  const post = doc.blogPosts.find((p) => p.slug === slug);
  if (!post) throw notFound();

  const cover = resolveSiteImage(post.coverKey, post.coverUrl);
  const paragraphs = post.body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const readingMinutes = Math.max(2, Math.ceil(post.body.split(/\s+/).length / 180));
  const related = doc.blogPosts
    .filter((p) => p.slug !== post.slug && p.status === "published")
    .slice(0, 3);

  async function handleShare() {
    const url = typeof window !== "undefined" ? window.location.href : "https://therollingpin.rw";
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: post!.title, url });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    await navigator.clipboard?.writeText(url);
    toast.success("Article link copied.");
  }

  return (
    <article className="bg-ivory text-[#281A17]">
      <header className="border-b border-border bg-cream/75 pt-28 pb-12 md:pt-36">
        <div className="mx-auto max-w-4xl px-5 md:px-10">
          <BakeryBreadcrumbs
            items={[
              { label: t("nav.blog"), to: "/blog" },
              { label: post.title },
            ]}
          />
          <p className="eyebrow text-burgundy">{post.category}</p>
          <h1 className="mt-3 font-display text-4xl leading-tight text-[#281A17] sm:text-6xl">
            {post.title}
          </h1>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4 text-xs text-[#74645B]">
            <span>
              By <strong className="text-[#281A17]">{post.author}</strong> ·{" "}
              {new Intl.DateTimeFormat("en-GB", { dateStyle: "long" }).format(new Date(post.publishedAt))} ·{" "}
              {readingMinutes} {t("blog.minRead")}
            </span>
            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex items-center gap-1.5 rounded border border-border bg-white px-3.5 py-1.5 font-medium text-[#281A17] transition hover:border-burgundy hover:text-burgundy"
            >
              <Share2 className="size-3.5" /> Share
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-5 py-12 md:px-10">
        {cover && (
          <div className="mb-10 overflow-hidden rounded-lg border border-border bg-white p-2 shadow-sm">
            <img
              src={cover.src}
              alt={post.title}
              className="aspect-[16/9] w-full rounded object-cover"
            />
          </div>
        )}

        <p className="font-display text-2xl italic leading-relaxed text-burgundy">
          {post.excerpt}
        </p>

        <div className="mt-8 space-y-6 text-base leading-relaxed text-[#281A17]/90 sm:text-lg">
          {paragraphs.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>

        {/* Newsletter Inline Box */}
        <div className="mt-14 rounded-lg border border-gold/40 bg-cream p-7 text-center">
          <p className="eyebrow text-[#8c6313]">{t("home.newsletter.eyebrow")}</p>
          <h2 className="mt-2 font-display text-3xl text-[#281A17]">{t("home.newsletter.title")}</h2>
          {subDone ? (
            <p className="mt-4 text-sm font-medium text-burgundy">{t("home.newsletter.success")}</p>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const cleaned = subEmail.trim();
                if (!cleaned || subBusy) return;
                setSubBusy(true);
                try {
                  await subscribeFn({
                    data: {
                      name: "Newsletter Subscriber",
                      email: cleaned,
                      phone: "",
                      subject: "Newsletter Subscription",
                      message: `Subscribed while reading article "${post.title}".`,
                      company: "",
                    },
                  });
                  setSubDone(true);
                  setSubEmail("");
                  toast.success(t("home.newsletter.success"));
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Could not save subscription.");
                } finally {
                  setSubBusy(false);
                }
              }}
              className="mx-auto mt-5 flex max-w-md flex-col gap-2 sm:flex-row"
            >
              <input
                type="email"
                required
                value={subEmail}
                onChange={(e) => setSubEmail(e.target.value)}
                placeholder={t("home.newsletter.placeholder")}
                className="flex-1 rounded border border-border bg-white px-4 py-2.5 text-sm outline-none focus:border-burgundy"
              />
              <button
                type="submit"
                className="rounded bg-burgundy px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white"
              >
                {t("home.newsletter.cta")}
              </button>
            </form>
          )}
        </div>

        <div className="mt-10">
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-burgundy hover:underline"
          >
            <ArrowLeft className="size-4" /> {t("blog.all")}
          </Link>
        </div>
      </div>

      {related.length > 0 && (
        <section className="border-t border-border bg-white py-14">
          <div className="mx-auto max-w-7xl px-5 md:px-10">
            <h2 className="font-display text-3xl text-[#281A17]">{t("blog.related")}</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {related.map((item) => {
                const img = resolveSiteImage(item.coverKey, item.coverUrl);
                return (
                  <Link
                    key={item.id}
                    to="/blog/$slug"
                    params={{ slug: item.slug }}
                    className="group overflow-hidden rounded-md border border-border bg-ivory transition hover:border-gold"
                  >
                    {img && (
                      <div className="aspect-[16/10] overflow-hidden">
                        <img src={img.src} alt={item.title} className="h-full w-full object-cover transition group-hover:scale-105" />
                      </div>
                    )}
                    <div className="p-5">
                      <span className="eyebrow text-[#8c6313]">{item.category}</span>
                      <h3 className="mt-2 font-display text-xl text-[#281A17] group-hover:text-burgundy">
                        {item.title}
                      </h3>
                      <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-burgundy">
                        {t("home.blog.readMore")} <ArrowRight className="size-3.5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}
