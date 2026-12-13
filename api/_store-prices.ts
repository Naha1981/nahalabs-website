/**
 * What a product costs, on the server.
 *
 * The store page reads public/store/products.json, and a visitor's browser can
 * send anything it likes. This file is the only price the order endpoint trusts:
 * the amount in the request body is ignored, and a slug that is not here is
 * refused.
 *
 * A product is orderable only while it is live in public/store/products.json.
 * When a product goes live, add it here in the same change;
 * tests/store-order-price.test.ts fails if a live product is missing or its
 * price differs from the catalogue.
 */

export type StorePrice = { slug: string; name: string; amount: number };

const ORDERABLE: StorePrice[] = [
  { slug: "tender-readiness-pack", name: "Tender Readiness Pack", amount: 349 },
  { slug: "service-business-profit-kit", name: "Service Business Profit Kit", amount: 299 },
  { slug: "bond-payoff-calculator", name: "Bond Payoff Calculator", amount: 99 },
  { slug: "spacepilot", name: "SpacePilot for Windows", amount: 79 },
];

const BY_SLUG = new Map(ORDERABLE.map((p) => [p.slug, p]));

/** The server's price for a product, or null when it is not on sale. */
export function storePrice(slug: string): StorePrice | null {
  return BY_SLUG.get(String(slug || "").trim()) || null;
}

/** Every orderable product. Used by the tests that keep this list in step. */
export function orderableProducts(): StorePrice[] {
  return ORDERABLE.slice();
}

/**
 * Products that are live in the catalogue but whose buy button is paused.
 *
 * A paused product stays in the price list so the catalogue and the server
 * agree on what it costs, but the order endpoint refuses it: nobody pays for
 * something we cannot deliver yet. Clear the slug here and in
 * public/store/products.json (buyPaused) to put it back on sale.
 */
const PAUSED = new Set<string>([
  "tender-readiness-pack",
  "service-business-profit-kit",
  "bond-payoff-calculator",
  "spacepilot",
]);

export function isPaused(slug: string): boolean {
  return PAUSED.has(String(slug || "").trim().toLowerCase());
}
