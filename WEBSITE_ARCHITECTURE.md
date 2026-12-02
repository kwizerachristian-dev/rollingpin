# The Rolling Pin Bakery — Platform Architecture & Implementation Plan

## 1. Inspected Existing Foundation (Preserved)

- **Framework & Build:** TanStack Start v1 (`@tanstack/react-start` 1.168, `@tanstack/react-router` 1.170), React 19, Vite 8, Nitro (Cloudflare target), Tailwind CSS v4 tokens in `src/styles.css`.
- **Brand Identity, Design Tokens & Motion:** Brand Red (`--brand`: `#B81D24`, `--brand-foreground`: `#FFFFFF`), luminous White (`--background`: `#FFFFFF`, `--paper`: `#F7F5F3`), and Obsidian Black & neutrals (`--cocoa`: `#0E0C0C`, `--foreground`: `#121010`), paired with `Cormorant Garamond` display serif, `Hanken Grotesk` UI sans, tabular numerals, the bundled `BakeryLogo` (surface-aware contrast frame on dark bands), and GSAP (`gsap` + `ScrollTrigger`) motion helpers in `src/lib/motion.ts` honoring `prefers-reduced-motion`.
- **Master Recipe Book Content:** `src/data/book.json` + `src/data/book.ts` exposing 44 verbatim recipes, 12 chapters, search, dietary tags, gallery metadata, and 14 bundled local photographs (`src/assets/book/image3.jpg`–`image16.jpg`).
- **Backend & Database (Lovable Cloud / Supabase):**
  - Project `zyslvgshibhcsatpcrtg` with live tables: `profiles`, `user_roles` (`app_role`: `'admin' | 'customer'`), `products`, `menu_items`, `contact_enquiries`, `orders`, `order_items`.
  - Server RPCs: `has_role(_user_id, _role)` and `place_order(p_items, p_note)` (recomputes totals server-side from catalogue prices).
  - Auth middleware: `attachSupabaseAuth` (`src/start.ts`) + `requireSupabaseAuth` (`src/integrations/supabase/auth-middleware.ts`), plus OAuth via `@lovable.dev/cloud-auth-js`.
- **Root-Cause Bugs Identified During Inspection:**
  1. **Mobile Hamburger Menu Bug (`src/components/site/SiteHeader.tsx`):** Applying `backdrop-blur-md` directly to the fixed `<header>` when `window.scrollY > 24` creates a new CSS containing block for `position: fixed` descendants. The mobile drawer (`fixed inset-0 top-16`) was mounted inside `<header>`, collapsing its viewport height to `0px` (`top: 64px` inside a `64px`-tall header) whenever scrolled away from the top of the page.
  2. **Favorites SSR/Storage Bug (`src/hooks/use-favorites.tsx`):** `read()` accessed `window.localStorage.getItem` without verifying `localStorage` availability, throwing during SSR/jsdom renders of `RecipeCard` on `/`.
  3. **Missing Navigation & Page Integrations:** Header used old flat links instead of `SHOP | MENU | HEAD CHEF ▼ | CONTACT | LOGIN / REGISTER`, `/contact` lacked an enquiry form despite `submitContactEnquiry` existing, `/admin` lacked operational modules, and `/shop` & `/menu` lacked category depth, variations, custom cake ordering, reservations, and fulfillment selection.

## 2. Proposed Route Map

### Public Routes
| Route | Purpose |
| --- | --- |
| `/` | Editorial landing page introducing Bakery, Restaurant, and Chef Eric's culinary work (8 core sections + dynamic CMS sections) |
| `/shop` | Bakery e-commerce catalogue with all 8 categories, search, filters, variations, custom cake builder, cart drawer, delivery/pickup checkout |
| `/shop/$slug` | Individual bakery product detail page with variations, custom notes, and add-to-basket |
| `/menu` | Dedicated restaurant menu with all 8 sections, daily specials, item photography, takeaway ordering, and table reservation enquiries |
| `/head-chef` | Head Chef Eric's professional profile, culinary identity, and pastry team showcase |
| `/about` | Redirect to `/head-chef` preserving legacy inbound links |
| `/creations` | Signature cakes, pastries, and the four plated entremet suites |
| `/recipes` | Searchable culinary recipe library across all 12 chapters (+ CMS/admin additions) |
| `/recipes/$id` | Individual printable/shareable recipe page |
| `/master-book` | Master Book Gallery showcasing editions, covers, chapters, and photography |
| `/book` | Interactive page-by-page Master Recipe Book reader |
| `/gallery` | Full photography gallery with category filters and lightbox |
| `/blog` | Chef Eric's culinary journal & bakery stories |
| `/contact` | Business contact details (`chefericnorman@gmail.com`, `+250 787 333 729`), WhatsApp, location, opening hours, and persistent enquiry form |

### Authentication & Customer Routes
| Route | Purpose |
| --- | --- |
| `/auth` | Customer login, registration, and password reset request |
| `/auth/callback` | OAuth completion callback |
| `/reset-password` | Password reset completion |
| `/account` | Protected customer portal: profile, saved delivery details, order history & status tracking, reservation history, and settings |

### Administration & Visual Editor Routes
| Route | Purpose |
| --- | --- |
| `/admin/login` | Dedicated administrator sign-in page |
| `/admin` | Role-checked (`has_role('admin')`) operations suite: Dashboard, Analytics & Reports, Orders, Deliveries, Products/Inventory, Blog, Promotions, Visual Website Editor & Site Configuration, AI Agent & Checkpoints/Rollback, and Settings |

## 3. Main Navigation Contract

- **Top-level Desktop Navigation:** `SHOP | MENU | HEAD CHEF ▼ | CONTACT | LOGIN / REGISTER` (or `ACCOUNT` when signed in, plus cart drawer trigger).
- **HEAD CHEF Split Interaction:** Clicking `HEAD CHEF` navigates to `/head-chef`; clicking its dropdown indicator (or hovering on desktop) opens the submenu containing `Creations`, `Recipes`, and `Master Book Gallery`.
- **Hamburger Drawer:** Portaled/mounted outside `<header>` (and `<header>` backdrop blur moved to a background layer) so it opens reliably at every scroll position without stacking or clipping defects.

## 4. Implementation Plan

1. **Task 1 & 2 — Foundation, Navigation & Visual Experience:**
   - Fix `use-favorites.tsx` storage safety and eliminate empty-href warnings.
   - Rebuild `SiteHeader.tsx` with the exact nav contract, split `Head Chef ▼` dropdown, portaled mobile drawer, and scroll-safe glass layer.
   - Add `/about` redirect -> `/head-chef`, `/shop/$slug`, `/blog`, and enhanced SEO metadata across all routes.
   - Elevate `/` (Homepage) with all required sections, editorial motion, and dynamic Site Configuration rendering.
2. **Task 3 — Bakery Shop, Restaurant Menu & Customer Accounts:**
   - Expand `src/lib/catalog.ts` and `src/routes/shop.tsx` + `/shop/$slug` with all 8 bakery categories, product variations, custom cake ordering, delivery/pickup checkout, payment/WhatsApp/APOMA-ChatCash preparation, and real `place_order` / `contact_enquiries` persistence.
   - Upgrade `/menu` with all 8 restaurant categories, daily specials, takeaway basket support, and persistent table reservation enquiries.
   - Upgrade `/contact` with persistent enquiry submission, hours, and location.
   - Upgrade `/_authenticated/account` with saved delivery profile, order tracking timeline, and reservation history.
3. **Task 4 & 5 — Admin Dashboard, AI Agent, Checkpoints & Visual Website Editor:**
   - Add SQL migration `drizzle/migrations/0001_platform_cms_and_commerce.sql` for extended CMS, checkpoints, blog, promotions, deliveries, and audit logs, with resilient server/client fallback when running before migration deployment.
   - Build the full 9-module `/admin` dashboard (Dashboard, Analytics with Recharts + CSV/JSON exports, Orders, Deliveries, Products/Inventory CRUD wired to Supabase, Blog, Promotions, Site Config / Visual Editor, Settings & Audit Logs).
   - Build the Visual Website Editor supporting page selection (all 8 public pages), interactive section selection, text/image/layout/section reordering, recipe & Master Book Gallery management, business config, autosave drafts, publish workflow, and version rollback.
   - Build the bottom-left floating AI Assistant with strict customer vs. server-verified admin privilege separation, natural-language site editing, confirmation prompts, recoverable checkpoints, and before/after diff rollback.
4. **QA & Production Verification:**
   - Expand Vitest tests covering routing, navigation, hamburger scroll behavior, shop/menu/commerce helpers, checkpoints/rollback, and contact details; run `npm test`, `npm run lint`, and `npm run build`, then commit and push to `main`.
