import { PinnedStory } from './PinnedStory';
import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, ArrowUpRight, Check, ChevronDown } from 'lucide-react';
import { ASSETS } from '../data/assets';
import { ContactSection } from './ContactSection';
import { Reveal } from './Reveal';
import { Button, ButtonLink } from './Button';
import { DotPattern } from './magicui/dot-pattern';
import { Marquee } from './magicui/marquee';
import { TextAnimate } from './magicui/text-animate';
import { Magnetic } from './magicui/magnetic';
import { HeroScroll } from './HeroScroll';

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];


const INDUSTRY_ORIGIN = 'https://nahalabs-industries.pages.dev';
const IndustryChooser: React.FC = () => {
  // Start at the height the embed reports for this breakpoint (measured: 420 on a
  // 390px phone, 378 at desktop width) so its first message cannot resize the block
  // and shift the sections below it.
  const [h, setH] = useState(() => {
    if (typeof window === 'undefined') return 460;
    return window.innerWidth < 768 ? 420 : 378;
  });
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin !== INDUSTRY_ORIGIN) return;
      const v = (e.data as { nlIndustryHeight?: unknown } | null)?.nlIndustryHeight;
      if (typeof v === 'number' && v > 100 && v < 3000) setH(v + 2);
    };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  }, []);
  return (
    <section id="industry" className="nh-section nh-section-tight" data-tone="light" aria-label="Pick your industry">
      <div className="wrap" style={{ maxWidth: 640 }}>
        <iframe
          title="Your industry? Pick one to see what NahaLabs offers and what is proven"
          src={`${INDUSTRY_ORIGIN}/?embed=1`}
          loading="lazy"
          style={{ width: '100%', height: h, border: 0, display: 'block', background: 'transparent' }}
        />
      </div>
    </section>
  );
};

interface HomeProps {
  onStartConversation: () => void;
}

interface SystemItem {
  eyebrow: string; name: string; status: string; flow: string; title: string; description: string;
  image: string; still?: string; selfLabelled?: boolean; alt: string; href?: string; cta?: string;
}

const SYSTEMS: SystemItem[] = [
  {
    eyebrow: 'Revenue',
    name: 'RevUp',
    status: 'Live',
    flow: 'Capture → Understand → Recover',
    title: 'Recover revenue hidden inside missed enquiries.',
    description:
      'A front-desk system for service businesses, designed to organise enquiries, prepare follow-up and make missed opportunities visible. Start with a workflow diagnosis.',
    image: ASSETS.enterpriseJhb,
    alt: 'Johannesburg commercial environment representing RevUp',
  },
  {
    eyebrow: 'Hospitality',
    name: 'Flavourly',
    status: '',
    flow: 'Insight → Engagement → Repeat sales',
    title: 'A Restaurant Revenue OS for repeat business.',
    description:
      'A Restaurant Revenue OS designed to help restaurants increase profits, recover lost revenue and grow repeat sales through intelligent insights, marketing, loyalty programmes and personalised engagement. WhatsApp is one part of the system.',
    image: ASSETS.flavourly,
    alt: 'Restaurant dining room in service, the market for Flavourly',
    href: '/systems#flavourly', cta: 'Explore Flavourly',
  },
  {
    eyebrow: 'Freight',
    name: 'CargoIQ',
    status: 'Live',
    flow: 'Quote → Risk → Recovery',
    title: 'Reconstruct the delay. Inspect the evidence.',
    description:
      'Freight evidence review: shipment events, delay timelines and the records behind detention and demurrage disputes. A review tool, not a promise of recovery.',
    image: ASSETS.cargoiq,
    alt: 'Freight terminal representing CargoIQ',
    href: '/cargo-iq', cta: 'Open CargoIQ',
  },
  {
    eyebrow: 'Infrastructure',
    name: 'RailWatch',
    status: 'Live',
    flow: 'Signal → Detection → Dispatch',
    title: 'Bring corridor incidents into one review.',
    description:
      'Infrastructure monitoring: corridor signals, incident records and response workflows in one review. Sample data. Fictional records.',
    image: ASSETS.railwatch,
    alt: 'Rail infrastructure representing RailWatch',
    href: '/railwatch', cta: 'Open RailWatch',
  },
  {
    eyebrow: 'Telecoms',
    name: 'NetPulse',
    status: 'Live',
    flow: 'Spreadsheet → Check → Fix',
    title: 'Turn an ISP spreadsheet into a network health report.',
    description:
      'Upload the Excel or CSV you already run on. NetPulse proposes the field mapping, finds duplicate IPs and expired equipment warranties, and tells you what to fix first. Sample data. Fictional records.',
    image: ASSETS.netpulse,
    href: '/netpulse',
    cta: 'Open NetPulse',
    alt: 'Network technicians on a Johannesburg rooftop radio mast representing NetPulse',
  }
];

// ClaimTrace leads the Solutions list. It is kept out of the hero film's
// SYSTEMS array so the film keeps its existing four scenes.
const CLAIMTRACE: SystemItem = {
  eyebrow: 'Insurance',
  name: 'ClaimTrace',
  status: 'Live',
  flow: 'Connect → Check → Recover',
  title: 'Catch what is wrong without slowing down what is right.',
  description:
    'Claims evidence review for life and funeral insurers: policy, claim, beneficiary, bank-account and provider records in one place, surfacing fraud risk before payout and evidence after it. The insurer decides.',
  image: '/assets/images/claimtrace-square-2026.gif',
  still: '/assets/images/claimtrace-square-2026-still.jpg',
  selfLabelled: true,
  alt: 'ClaimTrace claims processing engine: the ClaimTrace mark, a code pane typing a claims pipeline, and the CONNECT, CHECK, RECOVER flow',
  href: '/claimtrace',
  cta: 'Open ClaimTrace',
};

// What the Solutions section lists, in order. ClaimTrace is first.
const SOLUTIONS: SystemItem[] = [CLAIMTRACE, ...SYSTEMS];

const SIGNALS = [
  'Website',
  'WhatsApp',
  'ERP',
  'CRM',
  'Invoices',
  'Spreadsheets',
  'GPS',
  'Orders',
  'Payments',
  'Documents',
  'Reviews',
  'Email',
];

const OUTPUTS = ['Decisions', 'Predictions', 'Alerts', 'Actions', 'Recovery'];

const FAQS = [
  {
    q: 'What does NahaLabs actually build?',
    a: 'We engineer bespoke intelligent systems around a specific operational or commercial problem. That can include decision engines, AI digital workers, automation, integrations, computer vision and software - selected according to the problem rather than the technology trend.',
  },
  {
    q: 'Do you replace the software we already use?',
    a: 'Usually not. We prefer to build the intelligence layer across the systems you already depend on, connecting the signals that are trapped between them and turning those signals into action.',
  },
  {
    q: 'How does an engagement start?',
    a: 'Every engagement begins with diagnosis. We map the workflow, quantify the commercial friction and determine whether an intelligent system is technically and commercially justified before wider engineering starts.',
  },
  {
    q: 'Do you build WhatsApp booking systems for small businesses in Johannesburg?',
    a: 'Yes. RevUp, built by NahaLabs in Johannesburg, is a WhatsApp booking system and enquiry handler for small businesses: it answers WhatsApp enquiries, handles calendar bookings and sends Google review requests. It costs from R499 a month, billed monthly from day one, with no setup fee, and you can cancel anytime. Details are on the RevUp page at nahalabs.co.za/revup.',
  },
];

// FAQPage structured data, generated from the same FAQS array the section
// renders, so the markup AI engines read can never drift from the visible text.
const homeFaqJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
});

const isServerRender = typeof window === 'undefined';

/**
 * Mounts its children once the browser is free (or the visitor interacts), so the
 * hero paints without competing with the rest of the page for the main thread.
 * During server rendering the children always render, so the prerendered HTML
 * still carries the whole page for crawlers.
 */
const Deferred: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // A deep link to an in-page anchor (/#solutions) needs its target to exist.
  const [ready, setReady] = React.useState(
    () => isServerRender || (typeof window !== 'undefined' && Boolean(window.location.hash)),
  );
  React.useEffect(() => {
    if (ready) return;
    let done = false;
    const show = () => {
      if (done) return;
      done = true;
      setReady(true);
    };
    const events: (keyof WindowEventMap)[] = ['scroll', 'pointerdown', 'keydown', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, show, { once: true, passive: true }));
    const hasIdle = 'requestIdleCallback' in window;
    const handle = hasIdle ? window.requestIdleCallback(show, { timeout: 2500 }) : window.setTimeout(show, 600);
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, show));
      if (hasIdle && 'cancelIdleCallback' in window) window.cancelIdleCallback(handle as number);
      window.clearTimeout(handle as number);
    };
  }, [ready]);
  return ready ? <>{children}</> : null;
};

const FILM_DWELL_MS = 3600;

function HeroFilm() {
  const [scene, setScene] = useState(0);
  const [bed, setBed] = useState(0);
  const reduced = useReducedMotion();
  const mounted = useRef(false);
  const filmRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: filmRef, offset: ['start end', 'end start'] });
  // Internal depth: the image bed lags the frame, the signal trace drifts ahead.
  // Captions stay at 1x so text never moves against the reader.
  const mediaY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [26, -26]);
  const signalY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [-10, 10]);

  useEffect(() => {
    if (reduced) return;
    const timer = window.setInterval(() => setScene((value) => (value + 1) % SYSTEMS.length), FILM_DWELL_MS);
    return () => window.clearInterval(timer);
  }, [reduced]);

  const current = SYSTEMS[scene];
  const captionTransition = { duration: reduced ? 0 : 0.45, ease: EASE_OUT };

  return (
    <figure className="nahafilm" ref={filmRef}>
      <motion.div className="nahafilm-media" aria-hidden="true" style={{ y: mediaY }}>
        {reduced ? (
          <img src={SYSTEMS[0].image} alt="" className="nahafilm-scene is-active" loading="eager" decoding="async" />
        ) : (
          <>
            {/* Bed: the last settled scene, always fully opaque, so a dissolve
                never passes through an empty grey frame. */}
            <img src={SYSTEMS[bed].image} alt="" className="nahafilm-scene nahafilm-bed" loading="lazy" decoding="async" />
            <motion.img
              key={scene}
              src={current.image}
              alt=""
              className="nahafilm-scene nahafilm-subject"
              initial={mounted.current ? { opacity: 0, scale: 1.06 } : false}
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                opacity: { duration: 1.05, ease: [0.4, 0, 0.2, 1] },
                scale: { duration: FILM_DWELL_MS / 1000 + 1.4, ease: 'linear' },
              }}
              onAnimationComplete={() => {
                mounted.current = true;
                setBed(scene);
              }}
              loading={scene === 0 ? 'eager' : 'lazy'}
              decoding="async"
            />
          </>
        )}
        <div className="nahafilm-wash" />
        <div className="nahafilm-grid" />
        <motion.svg className="nahafilm-signal" viewBox="0 0 1000 560" preserveAspectRatio="none" style={{ y: signalY }}>
          <path d="M75 465 C280 350 330 230 515 280 C680 325 710 165 920 85" />
          <path d="M120 105 C285 145 340 315 510 300 C700 280 735 400 900 420" />
          <circle cx="515" cy="280" r="7" />
        </motion.svg>
      </motion.div>

      <div className="nahafilm-topline">
        <span>NAHALABS / REAL-WORLD INTELLIGENCE</span>
      </div>

      <div className="nahafilm-bottom">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={scene}
            initial={{ opacity: 0, y: reduced ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : -10 }}
            transition={captionTransition}
          >
            <p className="nahafilm-eyebrow">{current.eyebrow}</p>
            <p className="nahafilm-title">{current.name}</p>
          </motion.div>
        </AnimatePresence>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={scene}
            className="nahafilm-flow"
            initial={{ opacity: 0, y: reduced ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : -10 }}
            transition={{ ...captionTransition, delay: reduced ? 0 : 0.05 }}
          >
            <span>{current.flow}</span>
            <span className="nahafilm-arrow">&#8599;</span>
          </motion.div>
        </AnimatePresence>
      </div>

      <figcaption className="sr-only">
        NahaLabs intelligence systems across hospitality, freight, infrastructure and commercial revenue operations.
      </figcaption>
    </figure>
  );
}

function SignalField() {
  return (
    <div className="signal-field" aria-label="Signals flowing into the NahaLabs intelligence layer">
      <div className="signal-inputs">
        {SIGNALS.map((signal) => (
          <span key={signal}>{signal}</span>
        ))}
      </div>
      <div className="signal-core">
        <div className="signal-ring signal-ring-one" />
        <div className="signal-ring signal-ring-two" />
        <div className="signal-core-mark">N</div>
        <div className="signal-core-caption">NAHALABS ENGINE</div>
      </div>
      <div className="signal-outputs">
        {OUTPUTS.map((output) => (
          <span key={output}>{output}</span>
        ))}
      </div>
    </div>
  );
}

export const LightHome: React.FC<HomeProps> = ({ onStartConversation }) => {
  const reduced = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const filmY = useTransform(scrollYProgress, [0, 1], [0, -44]);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, 26]);

  return (
    <div className="light-home">
      <main>
        <HeroScroll onStartConversation={onStartConversation} />
        <Deferred>
        <section id="hero" className="nh-section nh-hero" data-tone="light" ref={heroRef}>
          <div className="nh-aurora" aria-hidden="true">
            <span className="nh-aurora-blob nh-aurora-b1" />
            <span className="nh-aurora-blob nh-aurora-b2" />
            <span className="nh-aurora-blob nh-aurora-b3" />
          </div>
          <DotPattern className="nh-hero-dots" />
          <div className="wrap">
            <motion.div className="nh-hero-copy" style={reduced ? undefined : { y: copyY }}>
              <motion.p
                className="nh-eyebrow"
                initial={{ opacity: 0, y: reduced ? 0 : 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduced ? 0 : 0.7, ease: EASE_OUT }}
              >
                Intelligent systems for revenue protection &amp; recovery
              </motion.p>
              <h1 className="nh-display">
                <TextAnimate as="span" className="nh-display-line" text="We engineer systems that " delay={reduced ? 0 : 0.12} />
                <TextAnimate as="span" className="nh-display-line nh-display-accent" text="protect and recover revenue for businesses." by="word" delay={reduced ? 0 : 0.42} stagger={0.07} />
              </h1>
              <motion.p
                className="nh-hero-lede"
                initial={{ opacity: 0, y: reduced ? 0 : 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduced ? 0 : 0.7, delay: reduced ? 0 : 0.56, ease: EASE_OUT }}
              >
                NahaLabs is a revenue protection and recovery company. We find the money your business is losing and bring it back.
              </motion.p>
              <motion.div
                className="nh-hero-actions"
                initial={{ opacity: 0, y: reduced ? 0 : 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduced ? 0 : 0.7, delay: reduced ? 0 : 0.72, ease: EASE_OUT }}
              >
                <Magnetic strength={4}>
                  <Button type="button" onClick={onStartConversation}>
                    Discuss my business problem
                  </Button>
                </Magnetic>
                <Magnetic>
                  <ButtonLink href="#systems" variant="secondary">
                    Explore our systems <ArrowRight size={17} strokeWidth={1.5} aria-hidden="true" />
                  </ButtonLink>
                </Magnetic>
              </motion.div>
            </motion.div>

            <motion.div className="nh-hero-film" style={reduced ? undefined : { y: filmY }}>
              <motion.div
                initial={{ opacity: 0, y: reduced ? 0 : 28, scale: reduced ? 1 : 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: reduced ? 0 : 0.9, delay: reduced ? 0 : 0.3, ease: EASE_OUT }}
              >
                <HeroFilm />
              </motion.div>
            </motion.div>
          </div>

          <motion.div
            className="nh-hero-signals"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: reduced ? 0 : 0.9, delay: reduced ? 0 : 1.1 }}
          >
            <div className="wrap nh-hero-signals-inner">
              <span className="nh-hero-signals-label">Signals we connect</span>
              <Marquee duration={38} className="nh-hero-signals-marquee">
                {SIGNALS.map((signal) => (
                  <span key={signal} className="nh-hero-signal-chip">{signal}</span>
                ))}
              </Marquee>
            </div>
          </motion.div>
        </section>

        <IndustryChooser />

        <section className="nh-proof" data-tone="light" aria-label="How an engagement works">
          <div className="wrap nh-proof-grid">
            {[
              ['Start with the bottleneck.', 'We map one workflow and agree what an improvement would mean before proposing a build.'],
              ['Inspect the work.', 'The working systems make the approach visible. They are engineering work, not paid-client case studies.'],
              ['Decide on evidence.', 'Scope, integrations, data access and success measures are agreed before a production commitment.'],
            ].map(([title, body]) => (
              <Reveal key={title} className="nh-proof-item">
                <h2 className="nh-proof-heading">{title}</h2>
                <p className="nh-proof-label">{body}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="solutions" className="nh-section nh-section-tight nh-intro" data-tone="light">
          <div className="wrap nh-two-col">
            <Reveal>
              <p className="nh-kicker">THE PROBLEM</p>
              <h2 className="nh-heading-xl">Your business already has the signals.</h2>
            </Reveal>
            <Reveal className="nh-intro-copy nh-reveal-delay-1">
              <p>
                Most companies already pay for the software, data and people required to run the operation. What is missing is often the intelligence between those systems.
              </p>
              <p>
                We engineer that layer - around your workflows, your commercial rules and the outcome that matters.
              </p>
              <a href="#approach" className="nh-text-link">
                See how we work <ArrowRight size={17} strokeWidth={1.5} aria-hidden="true" />
              </a>
            </Reveal>
          </div>
          <div className="wrap">
            <Reveal className="nh-claims-photo">
              <img src="/assets/images/nahalabs-badge.png" alt="NahaLabs brand mark" loading="lazy" decoding="async" width="1200" height="1200" />
            </Reveal>
          </div>
        </section>

        <section id="systems" className="nh-section nh-systems" data-tone="light">
          <div className="wrap">
            <div className="nh-section-head">
              <div>
                <p className="nh-kicker">SYSTEMS</p>
                <h2 className="nh-heading-xl">Real workflows. Work you can inspect.</h2>
              </div>
              <p>
                Explore the working systems. Each starts with a specific business problem; production scope is agreed separately.
              </p>
            </div>

            <div className="nh-system-list">
              {SOLUTIONS.map((system, index) => (
                <Reveal key={system.name} as="article" id={system.name.toLowerCase()} className="nh-system-row">
                  <div className={`nh-system-image ${index % 2 ? 'nh-system-image-right' : ''}`}>
                    <picture>
                      {system.still && <source media="(prefers-reduced-motion: reduce)" srcSet={system.still} />}
                      <img src={system.image} alt={system.alt} loading="lazy" decoding="async" width="1280" height="960" />
                    </picture>
                    {!system.selfLabelled && <div className="nh-image-label">{system.flow}</div>}
                  </div>
                  <div className={`nh-system-copy${system.selfLabelled ? ' nh-system-copy-selflabelled' : ''}`}>
                    <div className="nh-system-meta">
                      <span>{system.eyebrow}</span>
                      {system.status && <span className="product-status">{system.status}</span>}
                    </div>
                    {/* The artwork already carries the name, so it is kept for screen
                        readers only instead of being printed twice on the card. */}
                    <h3 className={system.selfLabelled ? 'sr-only' : undefined}>{system.name}</h3>
                    <p className="nh-system-title">{system.title}</p>
                    <p className="nh-system-description">{system.description}</p>
                    <a href={system.href ?? (system.name === 'RevUp' ? '/revup' : '#contact')} className="nh-text-link">
                      {system.cta ?? (system.name === 'RevUp' ? 'Explore RevUp' : 'Discuss this system')} <ArrowUpRight size={17} strokeWidth={1.5} aria-hidden="true" />
                    </a>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section id="training" className="nh-section nh-training" data-tone="light">
          <div className="wrap">
            <Reveal className="nh-training-grid">
              <div>
                <p className="nh-kicker">AI TRAINING</p>
                <h2 className="nh-heading-xl">Workshops that teach your team to use AI on real work.</h2>
                <p className="nh-training-copy">
                  Workshops and training programmes for businesses. Data analytics and AI sessions for managers and teams, built around your own operation rather than a generic slide deck.
                </p>
                <a href="#contact" className="nh-text-link">
                  Discuss training for your team <ArrowUpRight size={17} strokeWidth={1.5} aria-hidden="true" />
                </a>
              </div>
              <figure className="nh-past-client">
                <figcaption className="nh-kicker">PAST CLIENT</figcaption>
                <p className="nh-past-client-name">Timberland South Africa</p>
                <p className="nh-past-client-line">At NahaLabs, we delivered a data analytics and AI session for Timberland South Africa's regional and branch managers in April 2025.</p>
              </figure>
            </Reveal>
          </div>
        </section>

        <section className="nh-section nh-signals" data-tone="light">
          <div className="wrap">
            <Reveal className="nh-signals-head">
              <p className="nh-kicker">THE INTELLIGENCE LAYER</p>
              <h2 className="nh-heading-xl">Connect what you already have. Act on what it tells you.</h2>
              <p>
                NahaLabs does not need to replace every system in your business. We connect the signals, apply the rules and models that matter, then return something operational: a decision, probability, alert or action.
              </p>
            </Reveal>
            <Reveal className="nh-reveal-delay-1">
              <SignalField />
            </Reveal>
          </div>
        </section>

        <PinnedStory />

        <section id="approach" className="nh-section nh-approach" data-tone="light">
          <div className="wrap">
            <Reveal className="nh-section-head">
              <div>
                <p className="nh-kicker">THE METHOD</p>
                <h2 className="nh-heading-xl">Find it. Build it. Put it to work.</h2>
              </div>
              <p>Fixed scope. Real data. A hard line between what sounds impressive and what improves the operation.</p>
            </Reveal>

            <div className="nh-method-grid">
              {[
                ['01', 'Diagnosis', 'What is actually broken?', 'Audit the workflow, quantify the friction and establish whether the problem deserves an intelligent system.'],
                ['02', 'Prototype', 'What should the system do?', 'Build against real or sampled data and test the core decisions, integrations and operator experience.'],
                ['03', 'Production', 'How does it run?', 'Deploy the hardened system with monitoring, documentation, handover and a defined support window.'],
              ].map(([number, title, question, body]) => (
                <Reveal key={number} as="article" className={`nh-method-item${number === '02' ? ' nh-reveal-delay-1' : number === '03' ? ' nh-reveal-delay-2' : ''}`}>
                  <div className="nh-method-number">{number}</div>
                  <h3>{title}</h3>
                  <p className="nh-method-question">{question}</p>
                  <p>{body}</p>
                </Reveal>
              ))}
            </div>

            <Reveal className="nh-method-foot">
              <p>We do not sell AI for its own sake. When intelligence is not the right tool, we tell you.</p>
              <Button type="button" onClick={onStartConversation}>
                Discuss my business problem <ArrowRight size={16} />
              </Button>
            </Reveal>
          </div>
        </section>

        <section id="about" className="nh-section nh-about" data-tone="light">
          <div className="wrap nh-about-grid">
            <Reveal>
              <p className="nh-kicker">NAHALABS</p>
              <h2 className="nh-heading-xl">Co-founder-led engineering from Johannesburg.</h2>
            </Reveal>
            <Reveal className="nh-about-copy nh-reveal-delay-1">
              <p className="nh-about-lede">Too sophisticated for off-the-shelf software. Too specific for generic consulting. Too valuable to keep doing manually.</p>
              <p>NahaLabs is built around one simple idea: the best intelligent systems are not the ones with the most features. They are the ones attached to a real commercial bottleneck, integrated into the operation and measured against an outcome.</p>
              <div className="nh-cofounders">
                <h3>Co-founders</h3>
                <p>Thabiso Naha</p>
                <p>Bongeka Mama</p>
              </div>
              <a href="/about" className="nh-text-link">
                Meet the founders <ArrowUpRight size={17} strokeWidth={1.5} aria-hidden="true" />
              </a>
            </Reveal>
          </div>
        </section>

        <section className="nh-section nh-faq" data-tone="light">
          <div className="wrap nh-faq-grid">
            <Reveal>
              <p className="nh-kicker">QUESTIONS</p>
              <h2 className="nh-heading-xl">The useful questions first.</h2>
            </Reveal>
            <Reveal className="nh-faq-list nh-reveal-delay-1">
              {FAQS.map((item) => (
                <details key={item.q}>
                  <summary>
                    <span>{item.q}</span>
                    <ChevronDown size={18} strokeWidth={1.5} aria-hidden="true" />
                  </summary>
                  <p>{item.a}</p>
                </details>
              ))}

              <div className="nh-faq-more">
                <p className="nh-kicker">DETAILED ANSWERS</p>
                <ul>
                  <li><a href="/answers/why-your-website-is-not-getting-enquiries">Why your website is not getting enquiries</a></li>
                  <li><a href="/answers/what-a-website-audit-actually-checks">What a website audit actually checks</a></li>
                  <li><a href="/answers/why-is-my-business-not-showing-on-google-maps">Why is my business not showing on Google Maps?</a></li>
                  <li><a href="/answers/how-to-follow-up-on-a-quote">How to follow up on a quote without annoying the customer</a></li>
                  <li><a href="/answers/whatsapp-booking-system-cost-south-africa">How much does a WhatsApp booking system cost in South Africa?</a></li>
                </ul>
              </div>
            </Reveal>
          </div>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(homeFaqJsonLd()).replace(/</g, '\\u003c') }}
          />
        </section>

        <section className="nh-section" data-tone="light" aria-label="Where we work">
          <div className="wrap">
            <Reveal>
              <h2 className="nh-heading-xl">Where we work</h2>
              <p>We take on work in four places, and each one has a page of its own.</p>
              <div className="nh-faq-more">
                <ul>
                  <li><a href="/locations/johannesburg">Johannesburg</a></li>
                  <li><a href="/locations/soweto">Soweto</a></li>
                  <li><a href="/locations/gauteng">Gauteng</a></li>
                  <li><a href="/locations/lesotho">Lesotho</a></li>
                </ul>
              </div>
            </Reveal>
          </div>
        </section>

        <section className="nh-cta" data-tone="light">
          <Reveal className="wrap">
            <p className="nh-kicker">THE NEXT MOVE</p>
            <h2>Start with one workflow. Know what to build next.</h2>
            <Button type="button" onClick={onStartConversation}>
              Discuss my business problem <ArrowRight size={20} strokeWidth={1.5} />
            </Button>
          </Reveal>
        </section>

        <div className="nh-contact-shell">
          <ContactSection />
        </div>
        </Deferred>
      </main>
    </div>
  );
};
