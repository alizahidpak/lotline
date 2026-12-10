# Lotline — Shopify theme portfolio project

Lotline is a fictional supplement brand. Every bottle carries a lot number, and every lot has a public lab report. The store is a customized **Shopify Horizon** theme that shows the work Upwork clients actually pay for: custom theme blocks, a conversion-focused product page, a smarter cart, and update-safe customization of Shopify's default theme.

The brand is fictional. No real company, trademark or product name may appear anywhere.

## What this project must prove (to a client in 2 minutes)

1. I can build custom **theme blocks** on Horizon that merchants can drag, drop and configure in the theme editor.
2. I can design a product page that sells: clear pack-size pricing, subscribe-and-save, sticky add to cart, trust content.
3. I can model content with **metafields and metaobjects** instead of hard-coding it.
4. I customize Horizon **without breaking future Horizon updates** (see CUSTOMIZATIONS.md).
5. Performance does not get worse than stock Horizon: before/after Lighthouse on the same content.

## The signature feature: lot lookup

The single memorable thing in this store. Everything else stays quiet.

- Each product variant ships with a lot code printed on the bottle, e.g. `LL-24-0613`.
- A `batch` metaobject holds the lab report for that lot.
- The home hero and the product page both contain a lot lookup: the shopper types the code from the bottle and sees that lot's report: lab name, test date, each analyte with its spec and result, and the downloadable PDF.
- Because portfolio visitors do not have a physical bottle in hand, display 1–2 clickable sample lot codes right next to the lookup (e.g. printed on the hero label art) so anyone can test both a current lot and an older historical lot in one click.
- Unknown code: tell the shopper exactly what to check ("Lot codes look like LL-24-0613 and are printed under the barcode"), never a bare "not found".
- Implementation path: metaobject webpages (`templates/metaobject/batch.json` at `/pages/batch/{handle}`) if available for the `batch` type, fetched inline via Section Rendering API (`?section_id=...`) so the stamp animation runs in place while still giving every batch a shareable URL; otherwise a page template using `{% paginate shop.metaobjects.batch.values by 250 %}` (avoiding Liquid's default 50-entry cap) into a small JSON payload for client-side lookup. **Verify the metaobject webpage capability with the Shopify Dev MCP before building.**

## Products (seed data, 4 items)

| Product | Pack sizes | Notes |
|---|---|---|
| Magnesium glycinate capsules | 1 / 3 / 6 bottles | Hero product |
| Creatine monohydrate powder | 1 / 3 pouches | Powder, scoop dosing |
| Vitamin D3 + K2 drops | 1 / 3 bottles | Liquid |
| Electrolyte powder | 1 / 3 boxes | Flavor option: citrus, unflavored |

Copy rules: describe ingredients, dose, form, testing and sourcing. **No health or disease claims** ("improves sleep", "prevents", "treats", "boosts immunity" are all banned). Footer note: "Lotline is a fictional demo store built for a developer portfolio. Products are not for sale."

## Data model

**Product metafields (namespace `lotline`)**
- `serving_size` (single line text), `servings_per_container` (integer)
- `unit_label` (single line text, singular unit e.g. `bottle`, `pouch`, `box` — used by pack picker so per-unit pricing never hardcodes "bottle")
- `facts` (JSON): rows of `{ "name", "amount", "unit", "daily_value" }` for the Supplement Facts panel
- `other_ingredients` (multi-line text)
- `how_to_use` (rich text)
- `faq` (list of metaobject references → `faq_item`)

**Variant metafields**
- `lotline.current_batch` (metaobject reference → `batch`)
- `lotline.pack_size` (integer, e.g. `1`, `3`, `6` — authoritative count for per-unit pricing and savings vs single pack; fallback to parsing the leading integer from the `Pack` option value)

**Metaobjects**
- `batch`: `lot_code`, `product` (product reference), `manufactured_on` (date), `tested_on` (date), `lab_name`, `results` (list of `assay_result`), `report_pdf` (file — real generated fictional COA PDF)
- `assay_result`: `analyte`, `specification`, `result`, `passed` (boolean)
- `faq_item`: `question`, `answer` (rich text)

Pack sizes are a variant option ("Pack") so the per-unit price comes straight from variant prices; no bundle app. Seed 2 batches per product: one linked as `lotline.current_batch` on active variants, and one older published batch for testing historical lot lookups.

## Theme architecture

- Base: Horizon, cloned from `https://github.com/Shopify/horizon` with an `upstream` remote so future Horizon releases can be merged.
- All new code lives in **new files** with the `lotline-` prefix: `blocks/lotline-*.liquid`, `sections/lotline-*.liquid`, `snippets/lotline-*.liquid`, `assets/lotline-*.css|js`.
- Core Horizon files are edited only when there is no other way; every such edit is listed in `CUSTOMIZATIONS.md` (file, reason, how to re-apply after an upstream update). To keep upstream merges clean, place all Lotline translations under a single top-level `"lotline"` key at the bottom of `locales/en.default.json` and `locales/en.default.schema.json`, and all Lotline theme settings in one `"Lotline"` group at the bottom of `config/settings_schema.json`.
- JavaScript: vanilla web components (custom elements), like Horizon. No frameworks, no jQuery, no build step.
- Use Horizon's existing APIs and events (cart updates, section rendering, variant change) instead of re-implementing them. Read the Horizon source first.

## Custom blocks, sections and snippets to build

| File | What it does |
|---|---|
| `blocks/lotline-pack-picker.liquid` | Replaces Horizon's `variant-picker` on PDPs; renders any non-pack options (e.g. Flavor) plus a pack-size selector showing per-unit price (`bottle` / `pouch` / `box`) and saving vs single pack, reusing Horizon's `<variant-picker>` events |
| `blocks/lotline-purchase-options.liquid` | One-time vs subscribe-and-save, rendered from `product.selling_plan_groups` with our own UI (not an app widget); shows the per-delivery price and binds `selling_plan` to Horizon's product form (`form="BuyButtons-ProductForm-{{ section.id }}"`) |
| `blocks/lotline-facts-panel.liquid` | Supplement Facts panel from the `facts` metafield, typeset like a real label |
| `blocks/lotline-lot-lookup.liquid` | Lot code lookup (form + inline result + clickable sample codes), usable on home and product page |
| `sections/lotline-batch-report.liquid` | Full lab report page for one batch (also usable via Section Rendering API for inline lookup) |
| `blocks/lotline-sticky-buy.liquid` | Merchant-configurable mobile sticky add-to-cart bar that reflects selected pack and subscription price/cadence once the main button scrolls out of view (replaces Horizon's built-in `enable_sticky_add_to_cart` bar, which stays turned off in product section settings) |
| `snippets/lotline-shipping-meter.liquid` | Free-shipping progress in the cart drawer (and cart page), threshold from a theme setting; rendered via a 1-line hook in `snippets/cart-drawer.liquid` logged in `CUSTOMIZATIONS.md` |
| `snippets/lotline-cart-subscribe.liquid` | In-cart per-line switch from one-time to subscription via `/cart/change.js` (and frequency select if multiple plans), syncing with the shipping meter; rendered via a 1-line hook in `snippets/cart-products.liquid` (since Horizon's cart drawer has no per-line block slots) so it works in both drawer and `/cart` |
| `templates/page.landing-*.json` | Ad landing page template assembled only from blocks (no new code needed to make a second landing page) |

Every block: schema with sensible defaults, works with empty metafields (renders nothing rather than broken UI), `{{ block.shopify_attributes }}` on the root element, translations in `locales/en.default.json` and `locales/en.default.schema.json`.

## Design direction

The world is the **product label and the lab report**, not a wellness magazine. Cool, mineral, precise.

**Color**
- Label stock `#EEF1EF` (page background, cool not cream)
- Petrol ink `#1D2B2F` (text, rules)
- Cobalt stamp `#2440C4` (the one accent: links, primary button, lot codes)
- Assay green `#2F7A56` (only for passed test results)
- Rule gray `#AEB8B5` (dividers, inactive)
- White `#FFFFFF` (product imagery backgrounds, cards that are actual objects)

**Type** — one family, many widths: **Archivo** (variable `wght` + `wdth`, Latin-subset WOFF2, OFL, self-hosted in `assets/`).
- Headlines: Archivo Expanded, weight 800, tight tracking; this is the "label" voice.
- Body: Archivo normal width, 400/500, 16–18px, line-height 1.55, max 70ch.
- Data (facts panel, lab results, prices per unit): Archivo Condensed 500 with tabular figures.
- Sentence case everywhere. No all-caps labels.

**Layout**
- Left-aligned, asymmetric. Product imagery on plain white, never on gradients.
- Heavy rules (2–6px petrol) exist only where a real label would have them: the facts panel and the lab report. Elsewhere spacing does the separating.
- Hero (home): the unrolled label of the hero product at large scale, with the lot lookup field set into the label where the lot code would be printed.

```
+--------------------------------------------------------------+
| Lotline                           Shop  Lab reports  Cart(1) |
+--------------------------------------------------------------+
| Magnesium glycinate (label art, expanded type)  | Supplement |
| 120 capsules, 200 mg per serving                 | Facts      |
| [ Enter the lot code on your bottle  LL-__-____ ] | panel     |
+--------------------------------------------------------------+
```

**Motion**
- One orchestrated moment: when a lot code is found, the report "stamps" in (cobalt stamp scales from 1.06 to 1 and settles, ~250ms), then results fill row by row.
- Everything else moves only in response to the shopper (drawer open, option change, quantity). Respect `prefers-reduced-motion`.

**Avoid** (these read as generated): cream background with terracotta accent; black background with neon accent; identical rounded cards with soft shadows everywhere; gradient washes; tracked-out all-caps eyebrows above headings; "A · B · C" meta strings except where a real label uses them; arrows appended to button text; fade-and-slide-up on every section; monospace for data.

**Quality floor**: keyboard focus visible everywhere, WCAG AA contrast, works at 360px wide, tap targets at least 44px, no layout shift from fonts (preload + `font-display: swap` with size-adjusted fallback).

## Performance budget (mobile, Lighthouse, same content as stock Horizon)

- Performance score not lower than stock Horizon; LCP ≤ 2.5s, CLS ≤ 0.05, TBT ≤ 200ms.
- New JS total ≤ 15 KB minified, loaded `defer` and only on templates that use it.
- Images via `image_url` + `image_tag` with explicit widths/sizes; hero image `fetchpriority="high"`, everything else lazy.

## Repository deliverables

- `README.md`: written for Shopify merchants and supplement brands (avoid internal "Upwork" framing in the public README) — what the store demonstrates, store URL + storefront password at the top, sample lot codes to try, 90-second video link, screenshots, block list with screenshots from the theme editor, before/after Lighthouse table, "How to install these blocks on your Horizon store".
- `CUSTOMIZATIONS.md`: every core Horizon edit, why, and how to re-apply after `git pull upstream main`.
- `docs/data-model.md`: metafield and metaobject definitions so another developer can recreate them.
- Clean `shopify theme check` (zero errors; warnings explained).

See `.agents/rules/workflow.md` for the day-by-day plan, tools and working rules.
