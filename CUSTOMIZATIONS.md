# Horizon Core Customizations

Lotline is built on **Shopify Horizon** (`upstream`: `https://github.com/Shopify/horizon.git`). All custom functionality lives in new `lotline-*` files (`blocks/`, `sections/`, `snippets/`, `assets/`, `templates/`). Core Horizon files are only modified when no extension point exists; every single core edit is recorded in this ledger.

## Update-safe conventions

1. **New files first:** Every custom block, section, snippet, stylesheet, and web component uses the `lotline-` filename prefix.
2. **Locale isolation:** All Lotline translation strings live under one top-level `"lotline"` key at the end of `locales/en.default.json` and `locales/en.default.schema.json`.
3. **Theme settings isolation:** All Lotline theme settings live in a single `"Lotline"` settings group at the end of `config/settings_schema.json`.
4. **Minimal hooks:** Any edit inside a Horizon core Liquid or JS file is kept to a single marked `{% render %}` call or guard clause wrapped with `{%- comment -%} Lotline: ... {%- endcomment -%}` (or `/* Lotline: ... */`).

## Merging upstream Horizon updates

```bash
git fetch upstream
git merge upstream/main
```

If a conflict occurs in any file listed below, accept upstream's changes first and re-apply the documented hook using the **How to re-apply** instructions, then run `shopify theme check`.

---

## Core file edits ledger

| File | Why edited | How to re-apply after upstream merge |
|---|---|---|
| `layout/theme.liquid` | Preload self-hosted Archivo variable WOFF2 font and load `assets/lotline-base.css` design tokens. | Insert `{%- comment -%} Lotline: self-hosted Archivo variable font and design tokens {%- endcomment -%}` and `{%- render 'lotline-head' -%}` immediately after `{%- render 'color-palette' -%}` inside `<head>`. |
| `config/settings_schema.json` | Expose merchant-configurable Lotline global settings (free shipping threshold, default sample lot codes). | Re-append the single `"t:lotline.settings_group_name"` settings group object to the end of the root JSON array. |
| `locales/en.default.json` | Storefront translations for Lotline blocks, snippets, and lab reports. | Re-append the single top-level `"lotline"` object at the end of the JSON root. |
| `locales/en.default.schema.json` | Theme editor schema labels for Lotline settings and blocks. | Re-append the single top-level `"lotline"` object at the end of the JSON root. |
| `snippets/cart-drawer.liquid` | Render `snippets/lotline-shipping-meter.liquid` above line items and `snippets/lotline-cart-upsell.liquid` above cart summary (Horizon's cart drawer has no block slots). | Inside `<scroll-hint class="cart-drawer__content">`, insert `{% render 'lotline-shipping-meter' %}` before `<scroll-hint class="cart-drawer__items">`, and `{% render 'lotline-cart-upsell' %}` before `<div class="cart-drawer__summary">`. |
| `snippets/cart-products.liquid` | Render `snippets/lotline-cart-subscribe.liquid` for each cart line item so shoppers can switch between one-time and subscription in both the cart drawer and `/cart`. | Immediately after the `{%- if item.selling_plan_allocation -%}` block inside the `{% for item in cart.items %}` loop, insert `{%- comment -%} Lotline: per-line subscribe-and-save toggle {%- endcomment -%}` and `{%- render 'lotline-cart-subscribe', item: item -%}`. |
| `assets/quick-add.js` | Allow Horizon's quick-add modal to open for products with selling plans (stock Horizon redirects to PDP assuming third-party subscription app widgets). | Inside `handleClick`, remove the `if (this.dataset.usesSellingPlans === 'true')` redirect guard so the modal clones PDP markup containing `lotline-pack-picker` and `lotline-purchase-options`. |
| `blocks/_product-card.liquid` | Allow `blocks/lotline-card-meta.liquid` to be added as a drag-and-drop block inside Horizon product cards (Horizon's `_product-card` uses an explicit block allowlist rather than `@theme`). | Add `{ "type": "lotline-card-meta" }` to the `blocks` array inside `{% schema %}`. |

## Store configuration & tooling files

The following JSON templates and lint config represent merchant store configuration rather than Horizon core logic:

- `config/settings_data.json` — Lotline mineral color palette, corner radii, auto-open cart drawer, quick add toggles, and Lotline default settings.
- `sections/header-group.json` & `sections/footer-group.json` — Store announcement bar copy and dark petrol footer with portfolio disclaimer.
- `templates/index.json`, `templates/collection.json`, `templates/product.json`, & `templates/page.landing-magnesium.json` — Section and block placements wiring Lotline's custom sections and blocks into Horizon's templates.
- `.theme-check.yml` — Disables `MatchingTranslations` across Horizon's 80+ non-English locale files so Lotline's custom keys remain isolated in `en.default.json` and `en.default.schema.json` for conflict-free upstream merges.
