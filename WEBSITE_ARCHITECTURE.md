# The Rolling Pin Bakery — website architecture

## Existing foundation to preserve

- **Framework:** TanStack Start v1, React 19, Vite, file-based routes under `src/routes/`, and Tailwind CSS v4 tokens in `src/styles.css`.
- **Content:** `src/data/book.json` is the verbatim Master Recipe Book source; helpers in `src/data/book.ts` expose 44 recipes, 12 chapters, search, gallery metadata, and printable recipe text.
- **Visual assets:** the 14 book photographs and supplied bakery logo are bundled in the repository for independent GitHub builds. No replacement or generated food photography is needed.
- **Current public pages:** Home, Chef Eric (`/about`), Creations, searchable Recipes and individual recipes, Master Book reader, photo Gallery, and Contact.
- **Current interactions:** recipe search and filters, favourites, print/share/copy, book reading mode, gallery filters and lightbox, and working email/phone links.
- **Backend before this task:** none. Lovable Cloud is now connected for customer accounts, enquiries, catalogue content, and orders.

## Route map

| Route | Purpose |
| --- | --- |
| `/` | Brand landing page and paths into shopping, dining, and Chef Eric's work |
| `/shop` | Searchable bakery catalogue, product filtering, cart, and customer ordering |
| `/menu` | Restaurant food and beverage menu grouped by section |
| `/head-chef` | Chef Eric's profile and culinary identity |
| `/about` | Permanent redirect to `/head-chef`, preserving the existing public URL |
| `/creations` | Signature cakes, pastries, desserts, and plated suites |
| `/recipes` | Searchable recipe library |
| `/recipes/$id` | Individual recipe pages |
| `/master-book` | Master Book gallery: edition, cover, chapters, and links into the reader |
| `/book` | Existing page-by-page Master Book reader |
| `/gallery` | Existing Master Recipe Book photography gallery |
| `/contact` | Contact details and a working enquiry form; location and hours are added only when supplied |
| `/auth` | Customer login and registration |
| `/reset-password` | Public password recovery completion |
| `/account` | Signed-in customer profile and order history |
| `/admin/login` | Administrator sign-in entry |
| `/admin` | Role-checked administrator overview of orders and enquiries |

## Navigation contract

The desktop header contains **Shop, Menu, Head Chef, Contact, Login/Register**. The bakery logo links Home. The Head Chef label opens `/head-chef`; its separate chevron toggles a submenu containing Creations, Recipes, and Master Book Gallery. The submenu supports hover, click, Escape, outside-click dismissal, and destination selection. Mobile navigation uses tap interactions and keeps the same destinations. Signed-in visitors see Account and Sign out instead of a static login label.

## Data and access foundation

- Public visitors can read available shop products and menu items and submit enquiries.
- Customer accounts have a display-name profile created automatically at registration.
- Customers can place orders and read only their own profile and order history.
- Administrator privileges live in a separate protected role table and are checked on the server. No administrator is assigned until the owner identifies the account.
- Administrators can read orders and enquiries. Public visitors cannot read other customers' data.
- Order totals are calculated from current catalogue prices on the server, never trusted from browser-supplied prices.
- Initial shop and menu rows are realistic sample content and prices until the owner supplies the final catalogue and menu.

## Implementation plan

1. Add the public catalogue, menu, profile, enquiry, role, order, and order-item structures with row-level access rules.
2. Build reusable public data and authenticated server functions for catalogues, enquiries, ordering, account history, and administrator views.
3. Implement the new navigation and dropdown without removing existing recipe, creation, reader, or gallery functionality.
4. Add the Shop, Menu, Head Chef, Master Book Gallery, authentication, account, and administrator pages with route-specific metadata.
5. Upgrade Contact with a persistent enquiry form while retaining the confirmed email and phone details.
6. Add focused routing and navigation tests, exercise the main visitor flows in the browser, inspect the latest production build result, and commit everything for GitHub synchronization.

## Content awaiting owner confirmation

- Final shop products and prices.
- Final restaurant dishes, drinks, and prices.
- Physical location and opening hours.
- The email address of the first administrator account.
