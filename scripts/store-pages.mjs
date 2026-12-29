/**
 * Build-time store product pages.
 *
 * The store page renders its product list in the browser, so the HTML a crawler
 * fetches only said "Loading the product list." Google indexed the store without
 * content, and there was one URL for four products.
 *
 * This runs after scripts/prerender.mjs and fixes both, from the same
 * public/store/products.json the page already renders, so the copy cannot drift:
 *   1. writes the product cards into dist/store/index.html as real HTML;
 *   2. writes one static page per live product at /store/<slug>/;
 *   3. adds those URLs to dist/sitemap.xml.
 *
 * Fail closed: a missing store page or product data throws, so a broken build
 * never ships a store with no products in it.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const SITE = 'https://www.nahalabs.co.za';
const dist = path.resolve('dist');

const esc = (v) =>
  String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const money = (n) => 'R' + Number(n).toLocaleString('en-ZA');
const unitShort = (unit) => (unit ? String(unit).replace(/^per /, '/ ') : '');

function statusChip(p) {
  if (p.status === 'live') return '<span class="chip live"><span class="pip"></span>Available now</span>';
  return '<span class="chip"><span class="pip"></span>In development</span>';
}

function priceBlock(p) {
  const price = p.price ?? {};
  return (
    '<div class="price-block price">' +
    '<span class="from">From</span>' +
    '<span class="amount">' + money(price.from) + '</span>' +
    '<span class="unit">' + esc(unitShort(price.unit)) + '</span>' +
    '</div>' +
    '<p class="range">' + esc(price.rangeText ?? '') + '</p>'
  );
}

function buyBlock(p) {
  if (p.status !== 'live' || !p.buyUrl) return '';
  if (p.buyPaused) return '<span class="buy buy-paused" aria-disabled="true">Coming back shortly</span>';
  return '<a class="buy" href="' + esc(p.buyUrl) + '" rel="noopener">Buy for ' + money(p.price.from) + '</a>';
}

/** Same card markup the store page renders in the browser. */
function card(p, index, hrefBase) {
  const bullets = (p.bullets ?? []).map((b) => '<li>' + esc(b) + '</li>').join('');
  return (
    '<article class="card" id="' + esc(p.slug) + '">' +
    '<div class="card-top"><span class="num">' + String(index).padStart(2, '0') + '</span>' + statusChip(p) + '</div>' +
    '<h3><a href="' + esc(hrefBase + p.slug) + '">' + esc(p.name) + '</a></h3>' +
    '<p class="tagline">' + esc(p.tagline ?? '') + '</p>' +
    (bullets ? '<ul class="feats">' + bullets + '</ul>' : '') +
    priceBlock(p) +
    (p.caveat ? '<p class="caveat">' + esc(p.caveat) + '</p>' : '') +
    buyBlock(p) +
    '</article>'
  );
}

function productMain(p) {
  const bullets = (p.bullets ?? []).map((b) => '<li>' + esc(b) + '</li>').join('');
  return (
    '<div class="hero">' +
    '<p class="eyebrow"><a href="/store/">NahaLabs store</a></p>' +
    '<h1>' + esc(p.name) + '</h1>' +
    '<p class="lede">' + esc(p.tagline ?? '') + '</p>' +
    '</div>' +
    '<div class="grid"><article class="card">' +
    '<div class="card-top"><span class="num">01</span>' + statusChip(p) + '</div>' +
    '<h3>' + esc(p.name) + ', ' + money(p.price.from) + '</h3>' +
    '<p class="tagline">' + esc(p.tagline ?? '') + '</p>' +
    (bullets ? '<ul class="feats">' + bullets + '</ul>' : '') +
    priceBlock(p) +
    (p.caveat ? '<p class="caveat">' + esc(p.caveat) + '</p>' : '') +
    buyBlock(p) +
    '<p class="range"><a href="/store/">See everything in the store</a></p>' +
    '</article></div>'
  );
}

function lastmodFor(source) {
  try {
    const date = execFileSync('git', ['log', '-1', '--format=%cs', '--', source], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '';
  } catch {
    return '';
  }
}

async function main() {
  const storeHtmlPath = path.join(dist, 'store', 'index.html');
  const productsPath = 'public/store/products.json';
  if (!existsSync(storeHtmlPath)) throw new Error('dist/store/index.html not found - run prerender first');
  if (!existsSync(productsPath)) throw new Error(`${productsPath} not found`);

  const data = JSON.parse(await readFile(productsPath, 'utf8'));
  const shell = await readFile(storeHtmlPath, 'utf8');
  const groups = Array.isArray(data.groups) ? data.groups : [];
  const live = groups.flatMap((g) => (g.products ?? []).filter((p) => p.status === 'live'));
  if (!live.length) throw new Error('no live products in products.json - refusing to ship an empty store');

  // 1. The product list, as HTML, on the store page itself.
  let n = 0;
  const sections = groups
    .map((g) => {
      const cards = (g.products ?? []).map((p) => card(p, ++n, '/store/')).join('');
      return (
        '<section class="group" aria-labelledby="g-' + esc(g.id) + '">' +
        '<div class="group-head"><h2 id="g-' + esc(g.id) + '">' + esc(g.title) + '</h2><p>' + esc(g.intro ?? '') + '</p></div>' +
        '<div class="grid">' + cards + '</div></section>'
      );
    })
    .join('');
  const skeleton = '<p class="skeleton">Loading the product list.</p>';
  if (shell.includes(skeleton)) {
    await writeFile(storeHtmlPath, shell.replace(skeleton, sections));
    console.log(`[store-pages] store index: ${n} products written into the HTML`);
  } else if (!shell.includes('class="card"')) {
    throw new Error('store product placeholder not found - the page markup changed');
  }

  // 2. One static page per live product.
  const urls = [];
  for (const p of live) {
    const title = `${p.name}, ${money(p.price.from)} | NahaLabs`;
    const description = String(p.tagline ?? '').slice(0, 155);
    let page = shell.replace(/<main id="app"[\s\S]*?<\/main>/, `<main id="app" class="wrap">${productMain(p)}</main>`);
    page = page.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
    page = page.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`);
    page = page.replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${SITE}/store/${p.slug}/">`);
    page = page.replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(title)}">`);
    page = page.replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${SITE}/store/${p.slug}/">`);
    page = page.replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(description)}">`);
    // A product page is static: drop the store's list script so it cannot redraw over it.
    page = page.replace(/<script>[\s\S]*?<\/script>\s*<\/body>/, '</body>');
    const dir = path.join(dist, 'store', p.slug);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'index.html'), page);
    urls.push(`/store/${p.slug}/`);
  }
  console.log(`[store-pages] product pages: ${urls.length}`);

  // 3. Sitemap.
  const sitemapPath = path.join(dist, 'sitemap.xml');
  if (existsSync(sitemapPath)) {
    const sitemap = await readFile(sitemapPath, 'utf8');
    const lastmod = lastmodFor(productsPath);
    const entries = urls
      .filter((u) => !sitemap.includes(`${SITE}${u}<`))
      .map((u) => `  <url><loc>${SITE}${u}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`)
      .join('\n');
    if (entries) await writeFile(sitemapPath, sitemap.replace('</urlset>', `${entries}\n</urlset>`));
    console.log(`[store-pages] sitemap: ${urls.length} product URLs`);
  }
}

main().catch((err) => {
  console.error('[store-pages] failed:', err?.message ?? err);
  process.exit(1);
});
