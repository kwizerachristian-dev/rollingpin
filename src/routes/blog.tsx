import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { editorialPosts } from "@/data/bakery";

export const Route = createFileRoute("/blog")({
  head: () => ({
    meta: [
      { title: "Journal — The Rolling Pin Bakery" },
      {
        name: "description",
        content: "Bakery stories, baking notes and Chef Eric's culinary journal.",
      },
    ],
  }),
  component: Blog,
});

function Blog() {
  return (
    <div className="pt-24">
      <section className="bg-cocoa text-cocoa-foreground">
        <div className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
          <p className="eyebrow text-brass">The bakery journal</p>
          <h1 className="mt-5 max-w-4xl text-6xl leading-[0.95] md:text-8xl">
            Stories from the kitchen.
          </h1>
          <p className="mt-8 max-w-2xl text-lg leading-relaxed text-cocoa-foreground/75">
            A future CMS will make these articles editable, publishable and searchable. For now, the
            journal creates a clear home for verified bakery stories and the preserved recipe
            archive.
          </p>
        </div>
      </section>
      <section className="mx-auto grid max-w-7xl gap-8 px-5 py-20 md:grid-cols-3 md:px-10 md:py-28">
        {editorialPosts.map((post) => (
          <article key={post.title} className="group">
            <Link to={post.href}>
              <div className="aspect-[4/3] overflow-hidden">
                <img
                  src={post.image}
                  alt=""
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </div>
              <p className="eyebrow mt-5 text-brass">{post.category}</p>
              <h2 className="mt-3 text-4xl leading-tight">{post.title}</h2>
              <p className="mt-3 text-muted-foreground">{post.excerpt}</p>
              <span className="eyebrow mt-6 inline-flex items-center gap-2 border-b border-brass pb-1">
                Read story <ArrowRight className="size-4" />
              </span>
            </Link>
          </article>
        ))}
      </section>
    </div>
  );
}
