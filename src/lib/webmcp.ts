/**
 * WebMCP tools for the two forms a visitor can already submit.
 *
 * The site is read by AI agents (there is a live /llms.txt) but nothing on it was
 * actionable: the contact and audit forms only existed as React forms a human had
 * to click. This registers each of them as a tool on the WebMCP surface
 * (document.modelContext, the API the GoogleChromeLabs/webmcp-tools demos use), so
 * an agent can submit exactly what a person could submit, through the same
 * endpoint with the same payload.
 *
 * Nothing here changes the page: no DOM, no copy, no buttons. If the browser has no
 * WebMCP surface, every call below is a no-op.
 */

type JsonSchema = Record<string, unknown>;

interface WebMcpTool {
  name: string;
  description: string;
  inputSchema: JsonSchema;
  execute: (input: Record<string, unknown>) => Promise<unknown>;
}

interface ModelContextLike {
  registerTool?: (tool: WebMcpTool) => unknown;
  provideContext?: (context: { tools: WebMcpTool[] }) => unknown;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const text = (value: unknown, max: number): string => String(value ?? '').trim().slice(0, max);

/** Same POST the contact form makes, with the same fields and the honeypot left empty. */
async function submitEnquiry(input: Record<string, unknown>) {
  const name = text(input.name, 120);
  const company = text(input.company, 160);
  const email = text(input.email, 200);
  const problem = text(input.message, 4000);

  if (!name) throw new Error('name is required');
  if (!company) throw new Error('company is required');
  if (!EMAIL_RE.test(email)) throw new Error('a valid work email is required');
  if (!problem) throw new Error('message is required');

  const response = await fetch('/api/enquiries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name,
      company,
      email,
      problem,
      pageUrl: typeof window !== 'undefined' ? window.location.href : '',
      website: '',
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data?.ok) throw new Error(data?.error || 'The enquiry could not be sent.');
  return { ok: true, reference: data.reference ?? null };
}

/** Same POST the audit form makes. */
async function runAudit(input: Record<string, unknown>) {
  const url = text(input.url, 500);
  if (!url) throw new Error('url is required');
  const response = await fetch('/api/audit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error || 'The audit could not be run.');
  return data.audit ?? data;
}

const TOOLS: WebMcpTool[] = [
  {
    name: 'submit_contact_enquiry',
    description:
      'Send a business enquiry to NahaLabs (name, company, work email and what the business needs). Same endpoint as the contact form on /contact.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Full name of the person enquiring' },
        company: { type: 'string', description: 'Company name' },
        email: { type: 'string', description: 'Work email address for the reply' },
        message: { type: 'string', description: 'What the business needs help with' },
      },
      required: ['name', 'company', 'email', 'message'],
      additionalProperties: false,
    },
    execute: submitEnquiry,
  },
  {
    name: 'run_website_audit',
    description:
      'Run the free revenue-leak audit on a website URL and return the audit result. Same endpoint as the audit form on /audit.',
    inputSchema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'The website to audit, for example example.co.za' },
      },
      required: ['url'],
      additionalProperties: false,
    },
    execute: runAudit,
  },
];

let registered = false;

/** Registers the tools once per page. Safe to call on any browser. */
export function registerWebMcpTools(): void {
  if (registered || typeof window === 'undefined') return;
  const surface =
    ((document as unknown as { modelContext?: ModelContextLike }).modelContext ??
      (navigator as unknown as { modelContext?: ModelContextLike }).modelContext) || null;
  if (!surface) return;

  registered = true;
  if (typeof surface.provideContext === 'function') {
    surface.provideContext({ tools: TOOLS });
    return;
  }
  if (typeof surface.registerTool === 'function') {
    for (const tool of TOOLS) surface.registerTool(tool);
  }
}
