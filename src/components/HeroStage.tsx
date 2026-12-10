import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { Button, ButtonLink } from './Button';
import { Magnetic } from './magicui/magnetic';
import '../hero-stage.css';

interface HeroStageProps {
  onStartConversation: () => void;
}

const FACTS: Array<[string, string]> = [
  ['Based in', 'Johannesburg, South Africa'],
  ['Focus', 'Revenue protection & recovery'],
  ['Output', 'Decisions, probabilities, evidence'],
];

/**
 * Home hero. Three depth planes move at different rates on one scroll
 * progress value: the glass layers (back), the facade photograph (mid) and the
 * system-output card (front). Copy sits on a fixed plane so type never drifts
 * against the reader. Everything resolves to a static composition under
 * `prefers-reduced-motion` and when JS has not run.
 */
export const HeroStage: React.FC<HeroStageProps> = ({ onStartConversation }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] });

  const backY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [0, -52]);
  const midY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [0, -104]);
  const frontY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [0, -164]);
  const washY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [0, 64]);
  const copyY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [0, 30]);
  const copyFade = useTransform(scrollYProgress, [0, 0.85, 1], reduced ? [1, 1, 1] : [1, 1, 0.55]);

  return (
    <section id="hero" ref={sectionRef} className="nhv" aria-label="NahaLabs revenue protection and recovery">
      <motion.div className="nhv-wash" aria-hidden="true" style={{ y: washY }} />
      <div className="nhv-rule nhv-rule-1" aria-hidden="true" />
      <div className="nhv-rule nhv-rule-2" aria-hidden="true" />

      <div className="wrap nhv-inner">
        <motion.div className="nhv-copy" style={{ y: copyY, opacity: copyFade }}>
          <p className="nh-eyebrow nhv-eyebrow">
            <span className="nhv-eyebrow-mark" aria-hidden="true" />
            Intelligent systems for revenue protection &amp; recovery
          </p>

          <h1 className="nhv-h1">
            <span className="nhv-line"><span className="nhv-line-in">We engineer systems that</span></span>
            <span className="nhv-line nhv-line-accent"><span className="nhv-line-in">protect and recover revenue for businesses.</span></span>
          </h1>

          <p className="nhv-lede">
            NahaLabs is a revenue protection and recovery company. We find the money your business is losing and bring it back.
          </p>

          <div className="nhv-actions">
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
          </div>

          <dl className="nhv-facts">
            {FACTS.map(([label, value]) => (
              <div key={label} className="nhv-fact">
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </motion.div>

        <div className="nhv-stack">
          <motion.figure className="nhv-plane nhv-plane-back" style={{ y: backY }} aria-hidden="true">
            <img src="/assets/images/hero-layers-2026.webp" alt="" width="1400" height="788" loading="eager" decoding="async" />
          </motion.figure>

          <motion.figure className="nhv-plane nhv-plane-mid" style={{ y: midY }}>
            <img
              src="/assets/images/hero-facade-2026.webp"
              alt="Concrete and green aluminium facade of a Johannesburg office tower"
              width="1800" height="1013"
              loading="eager" decoding="async"
            />
          </motion.figure>

          <motion.div className="nhv-plane nhv-plane-front" style={{ y: frontY }}>
            <div className="nhv-card">
              <p className="nhv-card-label">System output</p>
              <ul className="nhv-card-list">
                <li><span>Decision</span><i aria-hidden="true" /></li>
                <li><span>Probability</span><i aria-hidden="true" /></li>
                <li><span>Evidence</span><i aria-hidden="true" /></li>
              </ul>
              <p className="nhv-card-note">Returned by the system, not buried in a dashboard.</p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
