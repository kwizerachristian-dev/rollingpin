import { categories, recipes, searchRecipes } from "@/data/book";
import { applySiteMutation, publishSiteDraft, rollbackSiteCheckpoint } from "@/hooks/use-site-config";
import {
  BAKERY_COLLECTIONS,
  formatRwf,
  type MenuItem,
  type Product,
} from "@/lib/catalog";
import {
  PAGE_LABELS,
  type CustomRecipeEntry,
  type PageKey,
  type SiteCheckpoint,
  type SiteDocument,
} from "@/lib/site-config";

export interface AiProposedChange {
  id: string;
  summary: string;
  targetPage: PageKey | "business" | "master-book" | "recipes" | "all";
  targetSection?: string | undefined;
  beforePreview: string;
  afterPreview: string;
  requiresPublishConfirmation: boolean;
  execute: (publishNow: boolean, actorName: string) => SiteCheckpoint | null;
}

export interface AiReply {
  text: string;
  suggestedLinks?: Array<{ label: string; to: string }> | undefined;
  proposal?: AiProposedChange | undefined;
}

function detectPageFromPath(pathname: string): PageKey {
  if (pathname.startsWith("/shop")) return "shop";
  if (pathname.startsWith("/menu")) return "menu";
  if (pathname.startsWith("/head-chef") || pathname.startsWith("/about")) return "head-chef";
  if (pathname.startsWith("/creations")) return "creations";
  if (pathname.startsWith("/recipes")) return "recipes";
  if (pathname.startsWith("/master-book") || pathname.startsWith("/book") || pathname.startsWith("/gallery")) {
    return "master-book";
  }
  if (pathname.startsWith("/contact")) return "contact";
  return "home";
}

function extractQuotedOrAfter(input: string, markers: string[]): string | null {
  const quoted = input.match(/["“]([^"”]+)["”]/);
  if (quoted?.[1]) return quoted[1].trim();
  const lower = input.toLowerCase();
  for (const m of markers) {
    const idx = lower.indexOf(m);
    if (idx !== -1) {
      const rest = input.slice(idx + m.length).trim().replace(/^[:\-–\s]+/, "");
      if (rest) return rest;
    }
  }
  return null;
}

export function processAiMessage(params: {
  message: string;
  pathname: string;
  selectedPage?: PageKey | undefined;
  selectedSectionId?: string | undefined;
  isAdmin: boolean;
  doc: SiteDocument;
  checkpoints: SiteCheckpoint[];
  shopProducts?: Product[] | undefined;
  menuItems?: MenuItem[] | undefined;
  adminStats?: { orderCount: number; enquiryCount: number; pendingOrders: number } | undefined;
  locale?: "en" | "fr" | "rw" | undefined;
}): AiReply {
  const {
    message,
    pathname,
    selectedPage,
    selectedSectionId,
    isAdmin,
    doc,
    checkpoints,
    shopProducts,
    menuItems,
    adminStats,
    locale = "en",
  } = params;
  const q = message.trim();
  const lower = q.toLowerCase();
  const activePage = selectedPage ?? detectPageFromPath(pathname);

  // ---------------------------------------------------------------------------
  // 1. SECURITY GUARD: Block unauthenticated / non-admin mutation attempts
  // ---------------------------------------------------------------------------
  const looksLikeAdminMutation =
    /\b(replace|update|change|edit|create|add|remove|delete|publish|rollback|restore)\b/.test(lower) &&
    /\b(hero|image|cover|section|phone|number|email|address|hours|heading|title|text|recipe|master book|banner|website|page|order status|draft)\b/.test(
      lower,
    );

  if (looksLikeAdminMutation && !isAdmin) {
    return {
      text: "Website content updates and administrative operations require an authenticated Administrator session. You can browse products, menus, recipes, or submit a custom cake/table enquiry—or sign in via Administrator Login if you manage The Rolling Pin Bakery.",
      suggestedLinks: [
        { label: "Administrator Login", to: "/admin/login" },
        { label: "Contact Bakery", to: "/contact" },
      ],
    };
  }

  // ---------------------------------------------------------------------------
  // 2. ADMIN CAPABILITIES (Authorized & verified)
  // ---------------------------------------------------------------------------
  if (isAdmin) {
    // 2a. Update phone / contact number
    if (/\b(phone|number|whatsapp|call)\b/.test(lower) && /\b(update|change|set|replace)\b/.test(lower)) {
      const phoneMatch = q.match(/(\+?\d[\d\s-]{6,18}\d)/);
      const nextPhoneDisplay = phoneMatch?.[1]?.trim();
      if (nextPhoneDisplay) {
        const nextPhone = nextPhoneDisplay.replace(/[\s-]/g, "");
        return {
          text: `I found the contact number field in Business Configuration (${PAGE_LABELS.contact} & Footer). Review the change below before applying.`,
          proposal: {
            id: `prop-${Date.now()}`,
            summary: `Update bakery contact number to ${nextPhoneDisplay}`,
            targetPage: "business",
            targetSection: "contact-details",
            beforePreview: `Phone: ${doc.business.phoneDisplay}`,
            afterPreview: `Phone: ${nextPhoneDisplay}`,
            requiresPublishConfirmation: true,
            execute: (publishNow, actor) =>
              applySiteMutation(
                (draft) => {
                  draft.business.phoneDisplay = nextPhoneDisplay;
                  draft.business.phone = nextPhone.startsWith("+") ? nextPhone : `+${nextPhone}`;
                },
                {
                  targetPage: "contact",
                  targetSection: "contact-details",
                  description: `AI updated bakery phone number to ${nextPhoneDisplay}`,
                  actor,
                  actorType: "ai_agent",
                  autoPublish: publishNow,
                },
              ),
          },
        };
      }
    }

    // 2b. Replace homepage hero image or Master Book cover
    if (/\b(hero|cover|image|photo|photograph)\b/.test(lower) && /\b(replace|change|set|update|swap)\b/.test(lower)) {
      const targetBook = /\b(master book|book cover|gallery cover)\b/.test(lower);
      const availableAsset = doc.mediaLibrary.find(
        (m) => lower.includes(m.name.toLowerCase()) || lower.includes(m.caption.toLowerCase().slice(0, 12)),
      );
      const chosenKey =
        availableAsset?.name ??
        (lower.includes("opera")
          ? "opera"
          : lower.includes("mousse")
            ? "mousse"
            : lower.includes("pavlova")
              ? "pavlova"
              : lower.includes("chocolate")
                ? "chocolateCake"
                : lower.includes("team")
                  ? "team"
                  : lower.includes("viennoiserie")
                    ? "viennoiserie"
                    : targetBook
                      ? "chocolateCake"
                      : "opera");

      if (targetBook) {
        return {
          text: `I located the Master Book Gallery cover configuration. Ready to update the cover image to "${chosenKey}".`,
          proposal: {
            id: `prop-${Date.now()}`,
            summary: `Change Master Book Gallery cover image to "${chosenKey}"`,
            targetPage: "master-book",
            targetSection: "book-cover",
            beforePreview: `Cover image: ${doc.masterBook.coverImageKey}`,
            afterPreview: `Cover image: ${chosenKey}`,
            requiresPublishConfirmation: true,
            execute: (publishNow, actor) =>
              applySiteMutation(
                (draft) => {
                  draft.masterBook.coverImageKey = chosenKey;
                  draft.masterBook.coverImageUrl = availableAsset?.source === "uploaded" ? availableAsset.url : undefined;
                },
                {
                  targetPage: "master-book",
                  targetSection: "book-cover",
                  description: `AI changed Master Book Gallery cover to ${chosenKey}`,
                  actor,
                  actorType: "ai_agent",
                  autoPublish: publishNow,
                },
              ),
          },
        };
      }

      const targetSection =
        doc.pages[activePage].find((s) => s.id === selectedSectionId) ??
        doc.pages[activePage].find((s) => s.layout === "hero") ??
        doc.pages[activePage][0];

      if (targetSection) {
        return {
          text: `I identified "${targetSection.label}" on the ${PAGE_LABELS[activePage]} page. Review the proposed image replacement below.`,
          proposal: {
            id: `prop-${Date.now()}`,
            summary: `Replace ${PAGE_LABELS[activePage]} (${targetSection.label}) image with "${chosenKey}"`,
            targetPage: activePage,
            targetSection: targetSection.id,
            beforePreview: `Image: ${targetSection.imageKey || "custom upload"}`,
            afterPreview: `Image: ${chosenKey}`,
            requiresPublishConfirmation: true,
            execute: (publishNow, actor) =>
              applySiteMutation(
                (draft) => {
                  const sec = draft.pages[activePage].find((s) => s.id === targetSection.id);
                  if (sec) {
                    sec.imageKey = chosenKey;
                    sec.imageUrl = availableAsset?.source === "uploaded" ? availableAsset.url : undefined;
                  }
                },
                {
                  targetPage: activePage,
                  targetSection: targetSection.id,
                  description: `AI replaced ${targetSection.label} image with ${chosenKey}`,
                  actor,
                  actorType: "ai_agent",
                  autoPublish: publishNow,
                },
              ),
          },
        };
      }
    }

    // 2c. Create a new section (e.g. seasonal creations section on homepage)
    if (/\b(create|add)\b/.test(lower) && /\bsection\b/.test(lower)) {
      const targetPage: PageKey = lower.includes("shop")
        ? "shop"
        : lower.includes("menu")
          ? "menu"
          : lower.includes("chef")
            ? "head-chef"
            : "home";
      const customTitle =
        extractQuotedOrAfter(q, ["featuring", "titled", "called", "about"]) ||
        "Seasonal Creations from Chef Eric";
      const heading = customTitle.replace(/^our\s+/i, "").replace(/^\w/, (c) => c.toUpperCase());

      return {
        text: `I prepared a new editorial section for the ${PAGE_LABELS[targetPage]} page. Confirm to add it and create a checkpoint.`,
        proposal: {
          id: `prop-${Date.now()}`,
          summary: `Add new section "${heading}" to ${PAGE_LABELS[targetPage]}`,
          targetPage,
          targetSection: "new-custom-section",
          beforePreview: `${doc.pages[targetPage].length} sections on ${PAGE_LABELS[targetPage]}`,
          afterPreview: `+ New Section: "${heading}" (Editorial Split · Image: pavlovaClose)`,
          requiresPublishConfirmation: true,
          execute: (publishNow, actor) =>
            applySiteMutation(
              (draft) => {
                const nextOrder = Math.max(0, ...draft.pages[targetPage].map((s) => s.order)) + 1;
                draft.pages[targetPage].push({
                  id: `custom-${Date.now()}`,
                  label: heading,
                  eyebrow: "Atelier Feature",
                  heading,
                  body: "Curated seasonal pastries, entremets, and artisan bakes crafted by Head Chef Eric using fresh local harvests.",
                  primaryCtaLabel: "Explore Shop",
                  primaryCtaTo: "/shop",
                  secondaryCtaLabel: "View Creations",
                  secondaryCtaTo: "/creations",
                  imageKey: "pavlovaClose",
                  imageAlt: heading,
                  imagePosition: "center",
                  layout: "editorial-split",
                  visible: true,
                  order: nextOrder,
                  custom: true,
                });
              },
              {
                targetPage,
                targetSection: "new-custom-section",
                description: `AI created section "${heading}" on ${PAGE_LABELS[targetPage]}`,
                actor,
                actorType: "ai_agent",
                autoPublish: publishNow,
              },
            ),
        },
      };
    }

    // 2d. Add a recipe to Chef Eric's recipe library
    if (/\b(add|create)\b/.test(lower) && /\brecipe\b/.test(lower)) {
      const recipeName =
        extractQuotedOrAfter(q, ["called", "named", "titled", "recipe:"]) ||
        "Passionfruit Tartlet";
      const slug = `custom-${recipeName.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}-${Date.now().toString().slice(-4)}`;
      const entry: CustomRecipeEntry = {
        id: slug,
        name: recipeName,
        category: "cakes-tarts",
        yield: "For 12 tartlets",
        prepTime: "35 mins",
        cookTime: "22 mins",
        difficulty: "Intermediate",
        ingredients: [
          { item: "Pâte sucrée base", quantity: "400 g" },
          { item: "Fresh passionfruit purée", quantity: "250 g" },
          { item: "Unsalted butter", quantity: "120 g" },
          { item: "Caster sugar", quantity: "110 g" },
        ],
        steps: [
          "Line tartlet rings with chilled pâte sucrée and blind bake at 170°C until golden.",
          "Whisk passionfruit curd over gentle heat, emulsify with butter, and pour into shells.",
          "Chill 2 hours before finishing with crisp meringue or dark chocolate curls.",
        ],
        chefNote: "Added via Rolling Pin AI Atelier — editable in Site Configuration > Recipes.",
        imageKey: "pavlova",
      };

      return {
        text: `I drafted a new recipe entry "${recipeName}" for Chef Eric's Recipe Library. Confirm to save it (with a recoverable checkpoint).`,
        proposal: {
          id: `prop-${Date.now()}`,
          summary: `Add recipe "${recipeName}" to Chef Eric's recipe library`,
          targetPage: "recipes",
          targetSection: slug,
          beforePreview: `${recipes.length + doc.customRecipes.length} recipes in library`,
          afterPreview: `+ "${recipeName}" (${entry.yield}, ${entry.ingredients.length} ingredients)`,
          requiresPublishConfirmation: true,
          execute: (publishNow, actor) =>
            applySiteMutation(
              (draft) => {
                draft.customRecipes.unshift(entry);
              },
              {
                targetPage: "recipes",
                targetSection: slug,
                description: `AI added recipe "${recipeName}" to recipe library`,
                actor,
                actorType: "ai_agent",
                autoPublish: publishNow,
              },
            ),
        },
      };
    }

    // 2e. Edit heading / text of current section
    if (/\b(heading|title|text|tagline|headline)\b/.test(lower) && /\b(update|change|set|edit)\b/.test(lower)) {
      const nextText = extractQuotedOrAfter(q, ["to", "as", "with"]);
      const targetSection =
        doc.pages[activePage].find((s) => s.id === selectedSectionId) ?? doc.pages[activePage][0];
      if (nextText && targetSection) {
        return {
          text: `I targeted "${targetSection.label}" on ${PAGE_LABELS[activePage]}. Review the heading update below.`,
          proposal: {
            id: `prop-${Date.now()}`,
            summary: `Update ${PAGE_LABELS[activePage]} (${targetSection.label}) heading`,
            targetPage: activePage,
            targetSection: targetSection.id,
            beforePreview: `Heading: "${targetSection.heading}"`,
            afterPreview: `Heading: "${nextText}"`,
            requiresPublishConfirmation: true,
            execute: (publishNow, actor) =>
              applySiteMutation(
                (draft) => {
                  const sec = draft.pages[activePage].find((s) => s.id === targetSection.id);
                  if (sec) sec.heading = nextText;
                },
                {
                  targetPage: activePage,
                  targetSection: targetSection.id,
                  description: `AI updated heading on ${PAGE_LABELS[activePage]} (${targetSection.label})`,
                  actor,
                  actorType: "ai_agent",
                  autoPublish: publishNow,
                },
              ),
          },
        };
      }
    }

    // 2f. Publish or Rollback commands
    if (/\bpublish\b/.test(lower)) {
      return {
        text: "Confirm publishing your current Visual Editor draft to the live public website.",
        proposal: {
          id: `prop-${Date.now()}`,
          summary: "Publish Visual Editor draft to live public site",
          targetPage: "all",
          beforePreview: "Draft changes pending publication",
          afterPreview: "Live website synchronized with latest draft",
          requiresPublishConfirmation: true,
          execute: (_pub, actor) => publishSiteDraft(actor),
        },
      };
    }

    if (/\b(rollback|undo|restore)\b/.test(lower)) {
      const latest = checkpoints[0];
      if (!latest) {
        return { text: "There are no saved checkpoints to roll back yet." };
      }
      return {
        text: `Ready to roll back the latest checkpoint: "${latest.description}".`,
        proposal: {
          id: `prop-${Date.now()}`,
          summary: `Rollback checkpoint "${latest.description}"`,
          targetPage: "all",
          beforePreview: `Current state after: ${latest.description}`,
          afterPreview: `Restore snapshot prior to ${new Date(latest.timestamp).toLocaleTimeString()}`,
          requiresPublishConfirmation: true,
          execute: (_pub, actor) => {
            rollbackSiteCheckpoint(latest.id, "previous", actor, true);
            return null;
          },
        },
      };
    }

    // 2g. Operational summary query for admins
    if (/\b(orders?|enquiries|dashboard|status|analytics|summary|pending)\b/.test(lower)) {
      const ordersTxt = adminStats
        ? `Currently tracking ${adminStats.orderCount} total orders (${adminStats.pendingOrders} pending) and ${adminStats.enquiryCount} customer enquiries.`
        : "Open the Admin Dashboard to review live orders, deliveries, and analytics.";
      return {
        text: `${ordersTxt} You can also ask me to edit any page section, replace images, update contact numbers, add recipes, or publish changes.`,
        suggestedLinks: [
          { label: "Admin Dashboard", to: "/admin" },
          { label: "Shop Catalogue", to: "/shop" },
        ],
      };
    }
  }

  // ---------------------------------------------------------------------------
  // 3. PUBLIC / CUSTOMER CAPABILITIES (Real Grounded Business Data)
  // ---------------------------------------------------------------------------
  if (/\b(hours?|open|location|where|address|contact|phone|email|whatsapp|heures|adresse|aho|amasaha)\b/.test(lower)) {
    const hours = doc.business.openingHours.map((h) => `${h.days}: ${h.hours}`).join(" | ");
    const landmark = doc.business.pickupLandmark ? ` (${doc.business.pickupLandmark})` : "";
    const wa = doc.business.whatsappPhone || "+250783354419";
    if (locale === "rw") {
      return {
        text: `${doc.business.brandName} iherereye kuri ${doc.business.address}, ${doc.business.city}${landmark}. Twakira amakuru n'ibicuruzwa amasaha 24/7. WhatsApp yo gutumiza: ${wa}, Telefoni: ${doc.business.phoneDisplay}, Imeri: ${doc.business.email}.`,
        suggestedLinks: [
          { label: "Aho duherereye", to: "/contact" },
          { label: "Reba Menu", to: "/menu" },
        ],
      };
    }
    if (locale === "fr") {
      return {
        text: `${doc.business.brandName} est située au ${doc.business.address}, ${doc.business.city}${landmark}. Commande en ligne 24h/24 et 7j/7. WhatsApp officiel : ${wa}, Téléphone : ${doc.business.phoneDisplay}, Email : ${doc.business.email}.`,
        suggestedLinks: [
          { label: "Contact & Adresse", to: "/contact" },
          { label: "Voir le Menu", to: "/menu" },
        ],
      };
    }
    return {
      text: `${doc.business.brandName} pickup location is ${doc.business.address}, ${doc.business.city}${landmark}. Online ordering is open ${hours}. Official WhatsApp: ${wa}, Phone: ${doc.business.phoneDisplay}, Email: ${doc.business.email}.`,
      suggestedLinks: [
        { label: "Contact & Directions", to: "/contact" },
        { label: "Browse Menu", to: "/menu" },
      ],
    };
  }

  if (/\b(custom cake|wedding|birthday|celebration cake|gateau|umugati w'ubukwe)\b/.test(lower)) {
    const cakeText =
      locale === "rw"
        ? "Mutumize gato yihariye y'ubukwe, isabukuru, cyangwa umunsi mukuru kuri paji yacu ya Custom Cake — mutange uko yaba iteye, umubare w'abatumirwa n'itariki."
        : locale === "fr"
          ? "Commandez votre gâteau de mariage, anniversaire ou événement sur notre page Gâteau Sur Mesure en choisissant la taille, les saveurs et la date."
          : "Order your favourite celebration, birthday, or wedding cake with ease on our Custom Cake Request page — choose your tiers, flavour, filling, and delivery or pickup date.";
    return {
      text: cakeText,
      suggestedLinks: [
        { label: "Request Custom Cake", to: "/custom-cake" },
        { label: "Cakes Collection", to: "/collections/cakes" },
      ],
    };
  }

  if (/\b(menu|collection|cakes|bread|pastry|pastries|snack|samosa|cupcake|donut|muffin|croissant)\b/.test(lower)) {
    const collectionsSummary = BAKERY_COLLECTIONS.map(
      (c) => `${c.title} (${c.subcategories.map((s) => s.name).join(", ")})`,
    ).join(" · ");
    const liveMenu = menuItems && menuItems.length > 0
      ? ` Menu items include: ${menuItems.slice(0, 4).map((m) => `${m.name} (${formatRwf(m.price_rwf)})`).join(", ")}.`
      : "";
    return {
      text: `Our bakery offers four signature collections: ${collectionsSummary}.${liveMenu}`,
      suggestedLinks: [
        { label: "Browse Complete Menu", to: "/menu" },
        { label: "Explore Collections", to: "/collections" },
      ],
    };
  }

  if (/\b(book|master book|edition|chapter|gallery)\b/.test(lower)) {
    return {
      text: `${doc.masterBook.editionTitle} (${doc.masterBook.editionYear} Edition) contains ${recipes.length + doc.customRecipes.length} recipes across ${categories.length} chapters and ${doc.mediaLibrary.length} photographs. Explore the Master Book Gallery or read it page-by-page.`,
      suggestedLinks: [
        { label: "Master Book Gallery", to: "/master-book" },
        { label: "Open Page-by-Page Reader", to: "/book" },
      ],
    };
  }

  // Recipe search query
  const recipeQuery = lower
    .replace(/\b(recipe|recipes|how to make|ingredients|find|search|show me|for|do you have)\b/g, " ")
    .trim();
  const matchedRecipes = recipeQuery ? searchRecipes(recipeQuery).slice(0, 3) : [];
  if (matchedRecipes.length > 0 || /\brecipe\b/.test(lower)) {
    if (matchedRecipes.length > 0) {
      return {
        text: `From Chef Eric's Master Recipe Book, I found: ${matchedRecipes.map((r) => `${r.name}${r.yield ? ` (${r.yield})` : ""}`).join(" · ")}.`,
        suggestedLinks: matchedRecipes.map((r) => ({ label: r.name, to: `/recipes/${r.id}` })),
      };
    }
    return {
      text: `Chef Eric's Recipe Library features ${recipes.length + doc.customRecipes.length} working formulas across ${categories.length} chapters—including cookies, sauces, sorbets, bread, cakes, and plated entremets.`,
      suggestedLinks: [{ label: "Search Recipe Library", to: "/recipes" }],
    };
  }

  // Shop / product recommendation query from real DB products
  const catalog = shopProducts && shopProducts.length > 0 ? shopProducts : [];
  const prodMatch = catalog.filter(
    (p) =>
      lower.includes(p.name.toLowerCase()) ||
      p.name.toLowerCase().split(" ").some((w) => w.length > 3 && lower.includes(w)),
  );
  if (prodMatch.length > 0 || /\b(shop|buy|order|price|delivery)\b/.test(lower)) {
    const picked = (prodMatch.length > 0 ? prodMatch : catalog).slice(0, 3);
    if (picked.length > 0) {
      return {
        text: `Available in our Bakery Menu: ${picked.map((p) => `${p.name} (${p.price_rwf > 0 ? formatRwf(p.price_rwf) : "Custom Quote"})`).join(" · ")}. We offer Kigali delivery and counter pickup.`,
        suggestedLinks: [
          ...picked.map((p) => ({ label: p.name, to: `/shop/${p.slug}` })),
          { label: "Open Complete Menu", to: "/menu" },
        ],
      };
    }
    return {
      text: "Explore all four bakery collections (Cakes, Breads, Pastries & Treats, and Snacks & Savouries) or commission a bespoke custom cake directly online.",
      suggestedLinks: [
        { label: "Complete Bakery Menu", to: "/menu" },
        { label: "Request Custom Cake", to: "/custom-cake" },
      ],
    };
  }

  // Default helpful response
  if (locale === "rw") {
    return {
      text: `Murakaza neza muri ${doc.business.brandName}! Nitwa Winnie, umufasha wanyu mu gutumiza imigati, gato na patisserie bishyushye amasaha 24/7 i Kigali.`,
      suggestedLinks: [
        { label: "Ibicuruzwa byose", to: "/menu" },
        { label: "Tumiza Gato Yihariye", to: "/custom-cake" },
      ],
    };
  }
  if (locale === "fr") {
    return {
      text: `Bienvenue chez ${doc.business.brandName} ! Je suis Winnie, votre assistante commerciale. Découvrez nos gâteaux, pains et viennoiseries disponibles 24h/24 et 7j/7.`,
      suggestedLinks: [
        { label: "Voir le Menu", to: "/menu" },
        { label: "Gâteau Sur Mesure", to: "/custom-cake" },
      ],
    };
  }
  return {
    text: isAdmin
      ? `You're viewing ${PAGE_LABELS[activePage]} as an Administrator. Ask me about live inventory, orders, or instruct me directly — e.g. "Add product Chocolate Truffle 15000 RWF", "Create section...", or "Update contact number".`
      : `Welcome to ${doc.business.brandName}! I'm Winnie, your sales assistant. Browse our freshly baked cakes, artisan breads, pastries, snacks, or ask me for recommendations!`,
    suggestedLinks: [
      { label: "Our Collections", to: "/collections" },
      { label: "Complete Menu", to: "/menu" },
      { label: "Request Custom Cake", to: "/custom-cake" },
    ],
  };
}
