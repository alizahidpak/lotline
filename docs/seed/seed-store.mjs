#!/usr/bin/env node
/**
 * Idempotent store seeding script for Lotline (lotline-demo.myshopify.com).
 *
 * Uses `shopify store execute` (Shopify CLI 5+) so no static Admin API tokens
 * ever touch the repository.
 *
 * Prerequisite (run once):
 *   shopify store auth --store lotline-demo.myshopify.com \
 *     --scopes read_products,write_products,read_metaobject_definitions,write_metaobject_definitions,read_metaobjects,write_metaobjects,read_files,write_files,read_publications,write_publications,read_content,write_content
 *
 * Usage:
 *   node docs/seed/seed-store.mjs [--store lotline-demo.myshopify.com]
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const seedPath = path.join(__dirname, 'seed-data.json');
const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));

const storeArgIndex = process.argv.indexOf('--store');
const STORE = storeArgIndex > -1 ? process.argv[storeArgIndex + 1] : seed.store;

function gql(query, variables = {}, { mutate = false } = {}) {
  const args = [
    'store',
    'execute',
    '--store',
    STORE,
    '--query',
    query,
    '--json',
  ];
  if (variables && Object.keys(variables).length > 0) {
    args.push('--variables', JSON.stringify(variables));
  }
  if (mutate) {
    args.push('--allow-mutations');
  }

  let stdout;
  try {
    stdout = execFileSync('shopify', args, {
      encoding: 'utf8',
      maxBuffer: 20 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (err) {
    const stderr = err.stderr?.toString() || '';
    const out = err.stdout?.toString() || '';
    throw new Error(`shopify store execute failed:\n${stderr}\n${out}`);
  }

  const parsed = JSON.parse(stdout);
  if (parsed.errors && parsed.errors.length > 0) {
    throw new Error(`GraphQL errors: ${JSON.stringify(parsed.errors, null, 2)}`);
  }
  return parsed.data;
}

function assertNoUserErrors(payload, label) {
  const errors = payload?.userErrors || [];
  if (errors.length > 0) {
    throw new Error(`${label} userErrors: ${JSON.stringify(errors, null, 2)}`);
  }
}

function toRichText(text) {
  return JSON.stringify({
    type: 'root',
    children: [
      {
        type: 'paragraph',
        children: [{ type: 'text', value: text }],
      },
    ],
  });
}

async function stageUpload(filePath, { mimeType, resource }) {
  const absPath = path.join(repoRoot, filePath);
  const buffer = fs.readFileSync(absPath);
  const filename = path.basename(absPath);

  const data = gql(
    `mutation stagedUploadsCreate($input: [StagedUploadInput!]!) {
      stagedUploadsCreate(input: $input) {
        stagedTargets {
          url
          resourceUrl
          parameters { name value }
        }
        userErrors { field message }
      }
    }`,
    {
      input: [
        {
          filename,
          mimeType,
          resource,
          fileSize: String(buffer.length),
          httpMethod: 'POST',
        },
      ],
    },
    { mutate: true }
  );
  assertNoUserErrors(data.stagedUploadsCreate, `stagedUploadsCreate(${filename})`);

  const target = data.stagedUploadsCreate.stagedTargets[0];
  const form = new FormData();
  for (const param of target.parameters) {
    form.append(param.name, param.value);
  }
  form.append('file', new Blob([buffer], { type: mimeType }), filename);

  const res = await fetch(target.url, { method: 'POST', body: form });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Staged upload HTTP ${res.status} for ${filename}: ${text}`);
  }
  return target.resourceUrl;
}

async function ensurePdfFile(filePath, alt) {
  const filename = path.basename(filePath);
  const existing = gql(
    `query findFile($query: String!) {
      files(first: 5, query: $query) {
        nodes {
          ... on GenericFile {
            id
            url
            alt
          }
        }
      }
    }`,
    { query: `filename:${filename}` }
  );

  const found = existing.files.nodes.find((n) => n?.id);
  if (found) {
    console.log(`  [file] Reusing existing PDF ${filename} (${found.id})`);
    return found.id;
  }

  const resourceUrl = await stageUpload(filePath, {
    mimeType: 'application/pdf',
    resource: 'FILE',
  });

  const created = gql(
    `mutation fileCreate($files: [FileCreateInput!]!) {
      fileCreate(files: $files) {
        files {
          ... on GenericFile {
            id
            fileStatus
          }
        }
        userErrors { field message }
      }
    }`,
    {
      files: [
        {
          originalSource: resourceUrl,
          contentType: 'FILE',
          alt,
          filename,
        },
      ],
    },
    { mutate: true }
  );
  assertNoUserErrors(created.fileCreate, `fileCreate(${filename})`);
  const fileId = created.fileCreate.files[0].id;
  console.log(`  [file] Uploaded PDF ${filename} (${fileId})`);
  return fileId;
}

function getExistingMetaobjectDefinitions() {
  const data = gql(`query {
    metaobjectDefinitions(first: 50) {
      nodes { id type name }
    }
  }`);
  const map = new Map();
  for (const node of data.metaobjectDefinitions.nodes) {
    map.set(node.type, node.id);
  }
  return map;
}

function ensureMetaobjectDefinition(existingMap, definitionInput) {
  if (existingMap.has(definitionInput.type)) {
    console.log(`  [metaobject-def] Exists: ${definitionInput.type} (${existingMap.get(definitionInput.type)})`);
    return existingMap.get(definitionInput.type);
  }

  const data = gql(
    `mutation metaobjectDefinitionCreate($definition: MetaobjectDefinitionCreateInput!) {
      metaobjectDefinitionCreate(definition: $definition) {
        metaobjectDefinition { id type }
        userErrors { field message code }
      }
    }`,
    { definition: definitionInput },
    { mutate: true }
  );
  assertNoUserErrors(data.metaobjectDefinitionCreate, `metaobjectDefinitionCreate(${definitionInput.type})`);
  const id = data.metaobjectDefinitionCreate.metaobjectDefinition.id;
  existingMap.set(definitionInput.type, id);
  console.log(`  [metaobject-def] Created: ${definitionInput.type} (${id})`);
  return id;
}

function getExistingMetafieldDefinitions(ownerType) {
  const data = gql(
    `query ($ownerType: MetafieldOwnerType!) {
      metafieldDefinitions(first: 100, ownerType: $ownerType, namespace: "lotline") {
        nodes { id namespace key }
      }
    }`,
    { ownerType }
  );
  return new Set(data.metafieldDefinitions.nodes.map((n) => `${n.namespace}.${n.key}`));
}

function ensureMetafieldDefinition(existingSet, definitionInput) {
  const fullKey = `${definitionInput.namespace}.${definitionInput.key}`;
  if (existingSet.has(fullKey)) {
    console.log(`  [metafield-def] Exists (${definitionInput.ownerType}): ${fullKey}`);
    return;
  }

  const data = gql(
    `mutation metafieldDefinitionCreate($definition: MetafieldDefinitionInput!) {
      metafieldDefinitionCreate(definition: $definition) {
        createdDefinition { id key }
        userErrors { field message code }
      }
    }`,
    { definition: definitionInput },
    { mutate: true }
  );
  assertNoUserErrors(data.metafieldDefinitionCreate, `metafieldDefinitionCreate(${fullKey})`);
  existingSet.add(fullKey);
  console.log(`  [metafield-def] Created (${definitionInput.ownerType}): ${fullKey}`);
}

function upsertMetaobject(type, handle, fields, { publish = false } = {}) {
  const metaobject = {
    fields,
  };
  if (publish) {
    metaobject.capabilities = {
      publishable: { status: 'ACTIVE' },
    };
  }
  const data = gql(
    `mutation metaobjectUpsert($handle: MetaobjectHandleInput!, $metaobject: MetaobjectUpsertInput!) {
      metaobjectUpsert(handle: $handle, metaobject: $metaobject) {
        metaobject { id handle type }
        userErrors { field message code }
      }
    }`,
    {
      handle: { type, handle },
      metaobject,
    },
    { mutate: true }
  );
  assertNoUserErrors(data.metaobjectUpsert, `metaobjectUpsert(${type}/${handle})`);
  return data.metaobjectUpsert.metaobject.id;
}

function getOnlineStorePublicationId() {
  const data = gql(`query {
    publications(first: 20) {
      nodes { id name }
    }
  }`);
  const onlineStore = data.publications.nodes.find((p) =>
    p.name.toLowerCase().includes('online store')
  );
  return onlineStore?.id || null;
}

function findProductByHandle(handle) {
  const data = gql(
    `query ($handle: String!) {
      productByHandle(handle: $handle) {
        id
        handle
        media(first: 5) { nodes { id } }
        variants(first: 20) {
          nodes { id sku selectedOptions { name value } }
        }
      }
    }`,
    { handle }
  );
  return data.productByHandle;
}

async function main() {
  console.log(`\nSeeding Lotline catalog on ${STORE}...\n`);

  // 1. Metaobject definitions
  console.log('1/7 Creating metaobject definitions...');
  const moDefs = getExistingMetaobjectDefinitions();

  const assayDefId = ensureMetaobjectDefinition(moDefs, {
    type: 'assay_result',
    name: 'Assay result',
    displayNameKey: 'analyte',
    access: { storefront: 'PUBLIC_READ' },
    fieldDefinitions: [
      { key: 'analyte', name: 'Analyte', type: 'single_line_text_field', required: true },
      { key: 'specification', name: 'Specification', type: 'single_line_text_field', required: true },
      { key: 'result', name: 'Result', type: 'single_line_text_field', required: true },
      { key: 'passed', name: 'Passed', type: 'boolean', required: true },
    ],
  });

  const faqDefId = ensureMetaobjectDefinition(moDefs, {
    type: 'faq_item',
    name: 'FAQ item',
    displayNameKey: 'question',
    access: { storefront: 'PUBLIC_READ' },
    fieldDefinitions: [
      { key: 'question', name: 'Question', type: 'single_line_text_field', required: true },
      { key: 'answer', name: 'Answer', type: 'rich_text_field', required: true },
    ],
  });

  const batchDefId = ensureMetaobjectDefinition(moDefs, {
    type: 'batch',
    name: 'Batch lab report',
    displayNameKey: 'lot_code',
    access: { storefront: 'PUBLIC_READ' },
    capabilities: {
      publishable: { enabled: true },
      onlineStore: {
        enabled: true,
        data: { urlHandle: 'batch' },
      },
      renderable: { enabled: true },
    },
    fieldDefinitions: [
      { key: 'lot_code', name: 'Lot code', type: 'single_line_text_field', required: true },
      { key: 'product', name: 'Product', type: 'product_reference', required: true },
      { key: 'manufactured_on', name: 'Manufactured on', type: 'date', required: true },
      { key: 'tested_on', name: 'Tested on', type: 'date', required: true },
      { key: 'lab_name', name: 'Lab name', type: 'single_line_text_field', required: true },
      {
        key: 'results',
        name: 'Assay results',
        type: 'list.metaobject_reference',
        required: true,
        validations: [{ name: 'metaobject_definition_id', value: assayDefId }],
      },
      { key: 'report_pdf', name: 'Report PDF', type: 'file_reference', required: false },
    ],
  });

  // 2. Metafield definitions
  console.log('\n2/7 Creating metafield definitions...');
  const productMfDefs = getExistingMetafieldDefinitions('PRODUCT');
  const variantMfDefs = getExistingMetafieldDefinitions('PRODUCTVARIANT');

  const productDefinitions = [
    { name: 'Serving size', namespace: 'lotline', key: 'serving_size', type: 'single_line_text_field', ownerType: 'PRODUCT', access: { storefront: 'PUBLIC_READ' } },
    { name: 'Servings per container', namespace: 'lotline', key: 'servings_per_container', type: 'number_integer', ownerType: 'PRODUCT', access: { storefront: 'PUBLIC_READ' } },
    { name: 'Unit label', namespace: 'lotline', key: 'unit_label', type: 'single_line_text_field', ownerType: 'PRODUCT', access: { storefront: 'PUBLIC_READ' } },
    { name: 'Supplement facts', namespace: 'lotline', key: 'facts', type: 'json', ownerType: 'PRODUCT', access: { storefront: 'PUBLIC_READ' } },
    { name: 'Other ingredients', namespace: 'lotline', key: 'other_ingredients', type: 'multi_line_text_field', ownerType: 'PRODUCT', access: { storefront: 'PUBLIC_READ' } },
    { name: 'How to use', namespace: 'lotline', key: 'how_to_use', type: 'rich_text_field', ownerType: 'PRODUCT', access: { storefront: 'PUBLIC_READ' } },
    {
      name: 'Product FAQ',
      namespace: 'lotline',
      key: 'faq',
      type: 'list.metaobject_reference',
      ownerType: 'PRODUCT',
      access: { storefront: 'PUBLIC_READ' },
      validations: [{ name: 'metaobject_definition_id', value: faqDefId }],
    },
  ];
  for (const def of productDefinitions) {
    ensureMetafieldDefinition(productMfDefs, def);
  }

  const variantDefinitions = [
    {
      name: 'Current batch',
      namespace: 'lotline',
      key: 'current_batch',
      type: 'metaobject_reference',
      ownerType: 'PRODUCTVARIANT',
      access: { storefront: 'PUBLIC_READ' },
      validations: [{ name: 'metaobject_definition_id', value: batchDefId }],
    },
    {
      name: 'Pack size',
      namespace: 'lotline',
      key: 'pack_size',
      type: 'number_integer',
      ownerType: 'PRODUCTVARIANT',
      access: { storefront: 'PUBLIC_READ' },
    },
  ];
  for (const def of variantDefinitions) {
    ensureMetafieldDefinition(variantMfDefs, def);
  }

  // 3. FAQ metaobjects
  console.log('\n3/7 Upserting FAQ items...');
  const faqIds = new Map();
  for (const faq of seed.faq_items) {
    const id = upsertMetaobject('faq_item', faq.handle, [
      { key: 'question', value: faq.question },
      { key: 'answer', value: toRichText(faq.answer) },
    ]);
    faqIds.set(faq.handle, id);
    console.log(`  [faq] ${faq.handle} -> ${id}`);
  }

  // 4. Upload COA PDFs
  console.log('\n4/7 Uploading COA PDFs to Shopify Files...');
  const pdfIds = new Map();
  for (const batch of seed.batches) {
    const fileId = await ensurePdfFile(
      batch.report_pdf,
      `Certificate of Analysis for ${batch.product_title} lot ${batch.lot_code}`
    );
    pdfIds.set(batch.handle, fileId);
  }

  // 5. Upsert 4 products + variants + images + publish to Online Store
  console.log('\n5/7 Upserting products and variants...');
  const onlineStorePubId = getOnlineStorePublicationId();
  const productIds = new Map();
  const variantMetaUpdates = [];

  for (const prod of seed.products) {
    const existing = findProductByHandle(prod.handle);
    const optionValuesMap = new Map();
    for (const optName of prod.options) {
      optionValuesMap.set(optName, new Set());
    }
    for (const v of prod.variants) {
      if (prod.options[0]) optionValuesMap.get(prod.options[0]).add(v.option1);
      if (prod.options[1] && v.option2) optionValuesMap.get(prod.options[1]).add(v.option2);
    }

    const productOptions = prod.options.map((name) => ({
      name,
      values: Array.from(optionValuesMap.get(name)).map((val) => ({ name: val })),
    }));

    const existingVariantBySku = new Map();
    if (existing) {
      for (const ev of existing.variants.nodes) {
        if (ev.sku) existingVariantBySku.set(ev.sku, ev.id);
      }
    }

    const variants = prod.variants.map((v) => {
      const optionValues = [{ optionName: prod.options[0], name: v.option1 }];
      if (prod.options[1] && v.option2) {
        optionValues.push({ optionName: prod.options[1], name: v.option2 });
      }
      const variantInput = {
        sku: v.sku,
        price: v.price,
        optionValues,
        inventoryItem: { tracked: false },
        inventoryPolicy: 'CONTINUE',
        metafields: [
          {
            namespace: 'lotline',
            key: 'pack_size',
            type: 'number_integer',
            value: String(v.pack_size),
          },
        ],
      };
      if (existingVariantBySku.has(v.sku)) {
        variantInput.id = existingVariantBySku.get(v.sku);
      }
      return variantInput;
    });

    const faqRefList = prod.metafields.faq_handles.map((h) => faqIds.get(h));

    const input = {
      title: prod.title,
      handle: prod.handle,
      productType: prod.product_type,
      vendor: prod.vendor,
      descriptionHtml: prod.description_html,
      status: 'ACTIVE',
      productOptions,
      variants,
      metafields: [
        { namespace: 'lotline', key: 'serving_size', type: 'single_line_text_field', value: prod.metafields.serving_size },
        { namespace: 'lotline', key: 'servings_per_container', type: 'number_integer', value: String(prod.metafields.servings_per_container) },
        { namespace: 'lotline', key: 'unit_label', type: 'single_line_text_field', value: prod.metafields.unit_label },
        { namespace: 'lotline', key: 'facts', type: 'json', value: JSON.stringify(prod.metafields.facts) },
        { namespace: 'lotline', key: 'other_ingredients', type: 'multi_line_text_field', value: prod.metafields.other_ingredients },
        { namespace: 'lotline', key: 'how_to_use', type: 'rich_text_field', value: toRichText(prod.metafields.how_to_use) },
        { namespace: 'lotline', key: 'faq', type: 'list.metaobject_reference', value: JSON.stringify(faqRefList) },
      ],
    };

    if (existing) {
      input.id = existing.id;
    }

    if (!existing || existing.media.nodes.length === 0) {
      const imageUrl = await stageUpload(prod.image, {
        mimeType: 'image/jpeg',
        resource: 'IMAGE',
      });
      input.files = [
        {
          originalSource: imageUrl,
          contentType: 'IMAGE',
          alt: prod.image_alt,
        },
      ];
    }

    const res = gql(
      `mutation productSet($input: ProductSetInput!, $synchronous: Boolean!) {
        productSet(input: $input, synchronous: $synchronous) {
          product {
            id
            handle
            variants(first: 20) {
              nodes { id sku }
            }
          }
          userErrors { field message code }
        }
      }`,
      { input, synchronous: true },
      { mutate: true }
    );
    assertNoUserErrors(res.productSet, `productSet(${prod.handle})`);

    const savedProduct = res.productSet.product;
    productIds.set(prod.handle, savedProduct.id);
    console.log(`  [product] ${prod.handle} -> ${savedProduct.id} (${savedProduct.variants.nodes.length} variants)`);

    // Map SKU -> current_batch handle for step 7
    const skuToBatch = new Map(prod.variants.map((v) => [v.sku, v.current_batch]));
    for (const sv of savedProduct.variants.nodes) {
      if (skuToBatch.has(sv.sku)) {
        variantMetaUpdates.push({
          variantId: sv.id,
          sku: sv.sku,
          batchHandle: skuToBatch.get(sv.sku),
        });
      }
    }

    // Publish to Online Store
    if (onlineStorePubId) {
      const pubRes = gql(
        `mutation publishablePublish($id: ID!, $input: [PublicationInput!]!) {
          publishablePublish(id: $id, input: $input) {
            userErrors { field message }
          }
        }`,
        {
          id: savedProduct.id,
          input: [{ publicationId: onlineStorePubId }],
        },
        { mutate: true }
      );
      assertNoUserErrors(pubRes.publishablePublish, `publishablePublish(${prod.handle})`);
    }
  }

  // 6. Upsert assay_result & batch metaobjects
  console.log('\n6/7 Upserting assay results and batch lab reports...');
  const batchIds = new Map();

  for (const batch of seed.batches) {
    const resultIds = [];
    for (let i = 0; i < batch.results.length; i++) {
      const r = batch.results[i];
      const assayHandle = `${batch.handle}-assay-${i + 1}`;
      const assayId = upsertMetaobject('assay_result', assayHandle, [
        { key: 'analyte', value: r.analyte },
        { key: 'specification', value: r.specification },
        { key: 'result', value: r.result },
        { key: 'passed', value: r.passed ? 'true' : 'false' },
      ]);
      resultIds.push(assayId);
    }

    const fields = [
      { key: 'lot_code', value: batch.lot_code },
      { key: 'product', value: productIds.get(batch.product_handle) },
      { key: 'manufactured_on', value: batch.manufactured_on },
      { key: 'tested_on', value: batch.tested_on },
      { key: 'lab_name', value: batch.lab_name },
      { key: 'results', value: JSON.stringify(resultIds) },
    ];
    const pdfId = pdfIds.get(batch.handle);
    if (pdfId) {
      fields.push({ key: 'report_pdf', value: pdfId });
    }

    const batchId = upsertMetaobject('batch', batch.handle, fields, { publish: true });
    batchIds.set(batch.handle, batchId);
    console.log(`  [batch] ${batch.lot_code} -> ${batchId} (${resultIds.length} assays)`);
  }

  // 7. Link current_batch metafield on all 11 variants
  console.log('\n7/7 Linking current_batch metafield on variants...');
  const metafieldsInput = variantMetaUpdates.map((u) => ({
    ownerId: u.variantId,
    namespace: 'lotline',
    key: 'current_batch',
    type: 'metaobject_reference',
    value: batchIds.get(u.batchHandle),
  }));

  const mfRes = gql(
    `mutation metafieldsSet($metafields: [MetafieldsSetInput!]!) {
      metafieldsSet(metafields: $metafields) {
        metafields { id key value }
        userErrors { field message code }
      }
    }`,
    { metafields: metafieldsInput },
    { mutate: true }
  );
  assertNoUserErrors(mfRes.metafieldsSet, 'metafieldsSet(current_batch)');
  console.log(`  [variants] Linked current_batch on ${mfRes.metafieldsSet.metafields.length} variants.`);

  console.log('\nDone! Lotline catalog seeded successfully.');
}

main().catch((err) => {
  console.error('\nSeed failed:', err.message);
  process.exit(1);
});
