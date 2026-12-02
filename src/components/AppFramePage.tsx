import React, { useEffect, useState } from 'react';
import { CompanyChannels } from './CompanyChannels';

export const LIVE_APPS: { path: string; name: string; url: string; notice?: string; linkOut?: boolean }[] = [
  { path: '/railwatch', name: 'RailWatch', url: 'https://railwatch.nahalabs.co.za/' },
  { path: '/cargo-iq', name: 'CargoIQ', url: 'https://cargoiq.nahalabs.co.za/', linkOut: true },
  { path: '/nutri-tummies', name: 'Nutri Tummies', url: 'https://nutri.nahalabs.co.za/' },
  {
    path: '/netpulse',
    name: 'NetPulse',
    url: 'https://netpulse.nahalabs.co.za/',
    notice:
      'Free to explore with sample data. Fictional records. Do not upload real customer data yet.',
  },
];

type LiveApp = (typeof LIVE_APPS)[number];

export const AppFramePage: React.FC<{ app: LiveApp }> = ({ app }) => {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    document.title = `${app.name} | NahaLabs`;
    setLoaded(false);
  }, [app.name]);
  return (
    <main className="flex h-[100dvh] min-h-0 flex-col bg-white text-[#0B0E10]">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-0 border-b border-[#dce2dc] px-4 py-2 text-sm">
        <div className="flex min-w-0 items-center gap-3">
          <a href="/" aria-label="NahaLabs home" className="shrink-0">
            <img src="/nahalabs-logo.svg" alt="NahaLabs" className="h-6 w-auto max-w-[130px]" />
          </a>
          <a href="/" className="whitespace-nowrap py-2 underline underline-offset-4">
            &larr; Back to NahaLabs
          </a>
        </div>
        <h1 className="hidden truncate font-medium sm:block">{app.name}</h1>
        <a href={app.url} target="_blank" rel="noopener noreferrer" className="shrink-0 underline underline-offset-4 py-2">
          Open directly
        </a>
      </div>
      <div className="shrink-0 border-b border-[#dce2dc] bg-white px-4 py-1"><CompanyChannels /></div>
      {app.notice && (
        <p role="note" className="shrink-0 border-b border-[#dce2dc] bg-[#f4f7f4] px-4 py-2 text-xs text-[#33403a]">
          {app.notice}
        </p>
      )}
      <div className="relative min-h-0 w-full flex-1 bg-white">
        {!loaded && !app.linkOut && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white text-sm text-[#33403a]">
            Loading {app.name}&hellip;
          </div>
        )}
        {app.linkOut ? (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-white px-6 text-center">
            <h2 className="text-xl font-semibold">{app.name} opens in its own window</h2>
            <p className="max-w-md text-sm text-[#33403a]">
              For your security, {app.name} protects your sign-in and records by not running inside another page.
            </p>
            <a
              href={app.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-[#0B0E10] px-5 py-3 text-sm font-medium text-white"
            >
              Open {app.name}
            </a>
          </div>
        ) : (
        <iframe
          src={app.url}
          title={app.name}
          onLoad={() => setLoaded(true)}
          className="h-full w-full border-0 bg-white"
          allow="fullscreen; clipboard-write"
        />
        )}
      </div>
    </main>
  );
};
