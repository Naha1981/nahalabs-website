import React, { useEffect, useRef, useState } from 'react';

const STAGES = [
  { n: '01', name: 'Ingestion', title: 'Bring in what you already have.', body: 'Spreadsheets, inboxes, PDFs, ERP exports and call notes are read as they are. Nothing has to be re-keyed or replaced first.' },
  { n: '02', name: 'Analysis', title: 'Find the pattern and the gap.', body: 'Rules and models run over the records to surface what repeats, what is missing and where money or time leaks.' },
  { n: '03', name: 'Verification', title: 'Check it against the source.', body: 'Every finding is traced back to the document or event it came from. What cannot be traced is marked as unproven.' },
  { n: '04', name: 'Decision', title: 'Return something you can act on.', body: 'A decision, an alert or a next step, written for the person who has to act on it, with the reason attached.' },
  { n: '05', name: 'Evidence', title: 'Keep the record.', body: 'A dated, attributed trail of what was seen and decided, so a dispute is settled by documents rather than memory.' },
];

/**
 * One pinned story section. Desktop with motion allowed: the section pins while the
 * five stages step on scroll (normal scroll speed, no hijack). Phones and reduced
 * motion get the same five stages as a plain stacked list.
 */
export const PinnedStory: React.FC = () => {
  const root = useRef<HTMLElement | null>(null);
  const [active, setActive] = useState(0);
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const mq = window.matchMedia('(min-width: 900px) and (prefers-reduced-motion: no-preference)');
    let cleanup = () => {};
    let cancelled = false;
    const setup = async () => {
      cleanup();
      cleanup = () => {};
      if (!mq.matches) { setPinned(false); return; }
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
      if (cancelled || !mq.matches) return;
      gsap.registerPlugin(ScrollTrigger);
      setPinned(true);
      const st = ScrollTrigger.create({
        trigger: el,
        start: 'top top+=72',
        end: () => `+=${window.innerHeight * 0.55 * STAGES.length}`,
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        onUpdate: (self) => setActive(Math.min(STAGES.length - 1, Math.floor(self.progress * STAGES.length))),
      });
      cleanup = () => { st.kill(); };
    };
    setup();
    const onChange = () => { setup(); };
    mq.addEventListener('change', onChange);
    return () => { cancelled = true; mq.removeEventListener('change', onChange); cleanup(); };
  }, []);

  return (
    <section id="how-it-works" ref={root} className={`nh-section nh-story${pinned ? ' is-pinned' : ''}`} data-tone="light" aria-labelledby="story-h">
      <div className="wrap">
        <p className="nh-kicker">HOW OUR INTELLIGENCE WORKS</p>
        <h2 id="story-h" className="nh-heading-xl">From raw records to a decision you can defend.</h2>
        <div className="nh-story-body">
          <ol className="nh-story-rail" aria-label="Stages">
            {STAGES.map((s, i) => (
              <li key={s.n} className={pinned && i === active ? 'is-active' : ''}>
                <span className="nh-story-num">{s.n}</span> {s.name}
              </li>
            ))}
          </ol>
          <div className="nh-story-stages">
            {STAGES.map((s, i) => (
              <article key={s.n} className={`nh-story-stage${pinned && i === active ? ' is-active' : ''}`} aria-hidden={pinned && i !== active ? true : undefined}>
                <p className="nh-story-name">{s.n} / {s.name}</p>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </article>
            ))}
          </div>
        </div>
        <div className="nh-story-bar" aria-hidden="true"><span style={{ transform: `scaleX(${pinned ? (active + 1) / STAGES.length : 1})` }} /></div>
      </div>
    </section>
  );
};
