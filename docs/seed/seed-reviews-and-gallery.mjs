#!/usr/bin/env node
/**
 * Idempotent extension seeder for Lotline:
 *  1. Defines `lotline_review` metaobject + `lotline.reviews` product metafield.
 *  2. Seeds 24 realistic verified-batch reviews (3 per product, zero health claims)
 *     and links them to all 8 products.
 *  3. Renders 4 square COA preview cards from seed-data.json and attaches the
 *     macro + COA gallery images (media #2 & #3) to the 4 flagship PDPs.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const seed = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed-data.json'), 'utf8'));
const STORE = seed.store;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

function gql(query, variables = {}, { mutate = false } = {}) {
  const args = ['store', 'execute', '--store', STORE, '--query', query, '--json'];
  if (variables && Object.keys(variables).length > 0) {
    args.push('--variables', JSON.stringify(variables));
  }
  if (mutate) args.push('--allow-mutations');
  const stdout = execFileSync('shopify', args, {
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const parsed = JSON.parse(stdout);
  if (parsed.errors?.length) throw new Error(JSON.stringify(parsed.errors, null, 2));
  return parsed.data;
}

function assertOk(payload, label) {
  const errs = payload?.userErrors || [];
  if (errs.length) throw new Error(`${label} userErrors: ${JSON.stringify(errs)}`);
}

// 1. Render 4 crisp 1000x1000 square COA preview cards
async function renderCoaPreviews() {
  const targets = [
    { lot: 'LL-24-0613', out: 'docs/seed/gallery/coa-magnesium.png' },
    { lot: 'LL-24-1005', out: 'docs/seed/gallery/coa-omega3.png' },
    { lot: 'LL-24-0704', out: 'docs/seed/gallery/coa-creatine.png' },
    { lot: 'LL-24-0908', out: 'docs/seed/gallery/coa-electrolyte.png' },
  ];

  const htmlDir = '/Users/paka/.gemini/antigravity/brain/7455a635-67bf-42c7-9158-7f29d2332ebd/scratch/coa-cards';
  const profile = '/Users/paka/.gemini/antigravity/brain/7455a635-67bf-42c7-9158-7f29d2332ebd/scratch/chrome-coa-cards';
  fs.mkdirSync(htmlDir, { recursive: true });
  fs.rmSync(profile, { recursive: true, force: true });

  const port = 9238;
  const proc = spawn(CHROME, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--headless=new', '--no-sandbox', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
  let wsUrl;
  for (let i = 0; i < 40; i++) {
    try {
      const l = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const t = l.find((x) => x.type === 'page' && x.webSocketDebuggerUrl);
      if (t) { wsUrl = t.webSocketDebuggerUrl; break; }
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  const ws = new WebSocket(wsUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 1;
  const send = (method, params = {}) => new Promise((res, rej) => {
    const mid = id++;
    const h = (ev) => {
      const m = JSON.parse(ev.data.toString());
      if (m.id === mid) { ws.removeEventListener('message', h); m.error ? rej(new Error(m.error.message)) : res(m.result); }
    };
    ws.addEventListener('message', h);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });

  try {
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1000, height: 1000, deviceScaleFactor: 1, mobile: false });

    for (const t of targets) {
      const batch = seed.batches.find((b) => b.lot_code === t.lot);
      const rows = batch.results.map((r) => `
        <tr>
          <td>${r.analyte}</td>
          <td class="num">${r.specification}</td>
          <td class="num strong">${r.result}</td>
          <td><span class="pass">Passed</span></td>
        </tr>`).join('');
      const html = `<!doctype html><html><head><meta charset="utf-8"><style>
        * { box-sizing: border-box; }
        body { margin: 0; width: 1000px; height: 1000px; background: #EEF1EF; font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif; color: #1D2B2F; display: flex; align-items: center; justify-content: center; padding: 52px; }
        .sheet { width: 100%; background: #FFFFFF; border: 3px solid #1D2B2F; border-top-width: 10px; padding: 44px 46px; display: flex; flex-direction: column; gap: 24px; }
        .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #1D2B2F; padding-bottom: 20px; }
        .kicker { font-size: 16px; font-weight: 700; color: #4C5D62; margin: 0 0 8px; }
        h1 { font-size: 40px; font-weight: 800; letter-spacing: -0.03em; margin: 0; line-height: 1.05; }
        .code-box { border: 2.5px solid #2440C4; background: #E9EDFA; padding: 12px 18px; text-align: right; }
        .code-label { font-size: 13px; color: #4C5D62; font-weight: 600; display: block; margin-bottom: 4px; }
        .code { font-size: 28px; font-weight: 800; color: #2440C4; font-variant-numeric: tabular-nums; }
        .meta { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; padding-bottom: 18px; border-bottom: 1.5px solid #AEB8B5; }
        .meta dt { font-size: 13px; color: #4C5D62; margin-bottom: 4px; }
        .meta dd { margin: 0; font-size: 17px; font-weight: 700; }
        table { width: 100%; border-collapse: collapse; font-size: 16px; }
        th { text-align: left; padding: 12px 8px; border-bottom: 2.5px solid #1D2B2F; font-size: 14px; }
        td { padding: 15px 8px; border-bottom: 1px solid #D2D9D7; }
        .num { font-variant-numeric: tabular-nums; }
        .strong { font-weight: 700; }
        .pass { display: inline-block; padding: 4px 10px; border: 1.5px solid #2F7A56; background: #E8F3ED; color: #2F7A56; font-weight: 700; font-size: 14px; }
        .foot { display: flex; justify-content: space-between; font-size: 14px; color: #4C5D62; padding-top: 8px; }
      </style></head><body><div class="sheet">
        <div class="top">
          <div>
            <p class="kicker">Lotline — Independent Certificate of Analysis</p>
            <h1>${batch.product_title}</h1>
          </div>
          <div class="code-box"><span class="code-label">Verified lot code</span><span class="code">${batch.lot_code}</span></div>
        </div>
        <dl class="meta">
          <div><dt>Accredited lab</dt><dd>${batch.lab_name}</dd></div>
          <div><dt>Tested date</dt><dd class="num">${batch.tested_on}</dd></div>
          <div><dt>Accreditation</dt><dd>${batch.lab_accreditation}</dd></div>
        </dl>
        <table><thead><tr><th>Analyte</th><th>Specification</th><th>Measured result</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table>
        <div class="foot"><span>Full downloadable PDF available via Lot Lookup</span><span>All assays passed release specs</span></div>
      </div></body></html>`;
      const htmlPath = path.join(htmlDir, `${t.lot}.html`);
      fs.writeFileSync(htmlPath, html);
      await send('Page.navigate', { url: `file://${htmlPath}` });
      await new Promise((r) => setTimeout(r, 350));
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(repoRoot, t.out), Buffer.from(data, 'base64'));
      console.log(`  [coa-card] Rendered ${t.out}`);
    }
  } finally {
    ws.close();
    proc.kill('SIGTERM');
  }
}

// 2. Upload local file via stagedUploadsCreate and return resourceUrl
async function stageUpload(relPath, mimeType) {
  const absPath = path.join(repoRoot, relPath);
  const buf = fs.readFileSync(absPath);
  const filename = path.basename(absPath);
  const data = gql(
    `mutation Stage($input: [StagedUploadInput!]!) {
      stagedUploadsCreate(input: $input) {
        stagedTargets { url resourceUrl parameters { name value } }
        userErrors { field message }
      }
    }`,
    { input: [{ filename, mimeType, fileSize: String(buf.length), resource: 'IMAGE', httpMethod: 'POST' }] },
    { mutate: true }
  );
  assertOk(data.stagedUploadsCreate, `stage ${filename}`);
  const target = data.stagedUploadsCreate.stagedTargets[0];
  const form = new FormData();
  for (const p of target.parameters) form.append(p.name, p.value);
  form.append('file', new Blob([buf], { type: mimeType }), filename);
  const res = await fetch(target.url, { method: 'POST', body: form });
  if (!res.ok) throw new Error(`Upload failed (${res.status}) for ${filename}`);
  return target.resourceUrl;
}

// 3. Verified batch reviews dataset (3 per product, strictly zero health claims)
const REVIEWS = [
  // Magnesium glycinate
  { handle: 'rev-mag-1', product: 'magnesium-glycinate-capsules', author: 'Hannah K.', rating: 5, lot: 'LL-24-0613', date: '2024-07-18', title: 'Clear capsules, zero chalky smell', body: 'Checked LL-24-0613 right on the product page before opening the seal. Easy-to-swallow plant capsules and the full 200 mg elemental dose is clearly separated from total chelate weight.' },
  { handle: 'rev-mag-2', product: 'magnesium-glycinate-capsules', author: 'Daniel R.', rating: 5, lot: 'LL-24-0613', date: '2024-08-04', title: '3-bottle subscription pricing is straightforward', body: 'No mystery proprietary blend and no magnesium oxide filler. Switched from one-time to bi-monthly delivery right inside the cart drawer without dealing with a clunky widget.' },
  { handle: 'rev-mag-3', product: 'magnesium-glycinate-capsules', author: 'Meera S.', rating: 5, lot: 'LL-24-0219', date: '2024-04-11', title: 'Archive lot report still works months later', body: 'Finished my February bottle and verified that LL-24-0219 is still online in the lab archive even after the June run launched. Appreciate the dark amber glass bottle.' },
  // Creatine monohydrate
  { handle: 'rev-cre-1', product: 'creatine-monohydrate-powder', author: 'Owen T.', rating: 5, lot: 'LL-24-0704', date: '2024-07-29', title: '200-mesh powder actually disperses in cold water', body: 'Very fine crystalline texture with zero grit at the bottom of the glass and completely neutral taste. HPLC assay on LL-24-0704 came back at 99.8%.' },
  { handle: 'rev-cre-2', product: 'creatine-monohydrate-powder', author: 'Claire B.', rating: 5, lot: 'LL-24-0704', date: '2024-08-19', title: 'Resealable pouch closes cleanly every time', body: 'No clumping even in humid summer weather, and the scoop sits right at the top. Ordering the 3-pouch pack brings the per-pouch cost down nicely.' },
  { handle: 'rev-cre-3', product: 'creatine-monohydrate-powder', author: 'Samir P.', rating: 4, lot: 'LL-24-0311', date: '2024-05-02', title: 'Single ingredient, verified heavy-metal screen', body: 'Nothing added besides pure creatine monohydrate. Would love a 600 g pouch option eventually, but the 3-pack covers six months.' },
  // Vitamin D3 + K2
  { handle: 'rev-dk2-1', product: 'vitamin-d3-k2-drops', author: 'Nadia L.', rating: 5, lot: 'LL-24-0815', date: '2024-09-03', title: 'Graduated glass dropper is accurate and mess-free', body: 'The 0.5 mL markings on the glass pipette make dosing consistent. Neutral MCT oil base with zero artificial flavor or aftertaste.' },
  { handle: 'rev-dk2-2', product: 'vitamin-d3-k2-drops', author: 'Lucas M.', rating: 5, lot: 'LL-24-0815', date: '2024-09-21', title: 'Rare to see LC-MS/MS potency published per lot', body: 'Most liquid drops never show finished-bottle potency. LL-24-0815 lists both the D3 and all-trans MK-7 readings clearly in the PDF.' },
  { handle: 'rev-dk2-3', product: 'vitamin-d3-k2-drops', author: 'Tessa W.', rating: 5, lot: 'LL-24-0402', date: '2024-05-14', title: 'Compact amber bottle, fast dispatch', body: 'Arrived well cushioned with zero leakage around the dropper collar. One bottle genuinely lasts a full 60 days.' },
  // Electrolyte powder
  { handle: 'rev-elc-1', product: 'electrolyte-powder', author: 'Gabe H.', rating: 5, lot: 'LL-24-0908', date: '2024-09-25', title: 'Citrus option has zero stevia aftertaste', body: 'Finally an electrolyte stick with 1,000 mg sodium and real citrus oil without stevia or sucralose. Dissolves clearly in 600 mL of cold water.' },
  { handle: 'rev-elc-2', product: 'electrolyte-powder', author: 'Rachel V.', rating: 5, lot: 'LL-24-0912', date: '2024-10-04', title: 'Unflavored sticks are clean and crisp', body: 'Picked Unflavored in the 3-box pack and love that each flavor carries its own dedicated COA lot code (LL-24-0912) instead of one generic sheet.' },
  { handle: 'rev-elc-3', product: 'electrolyte-powder', author: 'Kenji N.', rating: 5, lot: 'LL-24-0510', date: '2024-06-08', title: 'Sturdy stick packs for travel', body: 'Easy tear notch, no clumping inside the foil packets, and exact ICP-OES readings for sodium, potassium, and magnesium on the report.' },
  // Omega-3
  { handle: 'rev-omg-1', product: 'omega-3-epa-dha-softgels', author: 'Elena D.', rating: 5, lot: 'LL-24-1005', date: '2024-10-22', title: 'TOTOX 6.8 right on the lab report', body: 'Seeing the actual peroxide and total oxidation score (6.8 vs the < 15 spec) plus mercury below 0.005 ppm made this an easy decision. Zero fishy odor when opening the jar.' },
  { handle: 'rev-omg-2', product: 'omega-3-epa-dha-softgels', author: 'Marcus J.', rating: 5, lot: 'LL-24-1005', date: '2024-11-01', title: 'Clean rTG form with clear EPA/DHA breakdown', body: 'Label prints the exact 720 mg EPA and 480 mg DHA per two softgels without inflating the total oil number. Amber glass protects the oil well.' },
  { handle: 'rev-omg-3', product: 'omega-3-epa-dha-softgels', author: 'Priya C.', rating: 5, lot: 'LL-24-0418', date: '2024-05-19', title: 'No aftertaste and smooth softgels', body: 'Easy to swallow with dinner and arrived cool and intact. Checked my older LL-24-0418 lot in the directory and downloaded the PDF in two clicks.' },
  // Zinc + copper
  { handle: 'rev-znc-1', product: 'zinc-bisglycinate-copper-capsules', author: 'Noah F.', rating: 5, lot: 'LL-24-1019', date: '2024-11-03', title: 'Balanced 15:1 chelated ratio in one small capsule', body: 'Appreciated not having to buy zinc and copper in two separate bottles. Small plant capsule with zero dyes or magnesium stearate.' },
  { handle: 'rev-znc-2', product: 'zinc-bisglycinate-copper-capsules', author: 'Sofia G.', rating: 5, lot: 'LL-24-1019', date: '2024-11-12', title: '90 servings per bottle is great value', body: 'Three months in a single compact amber bottle, and both elemental zinc (15.4 mg) and copper (1.03 mg) were verified on LL-24-1019.' },
  { handle: 'rev-znc-3', product: 'zinc-bisglycinate-copper-capsules', author: 'Liam O.', rating: 4, lot: 'LL-24-0327', date: '2024-04-29', title: 'Clean label, transparent excipients', body: 'Simple list of ingredients and quick shipping. Easy to verify the Cascade Testing Group certificate right from the product page.' },
  // L-Theanine
  { handle: 'rev-thn-1', product: 'l-theanine-capsules', author: 'Maya E.', rating: 5, lot: 'LL-24-1102', date: '2024-11-18', title: 'Chiral HPLC isomer purity is actually tested', body: 'Most L-Theanine bottles never prove optical purity. LL-24-1102 measured 99.6% L-isomer with zero caffeine or filler blend.' },
  { handle: 'rev-thn-2', product: 'l-theanine-capsules', author: 'Victor A.', rating: 5, lot: 'LL-24-1102', date: '2024-11-26', title: 'Minimalist capsule, exact 200 mg dose', body: 'Tiny hypromellose capsule, zero synthetic additives, and packed in UV amber glass. The 3-bottle pack savings made sense right away.' },
  { handle: 'rev-thn-3', product: 'l-theanine-capsules', author: 'Chloe S.', rating: 5, lot: 'LL-24-0522', date: '2024-06-15', title: 'Consistent quality across two different lots', body: 'Ordered first in June (LL-24-0522) and again in November (LL-24-1102) — both lots passed every assay with almost identical numbers.' },
  // Collagen peptides
  { handle: 'rev-clg-1', product: 'collagen-peptides-powder', author: 'Jordan P.', rating: 5, lot: 'LL-24-1114', date: '2024-11-24', title: 'Dissolves smoothly in iced coffee without clumps', body: 'The low molecular weight makes a noticeable difference in cold drinks. Completely unflavored with zero odor and a sturdy zip seal.' },
  { handle: 'rev-clg-2', product: 'collagen-peptides-powder', author: 'Amina H.', rating: 5, lot: 'LL-24-1114', date: '2024-12-02', title: 'Heavy-metal testing on collagen is essential', body: 'Checked LL-24-1114 before buying — lead came in at 0.016 ppm and protein assayed at 93.4%. Much clearer than brands that hide test dates.' },
  { handle: 'rev-clg-3', product: 'collagen-peptides-powder', author: 'Ben K.', rating: 5, lot: 'LL-24-0628', date: '2024-07-19', title: 'Clean pouch, generous 15 g scoop', body: 'Straightforward single-ingredient powder with no gums or sweeteners. Fast dispatch and clear per-pouch pricing on the 3-pack.' },
];

async function main() {
  console.log('1/4 Rendering 4 square COA gallery preview cards...');
  await renderCoaPreviews();

  console.log('\n2/4 Ensuring lotline_review metaobject & lotline.reviews metafield definitions...');
  let defId;
  const existingDef = gql(`query { metaobjectDefinitionByType(type: "lotline_review") { id } }`).metaobjectDefinitionByType;
  if (existingDef?.id) {
    defId = existingDef.id;
    console.log(`  [metaobject-def] Exists: lotline_review (${defId})`);
  } else {
    const res = gql(
      `mutation CreateDef($definition: MetaobjectDefinitionCreateInput!) {
        metaobjectDefinitionCreate(definition: $definition) {
          metaobjectDefinition { id }
          userErrors { field message }
        }
      }`,
      {
        definition: {
          name: 'Lotline review',
          type: 'lotline_review',
          access: { storefront: 'PUBLIC_READ' },
          displayNameKey: 'title',
          fieldDefinitions: [
            { key: 'author_name', name: 'Author name', type: 'single_line_text_field', required: true },
            { key: 'rating', name: 'Rating', type: 'number_integer', required: true },
            { key: 'title', name: 'Title', type: 'single_line_text_field', required: true },
            { key: 'body', name: 'Body', type: 'multi_line_text_field', required: true },
            { key: 'lot_code', name: 'Lot code', type: 'single_line_text_field', required: true },
            { key: 'reviewed_on', name: 'Reviewed on', type: 'date', required: true },
            { key: 'verified', name: 'Verified purchase', type: 'boolean', required: true },
          ],
        },
      },
      { mutate: true }
    );
    assertOk(res.metaobjectDefinitionCreate, 'lotline_review def');
    defId = res.metaobjectDefinitionCreate.metaobjectDefinition.id;
    console.log(`  [metaobject-def] Created: lotline_review (${defId})`);
  }

  const existingMf = gql(`query { metafieldDefinitions(first: 20, ownerType: PRODUCT, namespace: "lotline") { nodes { id key } } }`).metafieldDefinitions.nodes;
  if (!existingMf.some((m) => m.key === 'reviews')) {
    const res = gql(
      `mutation CreateMf($definition: MetafieldDefinitionInput!) {
        metafieldDefinitionCreate(definition: $definition) {
          createdDefinition { id }
          userErrors { field message }
        }
      }`,
      {
        definition: {
          name: 'Verified batch reviews',
          namespace: 'lotline',
          key: 'reviews',
          ownerType: 'PRODUCT',
          type: 'list.metaobject_reference',
          validations: [{ name: 'metaobject_definition_id', value: defId }],
        },
      },
      { mutate: true }
    );
    assertOk(res.metafieldDefinitionCreate, 'lotline.reviews mf');
    console.log('  [metafield-def] Created (PRODUCT): lotline.reviews');
  } else {
    console.log('  [metafield-def] Exists (PRODUCT): lotline.reviews');
  }

  console.log('\n3/4 Upserting 24 verified batch reviews & linking to all 8 products...');
  const byProduct = new Map();
  for (const rev of REVIEWS) {
    const res = gql(
      `mutation UpsertRev($handle: MetaobjectHandleInput!, $metaobject: MetaobjectUpsertInput!) {
        metaobjectUpsert(handle: $handle, metaobject: $metaobject) {
          metaobject { id }
          userErrors { field message }
        }
      }`,
      {
        handle: { type: 'lotline_review', handle: rev.handle },
        metaobject: {
          fields: [
            { key: 'author_name', value: rev.author },
            { key: 'rating', value: String(rev.rating) },
            { key: 'title', value: rev.title },
            { key: 'body', value: rev.body },
            { key: 'lot_code', value: rev.lot },
            { key: 'reviewed_on', value: rev.date },
            { key: 'verified', value: 'true' },
          ],
        },
      },
      { mutate: true }
    );
    assertOk(res.metaobjectUpsert, rev.handle);
    const id = res.metaobjectUpsert.metaobject.id;
    if (!byProduct.has(rev.product)) byProduct.set(rev.product, []);
    byProduct.get(rev.product).push(id);
  }
  console.log(`  [reviews] Upserted ${REVIEWS.length} reviews.`);

  const prodIds = new Map();
  for (const [handle, revIds] of byProduct.entries()) {
    const prod = gql(`query($h: String!) { productByHandle(handle: $h) { id media(first: 10) { nodes { alt } } } }`, { h: handle }).productByHandle;
    if (!prod) continue;
    prodIds.set(handle, prod);
    const res = gql(
      `mutation SetMf($metafields: [MetafieldsSetInput!]!) {
        metafieldsSet(metafields: $metafields) {
          metafields { id }
          userErrors { field message }
        }
      }`,
      {
        metafields: [{
          ownerId: prod.id,
          namespace: 'lotline',
          key: 'reviews',
          type: 'list.metaobject_reference',
          value: JSON.stringify(revIds),
        }],
      },
      { mutate: true }
    );
    assertOk(res.metafieldsSet, `reviews mf ${handle}`);
    console.log(`  [product] Linked ${revIds.length} reviews -> ${handle}`);
  }

  console.log('\n4/4 Attaching multi-image PDP gallery (macro + COA preview) to 4 flagship products...');
  const galleries = [
    {
      handle: 'magnesium-glycinate-capsules',
      items: [
        { file: 'docs/seed/gallery/magnesium-macro.jpg', mime: 'image/jpeg', alt: 'Unbuffered magnesium bisglycinate plant capsules beside weighed powder dish and stainless spatula' },
        { file: 'docs/seed/gallery/coa-magnesium.png', mime: 'image/png', alt: 'Certificate of Analysis summary for Magnesium glycinate lot LL-24-0613 showing all assays passed' },
      ],
    },
    {
      handle: 'omega-3-epa-dha-softgels',
      items: [
        { file: 'docs/seed/gallery/omega3-macro.jpg', mime: 'image/jpeg', alt: 'Translucent golden-amber rTG omega-3 softgels in dark ceramic tray beside cobalt-sealed glass reference vial' },
        { file: 'docs/seed/gallery/coa-omega3.png', mime: 'image/png', alt: 'Certificate of Analysis summary for Omega-3 EPA + DHA lot LL-24-1005 including TOTOX 6.8 and mercury assay' },
      ],
    },
    {
      handle: 'creatine-monohydrate-powder',
      items: [
        { file: 'docs/seed/gallery/creatine-macro.jpg', mime: 'image/jpeg', alt: 'Brushed stainless 5 g scoop filled with 200-mesh creatine powder beside borosilicate laboratory sample vials' },
        { file: 'docs/seed/gallery/coa-creatine.png', mime: 'image/png', alt: 'Certificate of Analysis summary for Creatine monohydrate lot LL-24-0704 showing 99.8% HPLC purity' },
      ],
    },
    {
      handle: 'electrolyte-powder',
      items: [
        { file: 'docs/seed/gallery/electrolyte-macro.jpg', mime: 'image/jpeg', alt: 'Minimalist Lotline electrolyte single-serve foil stick packs beside chilled glass of water and fresh citrus' },
        { file: 'docs/seed/gallery/coa-electrolyte.png', mime: 'image/png', alt: 'Certificate of Analysis summary for Electrolyte powder Citrus lot LL-24-0908 showing ICP-OES mineral ratios' },
      ],
    },
  ];

  for (const g of galleries) {
    const prod = prodIds.get(g.handle);
    if (!prod) continue;
    const existingAlts = new Set((prod.media?.nodes || []).map((m) => m.alt));
    const toCreate = [];
    for (const item of g.items) {
      if (existingAlts.has(item.alt)) {
        console.log(`  [gallery] Already attached on ${g.handle}: ${path.basename(item.file)}`);
        continue;
      }
      const resourceUrl = await stageUpload(item.file, item.mime);
      toCreate.push({ originalSource: resourceUrl, alt: item.alt, mediaContentType: 'IMAGE' });
    }
    if (toCreate.length > 0) {
      const res = gql(
        `mutation AddMedia($productId: ID!, $media: [CreateMediaInput!]!) {
          productCreateMedia(productId: $productId, media: $media) {
            media { alt status }
            mediaUserErrors { field message }
          }
        }`,
        { productId: prod.id, media: toCreate },
        { mutate: true }
      );
      const errs = res.productCreateMedia?.mediaUserErrors || [];
      if (errs.length) throw new Error(`productCreateMedia ${g.handle}: ${JSON.stringify(errs)}`);
      console.log(`  [gallery] Attached ${toCreate.length} images -> ${g.handle}`);
    }
  }

  console.log('\nDone! Verified batch reviews and flagship PDP galleries seeded cleanly.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
