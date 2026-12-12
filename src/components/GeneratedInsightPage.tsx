import React, { useEffect, useState } from "react";

type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "quote"; text: string }
  | { type: "ul"; items: string[] };

export type Bundle = {
  slug: string;
  title: string;
  description: string;
  category: string;
  product: string;
  datePublished: string;
  cta: string;
  mediaAltText: string;
  dateModified?: string;
  faq?: { q: string; a: string }[];
  blocks: Block[];
  sources: { title: string; url: string; note: string }[];
  heroImageUrl?: string | null;
  heroImageCredit?: string | null;
  videoUrl?: string | null;
};

// Cross-links between the buyer-question pages. Each entry points at the two or
// three answers a reader is most likely to want next, so every answer is reachable
// from every other answer without going back through /insights.
const RELATED: Record<string, { slug: string; title: string }[]> = {
  'what-a-website-audit-actually-checks': [
    { slug: 'website-audit-checklist-small-business', title: 'A website audit checklist for a small business' },
    { slug: 'why-your-website-is-not-getting-enquiries', title: 'Why your website is not getting enquiries' },
    { slug: 'how-to-follow-up-on-a-quote', title: 'How to follow up on a quote without annoying the customer' },
    { slug: 'why-is-my-business-not-showing-on-google-maps', title: 'Why is my business not showing on Google Maps?' },
  ],
  'why-your-website-is-not-getting-enquiries': [
    { slug: 'what-a-website-audit-actually-checks', title: 'What a website audit actually checks' },
    { slug: 'how-to-follow-up-on-a-quote', title: 'How to follow up on a quote without annoying the customer' },
    { slug: 'why-is-my-business-not-showing-on-google-maps', title: 'Why is my business not showing on Google Maps?' },
  ],
  'how-to-follow-up-on-a-quote': [
    { slug: 'why-your-website-is-not-getting-enquiries', title: 'Why your website is not getting enquiries' },
    { slug: 'what-a-website-audit-actually-checks', title: 'What a website audit actually checks' },
    { slug: 'should-your-business-charge-a-no-show-fee', title: 'Should your business charge a no-show fee?' },
  ],
  'whatsapp-booking-system-cost-south-africa': [
    { slug: 'salon-booking-system-south-africa', title: 'Salon booking system in South Africa: what to check before you buy' },
    { slug: 'choose-whatsapp-booking-system-small-business', title: 'How to choose a WhatsApp booking system for a small business' },
    { slug: 'does-whatsapp-business-have-a-booking-system', title: 'Does WhatsApp Business have a booking system?' },
    { slug: 'should-your-business-charge-a-no-show-fee', title: 'Should your business charge a no-show fee?' },
  ],
  'choose-whatsapp-booking-system-small-business': [
    { slug: 'whatsapp-booking-system-cost-south-africa', title: 'How much does a WhatsApp booking system cost in South Africa?' },
    { slug: 'does-whatsapp-business-have-a-booking-system', title: 'Does WhatsApp Business have a booking system?' },
    { slug: 'why-your-website-is-not-getting-enquiries', title: 'Why your website is not getting enquiries' },
  ],
  'does-whatsapp-business-have-a-booking-system': [
    { slug: 'whatsapp-booking-system-cost-south-africa', title: 'How much does a WhatsApp booking system cost in South Africa?' },
    { slug: 'choose-whatsapp-booking-system-small-business', title: 'How to choose a WhatsApp booking system for a small business' },
    { slug: 'should-your-business-charge-a-no-show-fee', title: 'Should your business charge a no-show fee?' },
  ],
  'should-your-business-charge-a-no-show-fee': [
    { slug: 'whatsapp-booking-system-cost-south-africa', title: 'How much does a WhatsApp booking system cost in South Africa?' },
    { slug: 'choose-whatsapp-booking-system-small-business', title: 'How to choose a WhatsApp booking system for a small business' },
    { slug: 'how-to-follow-up-on-a-quote', title: 'How to follow up on a quote without annoying the customer' },
  ],
  'salon-booking-system-south-africa': [
    { slug: 'whatsapp-booking-system-cost-south-africa', title: 'How much does a WhatsApp booking system cost in South Africa?' },
    { slug: 'choose-whatsapp-booking-system-small-business', title: 'How to choose a WhatsApp booking system for a small business' },
    { slug: 'should-your-business-charge-a-no-show-fee', title: 'Should your business charge a no-show fee?' },
  ],
  'website-audit-checklist-small-business': [
    { slug: 'what-a-website-audit-actually-checks', title: 'What a website audit actually checks' },
    { slug: 'why-your-website-is-not-getting-enquiries', title: 'Why your website is not getting enquiries' },
    { slug: 'how-to-follow-up-on-a-quote', title: 'How to follow up on a quote without annoying the customer' },
  ],
  'google-reviews-for-my-business': [
    { slug: 'why-is-my-business-not-showing-on-google-maps', title: 'Why is my business not showing on Google Maps?' },
    { slug: 'why-your-website-is-not-getting-enquiries', title: 'Why your website is not getting enquiries' },
  ],
  'why-is-my-business-not-showing-on-google-maps': [
    { slug: 'google-reviews-for-my-business', title: 'How to get more Google reviews for your business' },
    { slug: 'why-your-website-is-not-getting-enquiries', title: 'Why your website is not getting enquiries' },
    { slug: 'what-a-website-audit-actually-checks', title: 'What a website audit actually checks' },
  ],
};

const SA_MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const formatArticleDate = (iso: string): string => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  return `${Number(match[3])} ${SA_MONTHS[Number(match[2]) - 1]} ${match[1]}`;
};

export const GeneratedInsightPage: React.FC<{ slug: string; initialBundle?: Bundle | null; basePath?: string; contentDir?: string }> = ({ slug, initialBundle, basePath = '/insights', contentDir = 'generated' }) => {
  const [bundle, setBundle] = useState<Bundle | null>(initialBundle ?? null);
  const [media, setMedia] = useState<{ heroImageUrl?: string | null; videoUrl?: string | null }>({});

  useEffect(() => {
    if (initialBundle?.slug === slug) return;
    fetch("/content/" + contentDir + "/" + slug + ".json")
      .then((response) => {
        if (!response.ok) throw new Error("Article not found");
        return response.json();
      })
      .then(setBundle)
      .catch(() => setBundle(null));
  }, [slug, initialBundle, contentDir]);

  useEffect(() => {
    if (!bundle) return;

    fetch("/api/insight-media?slug=" + encodeURIComponent(bundle.slug))
      .then((response) => response.ok ? response.json() : null)
      .then((latest) => latest && setMedia(latest))
      .catch(() => undefined);

    document.title = bundle.title + " | NahaLabs";

    const description = document.head.querySelector<HTMLMetaElement>('meta[name="description"]') ?? document.createElement("meta");
    description.name = "description";
    description.content = bundle.description;
    document.head.appendChild(description);

    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]') ?? document.createElement("link");
    canonical.rel = "canonical";
    canonical.href = "https://www.nahalabs.co.za" + basePath + "/" + bundle.slug;
    document.head.appendChild(canonical);

    // Reuse existing head tags rather than adding conflicting duplicate canonicals.
  }, [bundle, basePath]);

  if (!bundle) {
    return (
      <div data-site-theme="light" data-tone="light" className="min-h-screen bg-canvas text-fg flex items-center justify-center">
        Intelligence article not found.
      </div>
    );
  }

  const heroImageUrl = media.heroImageUrl || bundle.heroImageUrl;
  const videoUrl = media.videoUrl || bundle.videoUrl;
  const related = RELATED[slug] ?? [];

  return (
    <div data-site-theme="light" data-tone="light" className="min-h-screen bg-[#F2F4F7] text-[#0B0E10]">
      <main className="max-w-5xl mx-auto px-5 sm:px-8 pt-28 pb-16 sm:py-24">
        <div className="max-w-3xl mx-auto text-center sm:mx-0 sm:text-left">
          <div className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#7FA88F] mb-5">
            NahaLabs Intelligence · {bundle.category}
          </div>
          <h1 className="text-4xl sm:text-6xl leading-[1.02] font-semibold tracking-[-0.035em]">{bundle.title}</h1>
          <p className="mt-6 text-lg sm:text-xl leading-relaxed text-[#5c655e]">{bundle.description}</p>
          <div className="mt-8 flex flex-wrap justify-center sm:justify-start gap-x-3 gap-y-1 text-[11px] font-mono uppercase tracking-[0.16em] text-[#666]">
            <span>{formatArticleDate(bundle.datePublished)}</span><span>·</span><span>{bundle.product}</span>
          </div>
        </div>

        {heroImageUrl && (
          <div className="mt-12 w-full max-w-[460px] mx-auto">
            <div className="answers-hero aspect-[16/9] rounded-3xl border border-[#24262a] overflow-hidden">
              <img
                src={heroImageUrl}
                alt={bundle.mediaAltText}
                className="w-full h-full object-cover"
              />
            </div>
            {bundle.heroImageCredit && (
              <p className="mt-3 text-center text-[11px] leading-relaxed text-[#8d8982]">{bundle.heroImageCredit}</p>
            )}
          </div>
        )}

        <div className="mt-12 max-w-3xl space-y-9 text-[17px] sm:text-[18px] leading-[1.85] text-[#28322c]">
          {bundle.blocks.map((block, index) => {
            if (block.type === "h2") return <h2 key={index} className="text-2xl sm:text-3xl font-semibold text-[#17251d] pt-6">{block.text}</h2>;
            if (block.type === "quote") return <blockquote key={index} className="border-l-2 border-[#7FA88F] pl-6 text-[#17251d] font-medium">{block.text}</blockquote>;
            if (block.type === "ul") return <ul key={index} className="list-disc pl-6 space-y-2">{block.items.map((item) => <li key={item}>{item}</li>)}</ul>;
            return <p key={index}>{block.text}</p>;
          })}

          {videoUrl && (
            <div className="pt-8">
              <video controls playsInline preload="metadata" className="w-full rounded-lg border border-[#24262a] bg-black">
                <source src={videoUrl} />
              </video>
            </div>
          )}

          {bundle.sources.length > 0 && (
            <section className="pt-8">
              <h2 className="text-2xl font-semibold text-[#17251d]">Sources</h2>
              <div className="mt-5 space-y-4">
                {bundle.sources.map((source) => (
                  <div key={source.url} className="border-b border-[#24262a] pb-4">
                    <a href={source.url} target="_blank" rel="noreferrer" className="text-[#7FA88F] underline underline-offset-4">{source.title}</a>
                    <p className="text-sm text-[#8d8982] mt-1">{source.note}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {bundle.faq && bundle.faq.length > 0 && (
            <section className="pt-8">
              <h2 className="text-2xl font-semibold text-[#17251d]">Common questions</h2>
              <div className="mt-5 space-y-5">
                {bundle.faq.map((item) => (
                  <div key={item.q}>
                    <h3 className="font-semibold text-[#17251d]">{item.q}</h3>
                    <p className="mt-1">{item.a}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="pt-8 border-t border-[#24262a]">
            <p className="text-[#17251d] font-semibold">{bundle.cta}</p>
          </section>

          {basePath === '/answers' && related.length > 0 && (
            <section className="pt-8 border-t border-[#24262a]">
              <h2 className="text-2xl font-semibold text-[#17251d]">Read next</h2>
              <ul className="mt-5 space-y-3">
                {related.map((item) => (
                  <li key={item.slug}>
                    <a href={`/answers/${item.slug}`} className="text-[#355241] underline underline-offset-4">{item.title}</a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </main>
    </div>
  );
};
