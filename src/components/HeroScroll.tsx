import React, { useEffect, useRef, useState } from 'react';
import '../hero-scroll.css';

const COIN_COUNT = 9;
const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

interface HeroScrollProps {
  onStartConversation: () => void;
}

/**
 * Parallax scroll hero. Layers (far skyline, mid skyline, logo mark, coins, mist)
 * move at different rates on a shared scroll progress value. Motion-off users get
 * a complete static composition. Light/Dark toggle changes the scene tone only.
 */
export const HeroScroll: React.FC<HeroScrollProps> = ({ onStartConversation }) => {
  const heroRef = useRef<HTMLElement>(null);
  const farRef = useRef<HTMLDivElement>(null);
  const midRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const beatRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const coinRefs = useRef<(HTMLImageElement | null)[]>([]);
  const [tone, setTone] = useState<'dark' | 'light'>('light');
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    let ticking = false;
    const draw = () => {
      ticking = false;
      const vh = window.innerHeight;
      const w = window.innerWidth;
      const rect = hero.getBoundingClientRect();
      const span = Math.max(1, hero.offsetHeight - vh);
      const p = reduced ? 0 : clamp(-rect.top / span);
      const k = vh / 800;
      const st = stageRef.current;
      if (st) {
        if (reduced) { st.style.position = 'relative'; st.style.top = ''; st.style.bottom = ''; st.style.width = ''; }
        else if (rect.top <= 0 && rect.bottom >= vh) { st.style.position = 'fixed'; st.style.top = '72px'; st.style.bottom = ''; st.style.width = '100%'; }
        else if (rect.top > 0) { st.style.position = 'absolute'; st.style.top = '72px'; st.style.bottom = ''; st.style.width = '100%'; }
        else { st.style.position = 'absolute'; st.style.top = ''; st.style.bottom = '0'; st.style.width = '100%'; }
      }
      const set = (el: HTMLElement | null, t: string) => { if (el) el.style.transform = t; };
      set(farRef.current, `translate3d(0,${p * -40 * k}px,0) scale(${1 + p * 0.04})`);
      set(midRef.current, `translate3d(0,${p * -120 * k}px,0) scale(${1 + p * 0.1})`);
      set(markRef.current, `translate3d(0,${p * -60 * k}px,0) scale(${1 + p * 0.18}) rotate(${p * -24}deg)`);
      set(frontRef.current, `translate3d(0,${p * -70 * k}px,0)`);
      if (markRef.current) markRef.current.style.opacity = String(reduced ? 0.3 : 0.22 + 0.78 * clamp(p / 0.5));
      const c1 = clamp(p / 0.45);
      if (copyRef.current) { copyRef.current.style.opacity = String(1 - c1); copyRef.current.style.transform = `translate3d(0,calc(-50% + ${p * -90 * k}px),0)`; copyRef.current.style.pointerEvents = c1 > 0.8 ? 'none' : 'auto'; }
      const c2 = clamp((p - 0.5) / 0.25);
      if (beatRef.current) { beatRef.current.style.opacity = String(c2); beatRef.current.style.transform = `translate3d(0,${(1 - c2) * 30}px,0)`; }
      if (hintRef.current) hintRef.current.style.opacity = p < 0.04 ? '1' : '0';
      const stageH = vh - 72;
      const cx = w / 2;
      const cy = stageH * 0.44;
      const R = Math.min(w * 0.31, 210) * (1 + p * 0.18);
      coinRefs.current.forEach((el, i) => {
        if (!el) return;
        const a0 = (i / COIN_COUNT) * Math.PI * 2 + 0.4;
        const r = 0.5 + ((i * 37) % 10) / 14;
        const out = p < 0.5 ? clamp(p / 0.5) : clamp(1 - (p - 0.5) / 0.45);
        const ang = a0 + p * 2;
        const dist = R * (1 + out * r * 1.6);
        const x = cx + Math.cos(ang) * dist - 17;
        const y = cy - p * 60 * k + Math.sin(ang) * dist * 0.8 + out * out * 80 * r - 17;
        el.style.opacity = String(reduced ? 0.9 : 0.25 + 0.75 * Math.min(1, out * 3));
        el.style.transform = `translate3d(${x}px,${y}px,0) scale(${0.6 + out * r * 0.8})`;
      });
    };
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(draw); } };
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req);
    draw();
    return () => { window.removeEventListener('scroll', req); window.removeEventListener('resize', req); };
  }, [reduced]);

  return (
    <section
      ref={heroRef}
      id="scroll-hero"
      className={`hs hs-${tone}${reduced ? ' hs-static' : ''}`}
      aria-label="NahaLabs revenue protection and recovery"
    >
      <div className="hs-stage" ref={stageRef}>
        <div className="hs-layer hs-far" ref={farRef} aria-hidden="true"><img src="/hero/far.svg" alt="" width={1600} height={900} /></div>
        <div className="hs-layer hs-mid" ref={midRef} aria-hidden="true"><img src="/hero/mid.svg" alt="" width={1600} height={900} /></div>
        <div className="hs-mark" ref={markRef} aria-hidden="true"><img src="/hero/mark.svg" alt="" width={140} height={140} /></div>
        <div aria-hidden="true">
          {Array.from({ length: COIN_COUNT }).map((_, i) => (
            <img key={i} className="hs-coin" src="/hero/coin.svg" alt="" width={34} height={34} ref={(el) => { coinRefs.current[i] = el; }} />
          ))}
        </div>
        <div className="hs-copy" ref={copyRef}>
          <h2 className="hs-h">We find the money your business is losing and bring it back.</h2>
          <p>NahaLabs is a revenue protection and recovery company in Johannesburg.</p>
          <button type="button" className="hs-cta" onClick={onStartConversation}>Discuss my business problem</button>
          <div className="hs-sign">Thabiso Naha, Co-Founder, NahaLabs</div>
        </div>
        <div className="hs-beat" ref={beatRef} aria-hidden="true"><p>Protect Revenue. <span>Recover Value.</span></p></div>
        <div className="hs-layer hs-front" ref={frontRef} aria-hidden="true"><img src="/hero/mist.svg" alt="" width={1600} height={400} /></div>
        <div className="hs-hint" ref={hintRef} aria-hidden="true">SCROLL</div>
        <button type="button" className="hs-tone" aria-pressed={tone === 'light'} onClick={() => setTone(tone === 'dark' ? 'light' : 'dark')}>
          {tone === 'dark' ? 'Light' : 'Dark'}
        </button>
      </div>
    </section>
  );
};
