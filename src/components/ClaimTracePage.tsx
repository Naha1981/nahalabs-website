import React, { useEffect } from 'react';
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react';

const SITE = 'https://www.nahalabs.co.za';
const PATH = '/claimtrace';
const APP_URL = 'https://claimtrace.nahalabs.co.za';
const TITLE = 'ClaimTrace | Claims Intelligence for Life and Funeral Insurers | NahaLabs';
const DESCRIPTION =
  'Claims intelligence and evidence support for life and funeral insurers: policy, claim, beneficiary, bank-account and provider records in one review, with court-ready evidence for recovery.';

const getJsonLd = () => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': SITE + PATH + '#page',
      url: SITE + PATH,
      name: TITLE,
      description: DESCRIPTION,
      isPartOf: { '@id': SITE + '/#website' },
      inLanguage: 'en-ZA',
    },
    {
      '@type': 'SoftwareApplication',
      '@id': SITE + PATH + '#software',
      name: 'ClaimTrace',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      description: DESCRIPTION,
      url: SITE + PATH,
      creator: { '@id': SITE + '/#organization' },
    },
    {
      '@type': 'Service',
      '@id': SITE + PATH + '#service',
      name: 'ClaimTrace',
      serviceType: 'Claims intelligence and evidence support for life and funeral insurers',
      provider: { '@id': SITE + '/#organization' },
      areaServed: { '@type': 'Country', name: 'South Africa' },
      offers: {
        '@type': 'Offer',
        description: 'Six-month closed-claims review: R0 upfront, 15% only on verified savings.',
      },
      url: SITE + PATH,
      description: DESCRIPTION,
    },
  ],
});

export const getClaimTraceJsonLd = getJsonLd;

export const ClaimTracePage: React.FC = () => {
  useEffect(() => {
    document.title = TITLE;

    const upsert = (selector: string, attrs: Record<string, string>, content: string) => {
      let el = document.head.querySelector(selector) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        Object.entries(attrs).forEach(([key, value]) => el!.setAttribute(key, value));
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    upsert('meta[name="description"]', { name: 'description' }, DESCRIPTION);
    upsert('meta[property="og:title"]', { property: 'og:title' }, TITLE);
    upsert('meta[property="og:description"]', { property: 'og:description' }, DESCRIPTION);
    upsert('meta[property="og:url"]', { property: 'og:url' }, SITE + PATH);

    let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = SITE + PATH;

    const oldJsonLd = document.getElementById('nahalabs-claimtrace-jsonld');
    oldJsonLd?.remove();
    const script = document.createElement('script');
    script.id = 'nahalabs-claimtrace-jsonld';
    script.type = 'application/ld+json';
    script.text = JSON.stringify(getJsonLd());
    document.head.appendChild(script);

    return () => script.remove();
  }, []);

  return (
    <div data-site-theme="light" data-tone="light" className="min-h-screen bg-[#F2F4F7] text-[#0B0E10]">
      <main>
        <section className="section border-b border-line">
          <div className="wrap">
            <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14">
              <div className="max-w-4xl">
                <p className="text-caption font-mono uppercase tracking-[0.2em] text-accent">NAHALABS / LIFE AND FUNERAL INSURANCE</p>
                <h1 className="mt-5 text-display font-semibold tracking-tight">
                  Catch what is wrong without slowing down what is right.
                </h1>
                <p className="mt-7 max-w-3xl text-lead text-fg-2">
                  ClaimTrace is claims intelligence and evidence support for life and funeral insurers.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <a href="/contact" className="btn btn-primary">
                    Request the six-month review <ArrowRight className="w-4 h-4" />
                  </a>
                  <a href={APP_URL} className="btn btn-outline">
                    Open the live product
                  </a>
                </div>
              </div>

              <figure className="mx-auto w-full max-w-[300px] sm:max-w-[360px] lg:max-w-none">
                <div className="aspect-square w-full overflow-hidden rounded-full border border-line bg-[#0B0E10] shadow-[0_1px_2px_rgba(12,12,12,.06),0_28px_56px_-30px_rgba(12,12,12,.5)]">
                  <picture>
                    <source media="(prefers-reduced-motion: reduce)" srcSet="/assets/images/claimtrace-square-2026-still.jpg" />
                    <img
                      src="/assets/images/claimtrace-square-2026.gif"
                      alt="ClaimTrace claims processing engine: the ClaimTrace mark, a code pane typing a claims pipeline, and the CONNECT, CHECK, RECOVER flow"
                      width={720}
                      height={720}
                      loading="eager"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </picture>
                </div>
              </figure>
            </div>

            <div className="mt-14 grid md:grid-cols-4 border-y border-line">
              {[
                ['01', 'Connect', 'Policy, claim, beneficiary, bank-account and provider records in one review.'],
                ['02', 'Check', 'Fraud risk surfaced before payout, for a person to look at.'],
                ['03', 'Recover', 'Court-ready evidence organised for recovery after payout.'],
                ['04', 'Verify', 'No financial result is claimed until the customer verifies it.'],
              ].map(([number, title, body]) => (
                <div key={number} className="py-5 pr-5 border-b md:border-b-0 md:border-r last:border-r-0 border-line">
                  <div className="text-caption font-mono text-fg-3">{number}</div>
                  <h2 className="mt-3 text-h3 font-semibold">{title}</h2>
                  <p className="mt-2 text-small text-fg-2">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section border-b border-line">
          <div className="wrap grid lg:grid-cols-2 gap-12">
            <div>
              <p className="text-caption font-mono uppercase tracking-[0.2em] text-accent">WHAT IT DOES</p>
              <h2 className="mt-3 text-h1 font-semibold">One review across the records a claim already touches.</h2>
            </div>
            <div className="space-y-5 text-body leading-relaxed text-fg-2">
              <p>
                ClaimTrace connects policy, claim, beneficiary, bank-account and provider data to surface fraud risk before payout, and organises court-ready evidence for recovery after payout.
              </p>
              <p>
                The work is evidence and review. It does not pay, deny or settle a claim.
              </p>
            </div>
          </div>
        </section>

        <section className="section border-b border-line">
          <div className="wrap grid lg:grid-cols-2 gap-12">
            <div>
              <p className="text-caption font-mono uppercase tracking-[0.2em] text-accent">THE PRINCIPLE</p>
              <h2 className="mt-3 text-h1 font-semibold">People decide. Technology advises.</h2>
            </div>
            <div className="space-y-5 text-body leading-relaxed text-fg-2">
              <p>
                ClaimTrace is decision support, not decisions. The licensed insurer decides every claim, sends every customer message, and answers to its regulators.
              </p>
              <p>
                A flagged claim is a question for a person, with the records behind it. The person keeps the pen.
              </p>
            </div>
          </div>
        </section>

        <section className="section border-b border-line">
          <div className="wrap">
            <div className="max-w-3xl">
              <p className="text-caption font-mono uppercase tracking-[0.2em] text-accent">SCOPE</p>
              <h2 className="mt-3 text-h1 font-semibold">Two claim types, with very different clocks.</h2>
            </div>

            <div className="mt-10 grid md:grid-cols-2 border-t border-line">
              <article className="border-b border-r border-line p-6 min-h-40">
                <h3 className="text-h3 font-semibold">Life cover claims</h3>
                <p className="mt-3 text-small leading-relaxed text-fg-2">
                  Claims with a one to two month settlement window, where the records can be read together before the decision.
                </p>
              </article>
              <article className="border-b border-r border-line p-6 min-h-40">
                <h3 className="text-h3 font-semibold">Funeral claims</h3>
                <p className="mt-3 text-small leading-relaxed text-fg-2">
                  Claims settling in 24 to 48 hours, where a review that sits in the path costs the family time.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className="section border-b border-line">
          <div className="wrap grid lg:grid-cols-[0.8fr_1.2fr] gap-12">
            <div>
              <p className="text-caption font-mono uppercase tracking-[0.2em] text-accent">EVIDENCE STANDARD</p>
              <h2 className="mt-3 text-h1 font-semibold">A number is only a number once someone checks it.</h2>
            </div>
            <div>
              <ul className="rule-list">
                {[
                  'No financial result is claimed until the customer verifies it.',
                  'Every flagged case carries the records behind it.',
                  'Evidence is organised for a court submission, not for a dashboard.',
                  'The insurer decides, sends the customer message and answers to its regulators.',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-body text-fg-2">
                    <Check className="w-4 h-4 mt-1 text-accent shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="section border-b border-line">
          <div className="wrap grid lg:grid-cols-2 gap-12">
            <div>
              <p className="text-caption font-mono uppercase tracking-[0.2em] text-accent">THE PRODUCT</p>
              <h2 className="mt-3 text-h1 font-semibold">Inspect it before you talk to us.</h2>
            </div>
            <div className="space-y-5 text-body leading-relaxed text-fg-2">
              <p>
                The working product runs on sample data with fictional records, so it can be opened without an account or a data-sharing agreement.
              </p>
              <p>
                <a href={APP_URL} className="link">
                  Open ClaimTrace <ArrowUpRight className="inline w-4 h-4 align-[-0.125em]" />
                </a>
              </p>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <div className="border border-line-strong bg-surface p-7 sm:p-10 grid lg:grid-cols-[1fr_auto] gap-8 items-center">
              <div>
                <p className="text-caption font-mono uppercase tracking-[0.2em] text-accent">START WITH THE PAST</p>
                <h2 className="mt-3 text-h1 font-semibold">A six-month closed-claims review.</h2>
                <p className="mt-4 max-w-2xl text-body text-fg-2">
                  We review claims already paid and report what the records show. R0 upfront, 15% only on verified savings.
                </p>
              </div>
              <a href="/contact" className="btn btn-primary shrink-0">
                Request the review <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
