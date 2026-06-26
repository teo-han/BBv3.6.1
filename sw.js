const APP_VERSION = 'block-burst-v3-6-premium-pwa-2026-06-22';
const PRECACHE_NAME = `${APP_VERSION}-precache`;
const RUNTIME_NAME = `${APP_VERSION}-runtime`;
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./offline.html",
  "./manifest.webmanifest",
  "./browserconfig.xml",
  "./css/main.css",
  "./js/app/pwaHistoryRouter.js",
  "./js/core/adventureProgress.js",
  "./js/core/analyzer.js",
  "./js/core/constants.js",
  "./js/core/dda.js",
  "./js/core/levels.js",
  "./js/core/rng.js",
  "./js/core/rules.js",
  "./js/core/shapes.js",
  "./js/core/state.js",
  "./js/engine/blockAnalyzer.js",
  "./js/engine/blockBoostEngine.js",
  "./js/engine/blockDdaPolicy.js",
  "./js/engine/blockEngineFacade.js",
  "./js/engine/blockFeatureExtractor.js",
  "./js/engine/blockHintSolver.js",
  "./js/engine/blockPieceGenerator.js",
  "./js/engine/blockPlayerModel.js",
  "./js/engine/blockRules.js",
  "./js/engine/blockScoringPolicy.js",
  "./js/engine/blockSearch.js",
  "./js/engine/blockStateReducer.js",
  "./js/engine/blockTelemetry.js",
  "./js/engine/blockTuning.js",
  "./js/engine/boardMask.js",
  "./js/engine/shapePlacementCache.js",
  "./js/input/dragController.js",
  "./js/input/dragStateMachine.js",
  "./js/input/pointerTracker.js",
  "./js/input/snapCalculator.js",
  "./js/main.js",
  "./js/render/animationScheduler.js",
  "./js/render/blockSkin.js",
  "./js/render/effectTiers.js",
  "./js/render/effectsLayer.js",
  "./js/render/particlePool.js",
  "./js/render/renderer.js",
  "./js/render/visualRng.js",
  "./js/services/audio.js",
  "./js/services/dailyService.js",
  "./js/services/rewardService.js",
  "./js/services/storage.js",
  "./js/ui/accessibilitySettings.js",
  "./js/ui/components.js",
  "./js/ui/hud.js",
  "./js/ui/i18n.js",
  "./js/ui/layoutMetrics.js",
  "./js/ui/listenerBag.js",
  "./js/ui/screens/adventureMapScreen.js",
  "./js/ui/screens/dailyScreen.js",
  "./js/ui/screens/homeScreen.js",
  "./js/ui/screens/levelDetailScreen.js",
  "./js/ui/screens/modeScreen.js",
  "./js/ui/screens/resultScreen.js",
  "./js/ui/screens/rewardScreen.js",
  "./js/ui/screens/settingsScreen.js",
  "./js/ui/screens/themeScreen.js",
  "./js/ui/themeManager.js",
  "./js/ui/themeTokens.js",
  "./assets/icons/apple-touch-icon.png",
  "./assets/icons/favicon-32x32.png",
  "./assets/icons/icon-1024x1024.png",
  "./assets/icons/icon-128x128.png",
  "./assets/icons/icon-144x144.png",
  "./assets/icons/icon-150x150.png",
  "./assets/icons/icon-152x152.png",
  "./assets/icons/icon-180x180.png",
  "./assets/icons/icon-192x192.png",
  "./assets/icons/icon-256x256.png",
  "./assets/icons/icon-32x32.png",
  "./assets/icons/icon-384x384.png",
  "./assets/icons/icon-48x48.png",
  "./assets/icons/icon-512x512.png",
  "./assets/icons/icon-72x72.png",
  "./assets/icons/icon-96x96.png",
  "./assets/icons/icon.svg",
  "./assets/icons/maskable-icon-1024x1024.png",
  "./assets/icons/maskable-icon-192x192.png",
  "./assets/icons/maskable-icon-512x512.png",
  "./assets/icons/mstile-150x150.png"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(PRECACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key !== PRECACHE_NAME && key !== RUNTIME_NAME)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstPage(request));
    return;
  }

  event.respondWith(cacheFirstAsset(request));
});

async function networkFirstPage(request) {
  const cache = await caches.open(RUNTIME_NAME);
  try {
    const fresh = await fetch(request);
    if (fresh && fresh.ok) cache.put(request, fresh.clone());
    return fresh;
  } catch (error) {
    return await caches.match(request)
      || await caches.match('./index.html')
      || await caches.match('./offline.html');
  }
}

async function cacheFirstAsset(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const cache = await caches.open(RUNTIME_NAME);
  try {
    const fresh = await fetch(request);
    if (fresh && fresh.ok) cache.put(request, fresh.clone());
    return fresh;
  } catch (error) {
    const accept = request.headers.get('accept') || '';
    if (accept.includes('text/html')) return await caches.match('./offline.html');
    throw error;
  }
}
