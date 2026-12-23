/**
 * Build-time prerender.
 *
 * The site is a client-rendered React app, so the raw HTML that most AI and search
 * crawlers fetch (they do not run JavaScript) is an empty <div id="root">.
 * This script runs after `vite build`, renders each real URL to static markup with the
 * same components, and writes it into dist/ with route-specific <head> tags and JSON-LD.
 * The browser bundle then takes over exactly as before.
 *
 * Fail closed: a broken prerender must fail CI instead of silently shipping an empty SPA.
 */
import { createServer } from 'vite';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const SITE = 'https://www.nahalabs.co.za';
const dist = path.resolve('dist');

const escAttr = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const jsonLdTag = (obj, id) =>
  `<script type="application/ld+json"${id ? ` id="${id}"` : ''}>${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

function withHead(template, { title, description, path: routePath, ogType = 'website', ogImage, jsonLd = [] }) {
  const url = SITE + (routePath === '/' ? '/' : routePath);
  let out = template;
  const swap = (re, replacement) => {
    if (!re.test(out)) console.warn(`[prerender] head tag not found for ${re}`);
    out = out.replace(re, replacement);
  };
  swap(/<title>[\s\S]*?<\/title>/, `<title>${escAttr(title)}</title>`);
  swap(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${escAttr(description)}" />`);
  swap(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${url}" />`);
  swap(/<meta property="og:type" content="[^"]*" \/>/, `<meta property="og:type" content="${ogType}" />`);
  swap(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${url}" />`);
  swap(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${escAttr(title)}" />`);
  swap(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${escAttr(description)}" />`);
  swap(/<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${escAttr(title)}" />`);
  swap(/<meta name="twitter:description" content="[^"]*" \/>/, `<meta name="twitter:description" content="${escAttr(description)}" />`);
  if (ogImage) {
    swap(/<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="${escAttr(ogImage)}" />`);
    swap(/<meta name="twitter:image" content="[^"]*" \/>/, `<meta name="twitter:image" content="${escAttr(ogImage)}" />`);
  }
  if (jsonLd.length) out = out.replace('</head>', `    ${jsonLd.join('\n    ')}\n  </head>`);
  return out;
}

async function main() {
  const templatePath = path.join(dist, 'index.html');
  if (!existsSync(templatePath)) throw new Error('dist/index.html not found - run vite build first');
  let template = await readFile(templatePath, 'utf8');

  // Preload the text fonts so first paint does not wait for CSS to be parsed and
  // the font request to be discovered. Same files the CSS already points at.
  try {
    const assetFiles = await readdir(path.join(dist, 'assets'));
    const fontPreloads = assetFiles
      .filter((f) => /^geist-latin-wght-normal-.*\.woff2$/.test(f) || /^ibm-plex-mono-latin-400-normal-.*\.woff2$/.test(f))
      .map((f) => `<link rel="preload" as="font" type="font/woff2" href="/assets/${f}" crossorigin />`)
      .join('\n    ');
    if (fontPreloads) template = template.replace('</head>', `    ${fontPreloads}\n  </head>`);
  } catch (error) {
    console.warn('[prerender] font preload skipped:', error.message);
  }
  if (!template.includes('<div id="root"></div>')) throw new Error('root placeholder not found in dist/index.html');

  const vite = await createServer({
    root: process.cwd(),
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'error',
  });

  try {
    const { render } = await vite.ssrLoadModule('/src/entry-server.tsx');
    const { LOCATIONS_DATA } = await vite.ssrLoadModule('/src/data/locations.ts');
    const article = await vite.ssrLoadModule('/src/components/InsightArticlePage.tsx');
    const entity = await vite.ssrLoadModule('/src/components/EntityProfilePage.tsx');
    const systems = await vite.ssrLoadModule('/src/components/PublicSystemsPage.tsx');
    const bankbook = await vite.ssrLoadModule('/src/components/BankbookPage.tsx');
    const smileBridge = await vite.ssrLoadModule('/src/components/SmileBridgePage.tsx');
    const revup = await vite.ssrLoadModule('/src/components/RevUpPage.tsx');
    const claimtrace = await vite.ssrLoadModule('/src/components/ClaimTracePage.tsx');
    const tradeWebsites = await vite.ssrLoadModule('/src/components/TradeWebsitesPage.tsx');
    const press = await vite.ssrLoadModule('/src/components/PressPage.tsx');

    const areaType = { johannesburg: 'City', soweto: 'City', gauteng: 'AdministrativeArea', lesotho: 'Country' };

    const routes = [
      ...[
        ['/cargo-iq', 'CargoIQ', 'Freight evidence and dispute intelligence.'],
        ['/railwatch', 'RailWatch', 'Rail operations monitoring on fictional data.'],
        ['/netpulse', 'NetPulse', 'ISP customer, IP and equipment record checks. Sample data. Fictional records.'],
      ].map(([path, name, description]) => ({ path, title: `${name} | NahaLabs`, description })),
      // Home keeps the head already authored in index.html.
      { path: '/', keepHead: true },
      {
        path: '/about',
        title: 'About NahaLabs | Intelligent Systems Engineering',
        description:
          'Company profile for NahaLabs (PTY) Ltd, an intelligent systems engineering company based in Johannesburg, South Africa, founded by Thabiso Naha.',
        jsonLd: [jsonLdTag(entity.getEntityProfileJsonLd(), 'nahalabs-entity-jsonld')],
      },
      {
        path: '/systems',
        title: 'Business Systems for South African Operators | NahaLabs',
        description:
          'Working systems that close the gap between an enquiry and a paid job - WhatsApp receptionists, revenue-leak audits, freight evidence desks and more.',
        jsonLd: [jsonLdTag(systems.getPublicSystemsJsonLd(), 'nahalabs-systems-jsonld')],
      },
      {
        path: '/press',
        title: 'Press & Research | NahaLabs',
        description:
          'Company background, public engineering evidence and research themes from NahaLabs, with source requests and founder contact details.',
        jsonLd: [jsonLdTag(press.getPressJsonLd(), 'nahalabs-press-jsonld')],
      },
      {
        path: '/insights',
        title: 'Insights | NahaLabs',
        description:
          'Evidence-led field notes on intelligent systems, revenue, operations, logistics and the places where fragmented information becomes expensive.',
      },
      {
        path: '/contact',
        title: 'Contact NahaLabs | Intelligent Systems Engineering',
        description:
          'Contact NahaLabs about an operational or commercial problem that may benefit from an intelligent system.',
      },
      {
        path: '/audit',
        title: 'Free Revenue Leak Audit for Your Business | NahaLabs',
        description:
          'Type in your website address and get a free instant report showing where your business loses paying customers online, scored and explained in plain language.',
      },
      {
        path: '/smile-bridge',
        title: 'Smile Bridge | Patient Conversion for Dental Practices | NahaLabs',
        description:
          "Smile Bridge is NahaLabs' patient conversion system for dental practices: a short practice video, one question at a time, and every visitor routed to booking, WhatsApp or a callback - with emergencies escalated first.",
        jsonLd: [jsonLdTag(smileBridge.getSmileBridgeJsonLd(), 'nahalabs-smilebridge-jsonld')],
      },
      {
        path: '/revup',
        title: 'RevUp | WhatsApp Receptionist for Small Businesses | NahaLabs',
        description:
          "Every missed WhatsApp message is a missed sale. RevUp answers your enquiries, books the calendar and asks for Google reviews, so your small business stops losing customers after hours.",
        jsonLd: [jsonLdTag(revup.getRevUpJsonLd(), 'nahalabs-revup-jsonld')],
      },
      {
        path: '/claimtrace',
        title: 'ClaimTrace | Claims Intelligence for Life and Funeral Insurers | NahaLabs',
        description:
          'Claims intelligence and evidence support for life and funeral insurers: policy, claim, beneficiary, bank-account and provider records in one review, with court-ready evidence for recovery.',
        jsonLd: [jsonLdTag(claimtrace.getClaimTraceJsonLd(), 'nahalabs-claimtrace-jsonld')],
      },
      {
        path: '/websites',
        title: 'One-Page Websites for Plumbers and Electricians | R250 a Month | NahaLabs',
        description:
          'NahaLabs builds a one-page website for your plumbing or electrical business first, free: your services, the areas you cover and a WhatsApp button. You pay R250 a month only once you are happy with it. No setup fee, no contract.',
        jsonLd: [jsonLdTag(tradeWebsites.getTradeWebsitesJsonLd(), 'nahalabs-websites-jsonld')],
      },
      {
        path: '/bankbook',
        title: 'BankBook | Invoice & Bank Review Desk | NahaLabs',
        description:
          'BankBook is a NahaLabs review desk for bookkeepers: check extracted invoice data against its source, reconcile it with a bank statement, and record a human decision for every match. Sample data. Fictional records.',
        jsonLd: [jsonLdTag(bankbook.getBankbookJsonLd(), 'nahalabs-bankbook-jsonld')],
      },
      {
        path: article.ARTICLE_PATH,
        title: `${article.TITLE} | NahaLabs`,
        description: article.DESCRIPTION,
        ogType: 'article',
        jsonLd: [jsonLdTag(article.getArticleJsonLd(), 'nahalabs-insight-jsonld')],
      },
      ...Object.values(LOCATIONS_DATA).map((loc) => ({
        path: `/locations/${loc.slug}`,
        title: loc.metaTitle,
        description: loc.metaDescription,
        jsonLd: [
          jsonLdTag({
            '@context': 'https://schema.org',
            '@type': 'Service',
            name: `Intelligent Systems Engineering in ${loc.city}`,
            serviceType: 'Intelligent systems engineering',
            description: loc.metaDescription,
            url: `${SITE}/locations/${loc.slug}`,
            provider: { '@id': `${SITE}/#organization` },
            areaServed: { '@type': areaType[loc.slug] ?? 'AdministrativeArea', name: loc.city },
          }),
        ],
      })),
    ];

    const manifest = JSON.parse(await readFile('public/content/manifest.json', 'utf8'));
    if (!Array.isArray(manifest) || new Set(manifest).size !== manifest.length) throw new Error('content manifest must be an array');
    for (const slug of manifest) {
      if (typeof slug !== 'string' || !/^[a-z0-9-]+$/.test(slug)) throw new Error('invalid article slug');
      const bundle = JSON.parse(await readFile(`public/content/generated/${slug}.json`, 'utf8'));
      if (bundle.slug !== slug || !bundle.title || !bundle.description || !Array.isArray(bundle.blocks) || !bundle.blocks.length) {
        throw new Error(`invalid article bundle: ${slug}`);
      }
      routes.push({
        path: `/insights/${slug}`, title: `${bundle.title} | NahaLabs`, description: bundle.description,
        ogType: 'article', bundle,
        jsonLd: [jsonLdTag({ '@context': 'https://schema.org', '@type': 'Article',
          headline: bundle.title, description: bundle.description, datePublished: bundle.datePublished,
          dateModified: bundle.dateModified || bundle.datePublished,
          articleSection: bundle.category,
          image: `${SITE}/assets/og/insights.png`,
          mainEntityOfPage: `${SITE}/insights/${slug}`,
          author: { '@type': 'Person', '@id': `${SITE}/about#founder`, name: 'Thabiso Naha',
            jobTitle: 'Co-Founder',
            url: 'https://za.linkedin.com/in/thabiso-naha-4985316b',
            worksFor: { '@id': `${SITE}/#organization` } },
          publisher: { '@type': 'Organization', '@id': `${SITE}/#organization`, name: 'NahaLabs',
            url: SITE, logo: { '@type': 'ImageObject', url: `${SITE}/nahalabs-logo.svg` } },
          inLanguage: 'en-ZA' }, 'nahalabs-generated-jsonld')],
      });
    }
    // Buyer-question pages (/answers/<slug>): direct, citable answers to the questions
    // buyers ask AI engines, each with Article + FAQPage structured data.
    const answersManifestPath = 'public/content/answers-manifest.json';
    if (existsSync(answersManifestPath)) {
      const answersManifest = JSON.parse(await readFile(answersManifestPath, 'utf8'));
      if (!Array.isArray(answersManifest) || new Set(answersManifest).size !== answersManifest.length) throw new Error('answers manifest must be an array');
      for (const slug of answersManifest) {
        if (typeof slug !== 'string' || !/^[a-z0-9-]+$/.test(slug)) throw new Error('invalid answer slug');
        const bundle = JSON.parse(await readFile(`public/content/answers/${slug}.json`, 'utf8'));
        if (bundle.slug !== slug || !bundle.title || !bundle.description || !Array.isArray(bundle.blocks) || !bundle.blocks.length) {
          throw new Error(`invalid answer bundle: ${slug}`);
        }
        const answerJsonLd = [jsonLdTag({ '@context': 'https://schema.org', '@type': 'Article',
          headline: bundle.title, description: bundle.description, datePublished: bundle.datePublished,
          dateModified: bundle.dateModified || bundle.datePublished,
          articleSection: bundle.category,
          image: `${SITE}/assets/og/insights.png`,
          mainEntityOfPage: `${SITE}/answers/${slug}`,
          author: { '@type': 'Person', '@id': `${SITE}/about#founder`, name: 'Thabiso Naha',
            jobTitle: 'Co-Founder',
            url: 'https://za.linkedin.com/in/thabiso-naha-4985316b',
            worksFor: { '@id': `${SITE}/#organization` } },
          publisher: { '@type': 'Organization', '@id': `${SITE}/#organization`, name: 'NahaLabs',
            url: SITE, logo: { '@type': 'ImageObject', url: `${SITE}/nahalabs-logo.svg` } },
          inLanguage: 'en-ZA' }, 'nahalabs-answer-jsonld')];
        if (Array.isArray(bundle.faq) && bundle.faq.length) {
          answerJsonLd.push(jsonLdTag({ '@context': 'https://schema.org', '@type': 'FAQPage',
            mainEntity: bundle.faq.map((item) => ({ '@type': 'Question', name: item.q,
              acceptedAnswer: { '@type': 'Answer', text: item.a } })) }, 'nahalabs-answer-faq-jsonld'));
        }
        routes.push({
          path: `/answers/${slug}`, title: `${bundle.title} | NahaLabs`, description: bundle.description,
          ogType: 'article', answersBundle: bundle, jsonLd: answerJsonLd,
        });
      }
    }
    // Per-page share cards (public/assets/og/, generated by scripts/generate-og-images.py).
    const ogFor = (route) => {
      if (route.bundle || route.answersBundle) return `${SITE}/assets/og/insights.png`;
      if (route.path.startsWith('/locations/')) return `${SITE}/assets/og/home.png`;
      const slug = route.path.replace(/^\//, '');
      return `${SITE}/assets/og/${slug || 'home'}.png`;
    };
    const insightSummaries = routes.filter(route => route.bundle).map(route => ({ slug: route.bundle.slug, title: route.bundle.title, description: route.bundle.description, heroImageUrl: route.bundle.heroImageUrl, mediaAltText: route.bundle.mediaAltText }));
    globalThis.__SSR_INSIGHTS__ = insightSummaries;
    let written = 0;
    for (const route of routes) {
      const dataBundle = route.bundle ?? route.answersBundle ?? null;
      const markup = await render(route.path, dataBundle);
      if (markup.length < 300 || !/<h[12]\b/.test(markup)) throw new Error(`empty prerender: ${route.path}`);
      let page = template.replace('<div id="root"></div>', `<div id="root">${markup}</div>`);
      if (!route.keepHead) page = withHead(page, { ...route, ogImage: ogFor(route) });
      if (route.path === '/insights') page = page.replace('</head>', `<script type="application/json" id="nahalabs-insights-data">${JSON.stringify(insightSummaries).replace(/</g, '\\u003c')}</script></head>`);
      if (dataBundle) page = page.replace('</head>', `<script type="application/json" id="nahalabs-article-data">${JSON.stringify(dataBundle).replace(/</g, '\\u003c')}</script></head>`);
      const file = route.path === '/' ? templatePath : path.join(dist, route.path, 'index.html');
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, page);
      written++;
      console.log(`[prerender] ${route.path.padEnd(64)} ${(markup.length / 1024).toFixed(1)} kB`);
    }

    console.log(`[prerender] wrote ${written} pages`);

    // Use source edit dates, not today's build date, for sitemap lastmod.
    const sourceFor = (route) => route.bundle ? `public/content/generated/${route.bundle.slug}.json`
      : route.answersBundle ? `public/content/answers/${route.answersBundle.slug}.json`
      : route.path === '/' ? 'src/components/LightHome.tsx'
      : route.path.startsWith('/locations/') ? 'src/data/locations.ts'
      : ({ '/about': 'src/components/EntityProfilePage.tsx', '/systems': 'src/components/PublicSystemsPage.tsx',
          '/press': 'src/components/PressPage.tsx',
          '/bankbook': 'src/components/BankbookPage.tsx',
          '/cargo-iq': 'src/components/AppFramePage.tsx', '/nutri-tummies': 'src/components/AppFramePage.tsx',
          '/railwatch': 'src/components/AppFramePage.tsx',
          '/audit': 'src/components/AuditPage.tsx', '/contact': 'src/components/ContactSection.tsx',
          '/claimtrace': 'src/components/ClaimTracePage.tsx',
          '/insights': 'src/components/InsightArticlePage.tsx' })[route.path] ?? (route.path.startsWith('/services/') ? 'services/revenue-leak-audit-johannesburg.html' : 'src/components/InsightArticlePage.tsx');
    const lastmodFor = (route) => {
      const source = sourceFor(route);
      const sourceDate = execFileSync('git', ['log', '-1', '--format=%cs', '--', source], { encoding: 'utf8' }).trim();
      const date = sourceDate || (route.bundle ?? route.answersBundle)?.datePublished || '';
      return /^\d{4}-\d{2}-\d{2}$/.test(date) ? `<lastmod>${date}</lastmod>` : '';
    };
    // Only pages with unique, indexable content belong in the sitemap. The app-shell
    // wrappers (railwatch, cargo-iq, netpulse, nutri-tummies) render a full-screen iframe
    // with no text of their own, and /services/revenue-leak-audit-johannesburg is a 301
    // to /audit (vercel.json), so neither belongs here.
    const NOT_INDEXABLE = new Set(['/railwatch', '/cargo-iq', '/netpulse', '/nutri-tummies', '/services/revenue-leak-audit-johannesburg']);
    const sitemapRoutes = routes.filter(route => !NOT_INDEXABLE.has(route.path));
    // Pages served as their own static file rather than as an SPA route, so they
    // never appear in `routes`. /store/ is a real page: prices, product copy and
    // the order links. The /s/<slug> short links are redirects (api/s.ts sends
    // them on to their destination with a canonical there), /nutri-tummies 307s
    // to its own host and /store 301s to /store/, so none of those belong here.
    const staticSitemapRoutes = [
      { path: '/store/', source: 'public/store/index.html' },
    ];
    const staticSitemapEntries = staticSitemapRoutes.map(({ path: p, source }) => {
      const date = execFileSync('git', ['log', '-1', '--format=%cs', '--', source], { encoding: 'utf8' }).trim();
      return `  <url><loc>${SITE}${p}</loc>${/^\d{4}-\d{2}-\d{2}$/.test(date) ? `<lastmod>${date}</lastmod>` : ''}</url>`;
    }).join('\n');
    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapRoutes.map(route => `  <url><loc>${SITE}${route.path}</loc>${lastmodFor(route)}</url>`).join('\n')}\n${staticSitemapEntries}\n</urlset>\n`;
    await writeFile(path.join(dist, 'sitemap.xml'), sitemap);

    // /store/ is served from public/store/index.html rather than as an SPA route.
    // Add an ItemList of the products that page lists, built from the same
    // products.json the page renders, so the structured data cannot drift from
    // the names and prices on the page.
    const storeHtmlPath = path.join(dist, 'store', 'index.html');
    if (existsSync(storeHtmlPath)) {
      const storeProducts = JSON.parse(await readFile('public/store/products.json', 'utf8'));
      const storeItems = [];
      for (const group of storeProducts.groups ?? []) {
        for (const product of group.products ?? []) {
          const item = { '@type': 'Product', name: product.name };
          if (product.tagline) item.description = product.tagline;
          if (product.status === 'live' && product.price && typeof product.price.from === 'number') {
            item.offers = {
              '@type': 'Offer',
              price: String(product.price.from),
              priceCurrency: 'ZAR',
              availability: 'https://schema.org/InStock',
              url: `${SITE}/store/#${product.slug}`,
            };
          }
          storeItems.push(item);
        }
      }
      const storeLd = {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'NahaLabs store',
        itemListElement: storeItems.map((item, index) => ({ '@type': 'ListItem', position: index + 1, item })),
      };
      const storeHtml = await readFile(storeHtmlPath, 'utf8');
      const ldTag = `  <script type="application/ld+json">${JSON.stringify(storeLd)}</script>\n`;
      let nextStore = storeHtml;
      if (!nextStore.includes('"@type":"ItemList"')) {
        nextStore = nextStore.replace('</head>', `${ldTag}</head>`);
        console.log(`[prerender] store: ItemList with ${storeItems.length} products`);
      }
      // The store page pulled Geist from Google Fonts with a render-blocking stylesheet.
      // Serve the same face from our own bundle instead: preloaded, no third-party hop,
      // and no fallback-font flash because the file is already on the wire.
      if (!nextStore.includes('data-nl-geist-selfhost')) {
        const storeFont = (await readdir(path.join(dist, 'assets'))).find((f) => /^geist-latin-wght-normal-.*\.woff2$/.test(f));
        if (storeFont) {
          const face = [
            `<link data-nl-geist-selfhost rel="preload" as="font" type="font/woff2" href="/assets/${storeFont}" crossorigin />`,
            `<style data-nl-geist-selfhost>@font-face{font-family:"Geist";font-style:normal;font-weight:100 900;font-display:swap;src:url(/assets/${storeFont}) format("woff2")}</style>`,
          ].join('\n');
          nextStore = nextStore
            .replace(/\s*<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">/, '')
            .replace(/\s*<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>/, '')
            .replace(/\s*<link href="https:\/\/fonts\.googleapis\.com\/css2[^"]*" rel="stylesheet">/, `\n${face}`);
        } else {
          console.warn('[prerender] store font not found - leaving the Google Fonts link in place');
        }
      }
      if (nextStore !== storeHtml) await writeFile(storeHtmlPath, nextStore);
    }

    // Guard against dead URLs in the files AI engines and search crawlers read first.
    const resolves = (urlPath) => {
      const clean = urlPath.replace(/\/+$/, '') || '/';
      if (clean === '/') return existsSync(path.join(dist, 'index.html'));
      return (
        existsSync(path.join(dist, clean, 'index.html')) ||
        existsSync(path.join(dist, `${clean}.html`)) ||
        existsSync(path.join(dist, clean))
      );
    };
    for (const file of ['sitemap.xml', 'llms.txt']) {
      const fp = path.join(dist, file);
      if (!existsSync(fp)) {
        throw new Error(`${file} missing from dist/`);
      }
      const text = await readFile(fp, 'utf8');
      const urls = [...text.matchAll(new RegExp(`${SITE.replace(/\./g, '\\.')}(/[^\\s<)\\]"]*)`, 'g'))].map((m) => m[1]);
      const dead = [...new Set(urls)].filter((u) => !resolves(u));
      if (dead.length) throw new Error(`${file} lists missing pages: ${dead.join(', ')}`);
      else console.log(`[prerender] ${file}: all ${new Set(urls).size} URLs resolve`);
    }
  } finally {
    await vite.close();
  }
}

main().catch((err) => {
  console.error('[prerender] failed:', err?.message ?? err);
  process.exit(1);
});
