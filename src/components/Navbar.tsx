import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '../lib/theme';
import { Button } from './Button';
import { ScrollProgress } from './ScrollProgress';

interface NavbarProps {
  onNavigate: (sectionId: string) => void;
}

const LINKS = [
  { id: 'industry', label: 'Your industry' },
  { id: 'solutions', label: 'Solutions' },
  { id: 'about', label: 'About' },
];

// Separate pages (not sections of the home page).
const PAGES = [
  { href: '/store/', label: 'Store' },
  { href: '/insights', label: 'Insights' },
];

const PRODUCTS = [
  { href: '/#flavourly', label: 'Flavourly', note: 'Restaurant Revenue OS' },
  { href: '/revup', label: 'RevUp', note: 'WhatsApp enquiries & bookings' },
  { href: '/cargo-iq', label: 'CargoIQ', note: 'Freight evidence and dispute intelligence' },
  { href: '/netpulse', label: 'NetPulse', note: 'Network inventory clean-up' },
  { href: '/smile-bridge', label: 'Smile Bridge', note: 'Patient conversion for dental practices' },
  { href: '/railwatch', label: 'RailWatch', note: 'Rail freight visibility' },
];

export const Navbar: React.FC<NavbarProps> = ({ onNavigate }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [theme, setThemeValue] = useTheme();
  const dark = theme === 'dark';
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [productsOpen, setProductsOpen] = useState(false);
  const [mobileProductsOpen, setMobileProductsOpen] = useState(false);
  const productsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!productsOpen) return;
    const onDown = (e: MouseEvent) => {
      if (productsRef.current && !productsRef.current.contains(e.target as Node)) setProductsOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProductsOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [productsOpen]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 24);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Escape closes the menu and returns focus to its trigger; resizing to
  // desktop closes it so it can never be stranded open.
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        toggleRef.current?.focus();
      }
    };
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [mobileMenuOpen]);

  const go = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate(id);
  };

  const solid = isScrolled || mobileMenuOpen;

  return (
    <header
      id="main-navbar"
      data-tone="light"
      className={`fixed top-0 left-0 right-0 z-50 text-[#0B0E10] transition-[background-color,border-color] duration-300 border-b ${
        solid ? 'bg-[#F2F4F7]/95 backdrop-blur-md border-[#D1D5DB]' : 'bg-[#F2F4F7]/90 backdrop-blur-sm border-transparent'
      }`}
    >
      <ScrollProgress />
      <div className="wrap flex items-center justify-between h-[var(--header-h)]">
        <a
          href="#hero"
          onClick={(e) => go(e, 'hero')}
          className="inline-flex items-center rounded-lg shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#355241]"
          aria-label="NahaLabs home"
        >
          <img
            src="/nahalabs-logo.svg"
            alt="NahaLabs — Intelligent Systems Engineering"
            width={520}
            height={120}
            className="block h-9 sm:h-10 w-auto max-w-[210px] object-contain"
          />
        </a>

        <nav aria-label="Primary" className="hidden lg:flex items-center gap-6 xl:gap-8 text-button">
          {LINKS.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              onClick={(e) => go(e, l.id)}
              className="min-h-12 inline-flex items-center px-1 text-sm font-medium text-[#323A42] hover:text-[#0B0E10] transition-colors"
            >
              {l.label}
            </a>
          ))}
          {PAGES.map((p) => (
            <a key={p.href} href={p.href} className="min-h-12 inline-flex items-center px-1 text-sm font-medium text-[#323A42] hover:text-[#0B0E10] transition-colors">
              {p.label}
            </a>
          ))}
        </nav>

        <div className="hidden lg:flex items-center">
          <Button
            id="nav-contact-cta"
            variant="primary"
            onClick={(e) => go(e, 'contact')}
          >
            Start a Conversation
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setThemeValue(dark ? 'light' : 'dark')}
          aria-pressed={dark}
          aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="theme-toggle ml-auto mr-1 lg:ml-6 lg:mr-0 w-11 h-11 inline-flex items-center justify-center rounded-lg text-[#323A42] hover:text-[#0B0E10] border border-transparent"
        >
          {dark ? <Sun className="w-5 h-5" aria-hidden="true" /> : <Moon className="w-5 h-5" aria-hidden="true" />}
        </button>

        <button
          ref={toggleRef}
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="lg:hidden -mr-2 w-11 h-11 inline-flex items-center justify-center rounded-lg text-[#323A42] hover:text-[#0B0E10] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#355241]"
          aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-menu"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" aria-hidden="true" /> : <Menu className="w-6 h-6" aria-hidden="true" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div id="mobile-menu" className="lg:hidden border-t border-[#D1D5DB] bg-[#F2F4F7]">
          <nav aria-label="Mobile" className="wrap py-4 flex flex-col">
            {LINKS.map((l) => (
              <a
                key={l.id}
                href={`#${l.id}`}
                onClick={(e) => go(e, l.id)}
                className="min-h-12 flex items-center text-base text-[#0B0E10] border-b border-[#D1D5DB]"
              >
                {l.label}
              </a>
            ))}
            {PAGES.map((p) => (
              <a
                key={p.href}
                href={p.href}
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-12 flex items-center text-body text-fg border-b border-line"
              >
                {p.label}
              </a>
            ))}
            <Button
              variant="primary"
              onClick={(e) => go(e, 'contact')}
              className="mt-5 mb-2 w-full"
            >
              Start a Conversation
            </Button>
          </nav>
        </div>
      )}
    </header>
  );
};
