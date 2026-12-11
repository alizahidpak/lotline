# Lotline — Custom Shopify Horizon Theme for Supplement Brands

**Lotline** is a fictional supplement storefront built on **Shopify Horizon** (`v4.5.0`). Every bottle carries a lot number, and every lot links directly to a public third-party Certificate of Analysis (COA).

The theme demonstrates production-grade Shopify storefront engineering for supplement and DTC wellness brands: drag-and-drop **Horizon theme blocks**, conversion-focused product pages, structured **metafield & metaobject modeling**, an update-safe customization strategy, and **100/100 mobile Lighthouse performance**.

> **Live demo store:** https://lotline-demo.myshopify.com  
> **Storefront password:** `thowux`  
> **Public lab reports archive:** https://lotline-demo.myshopify.com/pages/lab-reports  
> **Testing standard page:** https://lotline-demo.myshopify.com/pages/our-standard  
> **Ad landing page demo:** https://lotline-demo.myshopify.com/pages/magnesium-landing  
> **Direct COA report example:** https://lotline-demo.myshopify.com/pages/batch/ll-24-0613  
> **Walkthrough video (1080p, 67s):** [Watch / download `docs/lotline-walkthrough.mp4`](docs/lotline-walkthrough.mp4)

> *Disclaimer: Lotline is a fictional demo store built for a developer portfolio. Products are not for sale.*

---

## Try the signature feature: Lot Lookup

Enter any lot code into the lookup field on the **home hero** or any **product page** — or click one of the sample lot chips printed next to the input — to fetch and stamp in that batch's independent lab report inline (with full shareable `/pages/batch/{handle}` URLs and downloadable COA PDFs):

| Lot code | Product | Type | Lab |
|---|---|---|---|
| `LL-24-0613` | Magnesium glycinate capsules | Current shipping lot | Northshore Analytical Labs |
| `LL-24-0219` | Magnesium glycinate capsules | Historical archive lot | Northshore Analytical Labs |
| `LL-24-0704` | Creatine monohydrate powder | Current shipping lot | Cascade Testing Group |
| `LL-24-0815` | Vitamin D3 + K2 drops | Current shipping lot | Northshore Analytical Labs |
| `LL-24-0908` | Electrolyte powder (Citrus) | Current shipping lot | Cascade Testing Group |
| `LL-24-1005` | Omega-3 EPA + DHA softgels | Current shipping lot | Northshore Analytical Labs |
| `LL-24-1019` | Zinc + copper capsules | Current shipping lot | Cascade Testing Group |
| `LL-24-1102` | L-Theanine capsules | Current shipping lot | Northshore Analytical Labs |
| `LL-24-1114` | Collagen peptides powder | Current shipping lot | Cascade Testing Group |
| `LL-99-9999` | *(Try an unknown code)* | Helpful not-found guidance | — |

---

## Storefront screenshots

### Home — Unrolled label hero, laboratory archive banner & footer (`1440px`)

| Desktop hero (`1440px`) | Widescreen lab archive banner (`1440px`) | 4-column high-trust footer (`1440px`) |
|---|---|---|
| ![Home desktop hero](docs/screenshots/home-1440.png) | ![Widescreen clinical lab banner](docs/screenshots/home-lab-banner-1440.png) | ![Lotline editorial footer](docs/screenshots/footer-1440.png) |

### Public lab reports archive, Format-filtered showcase & Comparison (`1440px`)

| Format-filtered 8-formula showcase | Lotline vs. typical labels comparison | Live filterable lab reports archive (`/pages/lab-reports`) |
|---|---|---|
| ![Format-filtered 8-formula showcase](docs/screenshots/home-showcase-1440.png) | ![Lotline vs typical comparison table](docs/screenshots/home-comparison-1440.png) | ![Public lab reports archive](docs/screenshots/lab-reports-1440.png) |

### Product page — Multi-image gallery, Subscribe & Save, Verified Batch Reviews & Cart Cross-Sell

| Magnesium PDP with Subscribe & Save (`1440px`) | 3-image gallery (macro + COA) & Verified Batch Reviews | Cart drawer: Shipping meter, Subscribe toggle & Cross-Sell |
|---|---|---|
| ![Magnesium PDP](docs/screenshots/pdp-1440.png) | ![Multi-image gallery and verified batch reviews](docs/screenshots/pdp-reviews-1440.png) | ![Cart drawer upsell and subscribe toggle](docs/screenshots/cart-drawer-1440.png) |

### Editorial testing protocol, Standalone COA & Mobile (`1440px` & `360px`)

| Editorial testing protocol & studio imagery | Standalone COA page (`/pages/batch/ll-24-0613`) | Mobile hero (`360px`) |
|---|---|---|
| ![Editorial lab testing protocol](docs/screenshots/home-lab-story-1440.png) | ![Batch lab report](docs/screenshots/batch-report-1440.png) | ![Home mobile hero](docs/screenshots/home-360.png) |

---

## Custom blocks, sections, and snippets

Every custom file uses the `lotline-` prefix, exposes merchant settings in the Theme Editor, degrades cleanly when metafields or selling plans are empty, and ships with vanilla Web Components (zero frameworks, zero build step).

| File | Type | What it does |
|---|---|---|
| `blocks/lotline-pack-picker.liquid` | Theme block | Replaces Horizon's `variant-picker` on PDPs; renders non-pack options (e.g. Flavor) alongside pack-size cards showing per-unit price (`bottle` / `pouch` / `box`) and savings vs single pack while reusing Horizon's `<variant-picker>` events (`0 B` custom JS). |
| `blocks/lotline-purchase-options.liquid` | Theme block | Native one-time vs subscribe-and-save UI rendered from `product.selling_plan_groups` (no app widget), dynamically synced to variant changes and bound to Horizon's product form via HTML `form="BuyButtons-ProductForm-{{ section.id }}"`. |
| `blocks/lotline-facts-panel.liquid` | Theme block | Real-label Supplement Facts table typeset in Archivo Condensed tabular figures from `product.metafields.lotline.*` (`0 B` custom JS). |
| `blocks/lotline-lot-lookup.liquid` | Theme block | Interactive lot-code lookup with clickable sample codes, malformed/unknown guidance, inline Section Rendering API fetch, and 250ms cobalt stamp-in motion (`prefers-reduced-motion` compliant). |
| `blocks/lotline-sticky-buy.liquid` | Theme block | Merchant-configurable mobile sticky add-to-cart bar reflecting selected pack and subscription cadence/price once the main buy button scrolls out of view. |
| `blocks/lotline-faq.liquid` | Theme block | Native `<details>/<summary>` FAQ accordion backed by `faq_item` metaobject references (`0 B` custom JS). |
| `blocks/lotline-reviews.liquid` | Theme block | Verified Batch Reviews backed by `lotline_review` metaobjects with aggregate score, rating distribution bars, and clickable batch COA badges (`0 B` custom JS). |
| `blocks/lotline-trust-strip.liquid` | Theme block | Live verified shipping-lot badge (linked directly to the active variant's COA) plus three factual purchasing and testing assurances beneath buy buttons (`0 B` custom JS). |
| `blocks/lotline-card-meta.liquid` | Theme block | Displays each product's serving specification, active cobalt lot code, and verified-batch rating summary inside Horizon product cards (`0 B` custom JS). |
| `sections/lotline-label-hero.liquid` | Section | Unrolled flagship product label hero with static `lotline-lot-lookup` and `lotline-facts-panel` block slots. |
| `sections/lotline-trust-bar.liquid` | Section | High-contrast dark petrol four-metric quality strip (`100%` assayed, `< 0.02 ppm` lead, `0` proprietary blends, `30-day` open-bottle guarantee). |
| `sections/lotline-catalog-showcase.liquid` | Section | Format-filtered 8-product showcase with instant client-side tabs (`All`, `Capsules`, `Powders`, `Softgels & Drops`), verified ratings, serving specs, and cobalt lot codes. |
| `sections/lotline-comparison.liquid` | Section | Five-row architectural specification comparison table (`Lotline` vs. `Typical supplement labels`, `0 B` custom JS). |
| `sections/lotline-lab-story.liquid` | Section | Editorial analytical testing protocol section pairing bespoke clinical studio photography with a numbered 3-step verification flow and release specifications matrix. |
| `sections/lotline-lab-banner.liquid` | Section | Full-bleed widescreen laboratory workbench editorial banner with directional dark-petrol scrim, dual CTAs, and five vector accreditation seals (`ISO/IEC 17025`, `ICP-MS`, `HPLC/ICP-OES`, `USP <2021>`, `cGMP`). |
| `sections/lotline-batch-directory.liquid` | Section | Live filterable archive of every published `batch` metaobject (`paginate by 250`) powering `/pages/lab-reports` with formula tabs, instant search, COA links, and direct PDF downloads. |
| `sections/lotline-editorial-grid.liquid` | Section | Reusable numbered architectural card grid powering `/pages/our-standard` and `/pages/shipping-returns`. |
| `sections/lotline-footer.liquid` | Section | Custom 4-column editorial footer with geometric Lotline SVG logo, `ISO/IEC 17025 Verified` seal, newsletter dispatch form, auto-populated formula links, lab/policy links, monochrome payment pills, and demo disclaimer. |
| `sections/lotline-batch-report.liquid` | Section | Standalone Certificate of Analysis page for `templates/metaobject/batch.json` (`/pages/batch/{handle}`) and Section Rendering API target for inline lookups. |
| `snippets/lotline-shipping-meter.liquid` | Snippet | Free-shipping progress bar pinned in the cart drawer, controlled by the theme setting `lotline_free_shipping_threshold`. |
| `snippets/lotline-cart-subscribe.liquid` | Snippet | Per-line switch between one-time purchase and subscription (plus cadence select) via `/cart/change.js`, syncing cart totals and the shipping meter automatically. |
| `snippets/lotline-cart-upsell.liquid` | Snippet | Complementary formula cross-sell inside the cart drawer with one-click `/cart/add.js` addition that rotates suggestions and updates the free-shipping meter live. |
| `snippets/lotline-seo.liquid` | Snippet | Meta description fallbacks, `1200×630` Open Graph & Twitter share card, geometric SVG favicon, and rich Schema.org JSON-LD (`WebSite`, `Product` + `AggregateRating` + `Review`, `FAQPage`, `CollectionPage`, `DigitalDocument`, `BreadcrumbList`). |
| `templates/page.landing-magnesium.json` | Template | Ad landing page assembled exclusively from blocks (`lotline-label-hero`, `featured-product-information`, `lotline-pack-picker`, `lotline-purchase-options`, `lotline-faq`) — no custom Liquid required to create additional campaign pages. |

---

## Performance — Before vs. After (Mobile Lighthouse)

Measured in headless Chrome mobile emulation against the **same seeded catalog** on `lotline-demo.myshopify.com` (storefront unlocked in a clean session with no admin preview bar, `?pb=0`):

| Page | Theme | Performance | Accessibility | SEO | LCP | CLS | TBT |
|---|---|---:|---:|---:|---:|---:|---:|
| **Home** (`/`) | Horizon stock (`v4.5.0`) | 98 | 98 | 92 | 2.3 s | 0 | 70 ms |
| **Home** (`/`) | **Lotline** | **100** | **100** | **100** | **1.1 s** | **0** | **30 ms** |
| **Product** (`/products/magnesium-glycinate-capsules`) | Horizon stock (`v4.5.0`) | 100 | 95 | 100 | 1.2 s | 0 | 20 ms |
| **Product** (`/products/magnesium-glycinate-capsules`) | **Lotline** | **100** | **92** | **100** | **1.5 s** | **0** | **10 ms** |
| **Collection** (`/collections/all`) | Horizon stock (`v4.5.0`) | 99 | 98 | 92 | 1.6 s | 0 | 30 ms |
| **Collection** (`/collections/all`) | **Lotline** | **100** | **98** | **100** | **1.1 s** | **0** | **20 ms** |

- **Custom JavaScript footprint:** 7 deferred vanilla Web Components totaling **9.11 KB gzipped** (loaded only on templates that render each feature).
- **Self-hosted variable typography:** Single 88 KB Latin-subset `Archivo` variable WOFF2 (`wght` + `wdth`) preloaded via `preload_tag` with size-adjusted fallback (`CLS = 0`).
- **Theme Check:** `shopify theme check` passes with **0 errors** and **0 warnings** on all Lotline files.
- Full raw metrics: [docs/lighthouse-baseline.json](docs/lighthouse-baseline.json) and [docs/lighthouse-lotline.json](docs/lighthouse-lotline.json).

---

## Update-safe Horizon architecture

This repository keeps `upstream` pointed at `https://github.com/Shopify/horizon.git`. All custom features live in new `lotline-*` files; only 5 core Horizon code files and 3 schema/locale files carry minimal marked hooks, every single one documented with re-apply steps in [CUSTOMIZATIONS.md](CUSTOMIZATIONS.md).

---

## How to install these blocks on your Horizon store

1. **Create metafield & metaobject definitions** following [docs/data-model.md](docs/data-model.md) (or run `node docs/seed/seed-store.mjs` on a dev store after `shopify store auth`).
2. **Copy the Lotline assets & files** into your Horizon theme:
   - Font & base styles: `assets/lotline-archivo-latin.woff2`, `assets/lotline-base.css`, `assets/lotline-report.css`, `snippets/lotline-head.liquid`
   - Blocks & JS: `blocks/lotline-*.liquid`, `assets/lotline-*.js`
   - Sections, snippets & templates: `sections/lotline-*.liquid`, `snippets/lotline-*.liquid`, `templates/metaobject/batch.json`, `templates/page.landing-magnesium.json`
3. **Apply the minimal core hooks** listed in [CUSTOMIZATIONS.md](CUSTOMIZATIONS.md) (`layout/theme.liquid`, `config/settings_schema.json`, `locales/en.default*.json`, and optionally `snippets/cart-drawer.liquid`, `snippets/cart-products.liquid`, and `assets/quick-add.js`).
4. **Configure in the Theme Editor:** Replace `variant-picker` on your product template with **Lotline pack picker**, add **Lotline purchase options**, **Lotline supplement facts**, **Lotline lot lookup**, **Lotline product FAQ**, and **Lotline sticky buy bar** (with Horizon's built-in sticky add-to-cart toggle turned off).
5. **Validate:** Run `shopify theme check --fail-level error` before publishing.

---

## Documentation

- [docs/data-model.md](docs/data-model.md) — Complete metafield, metaobject, variant, and selling plan definitions
- [CUSTOMIZATIONS.md](CUSTOMIZATIONS.md) — Every Horizon core edit and upstream merge guide
- [docs/seed/seed-store.mjs](docs/seed/seed-store.mjs) — Idempotent Shopify CLI seeding script with 8 products, 17 batches, 85 assays, and 17 generated COA PDFs
