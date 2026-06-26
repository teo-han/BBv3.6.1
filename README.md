# Block Burst — Modular Block Blast Style Game

HTML, CSS ve modern JavaScript ES modules ile yazılmış modüler Block Blast tarzı web oyunu.

Bu sürümde oyun motoru V2'ye yükseltilmiştir: `Uint8Array(8)` bitmask board, gelişmiş analyzer, whole-set search, DDA policy, generator, hint solver, booster policy ve genişletilmiş test paketi içerir.

## Çalıştırma

```bash
python -m http.server 8080
```

Sonra tarayıcıda aç:

```text
http://localhost:8080
```

ES module kullandığı için dosyayı çift tıklamak yerine yerel sunucu önerilir.

## Test

```bash
npm test
```

Test paketleri:

- `tests/engine.test.mjs`
- `tests/rules.v2.test.mjs`
- `tests/analyzer.v2.test.mjs`
- `tests/generator.v2.test.mjs`
- `tests/simulation.v2.test.mjs`
- `tests/state.v2.test.mjs`

## Özellikler

- 8x8 klasik Block Blast oynanışı
- 3 parçalık tray
- Mobil/desktop Pointer Events drag-drop
- Satır/sütun temizleme
- Combo, mega clear, perfect clear
- 100 level + sonsuz mod
- TR/EN dil desteği, varsayılan Türkçe
- LocalStorage kayıt sistemi
- Web Audio ses sistemi
- DDA ayarlardan açılıp kapanabilir
- Boosterlar ayarlardan açılır/kapanır ve varsayılan kapalıdır
- Reklam, ödül, rewarded revive veya ödüllü kurtarma sistemi yoktur

## Motor V2 modülleri

```text
js/engine/boardMask.js
js/engine/blockRules.js
js/engine/blockAnalyzer.js
js/engine/blockSearch.js
js/engine/blockDdaPolicy.js
js/engine/blockPieceGenerator.js
js/engine/blockHintSolver.js
js/engine/blockBoostEngine.js
js/engine/blockScoringPolicy.js
js/engine/blockStateReducer.js
```

Detaylı değişiklik raporu için `ENGINE_V2_REPORT.md` dosyasına bak.

## Engine V3 Upgrade

Bu paket V3 motor revizyonunu içerir. V3 ile reducer gerçek GameEngine akışına bağlandı, generator/search performansı optimize edildi, `shapePlacementCache`, `blockTuning`, `blockEngineFacade` ve V3 testleri eklendi. Boosterlar varsayılan kapalıdır; reklam, ödül veya revive sistemi yoktur.

Doğrulama:

```bash
npm test
```

V3 testlerinde 800 tray probe 0 üretim hatası ve 800/800 whole-set playable sonuçla geçer. Ayrıntılar için `V3_REPORT.md` dosyasına bakın.



## V3.1 UI Redesign

This package includes the V3.1 UI/UX pass. It keeps the V3 engine intact while adding a clearer premium casual visual system, stronger drag preview, rainbow/mega/perfect feedback, reduced-motion support, haptic/effect settings, and mobile layout safeguards. See `UI_REDESIGN_REPORT.md` for implementation evidence and test results.


## Engine / UI V3.2

This package includes the V3.2 DDA, engine and drag/drop pass. It adds player profiling, board/player/session pressure splitting, richer preview data, state-machine drag handling, real low-FX intensity binding, renderer state-mutation cleanup, scheduler-based clear cleanup, and expanded V3.2 tests. See `V3_2_REPORT.md` for evidence.

## V3.3 Final Gameplay Intelligence Update

This version completes the four-phase V3.3 gameplay update: 37-piece reference-inspired shape pool, feature extractor, DDA policy stack, Assist/Neutral/Pressure generator, combo hand scoring, modular drag/snap input, richer preview model, and lightweight local bot simulation smoke tests.

The implementation does not claim to use official Hungry Studio source code or the official Block Blast piece list. It is an original, production-oriented model derived from public gameplay observations and research-backed design constraints.

## V3.4 Phase 2

Adds Home/Continue, Mode Selection, Daily Challenge entry, Theme Selection, and categorized Settings/Accessibility navigation while preserving the V3.3 engine and V3.4 Phase 1 gameplay readability layer.

## V3.4 Final UI/UX Update

This package includes the final V3.4 UI/UX pass:

- token-driven themes
- accessibility hooks
- Home / Modes / Daily / Themes / Settings screens
- richer result/reward screen
- clear/combo/perfect feedback tiers
- low-effects and reduced-motion behavior
- DPR/resize layout helpers and tests

No ads, rewarded videos, revive monetization, or ad SDK logic are included. Boosters remain disabled by default.


## V3.5 Phase 1 — Gameplay Minimal HUD + Lifecycle Hygiene

V3.5 Phase 1 makes the active gameplay screen more board-dominant by removing active-play brand/mode-tab clutter, adding a compact score/best/settings topbar, replacing renderer `innerHTML` clearing with `replaceChildren()`, and adding listener lifecycle cleanup tests. See `V3_5_PHASE1_REPORT.md`.

## V3.5 Phase 2 — Daily / Adventure / Reward Depth

Phase 2 keeps the V3.5 board-dominant gameplay screen intact and deepens progression systems without changing the core 8x8 block puzzle mechanics.

Added:
- Fixed-seed Daily Challenge service (`js/services/dailyService.js`).
- Daily best / streak / reward metadata and UI.
- Adventure chapter map and level node system.
- Level detail modal with objective, difficulty and reward preview.
- Reward summary service for daily, level and run results.
- V3.5 Phase 2 tests for daily seed, adventure progress, reward summary, daily UI flow and adventure map wiring.

No ad SDK, rewarded revive, forced monetization flow or gameplay rule change was added.


## V3.5 Phase 3

Adds a serious QA layer over the previous short simulation smoke test:

- `npm run test:phase3` for bot simulation, generator distribution, V3.5 performance and visual layout contract tests.
- `npm run sim:stress` for a longer DDA on/off stress probe.
- Six bot styles: random, safe, greedyClear, combo, aggressive, holeMaker.
- No gameplay rule changes, no ads, no rewarded video flow, no revive monetization.

## V3.5 Final Premium UX + Deep QA

This build includes the V3.5 final audit layer:

- board-dominant gameplay HUD cleanup
- fixed-seed Daily challenge progression
- Adventure chapter map and level details
- reward summary flow
- stronger long-run bot simulation probes
- DDA on/off balance checks
- generator distribution checks
- visual layout contract tests
- deterministic visual RNG for particles
- screen lifecycle cleanup through ListenerBag
- import/orphan/security/static audit tests

Useful commands:

```bash
npm test
npm run test:phase3
npm run audit
npm run audit:deep
npm run sim:stress
npm run test:syntax
```


## V3.6 Phase 1 — Real Phone PWA Navigation

V3.6 Phase 1 adds native-like PWA routing behavior for Android/browser back actions, removes the redundant Home bottom nav, adds a Home top-right settings button, and improves manifest/theme-color/safe-area integration.

Phase 1 test commands:

```bash
npm run test:phase1
npm run test:syntax
npm run audit
```

Main added file: `js/app/pwaHistoryRouter.js`.

## V3.6 Phase 2 — Gameplay + Modal Copy Polish

Phase 2 removes active-gameplay restart/debug UI, renames player-facing DDA copy to Smart Difficulty / Akıllı zorluk, improves settings toggles, fixes duplicate game-over retry actions, and adds focused V3.6 tests.

Commands:

```bash
npm run test:phase2
npm run test:syntax
npm run audit
```


## V3.6 Real Phone Premium UX

V3.6 is a real-phone UX refinement pass based on Android/PWA screenshots.

Highlights:

- Native-like PWA back behavior through `PwaHistoryRouter`.
- Home bottom navigation removed; settings moved to top-right.
- Active gameplay no longer shows large restart/debug/DDA status text.
- Settings copy uses `Akıllı zorluk` instead of technical `DDA`.
- Game-over duplicate retry action fixed.
- Theme screen now includes live preview and selected-state badges.
- Mode cards now include metadata chips.
- Classic mode record chip reads `saveData.bestEndless`; no static fake record is used.

Useful commands:

```bash
npm test
npm run test:phase1
npm run test:phase2
npm run test:phase3-v36
npm run audit
npm run test:syntax
npm run sim:stress
```
