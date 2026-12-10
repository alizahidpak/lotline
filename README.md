# Lotline — Custom Shopify Horizon Theme for Supplement Brands

**Lotline** is a fictional supplement storefront built on **Shopify Horizon** (`v4.5.0`). Every bottle carries a lot number, and every lot links directly to a public third-party Certificate of Analysis (COA).

The theme demonstrates production-grade Shopify storefront engineering for supplement and DTC wellness brands: drag-and-drop **Horizon theme blocks**, conversion-focused product pages, structured **metafield & metaobject modeling**, an update-safe customization strategy, and **100/100 mobile Lighthouse performance**.

> **Live demo store:** https://lotline-demo.myshopify.com  
> **Storefront password:** `thowux`  
> **Ad landing page demo:** https://lotline-demo.myshopify.com/pages/magnesium-landing  
> **Direct COA report example:** https://lotline-demo.myshopify.com/pages/batch/ll-24-0613  
> **90-second walkthrough video:** *(add Loom / screen recording URL here)*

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
| `LL-24-0912` | Electrolyte powder (Unflavored) | Current shipping lot | Cascade Testing Group |
| `LL-99-9999` | *(Try an unknown code)* | Helpful not-found guidance | — |

---

## Storefront screenshots

### Home — Unrolled label hero & inline lot lookup (`1440px` & `360px`)

| Desktop (`1440px`) | Inline lot report stamped in | Mobile (`360px`) |
|---|---|---|
| ![Home desktop hero](docs/screenshots/home-1440.png) | ![Home inline lot lookup](docs/screenshots/home-lot-lookup-1440.png) | ![Home mobile hero](docs/screenshots/home-360.png) |

### Product page — Pack picker, Supplement Facts, Lot Lookup & mobile sticky buy

| Magnesium PDP (`1440px`) | Multi-option Electrolyte PDP (`1440px`) | Mobile Facts + Sticky Buy (`360px`) |
|---|---|---|
| ![Magnesium PDP](docs/screenshots/pdp-1440.png) | ![Electrolyte PDP](docs/screenshots/pdp-multi-option-1440.png) | ![Mobile PDP with sticky buy](docs/screenshots/pdp-mobile-360.png) |

### Batch lab report, Cart drawer & Collection quick add

| Standalone COA page (`/pages/batch/ll-24-0613`) | Cart drawer + Free shipping meter | Collection Quick Add modal |
|---|---|---|
| ![Batch lab report](docs/screenshots/batch-report-1440.png) | ![Cart drawer shipping meter](docs/screenshots/cart-drawer-1440.png) | ![Collection quick add](docs/screenshots/collection-quick-add-1440.png) |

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
| `sections/lotline-label-hero.liquid` | Section | Unrolled flagship product label hero with static `lotline-lot-lookup` and `lotline-facts-panel` block slots. |
| `sections/lotline-batch-report.liquid` | Section | Standalone Certificate of Analysis page for `templates/metaobject/batch.json` (`/pages/batch/{handle}`) and Section Rendering API target for inline lookups. |
| `snippets/lotline-shipping-meter.liquid` | Snippet | Free-shipping progress bar pinned in the cart drawer, controlled by the theme setting `lotline_free_shipping_threshold`. |
| `snippets/lotline-cart-subscribe.liquid` | Snippet | Per-line switch between one-time purchase and subscription (plus cadence select) via `/cart/change.js`, syncing cart totals and the shipping meter automatically. |
| `templates/page.landing-magnesium.json` | Template | Ad landing page assembled exclusively from blocks (`lotline-label-hero`, `featured-product-information`, `lotline-pack-picker`, `lotline-purchase-options`, `lotline-faq`) — no custom Liquid required to create additional campaign pages. |

---

## Performance — Before vs. After (Mobile Lighthouse)

Measured in headless Chrome mobile emulation against the **same seeded catalog** on `lotline-demo.myshopify.com` (storefront unlocked in a clean session with no admin preview bar, `?pb=0`):

| Page | Theme | Performance | Accessibility | LCP | CLS | TBT |
|---|---|---:|---:|---:|---:|---:|
| **Home** (`/`) | Horizon stock (`v4.5.0`) | 98 | 98 | 2.3 s | 0 | 70 ms |
| **Home** (`/`) | **Lotline** | **100** | 97 | **1.5 s** | **0** | **30 ms** |
| **Product** (`/products/magnesium-glycinate-capsules`) | Horizon stock (`v4.5.0`) | 100 | 95 | 1.2 s | 0 | 20 ms |
| **Product** (`/products/magnesium-glycinate-capsules`) | **Lotline** | **100** | 94 | **1.2 s** | **0** | **30 ms** |
| **Collection** (`/collections/all`) | Horizon stock (`v4.5.0`) | 99 | 98 | 1.6 s | 0 | 30 ms |
| **Collection** (`/collections/all`) | **Lotline** | **100** | **98** | **1.1 s** | **0** | **20 ms** |

- **Custom JavaScript footprint:** 4 deferred vanilla Web Components totaling **6.12 KB gzipped** (loaded only on pages that render each block).
- **Self-hosted variable typography:** Single 88 KB Latin-subset `Archivo` variable WOFF2 (`wght` + `wdth`) preloaded via `preload_tag` with size-adjusted fallback (`CLS = 0`).
- **Theme Check:** `shopify theme check` passes with **0 errors** and **0 warnings** on all Lotline files.
- Full raw metrics: [docs/lighthouse-baseline.json](docs/lighthouse-baseline.json) and [docs/lighthouse-lotline.json](docs/lighthouse-lotline.json).

---

## Update-safe Horizon architecture

This repository keeps `upstream` pointed at `https://github.com/Shopify/horizon.git`. All custom features live in new `lotline-*` files; only 4 core Horizon code files and 3 schema/locale files carry minimal marked hooks, every single one documented with re-apply steps in [CUSTOMIZATIONS.md](CUSTOMIZATIONS.md).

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
- [docs/seed/seed-store.mjs](docs/seed/seed-store.mjs) — Idempotent Shopify CLI seeding script with 4 products, 9 batches, 45 assays, and 9 generated COA PDFs
