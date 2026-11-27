export const brandEndpoint = '/.netlify/functions/storefront-brand';

export async function loadOriginBrand(endpoint, signal) {
  const request = new AbortController();
  const abort = () => request.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort, { once: true });
  const timeout = setTimeout(abort, 4000);
  try {
    const response = await fetch(endpoint, { cache: 'no-cache', signal: request.signal });
    if (!response.ok || !response.headers.get('Content-Type')?.includes('application/json')) {
      throw new Error('Store details unavailable');
    }
    const settings = await response.json();
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) throw new Error('Invalid store details');
    return settings;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abort);
  }
}

// Vite emits this dependency-free function in <head>, ahead of the app module.
export function startBrandBootstrap(endpoint, loadBrand, cloudinaryCandidates, widths) {
  if (/^\/(admin|checkout\/delivery)\/?$/.test(location.pathname)) return;
  window.omansInitialBrand = loadBrand(endpoint).then(settings => {
    const candidates = cloudinaryCandidates(settings.heroBackgroundImage, widths);
    if (candidates.length && 'imageSrcset' in HTMLLinkElement.prototype) {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.fetchPriority = 'high';
      link.imageSrcset = candidates.map((url, i) => `${url} ${widths[i]}w`).join(', ');
      link.imageSizes = '100vw';
      document.head.append(link);
    }
    return settings;
  }).catch(() => null);
}
