#!/usr/bin/env node
/**
 * Idempotent SEO metadata seeder for Lotline (lotline-demo.myshopify.com).
 * Populates clean, compliant SEO titles and meta descriptions on all 8 products
 * and all 4 custom editorial/landing pages via Shopify CLI Admin GraphQL.
 */

import { execFileSync } from 'node:child_process';

const STORE = 'lotline-demo.myshopify.com';

function gql(query, variables = {}, { mutate = false } = {}) {
  const args = ['store', 'execute', '--store', STORE, '--query', query, '--json'];
  if (variables && Object.keys(variables).length > 0) {
    args.push('--variables', JSON.stringify(variables));
  }
  if (mutate) args.push('--allow-mutations');
  const stdout = execFileSync('shopify', args, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
  const parsed = JSON.parse(stdout);
  if (parsed.errors?.length) throw new Error(JSON.stringify(parsed.errors, null, 2));
  return parsed.data;
}

const PRODUCT_SEO = {
  'magnesium-glycinate-capsules': {
    title: 'Magnesium Glycinate Capsules (200 mg Elemental) — Batch-Verified | Lotline',
    description: '200 mg elemental magnesium per 2-capsule serving from fully reacted bisglycinate chelate. No magnesium oxide. Public ISO/IEC 17025 COA on every bottle.',
  },
  'creatine-monohydrate-powder': {
    title: 'Creatine Monohydrate Powder (200-Mesh, 5 g) — HPLC Verified | Lotline',
    description: 'Single-ingredient 200-mesh micronized creatine monohydrate, 60 servings per 300 g pouch. Verified >= 99.5% purity by HPLC with public finished-lot COA.',
  },
  'vitamin-d3-k2-drops': {
    title: 'Vitamin D3 + K2 Drops (2,000 IU / 100 mcg MK-7) — Lab Verified | Lotline',
    description: 'Lichen-sourced Vitamin D3 (50 mcg) and all-trans MK-7 Vitamin K2 (100 mcg) in MCT oil with a graduated glass dropper. Finished-lot LC-MS/MS COA included.',
  },
  'electrolyte-powder': {
    title: 'Electrolyte Powder Stick Packs (1,000 mg Sodium, Zero Sugar) | Lotline',
    description: '30 single-serve electrolyte stick packs with 1,000 mg sodium, 200 mg potassium, and 60 mg magnesium. Citrus or Unflavored, zero sugar or stevia, lot-tested.',
  },
  'omega-3-epa-dha-softgels': {
    title: 'Omega-3 EPA + DHA Softgels (1,200 mg rTG) — TOTOX & Mercury Tested | Lotline',
    description: '720 mg EPA and 480 mg DHA per 2-softgel serving in rTG form from wild anchovy. Every batch publishes GC-FID potency, TOTOX oxidation, and ICP-MS mercury results.',
  },
  'zinc-bisglycinate-copper-capsules': {
    title: 'Zinc + Copper Capsules (15 mg / 1 mg Chelated) — Batch-Verified | Lotline',
    description: '15 mg elemental zinc bisglycinate paired with 1 mg copper bisglycinate in one plant capsule, 90 servings per amber glass bottle. ICP-OES verified per lot.',
  },
  'l-theanine-capsules': {
    title: 'L-Theanine 200 mg Capsules (>= 99% L-Isomer) — Chiral HPLC Tested | Lotline',
    description: '200 mg fermentation-derived L-Theanine per plant capsule with zero caffeine or botanical blends. Verified >= 99% L-isomer optical purity with public batch COA.',
  },
  'collagen-peptides-powder': {
    title: 'Collagen Peptides Powder (15 g Type I & III, Unflavored) | Lotline',
    description: '15 g hydrolyzed Type I & III bovine collagen peptides per scoop (14 g protein), 30 servings per 450 g pouch. Unflavored, low molecular weight, heavy-metal tested.',
  },
};

const PAGE_SEO = {
  'lab-reports': {
    title: 'Public Laboratory Reports & COA Archive | Lotline',
    description: 'Search and filter every active and archived Lotline Certificate of Analysis by formula or lot code. Inspect ICP-MS heavy metals, potency assays, and download PDFs.',
  },
  'our-standard': {
    title: 'Our Analytical Testing & Formulation Standard | Lotline',
    description: 'How Lotline verifies every finished production lot through ISO/IEC 17025 accredited laboratories for potency, heavy metals, microbial safety, and full excipient disclosure.',
  },
  'shipping-returns': {
    title: 'Shipping, Subscribe & Save, and 30-Day Open-Bottle Returns | Lotline',
    description: 'Free US shipping over $75, flexible monthly or bi-monthly subscriptions (save 15%), and a 30-day open-bottle return guarantee with zero restocking fees.',
  },
  'magnesium-landing': {
    title: 'Magnesium Glycinate — Batch-Verified 200 mg Elemental Chelate | Lotline',
    description: 'Inspect the live ISO/IEC 17025 lab report before you order. 200 mg elemental magnesium bisglycinate per serving, zero oxide fillers, 1/3/6-bottle savings.',
  },
};

console.log('1/2 Updating SEO title & description on all 8 products...');
for (const [handle, seo] of Object.entries(PRODUCT_SEO)) {
  const prod = gql(`query($h: String!) { productByHandle(handle: $h) { id } }`, { h: handle }).productByHandle;
  if (!prod) continue;
  const res = gql(
    `mutation UpdProd($product: ProductUpdateInput!) {
      productUpdate(product: $product) {
        product { id handle seo { title description } }
        userErrors { field message }
      }
    }`,
    { product: { id: prod.id, seo } },
    { mutate: true }
  );
  if (res.productUpdate.userErrors?.length) throw new Error(JSON.stringify(res.productUpdate.userErrors));
  console.log(`  [product-seo] ${handle} -> OK`);
}

console.log('\n2/2 Updating SEO metadata on all 4 custom pages...');
const pages = gql(`query { pages(first: 20) { nodes { id handle } } }`).pages.nodes;
for (const p of pages) {
  const seo = PAGE_SEO[p.handle];
  if (!seo) continue;
  // Shopify PageUpdateInput accepts metafields global.title_tag & global.description_tag
  const res = gql(
    `mutation SetPageSeo($metafields: [MetafieldsSetInput!]!) {
      metafieldsSet(metafields: $metafields) {
        metafields { key value }
        userErrors { field message }
      }
    }`,
    {
      metafields: [
        { ownerId: p.id, namespace: 'global', key: 'title_tag', type: 'single_line_text_field', value: seo.title },
        { ownerId: p.id, namespace: 'global', key: 'description_tag', type: 'multi_line_text_field', value: seo.description },
      ],
    },
    { mutate: true }
  );
  if (res.metafieldsSet.userErrors?.length) throw new Error(JSON.stringify(res.metafieldsSet.userErrors));
  console.log(`  [page-seo] ${p.handle} -> OK`);
}

console.log('\nDone! All 8 products and 4 custom pages updated with clean SEO metadata.');
