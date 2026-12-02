import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { useSiteConfig } from "@/hooks/use-site-config";
import { resolveSiteImage } from "@/lib/site-config";

export const Route = createFileRoute("/blog")({
  head: () => ({
    meta: [
      { title: "Culinary Journal & Stories — The Rolling Pin Bakery" },
      {
        name: "description",
        content: "Culinary stories, pastry notes, and publications from Head Chef Eric and The Rolling Pin Bakery team.",
      },
    ],
  }),
  component: BlogPage,
});

function BlogPage() {
  const { doc } = useSiteConfig(false);
  const published = doc.blogPosts.filter((post) => post.status === "published");

  return (
    <>
      <PageHero eyebrow="Culinary Journal" title={<>Stories from <em className="text-brass">Chef Eric’s pass.</em></>}>
        Techniques, seasonal ingredient studies, and bakery dispatches published from our atelier.
      </PageHero>
      <section className="mx-auto max-w-7xl px-5 pb-28 md:px-10">
        {published.length === 0 ? (
          <div className="border hairline bg-card p-16 text-center">
            <BookOpen className="mx-auto size-8 text-brass" />
            <p className="mt-4 font-display text-3xl">No published stories yet.</p>
          </div>
        ) : (
          <div className="grid gap-10 md:grid-cols-2">
            {published.map((post, idx) => {
              const img = resolveSiteImage(post.coverKey, post.coverUrl);
              return (
                <Reveal key={post.id} delay={idx * 80} className="flex flex-col border hairline bg-card">
                  {img && (
                    <div className="aspect-[16/10] overflow-hidden">
                      <img src={img.src} alt={post.title} className="h-full w-full object-cover" />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-8">
                    <div className="flex items-center justify-between gap-3">
                      <span className="eyebrow text-brass">{post.category}</span>
                      <span className="text-xs text-muted-foreground">
                        {new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(post.publishedAt))}
                      </span>
                    </div>
                    <h2 className="mt-4 text-3xl md:text-4xl">{post.title}</h2>
                    <p className="mt-3 text-sm font-medium text-foreground/80">By {post.author}</p>
                    <p className="mt-4 leading-relaxed text-muted-foreground">{post.body}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        )}
        <div className="mt-16 flex flex-wrap justify-center gap-4 border-t hairline pt-10">
          <Link to="/recipes" className="eyebrow inline-flex items-center gap-2 bg-primary px-6 py-3.5 text-primary-foreground hover:bg-brass hover:text-cocoa">
            Explore 44 Recipes <ArrowRight className="size-4" />
          </Link>
          <Link to="/shop" className="eyebrow inline-flex items-center gap-2 border border-foreground/30 px-6 py-3.5 hover:border-brass hover:text-brass">
            Visit Bakery Shop
          </Link>
        </div>
      </section>
    </>
  );
}
