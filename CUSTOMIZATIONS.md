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
| *(None yet — stock Horizon v4.5.0)* | — | — |
