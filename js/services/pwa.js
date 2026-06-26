const SERVICE_WORKER_URL = './sw.js';
const SERVICE_WORKER_SCOPE = './';

export function canUseServiceWorker() {
  return typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
}

export async function registerBlockBurstPwa() {
  if (!canUseServiceWorker()) return null;
  const registration = await navigator.serviceWorker.register(SERVICE_WORKER_URL, { scope: SERVICE_WORKER_SCOPE });
  registration.addEventListener('updatefound', () => {
    const worker = registration.installing;
    if (!worker) return;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) {
        window.dispatchEvent(new CustomEvent('blockburst:pwa-update-ready', { detail: { registration } }));
      }
    });
  });
  return registration;
}

if (typeof window !== 'undefined') {
  window.addEventListener('load', () => {
    registerBlockBurstPwa().catch(() => null);
  }, { once: true });
}
