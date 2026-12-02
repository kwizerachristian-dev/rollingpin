import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Calendar, Clock, MapPin, Plus, ShoppingBag, Sparkles, UtensilsCrossed } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CheckoutDrawer } from "@/components/site/CheckoutDrawer";
import { CustomSectionsRenderer } from "@/components/site/CustomSections";
import { PageHero } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { Button } from "@/components/ui/button";
import { photos } from "@/data/book";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useCart } from "@/hooks/use-cart";
import { useSiteConfig } from "@/hooks/use-site-config";
import { supabase } from "@/integrations/supabase/client";
import { enrichMenuItems, formatRwf, MENU_CATEGORIES } from "@/lib/catalog";
import { listMenuItems, submitContactEnquiry } from "@/lib/catalog.functions";
import { buildWhatsAppOrderUrl } from "@/lib/contact";
import { resolveSiteImage } from "@/lib/site-config";
import { cn } from "@/lib/utils";

const menuQueryOptions = queryOptions({
  queryKey: ["restaurant-menu"],
  queryFn: () => listMenuItems(),
  staleTime: 60_000,
});

export const Route = createFileRoute("/menu")({
  loader: ({ context }) => context.queryClient.ensureQueryData(menuQueryOptions),
  head: () => ({
    meta: [
      { title: "Restaurant Menu — The Rolling Pin Bakery" },
      {
        name: "description",
        content:
          "Explore breakfast, starters, main courses, bakery specials, plated desserts, hot and cold beverages, seasonal specials, takeaway ordering, and table reservations.",
      },
      { property: "og:title", content: "Restaurant Menu — The Rolling Pin Bakery" },
      { property: "og:description", content: "Breakfast, starters, mains, bakery specials, desserts, and beverages." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MenuPage,
});

function MenuPage() {
  const { data: rawItems } = useSuspenseQuery(menuQueryOptions);
  const items = useMemo(() => enrichMenuItems(rawItems), [rawItems]);
  const [selectedCat, setSelectedCat] = useState<string>("All");
  const [cartOpen, setCartOpen] = useState(false);

  const cart = useCart();
  const { user } = useAuthUser();
  const { doc, getPageSections } = useSiteConfig(false);
  const sectionsMeta = getPageSections("menu");
  const hero = sectionsMeta.find((s) => s.id === "menu-hero");

  const dailySpecials = items.filter((item) => item.dailySpecial);
  const visibleSections = MENU_CATEGORIES.filter(
    (cat) => selectedCat === "All" || selectedCat === cat,
  )
    .map((category) => ({
      category,
      items: items.filter((item) => item.canonicalCategory === category),
    }))
    .filter((section) => section.items.length > 0);

  // Table reservation state
  const submitEnquiryFn = useServerFn(submitContactEnquiry);
  const userMeta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const [guestName, setGuestName] = useState(typeof userMeta["display_name"] === "string" ? userMeta["display_name"] : "");
  const [guestEmail, setGuestEmail] = useState(user?.email ?? "");
  const [guestPhone, setGuestPhone] = useState(typeof userMeta["phone"] === "string" ? userMeta["phone"] : "");
  const [partySize, setPartySize] = useState("2 Guests");
  const [resDate, setResDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [resTime, setResTime] = useState("12:30");
  const [seating, setSeating] = useState("Indoor Dining Room");
  const [resNotes, setResNotes] = useState("");
  const [reserving, setReserving] = useState(false);
  const [reservationRef, setReservationRef] = useState<string | null>(null);

  async function submitReservation(event: React.FormEvent) {
    event.preventDefault();
    setReserving(true);
    try {
      const refCode = `RES-${Date.now().toString().slice(-5)}`;
      const msg = [
        `Table Reservation Enquiry #${refCode}`,
        `Date: ${resDate} at ${resTime}`,
        `Party Size: ${partySize}`,
        `Seating: ${seating}`,
        resNotes ? `Notes: ${resNotes}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      await submitEnquiryFn({
        data: {
          name: guestName.trim(),
          email: guestEmail.trim(),
          phone: guestPhone.trim(),
          subject: `Table Reservation (${resDate} · ${partySize}) #${refCode}`.slice(0, 120),
          message: msg.slice(0, 2990),
          company: "",
        },
      });

      if (user) {
        const existing = Array.isArray(userMeta["reservations"]) ? userMeta["reservations"] : [];
        await supabase.auth.updateUser({
          data: {
            reservations: [
              {
                id: refCode,
                type: "table_reservation",
                date: resDate,
                time: resTime,
                details: `${partySize} · ${seating}`,
                status: "requested",
                createdAt: new Date().toISOString(),
              },
              ...existing.slice(0, 19),
            ],
          },
        });
      }

      setReservationRef(refCode);
      toast.success("Table reservation enquiry sent to the restaurant host.");
    } catch {
      toast.error("Could not send reservation enquiry. Please call or WhatsApp us.");
    } finally {
      setReserving(false);
    }
  }

  return (
    <>
      <PageHero
        eyebrow={hero?.eyebrow ?? "Restaurant & Café Menu"}
        title={<>{hero?.heading ?? "From the bakery to the table."}</>}
        meta={
          <div className="space-y-1">
            <p className="eyebrow text-brand">Dine-In &amp; Takeaway</p>
            <p className="font-display text-2xl tabular-nums text-foreground">
              {MENU_CATEGORIES.length} Courses · Prepared Fresh Daily
            </p>
          </div>
        }
      >
        {hero?.body ??
          "Breakfast, starters, main courses, bakery specials, plated desserts, and hot & cold beverages—available for dine-in or takeaway."}
      </PageHero>

      {/* Daily Specials & Quick Controls */}
      <section className="mx-auto max-w-7xl px-5 pb-12 pt-8 md:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4 border-y hairline py-4">
          <div className="flex items-center gap-2 text-sm">
            <UtensilsCrossed className="size-4 text-brand" />
            <span className="eyebrow text-brand">Dine-In &amp; Takeaway</span>
            <span className="hidden text-muted-foreground sm:inline">· Prepared fresh to order</span>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="#reserve-table" className="eyebrow border hairline px-4 py-2.5 transition hover:border-brand hover:text-brand">
              Reserve a Table
            </a>
            <Button
              type="button"
              onClick={() => setCartOpen(true)}
              className="eyebrow h-auto gap-2 bg-primary px-5 py-2.5 text-white transition hover:bg-brand"
            >
              <ShoppingBag className="size-4" /> Takeaway Basket · {cart.count}
            </Button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-5 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none]">
          {["All", ...MENU_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              aria-pressed={selectedCat === cat}
              className={cn(
                "eyebrow shrink-0 border px-4 py-2 transition",
                selectedCat === cat ? "border-brand bg-brand text-white" : "hover:border-brand hover:text-brand",
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Daily Specials Band */}
        {dailySpecials.length > 0 && selectedCat === "All" && (
          <div className="mt-10 bg-cocoa p-6 text-cocoa-foreground md:p-10">
            <div className="flex items-center gap-2 text-brass">
              <Sparkles className="size-4" />
              <span className="eyebrow">Chef Eric’s Daily Specials</span>
            </div>
            <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {dailySpecials.map((special) => {
                const img = resolveSiteImage(special.imageKey);
                return (
                  <div key={special.id} className="flex flex-col border border-cocoa-foreground/15 bg-cocoa-foreground/5 p-4">
                    {img && (
                      <div className="aspect-[16/10] overflow-hidden">
                        <img src={img.src} alt={special.name} loading="lazy" className="h-full w-full object-cover" />
                      </div>
                    )}
                    <p className="eyebrow mt-4 text-[0.6rem] text-brass">{special.canonicalCategory}</p>
                    <h3 className="mt-1 font-display text-2xl">{special.name}</h3>
                    <p className="mt-2 flex-1 text-xs text-cocoa-foreground/75">{special.description}</p>
                    <div className="mt-4 flex items-center justify-between border-t border-cocoa-foreground/15 pt-3">
                      <span className="font-display text-xl text-brass">{formatRwf(special.price_rwf)}</span>
                      <button
                        type="button"
                        onClick={() => {
                          cart.add(
                            {
                              id: special.id,
                              slug: special.slug,
                              name: special.name,
                              description: special.description,
                              category: special.canonicalCategory,
                              price_rwf: special.price_rwf,
                              image_key: special.imageKey,
                              featured: true,
                            },
                            { orderType: "restaurant_takeaway", isSupabaseBacked: false },
                          );
                          toast.success(`${special.name} added for takeaway.`);
                        }}
                        className="eyebrow inline-flex items-center gap-1 border border-brass px-3 py-1.5 text-[0.62rem] text-brass transition hover:border-brand hover:bg-brand hover:text-white"
                      >
                        <Plus className="size-3" /> Takeaway
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Main Menu Sections + Restaurant Sidebar */}
      <section className="mx-auto grid max-w-7xl gap-14 px-5 pb-24 md:px-10 md:pb-32 lg:grid-cols-[1.25fr_0.75fr]">
        <div>
          {visibleSections.map((section, sectionIndex) => (
            <Reveal key={section.category} className="border-t hairline py-10 first:pt-0" delay={sectionIndex * 60}>
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-4xl md:text-5xl">{section.category}</h2>
                <span className="eyebrow text-brass">{String(sectionIndex + 1).padStart(2, "0")}</span>
              </div>
              <ul className="mt-8 space-y-6">
                {section.items.map((item) => {
                  const itemImg = resolveSiteImage(item.imageKey);
                  return (
                    <li key={item.id} className="flex gap-4 border-b border-border/50 pb-6 last:border-b-0">
                      {itemImg && (
                        <img
                          src={itemImg.src}
                          alt={item.name}
                          loading="lazy"
                          className="hidden size-20 shrink-0 object-cover sm:block"
                        />
                      )}
                      <div className="flex-1">
                        <div className="flex items-baseline gap-3">
                          <h3 className="font-display text-2xl">{item.name}</h3>
                          <span className="min-w-4 flex-1 border-b border-dotted border-brass/60" aria-hidden />
                          <span className="eyebrow whitespace-nowrap text-brass">{formatRwf(item.price_rwf)}</span>
                        </div>
                        <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
                          {item.description}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          <span className="text-[0.7rem] uppercase tracking-wider text-brass">
                            {item.available ? "Available today" : "Sold out"}
                          </span>
                          {item.dietary?.map((tag) => (
                            <span key={tag} className="border hairline px-2 py-0.5 text-[0.65rem] text-muted-foreground">
                              {tag}
                            </span>
                          ))}
                          <button
                            type="button"
                            onClick={() => {
                              cart.add(
                                {
                                  id: item.id,
                                  slug: item.slug,
                                  name: item.name,
                                  description: item.description,
                                  category: item.canonicalCategory,
                                  price_rwf: item.price_rwf,
                                  image_key: item.imageKey,
                                  featured: false,
                                },
                                { orderType: "restaurant_takeaway", isSupabaseBacked: false },
                              );
                              toast.success(`${item.name} added to takeaway basket.`);
                            }}
                            className="eyebrow ml-auto inline-flex items-center gap-1 border border-brand/60 px-3 py-1 text-[0.6rem] text-brand transition hover:border-brand hover:bg-brand hover:text-white"
                          >
                            <Plus className="size-3" /> Add takeaway
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Reveal>
          ))}
        </div>

        {/* Sticky Reservation & Location Column */}
        <aside className="space-y-8 lg:sticky lg:top-28 lg:self-start">
          <div className="aspect-[4/3] overflow-hidden">
            <img src={photos.pavlova.src} alt={photos.pavlova.caption} className="h-full w-full object-cover" />
          </div>

          <div id="reserve-table" className="border hairline bg-card p-6 md:p-8">
            <p className="eyebrow text-brass">Dine With Us</p>
            <h2 className="mt-2 text-3xl">Table Reservation Enquiry</h2>
            {reservationRef ? (
              <div className="mt-6 border border-brass/50 bg-paper p-5">
                <p className="eyebrow text-brass">Request Sent · #{reservationRef}</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Our dining room host has received your request for {resDate} at {resTime} ({partySize}).
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <a
                    href={buildWhatsAppOrderUrl(`Hello! Table reservation enquiry #${reservationRef} for ${partySize} on ${resDate} at ${resTime} (${seating}).`)}
                    target="_blank"
                    rel="noreferrer"
                    className="eyebrow bg-[#25D366] px-4 py-2 text-white"
                  >
                    Confirm via WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => setReservationRef(null)}
                    className="eyebrow border hairline px-4 py-2"
                  >
                    New booking
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={(e) => void submitReservation(e)} className="mt-5 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="eyebrow text-muted-foreground">Date</span>
                    <input required type="date" value={resDate} onChange={(e) => setResDate(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm outline-none focus:border-brass" />
                  </label>
                  <label className="block">
                    <span className="eyebrow text-muted-foreground">Time</span>
                    <input required type="time" value={resTime} onChange={(e) => setResTime(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm outline-none focus:border-brass" />
                  </label>
                  <label className="block">
                    <span className="eyebrow text-muted-foreground">Party Size</span>
                    <select value={partySize} onChange={(e) => setPartySize(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm outline-none focus:border-brass">
                      <option>1 Guest</option>
                      <option>2 Guests</option>
                      <option>4 Guests</option>
                      <option>6 Guests</option>
                      <option>8+ Private Table</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="eyebrow text-muted-foreground">Seating</span>
                    <select value={seating} onChange={(e) => setSeating(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm outline-none focus:border-brass">
                      <option>Indoor Dining Room</option>
                      <option>Pastry Bar</option>
                      <option>Garden Terrace</option>
                    </select>
                  </label>
                </div>
                <label className="block">
                  <span className="eyebrow text-muted-foreground">Name</span>
                  <input required value={guestName} onChange={(e) => setGuestName(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm outline-none focus:border-brass" />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="eyebrow text-muted-foreground">Email</span>
                    <input required type="email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm outline-none focus:border-brass" />
                  </label>
                  <label className="block">
                    <span className="eyebrow text-muted-foreground">Phone</span>
                    <input required value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} placeholder="+250 7..." className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm outline-none focus:border-brass" />
                  </label>
                </div>
                <label className="block">
                  <span className="eyebrow text-muted-foreground">Special requests</span>
                  <input value={resNotes} onChange={(e) => setResNotes(e.target.value)} placeholder="Dietary allergies, occasion…" className="mt-1 w-full border hairline bg-background px-3 py-2 text-sm outline-none focus:border-brass" />
                </label>
                <Button type="submit" disabled={reserving} className="eyebrow h-auto w-full gap-2 bg-primary py-3.5 text-white transition hover:bg-brand">
                  <Calendar className="size-4" /> {reserving ? "Sending request…" : "Request Table Reservation"}
                </Button>
              </form>
            )}
          </div>

          <div className="border hairline bg-paper p-6 text-sm space-y-3">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 size-4 shrink-0 text-brass" />
              <span>{doc.business.address}, {doc.business.city}</span>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 size-4 shrink-0 text-brass" />
              <div>
                {doc.business.openingHours.map((slot) => (
                  <p key={slot.days}>{slot.days}: {slot.hours}</p>
                ))}
              </div>
            </div>
            <div className="pt-2">
              <Link to="/shop" className="eyebrow inline-flex items-center gap-2 border-b border-brass pb-1 text-brass">
                Order whole cakes in Shop
              </Link>
            </div>
          </div>
        </aside>
      </section>

      <CustomSectionsRenderer sections={sectionsMeta} />
      <CheckoutDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
