import React, { useEffect } from 'react';
import { ArrowUpRight, Check, MessageCircle, X } from 'lucide-react';
import { Reveal } from './Reveal';

const SITE = 'https://www.nahalabs.co.za';
const PATH = '/websites';
const EXAMPLE_URL = 'https://naha-prospect-sites.pages.dev/alplumbing/';
const WHATSAPP_URL =
  'https://wa.me/27612980377?text=Hi%20NahaLabs%2C%20I%20saw%20the%20R250%20website%20offer.%20I%20want%20one%20for%20my%20business.';
const EMAIL = 'ai-solutions@nahalabs.co.za';
const TITLE = 'One-Page Websites for Plumbers and Electricians | R250 a Month | NahaLabs';
const DESCRIPTION =
  'NahaLabs builds a one-page website for your plumbing or electrical business first, free: your services, the areas you cover and a WhatsApp button. You pay R250 a month only once you are happy with it. No setup fee, no contract.';

const STEPS = [
  ['01', 'We build it', 'From what is already public about your business: what you do, where you work, and the number customers call.'],
  ['02', 'You look at it', 'On your own phone. Nothing to install, no login.'],
  ['03', 'You say what to change', 'A service you also do, another area, a photo you want in.'],
  ['04', 'You pay R250 a month', 'Only if you want to keep it. No setup fee, no contract.'],
];

const PAGE_CONTENT = [
  ['Your services', 'Written the way customers ask for them: blocked drains, geyser repairs, burst pipes, leak detection, or your electrical work, named in your words.'],
  ['The areas you cover', 'The suburbs and towns you actually work in, so the customer two streets away knows you cover them.'],
  ['One tap to WhatsApp', 'A WhatsApp button and a call button at the top of the page. The enquiry comes to your phone, not to a form nobody reads.'],
  ['Built to be found', 'A proper page title and description, with your services and areas in the words people search. One page that loads fast on a phone.'],
];

const INCLUDED = [
  'The page stays online. Hosting is on us.',
  'Changes when your details change: a new service, a new area, a new number.',
  'The WhatsApp button and the call button kept working.',
  'One page, looked after, for as long as you pay.',
];

const NOT_INCLUDED = [
  'More than one page. This is one page, done properly.',
  'A promised position on Google. Nobody can honestly promise that.',
  'Paid ads or social media posts.',
];

const FAQS = [
  {
    q: 'Is there a setup fee?',
    a: 'No. The page is built first and you look at it before you pay anything. It is R250 a month only once you are happy with it.',
  },
  {
    q: 'What if I already have a website?',
    a: 'Then we would rather look at the one you have first and tell you what is wrong with it, free, before building anything new.',
  },
  {
    q: 'Am I tied in?',
    a: 'No contract. Cancel by stopping the payment and we take the page down. No notice period, no exit fee.',
  },
  {
    q: 'What if I want changes later?',
    a: 'Send them on WhatsApp. Changing your services, your areas or your number is part of the R250.',
  },
];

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
      '@type': 'Service',
      '@id': SITE + PATH + '#service',
      name: 'One-page websites for plumbers and electricians',
      serviceType: 'One-page business website for plumbing and electrical businesses in South Africa',
      provider: { '@id': SITE + '/#organization' },
      areaServed: [
        { '@type': 'Country', name: 'South Africa' },
        { '@type': 'City', name: 'Johannesburg' },
        { '@type': 'City', name: 'Pretoria' },
      ],
      offers: {
        '@type': 'Offer',
        price: '250',
        priceCurrency: 'ZAR',
        description: 'R250 a month once the owner is happy with the page. No setup fee, no contract.',
      },
      url: SITE + PATH,
      description: DESCRIPTION,
    },
  ],
});

export const getTradeWebsitesJsonLd = getJsonLd;

export const TradeWebsitesPage: React.FC = () => {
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

    const oldJsonLd = document.getElementById('nahalabs-websites-jsonld');
    oldJsonLd?.remove();
    const script = document.createElement('script');
    script.id = 'nahalabs-websites-jsonld';
    script.type = 'application/ld+json';
    script.text = JSON.stringify(getJsonLd());
    document.head.appendChild(script);

    return () => script.remove();
  }, []);

  return (
    <div data-site-theme="light" data-tone="light" className="min-h-screen bg-[#F2F4F7] text-[#0B0E10]">
      <main>
        {/* Hero */}
        <section className="section border-b border-line">
          <div className="wrap">
            <div className="max-w-4xl">
              <p className="text-caption font-mono uppercase tracking-[0.2em] text-accent">PLUMBERS AND ELECTRICIANS</p>
              <h1 className="mt-5 text-display font-semibold tracking-tight">
                When the geyser bursts, they open the first site that looks right.
              </h1>
              <p className="mt-7 max-w-3xl text-lead text-fg-2">
                That page is what we build for your plumbing or electrical business: your services, the areas you cover
                and a WhatsApp button, on one page that works on a phone. You see it before you pay anything.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                <a href={EXAMPLE_URL} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                  See a live example <ArrowUpRight className="w-4 h-4" />
                </a>
                <span className="text-small text-fg-3">R250 a month once you are happy with it. No setup fee. No contract.</span>
              </div>
            </div>

            <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-4 border-y border-line">
              {STEPS.map(([number, title, body]) => (
                <div key={number} className="py-5 sm:pr-5 border-b sm:border-b-0 sm:border-r last:border-r-0 border-line">
                  <div className="text-caption font-mono text-fg-3">{number}</div>
                  <h2 className="mt-3 text-h3 font-semibold">{title}</h2>
                  <p className="mt-2 text-small text-fg-2">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Live example */}
        <section className="section border-b border-line">
          <div className="wrap grid lg:grid-cols-[1.1fr_0.9fr] gap-10 lg:gap-16">
            <Reveal>
              <p className="text-caption font-mono uppercase tracking-[0.2em] text-accent">A LIVE EXAMPLE</p>
              <h2 className="mt-3 text-h1 font-semibold">Here is one we built for a plumbing business.</h2>
              <p className="mt-5 text-body leading-relaxed text-fg-2">
                Open it on your phone. It is the same shape yours would be: the services, the areas covered, and a
                WhatsApp button that opens a message straight to the business.
              </p>
              <p className="mt-6">
                <a
                  href={EXAMPLE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link"
                >
                  Open the example <ArrowUpRight className="w-4 h-4" />
                </a>
              </p>
              <p className="mt-2 break-all text-caption text-fg-3">{EXAMPLE_URL}</p>
            </Reveal>

            <Reveal className="border border-line bg-surface p-6 sm:p-8 lg:self-start">
              <h3 className="text-h3 font-semibold">What is on it</h3>
              <ul className="mt-5 space-y-4 text-body text-fg-2">
                {[
                  'The services, named the way customers ask for them',
                  'The suburbs and towns covered',
                  'A WhatsApp button and a call button',
                  'One page, nothing to click through',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <Check className="w-4 h-4 mt-1 text-accent shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>

        {/* What is on your page */}
        <section className="section border-b border-line">
          <div className="wrap">
            <div className="max-w-3xl">
              <p className="text-caption font-mono uppercase tracking-[0.2em] text-accent">WHAT IS ON YOUR PAGE</p>
              <h2 className="mt-3 text-h1 font-semibold">One page. The four things a customer looks for.</h2>
            </div>

            <div className="mt-10 grid md:grid-cols-2 border-t border-line">
              {PAGE_CONTENT.map(([title, body]) => (
                <Reveal as="article" key={title} className="border-b border-line md:border-r md:odd:border-r md:even:border-r-0 p-6 min-h-40">
                  <h3 className="text-h3 font-semibold">{title}</h3>
                  <p className="mt-3 text-small leading-relaxed text-fg-2">{body}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* What the R250 covers */}
        <section className="section border-b border-line">
          <div className="wrap">
            <div className="max-w-3xl">
              <p className="text-caption font-mono uppercase tracking-[0.2em] text-accent">WHAT THE R250 COVERS</p>
              <h2 className="mt-3 text-h1 font-semibold">R250 a month, and what it does not buy.</h2>
            </div>

            <div className="mt-10 grid gap-8 md:grid-cols-2">
              <Reveal className="border border-line bg-surface p-6 sm:p-8">
                <h3 className="text-h3 font-semibold">Included</h3>
                <ul className="mt-5 space-y-4 text-body text-fg-2">
                  {INCLUDED.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <Check className="w-4 h-4 mt-1 text-accent shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </Reveal>
              <Reveal className="border border-line p-6 sm:p-8">
                <h3 className="text-h3 font-semibold">Not included</h3>
                <ul className="mt-5 space-y-4 text-body text-fg-2">
                  {NOT_INCLUDED.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <X className="w-4 h-4 mt-1 text-fg-3 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
          </div>
        </section>

        {/* How it starts */}
        <section className="section border-b border-line">
          <div className="wrap grid lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-16">
            <div>
              <p className="text-caption font-mono uppercase tracking-[0.2em] text-accent">HOW IT STARTS</p>
              <h2 className="mt-3 text-h1 font-semibold">You see the page before you pay for it.</h2>
            </div>
            <div>
              <ul className="rule-list">
                {[
                  'You send one WhatsApp or email with the business name.',
                  'We build the page from what is already public: your services, your areas, your number.',
                  'We send you the link. Look at it on your phone and tell us what is wrong.',
                  'We fix it. When you are happy, it is R250 a month.',
                  'If you are not happy, say so and we take it down. You pay nothing.',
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

        {/* Questions */}
        <section className="section border-b border-line">
          <div className="wrap">
            <p className="text-caption font-mono uppercase tracking-[0.2em] text-accent">QUESTIONS</p>
            <h2 className="mt-3 text-h1 font-semibold">The ones owners ask first.</h2>
            <div className="mt-8 border-t border-line">
              {FAQS.map((item) => (
                <details key={item.q} className="group border-b border-line">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 [&::-webkit-details-marker]:hidden">
                    <h3 className="text-h3 font-semibold">{item.q}</h3>
                    <span className="faq-mark text-fg-3" aria-hidden="true" />
                  </summary>
                  <p className="max-w-3xl pb-6 text-body leading-relaxed text-fg-2">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* One action */}
        <section className="section">
          <div className="wrap">
            <div className="border border-line-strong bg-surface p-7 sm:p-10 grid lg:grid-cols-[1fr_auto] gap-8 items-center">
              <div>
                <p className="text-caption font-mono uppercase tracking-[0.2em] text-accent">BUILT FIRST, PAID AFTER</p>
                <h2 className="mt-3 text-h1 font-semibold">Want one for your business?</h2>
                <p className="mt-4 max-w-2xl text-body text-fg-2">
                  Send your business name on WhatsApp. We build the page before you pay anything. R250 a month once you
                  are happy with it, no setup fee, no contract.
                </p>
              </div>
              <div className="flex flex-col items-start gap-3 lg:items-end">
                <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn btn-primary w-full sm:w-auto">
                  <MessageCircle className="w-4 h-4" /> WhatsApp NahaLabs
                </a>
                <p className="text-small text-fg-3">
                  Or email <a href={`mailto:${EMAIL}`} className="link break-all">{EMAIL}</a>
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
