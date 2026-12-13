/**
 * What a buyer is sent, for each product on sale.
 *
 * Every link here is the exact file that was checked against the product and,
 * for SpacePilot, against the GitHub release asset's sha256. Nothing is built
 * from the request: a webhook names a product slug and this file decides what
 * the buyer receives.
 *
 * A product must exist here and in _store-prices.ts before it can be sold, so a
 * payment for a product we do not know how to deliver is alerted, never guessed.
 */

const FILES = "https://nahalabs-files.pages.dev/ezaHyg2UMilYyygsfDs0uHYX";

export type DeliveryFile = { label: string; url: string; bytes: number };

export type Deliverable = {
  slug: string;
  name: string;
  amount: number;
  files: DeliveryFile[];
  notes: string;
};

const PRODUCTS: Deliverable[] = [
  {
    slug: "tender-readiness-pack",
    name: "Tender Readiness Pack",
    amount: 349,
    files: [
      { label: "Tender Readiness Planner (Excel)", url: `${FILES}/tender/NahaLabs-Tender-Readiness-Planner.xlsx`, bytes: 17182 },
      { label: "Tender Readiness Guide (PDF)", url: `${FILES}/tender/NahaLabs-Tender-Readiness-Guide.pdf`, bytes: 8977 },
    ],
    notes: "The planner is a standard .xlsx workbook. The guide is a PDF. The tender document always wins over the planner.",
  },
  {
    slug: "service-business-profit-kit",
    name: "Service Business Profit Kit",
    amount: 299,
    files: [
      { label: "Profit Kit workbook (Excel)", url: `${FILES}/kit/NahaLabs-Service-Business-Profit-Kit.xlsx`, bytes: 66044 },
      { label: "Filled-in example (Excel)", url: `${FILES}/kit/NahaLabs-Service-Business-Profit-Kit-EXAMPLE.xlsx`, bytes: 66899 },
    ],
    notes: "Start with the example, then put your own figures in the blank workbook.",
  },
  {
    slug: "bond-payoff-calculator",
    name: "Bond Payoff Calculator",
    amount: 99,
    files: [
      { label: "Bond Payoff Calculator (Excel)", url: `${FILES}/bond/NahaLabs-Bond-Payoff-Calculator.xlsx`, bytes: 44147 },
    ],
    notes: "Bank statements can differ by a few cents, and by fees and insurance.",
  },
  {
    slug: "spacepilot",
    name: "SpacePilot for Windows",
    amount: 79,
    files: [
      { label: "SpacePilot v1.0.2 for Windows (.exe)", url: `${FILES}/SpacePilot-v1.0.2.exe`, bytes: 12874324 },
    ],
    notes: "Windows may warn that the app is not code-signed yet. Choose More info, then Run anyway, only if you bought it from nahalabs.co.za. Delete is permanent and only offers junk; anything that could break an app is refused.",
  },
];

const BY_SLUG = new Map(PRODUCTS.map((p) => [p.slug, p]));

export function deliverable(slug: string): Deliverable | null {
  return BY_SLUG.get(String(slug || "").trim().toLowerCase()) || null;
}

export function allDeliverables(): Deliverable[] {
  return PRODUCTS.slice();
}

/** The buyer's email, in the wording approved on 13 December 2026. */
export function buyerEmail(product: Deliverable, reference: string, buyerName = ""): { subject: string; text: string } {
  const name = String(buyerName || "").trim();
  const lines = [
    name ? `Hi ${name},` : `Hi there,`,
    ``,
    `Thank you for buying the ${product.name}. Your files are here:`,
    ``,
    ...product.files.map((f) => `- ${f.label}: ${f.url}`),
    ``,
    `Save them somewhere safe. They are yours to keep and use in your own business.`,
    ``,
    `If a link does not open, or you want a hand with the workbook, reply to this email and I will sort it out.`,
  ];
  if (product.slug === "spacepilot") {
    lines.push(
      ``,
      `Windows may warn that the app is not code-signed yet. Choose More info, then Run anyway, only if you bought it from nahalabs.co.za. If it does not work for you, reply to this email within 14 days and I will refund you.`,
    );
  }
  if (String(reference || "").trim()) {
    lines.push(``, `Order reference: ${String(reference).trim()}`);
  }
  lines.push(``, `Thabiso`, `NahaLabs`);
  return { subject: `Your ${product.name} from NahaLabs`, text: lines.join("\n") };
}
