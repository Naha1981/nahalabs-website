import '@fontsource-variable/geist';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
// Ensure window.fetch can be assigned by third-party polyfills/harnesses without throwing
try {
  const originalFetch = window.fetch;
  let currentFetch = originalFetch;
  Object.defineProperty(window, 'fetch', {
    configurable: true,
    enumerable: true,
    get() {
      return currentFetch;
    },
    set(v) {
      currentFetch = v;
    },
  });
} catch {
  // Safe ignore if environment prohibits property redefinition
}

import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './light-home.css';
import './theme-dark.css';
import './design.css';
import './motion.css';

// Section reveals only hide content when the browser can reveal it again.
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('js-reveal');
}

import { registerWebMcpTools } from './lib/webmcp';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Expose the two existing forms to AI agents (no-op where WebMCP is unavailable).
registerWebMcpTools();
