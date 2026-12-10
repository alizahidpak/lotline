# Workflow, tools and rules for Lotline

## Tools

- **Shopify CLI** (Node 20+): `shopify theme dev --store <store>` for local preview with hot reload, `shopify theme check` for linting, `shopify theme push --unpublished` to upload a named theme, `shopify theme pull` to fetch editor changes back into the repo.
- **Shopify Dev MCP** (`@shopify/dev-mcp`): search shopify.dev docs, check Liquid and API usage. Ask it before using any Liquid object, filter or tag you are not certain exists. Telemetry is turned off in `.agents/mcp_config.json`.
- **chrome-devtools MCP**: Lighthouse runs, performance traces, console errors, screenshots at 360px and 1440px.
- **Shopify GitHub integration for themes**: connect the repo's `main` branch to a theme in the dev store so pushes deploy automatically.
- Horizon source: read the existing blocks, snippets and JS components before writing new ones. Reuse Horizon's cart and variant events.

## Day-by-day plan (5 working days)

**Day 1 — foundation & platform checks**
1. Verify tooling: Shopify CLI auth, Shopify Dev MCP and chrome-devtools MCP availability.
2. Partner account → dev store "lotline-demo" (set an eligible country for Shopify Payments Test Mode so selling plans work). Note the storefront password for the README.
3. Verify subscription selling-plan creation immediately (Shopify Subscriptions if Shopify Payments Test Mode qualifies, otherwise a free-for-dev-store subscription app or custom app GraphQL `sellingPlanGroupCreate`) so Day 2 is not blocked.
4. Clone Horizon into this repo, add `upstream` remote pointing at `https://github.com/Shopify/horizon.git` (done if already present).
5. Create metafield and metaobject definitions from AGENTS.md (including `lotline.unit_label`, `lotline.pack_size`, and `batch.report_pdf`); seed 4 products with pack-size variants, 2 batches per product (1 current + 1 historical), realistic generated fictional COA PDFs, product images, and FAQ items.
6. Before changing any theme code: push stock Horizon as an unpublished theme named "Horizon stock" and record its mobile Lighthouse scores on the home, product and collection pages with the seeded content (unlock the storefront password first in a clean logged-out/incognito session with no Shopify admin preview bar so `/password` is not audited).
7. Design tokens: self-host Latin-subset variable Archivo WOFF2 (`wght` + `wdth`), set color schemes and type settings, base typography CSS in `assets/lotline-base.css`.

**Day 2 — product page**
1. `blocks/lotline-pack-picker.liquid` replacing Horizon's `variant-picker` on PDPs: handles multi-option products (Flavor + Pack) and per-unit price (`bottle` / `pouch` / `box`) + saving vs single pack.
2. Attach selling plans to the seeded products, then build `blocks/lotline-purchase-options.liquid` with our own UI from `product.selling_plan_groups`, bound to Horizon's product form.
3. `blocks/lotline-facts-panel.liquid` from metafields.
4. `blocks/lotline-sticky-buy.liquid` for mobile (turn off Horizon's built-in `enable_sticky_add_to_cart` in `product-information` settings so there is no duplicate bar; reflect selected pack and subscription price/cadence).
5. Verify every block in the theme editor: add, remove, reorder, empty metafields.

**Day 3 — lot lookup & cart drawer**
1. Confirm via Dev MCP whether metaobject webpages work for the `batch` type; choose the implementation path from AGENTS.md (prefer `templates/metaobject/batch.json` + inline Section Rendering fetch; if fallback JSON, paginate by 250 to avoid Liquid's 50-entry cap).
2. `blocks/lotline-lot-lookup.liquid` (with clickable sample lot codes) + `sections/lotline-batch-report.liquid`.
3. Found, not found and malformed-code states. The stamp animation and its reduced-motion fallback.
4. Cart drawer & cart page: `snippets/lotline-shipping-meter.liquid` and `snippets/lotline-cart-subscribe.liquid` (via minimal documented 1-line hooks in `snippets/cart-drawer.liquid` and `snippets/cart-products.liquid`), ensuring subscription switch via `/cart/change.js` refreshes Horizon's cart UI and recalculates the shipping meter.

**Day 4 — home, collection quick add, landing & a11y**
1. Home page with the label hero (including printed/clickable sample lot code) and lot lookup.
2. Collection quick add: Horizon's `snippets/quick-add.liquid` and `assets/quick-add.js` redirect selling-plan products to the PDP by default; add the minimal documented customization (logged in `CUSTOMIZATIONS.md`) so the quick-add modal opens with our PDP pack picker and purchase options instead of redirecting.
3. One ad landing page template (`templates/page.landing-*.json`) built only from blocks.
4. Accessibility pass: keyboard-only run through home → product → cart; contrast check; screen reader labels on custom controls.

**Day 5 — proof and packaging**
1. Lighthouse on the Lotline theme with the same content (clean logged-out session after unlocking storefront password); fill the before/after table. Fix regressions before anything else.
2. `shopify theme check` clean.
3. `README.md` (merchant-facing framing, store URL + password + sample lot codes), `CUSTOMIZATIONS.md`, `docs/data-model.md`.
4. Screenshots (360px and 1440px) and a 90-second screen recording: lot lookup, pack and subscription choice, cart switch to subscription, editing a block in the theme editor.

## Working rules

- Never edit a Horizon core file when a new `lotline-` file can do the job. If you must, log it in CUSTOMIZATIONS.md in the same commit. Keep all Lotline locale keys under a single top-level `"lotline"` namespace and all theme settings in one `"Lotline"` group at the end of `config/settings_schema.json` to minimize upstream merge conflicts.
- Never commit Shopify CLI credentials, store access tokens or `.env` files. `.agents/mcp_config.json` stays in `.gitignore`.
- No real brands, trademarks, product names or people. Product photos are generated or 3D-rendered in our own label system.
- No health or disease claims in any copy, including alt text and SEO descriptions.
- Do not install apps for anything the theme can do itself. The only app allowed is the subscription app needed to create selling plans.
- Every block must render safely when its metafields are empty.
- If a Liquid feature cannot be verified in the Dev MCP or shopify.dev, stop and ask instead of guessing.
- Commit small and often with clear messages; one feature per commit.

## Definition of done (per feature)

- Works in the theme editor (add, configure, reorder, remove).
- Works at 360px and 1440px, keyboard accessible, reduced motion respected.
- No console errors, no new Theme Check errors.
- Lighthouse mobile performance not lower than the previous run.
