# Lotline Data Model

This document defines every Shopify metafield, metaobject, product variant structure, and selling plan required to run the Lotline theme. Another developer can recreate the full store schema from this specification without inspecting theme code.

> **Copy policy:** All descriptions, supplement facts, FAQs, and lab reports describe ingredients, doses, chemical forms, testing methods, and sourcing only. No health or disease claims are permitted.

---

## 1. Product metafields (`namespace: lotline`)

| Key | Name | Shopify type | Description | Example |
|---|---|---|---|---|
| `serving_size` | Serving size | `single_line_text_field` | Label serving size text | `2 capsules` |
| `servings_per_container` | Servings per container | `number_integer` | Number of servings per single unit | `60` |
| `unit_label` | Unit label | `single_line_text_field` | Singular container word for per-unit pricing (`bottle`, `pouch`, `box`) | `bottle` |
| `facts` | Supplement facts | `json` | Array of `{ "name", "amount", "unit", "daily_value" }` rows | See below |
| `other_ingredients` | Other ingredients | `multi_line_text_field` | Inactive ingredients line printed below the facts panel | `Hypromellose (capsule), organic rice hull concentrate.` |
| `how_to_use` | How to use | `rich_text_field` | Dosing and storage directions | `Take 2 capsules daily with water. Store in a cool, dry place.` |
| `faq` | Product FAQ | `list.metaobject_reference` → `faq_item` | Ordered list of product-specific questions and answers | References to `faq_item` entries |
| `reviews` | Verified batch reviews | `list.metaobject_reference` → `lotline_review` | Ordered list of batch-verified customer reviews | References to `lotline_review` entries |

### `lotline.facts` JSON schema

```json
[
  {
    "name": "Magnesium (as magnesium bisglycinate chelate)",
    "amount": "200",
    "unit": "mg",
    "daily_value": "48%"
  }
]
```

Use `null` or `""` for `daily_value` when no Daily Value is established (renders `†` with standard footnote in `blocks/lotline-facts-panel.liquid`).

---

## 2. Variant metafields (`namespace: lotline`)

| Key | Name | Shopify type | Description | Example |
|---|---|---|---|---|
| `current_batch` | Current batch | `metaobject_reference` → `batch` | Active production lot shipped for this variant | Reference to `batch` (`ll-24-0613`) |
| `pack_size` | Pack size | `number_integer` | Authoritative unit count per pack (`1`, `3`, `6`); theme falls back to parsing the leading integer from the `Pack` option value | `3` |

---

## 3. Metaobject definitions

### 3.1 `assay_result`

Represents a single analyte test row inside a lab report.

- **Type:** `assay_result`
- **Access:** Storefront API readable
- **Display name key:** `analyte`

| Key | Name | Shopify type | Required | Example |
|---|---|---|---|---|
| `analyte` | Analyte | `single_line_text_field` | Yes | `Lead (Pb)` |
| `specification` | Specification | `single_line_text_field` | Yes | `< 0.50 ppm` |
| `result` | Result | `single_line_text_field` | Yes | `0.014 ppm` |
| `passed` | Passed | `boolean` | Yes | `true` |

### 3.2 `batch`

Represents a published Certificate of Analysis (COA) for one production lot.

- **Type:** `batch`
- **Access:** Storefront API readable; **Online Store webpages enabled** at `/pages/batch/{handle}` (template: `templates/metaobject/batch.json`)
- **Handle convention:** Lowercase `lot_code` (e.g. `LL-24-0613` → handle `ll-24-0613`) so client-side lookup resolves deterministically without scanning all entries
- **Display name key:** `lot_code`

| Key | Name | Shopify type | Required | Example |
|---|---|---|---|---|
| `lot_code` | Lot code | `single_line_text_field` | Yes | `LL-24-0613` |
| `product` | Product | `product_reference` | Yes | `Magnesium glycinate capsules` |
| `manufactured_on` | Manufactured on | `date` | Yes | `2024-05-28` |
| `tested_on` | Tested on | `date` | Yes | `2024-06-13` |
| `lab_name` | Lab name | `single_line_text_field` | Yes | `Northshore Analytical Labs` |
| `results` | Assay results | `list.metaobject_reference` → `assay_result` | Yes | 5–6 `assay_result` entries |
| `report_pdf` | Report PDF | `file_reference` (PDF) | No | Uploaded fictional COA PDF |

### 3.3 `faq_item`

Represents one reusable question-and-answer pair for product pages.

- **Type:** `faq_item`
- **Access:** Storefront API readable
- **Display name key:** `question`

| Key | Name | Shopify type | Required |
|---|---|---|---|
| `question` | Question | `single_line_text_field` | Yes |
| `answer` | Answer | `rich_text_field` | Yes |

### 3.4 `lotline_review`

Represents one customer review tied to a verified production batch.

- **Type:** `lotline_review`
- **Access:** Storefront API readable
- **Display name key:** `title`

| Key | Name | Shopify type | Required | Example |
|---|---|---|---|---|
| `author_name` | Author name | `single_line_text_field` | Yes | `Hannah K.` |
| `rating` | Rating | `number_integer` | Yes | `5` |
| `title` | Title | `single_line_text_field` | Yes | `Clear capsules, zero chalky smell` |
| `body` | Body | `multi_line_text_field` | Yes | `Checked LL-24-0613 right on the product page...` |
| `lot_code` | Lot code | `single_line_text_field` | Yes | `LL-24-0613` |
| `reviewed_on` | Reviewed on | `date` | Yes | `2024-07-18` |
| `verified` | Verified purchase | `boolean` | Yes | `true` |

---

## 4. Selling plan configuration

Create one selling plan group via the subscription app (or Admin GraphQL `sellingPlanGroupCreate`) and attach all 4 products:

- **Group name:** `Subscribe & save`
- **Option name:** `Delivery interval`
- **Selling plans:**
  1. `Deliver every 30 days` — recurring 1 month, 15% percentage discount
  2. `Deliver every 60 days` — recurring 2 months, 15% percentage discount

Theme free-shipping threshold setting default: **\$75.00** (single packs sit below threshold; multi-packs cross it).

---

## 5. Seed catalog (4 products)

### 5.1 Magnesium glycinate capsules (Hero product)

- **Handle:** `magnesium-glycinate-capsules`
- **Unit label:** `bottle` | **Serving size:** `2 capsules` | **Servings per container:** `60` (120 capsules total)
- **Options & variants:**
  - `Pack: 1 bottle` — \$34.00 (`pack_size: 1`, `current_batch: ll-24-0613`)
  - `Pack: 3 bottles` — \$90.00 (\$30.00/bottle, save 12%, `pack_size: 3`, `current_batch: ll-24-0613`)
  - `Pack: 6 bottles` — \$162.00 (\$27.00/bottle, save 21%, `pack_size: 6`, `current_batch: ll-24-0613`)
- **Facts JSON:**
  ```json
  [
    { "name": "Magnesium (as magnesium bisglycinate chelate)", "amount": "200", "unit": "mg", "daily_value": "48%" }
  ]
  ```
- **Other ingredients:** `Hypromellose (plant capsule), organic rice hull concentrate.`
- **Batches:**
  - `LL-24-0613` (current — manufactured `2024-05-28`, tested `2024-06-13`, `Northshore Analytical Labs`)
  - `LL-24-0219` (historical — manufactured `2024-02-04`, tested `2024-02-19`, `Northshore Analytical Labs`)

### 5.2 Creatine monohydrate powder

- **Handle:** `creatine-monohydrate-powder`
- **Unit label:** `pouch` | **Serving size:** `1 scoop (5 g)` | **Servings per container:** `60` (300 g net weight)
- **Options & variants:**
  - `Pack: 1 pouch` — \$28.00 (`pack_size: 1`, `current_batch: ll-24-0704`)
  - `Pack: 3 pouches` — \$72.00 (\$24.00/pouch, save 14%, `pack_size: 3`, `current_batch: ll-24-0704`)
- **Facts JSON:**
  ```json
  [
    { "name": "Creatine monohydrate (micronized, 200 mesh)", "amount": "5000", "unit": "mg", "daily_value": null }
  ]
  ```
- **Other ingredients:** `None.`
- **Batches:**
  - `LL-24-0704` (current — manufactured `2024-06-18`, tested `2024-07-04`, `Cascade Testing Group`)
  - `LL-24-0311` (historical — manufactured `2024-02-22`, tested `2024-03-11`, `Cascade Testing Group`)

### 5.3 Vitamin D3 + K2 drops

- **Handle:** `vitamin-d3-k2-drops`
- **Unit label:** `bottle` | **Serving size:** `1 dropper (0.5 mL)` | **Servings per container:** `60` (30 mL amber glass bottle)
- **Options & variants:**
  - `Pack: 1 bottle` — \$26.00 (`pack_size: 1`, `current_batch: ll-24-0815`)
  - `Pack: 3 bottles` — \$66.00 (\$22.00/bottle, save 15%, `pack_size: 3`, `current_batch: ll-24-0815`)
- **Facts JSON:**
  ```json
  [
    { "name": "Vitamin D3 (cholecalciferol from lichen)", "amount": "50", "unit": "mcg", "daily_value": "250%" },
    { "name": "Vitamin K2 (menaquinone-7, all-trans)", "amount": "100", "unit": "mcg", "daily_value": "83%" }
  ]
  ```
- **Other ingredients:** `Fractionated coconut oil (MCT), mixed tocopherols (antioxidant).`
- **Batches:**
  - `LL-24-0815` (current — manufactured `2024-07-30`, tested `2024-08-15`, `Northshore Analytical Labs`)
  - `LL-24-0402` (historical — manufactured `2024-03-19`, tested `2024-04-02`, `Northshore Analytical Labs`)

### 5.4 Electrolyte powder

- **Handle:** `electrolyte-powder`
- **Unit label:** `box` | **Serving size:** `1 stick pack (6.5 g)` | **Servings per container:** `30`
- **Options & variants:** `Flavor` (`Citrus`, `Unflavored`) × `Pack` (`1 box`, `3 boxes`)
  - `Citrus / 1 box` — \$38.00 (`pack_size: 1`, `current_batch: ll-24-0908`)
  - `Citrus / 3 boxes` — \$99.00 (\$33.00/box, save 13%, `pack_size: 3`, `current_batch: ll-24-0908`)
  - `Unflavored / 1 box` — \$38.00 (`pack_size: 1`, `current_batch: ll-24-0912`)
  - `Unflavored / 3 boxes` — \$99.00 (\$33.00/box, save 13%, `pack_size: 3`, `current_batch: ll-24-0912`)
- **Facts JSON:**
  ```json
  [
    { "name": "Sodium (as sea salt)", "amount": "1000", "unit": "mg", "daily_value": "43%" },
    { "name": "Potassium (as potassium citrate)", "amount": "200", "unit": "mg", "daily_value": "4%" },
    { "name": "Magnesium (as magnesium malate)", "amount": "60", "unit": "mg", "daily_value": "14%" }
  ]
  ```
- **Other ingredients:** `Citric acid, natural citrus oil (Citrus flavor only). No added sugars or sweeteners.`
- **Batches:**
  - `LL-24-0908` (current Citrus — manufactured `2024-08-21`, tested `2024-09-08`, `Cascade Testing Group`)
  - `LL-24-0912` (current Unflavored — manufactured `2024-08-25`, tested `2024-09-12`, `Cascade Testing Group`)
  - `LL-24-0510` (historical Citrus — manufactured `2024-04-26`, tested `2024-05-10`, `Cascade Testing Group`)

---

## 6. Standard assay panels per batch

Every `batch` metaobject includes 5 `assay_result` rows:
1. **Identity & potency assay** (e.g. `Elemental magnesium (ICP-OES)` — spec `190–220 mg / serving`)
2. **Lead (Pb)** — spec `< 0.50 ppm`
3. **Arsenic (As)** — spec `< 1.00 ppm`
4. **Cadmium (Cd)** — spec `< 0.30 ppm`
5. **Total aerobic microbial count** — spec `< 1,000 CFU/g`
