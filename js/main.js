import './services/pwa.js';
import { PwaHistoryRouter } from './app/pwaHistoryRouter.js';
import { GameEngine } from './core/state.js';
import { DragController } from './input/dragController.js';
import { Renderer } from './render/renderer.js';
import { AudioService } from './services/audio.js';
import { StorageService } from './services/storage.js';
import { I18n } from './ui/i18n.js';
import { Hud } from './ui/hud.js';
import { ThemeManager } from './ui/themeManager.js';
import { accessibilityClassList } from './ui/accessibilitySettings.js';
import { setHidden, setPressed } from './ui/components.js';
import { HomeScreen } from './ui/screens/homeScreen.js';
import { ModeScreen } from './ui/screens/modeScreen.js';
import { DailyScreen } from './ui/screens/dailyScreen.js';
import { ThemeScreen } from './ui/screens/themeScreen.js';
import { SettingsScreen } from './ui/screens/settingsScreen.js';
import { ResultScreen } from './ui/screens/resultScreen.js';
import { AdventureMapScreen } from './ui/screens/adventureMapScreen.js';
import { LevelDetailScreen } from './ui/screens/levelDetailScreen.js';
import { buildDailyChallenge, recordDailyResult, startDailyRun } from './services/dailyService.js';
import { recordAdventureResult } from './core/adventureProgress.js';
import { ListenerBag } from './ui/listenerBag.js';

const storage = new StorageService();
let settings = storage.loadSettings();
const saveData = storage.loadProgress();
const streakData = storage.loadStreak();
const achievementsData = storage.loadAchievements();
const i18n = new I18n(settings.language);
const audio = new AudioService(settings);
const themeManager = new ThemeManager();
const appListeners = new ListenerBag();
let resizeFrame = 0;
let toastTimer = 0;
let lastFinalizedRunKey = '';
let routeSync = false;
let appRouter;
const getTodayChallenge = () => buildDailyChallenge(new Date());

applyVisualSettings(settings);
i18n.apply();

const renderer = new Renderer({
  boardEl: document.getElementById('board'),
  trayEl: document.getElementById('tray'),
  floatingLayer: document.getElementById('floatingLayer'),
  settings
});

const engine = new GameEngine({ settings, saveData, storage, audio, i18n });
const hud = new Hud({ engine, i18n });
const screens = {
  home: document.getElementById('homeScreen'),
  modes: document.getElementById('modeScreen'),
  daily: document.getElementById('dailyScreen'),
  themes: document.getElementById('themeScreen'),
  adventure: document.getElementById('adventureScreen'),
  game: document.getElementById('gameShell')
};
const settingsDialog = document.getElementById('settingsDialog');
const pauseDialog = document.getElementById('pauseDialog');
const exitToast = document.getElementById('exitToast');

let settingsScreen;
let resultScreen;
let adventureMapScreen;
let levelDetailScreen;
const homeScreen = new HomeScreen({ i18n, onPlay: () => startGame(), onOpenScreen: showScreen });
const modeScreen = new ModeScreen({ i18n, onPlayMode: startMode, getDailyChallenge: getTodayChallenge });
const dailyScreen = new DailyScreen({ i18n, onStart: startDaily, getChallenge: getTodayChallenge });
const themeScreen = new ThemeScreen({ i18n, getSettings: () => settings, onThemeSelect: updateTheme });
settingsScreen = new SettingsScreen({ dialog: settingsDialog, onBeforeOpen: syncSettingsForm });
adventureMapScreen = new AdventureMapScreen({ i18n, onSelectLevel: (level) => openLevelDetail(level) });
levelDetailScreen = new LevelDetailScreen({ dialog: document.getElementById('levelDetailDialog'), i18n, getSaveData: () => engine.saveData, onStart: startAdventureLevel });
resultScreen = new ResultScreen({
  dialog: document.getElementById('resultDialog'),
  i18n,
  onRestart: () => { engine.restart(); closeRouteModal(); renderAll(); },
  onNext: () => { engine.nextLevel(); closeRouteModal(); renderAll(); },
  onHome: () => { engine.restart(); showScreen('home'); renderAll(); }
});

const dragController = new DragController({
  board: document.getElementById('board'),
  tray: document.getElementById('tray'),
  renderer,
  getState: () => engine.state,
  onDrop: (pieceIndex, row, col) => engine.tryPlace(pieceIndex, row, col),
  audio
});

appRouter = new PwaHistoryRouter({
  onApplyState: applyRouteState,
  onHomeBackPrompt: showExitToast,
  onPauseRequest: () => {},
  onExitAllowed: () => { window.history.back(); }
});

appListeners.listen(engine, 'change', ({ detail }) => {
  renderAll();
  if (detail.state.status === 'complete' || detail.state.status === 'gameOver') showResult(detail.state);
});

function renderAll() {
  renderer.render(engine.state);
  hud.render(engine.state, engine.saveData, engine.settings);
  homeScreen.render({ state: engine.state, saveData: engine.saveData, settings });
  modeScreen.render({ state: engine.state, saveData: engine.saveData, settings });
  dailyScreen.render({ state: engine.state, saveData: engine.saveData, settings });
  themeScreen.render({ state: engine.state, saveData: engine.saveData, settings });
  adventureMapScreen.render({ state: engine.state, saveData: engine.saveData, settings });
}

function showScreen(name) {
  if (name === 'settings') {
    openSettings();
    return;
  }
  if (!routeSync) appRouter.navigate(routeStateForScreen(name));
  applyScreen(name);
}

function applyScreen(name) {
  Object.entries(screens).forEach(([screenName, element]) => {
    setHidden(element, screenName !== name);
    element?.classList.toggle('active', screenName === name);
  });
  setPressed(Array.from(document.querySelectorAll('[data-target-screen]')), name);
  renderAll();
}

function applyRouteState(state) {
  routeSync = true;
  applyScreen(screenForRoute(state.route));
  syncRouteModal(state.modal);
  routeSync = false;
}

function routeStateForScreen(name) {
  return {
    route: name === 'level' ? 'adventure' : name,
    modal: null,
    mode: engine.state.runKind === 'daily' ? 'daily' : engine.state.mode
  };
}

function screenForRoute(route) {
  return route === 'adventure' ? 'adventure' : route;
}

function openSettings() {
  if (!routeSync) appRouter.openModal('settings');
  settingsScreen.open();
}

function openLevelDetail(level) {
  if (!routeSync) appRouter.openModal('levelDetail');
  levelDetailScreen.open(level);
}

function openPause() {
  if (pauseDialog && !pauseDialog.open) pauseDialog.showModal();
}

function closePause() {
  if (pauseDialog?.open) pauseDialog.close('resume');
}

function syncRouteModal(modal) {
  if (modal === 'settings') settingsScreen.open();
  else if (settingsDialog?.open) settingsDialog.close();

  if (modal === 'pause') openPause();
  else if (pauseDialog?.open) closePause();

  if (modal !== 'levelDetail' && levelDetailScreen.dialog?.open) levelDetailScreen.dialog.close();
  if (modal !== 'result' && resultScreen.dialog?.open) resultScreen.closeSilently?.();
}

function closeRouteModal() {
  if (appRouter.current?.modal) appRouter.closeModal({ replace: true });
}

function startGame() {
  engine.saveData.hasPlayed = true;
  engine.storage.saveProgress(engine.saveData);
  showScreen('game');
  renderAll();
}

function startMode(mode) {
  if (mode === 'daily') return showScreen('daily');
  if (mode === 'level') return showScreen('adventure');
  const nextMode = mode === 'relax' ? 'endless' : mode;
  if (mode === 'relax') updateSettings({ effects: 'low', reducedMotion: true });
  if (engine.state.mode !== nextMode) engine.setMode(nextMode);
  startGame();
}

function startAdventureLevel(level) {
  closeRouteModal();
  engine.start('level', level, { runKind: 'adventure' });
  startGame();
}

function startDaily(challenge = getTodayChallenge()) {
  engine.saveData = startDailyRun(engine.saveData, challenge);
  engine.storage.saveProgress(engine.saveData);
  engine.startDaily(challenge);
  startGame();
}

function updateTheme(theme) {
  updateSettings({ theme, highContrast: theme === 'highContrast' ? true : settings.highContrast });
  themeScreen.render({ state: engine.state, saveData: engine.saveData, settings });
}

function updateSettings(partial) {
  settings = { ...settings, ...partial };
  storage.saveSettings(settings);
  applySettingsRuntime();
}

function showResult(state) {
  finalizeRun(state);
  if (!screens.game.classList.contains('hidden')) {
    appRouter.openModal('result');
    resultScreen.open(state, engine.saveData);
  }
}

function finalizeRun(state) {
  if (state.status !== 'complete' && state.status !== 'gameOver') return;
  const key = `${state.runKind ?? state.mode}|${state.dailyDate ?? ''}|${state.level}|${state.status}|${state.score}|${state.moves}`;
  if (key === lastFinalizedRunKey) return;
  lastFinalizedRunKey = key;
  engine.saveData = recordDailyResult(engine.saveData, state);
  engine.saveData = recordAdventureResult(engine.saveData, state);
  engine.storage.saveProgress(engine.saveData);
}

function wireControls() {
  const listen = (target, type, handler, options) => appListeners.listen(target, type, handler, options);
  const byId = (id) => document.getElementById(id);

  listen(byId('nextLevelButton'), 'click', () => engine.nextLevel());
  listen(byId('hintButton'), 'click', () => engine.requestHint());
  listen(byId('shuffleButton'), 'click', () => engine.shuffleTray());
  listen(byId('laserButton'), 'click', () => engine.useLaser());
  listen(byId('bombButton'), 'click', () => engine.useBomb());
  listen(byId('settingsButton'), 'click', () => openSettings());
  listen(byId('homeSettingsButton'), 'click', () => openSettings());

  document.querySelectorAll('[data-target-screen]').forEach((button) => {
    listen(button, 'click', () => showScreen(button.dataset.targetScreen));
  });

  ['languageSelect', 'soundToggle', 'hapticToggle', 'effectSelect', 'reducedMotionToggle', 'themeSelect', 'highContrastToggle', 'colorblindToggle', 'largerTextToggle', 'uiScaleSelect', 'strongerGridToggle', 'ddaToggle', 'boosterToggle', 'undoToggle', 'streakBonusToggle', 'breakComboToggle', 'speedBonusToggle'].forEach((id) => {
    listen(byId(id), 'change', () => {
      settings = readSettingsForm();
      storage.saveSettings(settings);
      applySettingsRuntime();
    });
  });

  listen(settingsDialog, 'close', () => {
    if (!routeSync && appRouter.current?.modal === 'settings') closeRouteModal();
  });

  listen(pauseDialog, 'close', () => handlePauseClose());

  listen(window, 'resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => renderAll());
  });
  listen(window, 'pointerdown', () => audio.ensure(), { once: true });
}

function handlePauseClose() {
  if (routeSync) return;
  const value = pauseDialog?.returnValue || 'resume';
  if (pauseDialog) pauseDialog.returnValue = '';
  if (value === 'home') {
    engine.restart();
    appRouter.navigate({ route: 'home', modal: null, mode: engine.state.mode });
  } else if (value === 'restart') {
    engine.restart();
    closeRouteModal();
    renderAll();
  } else {
    closeRouteModal();
  }
}

function showExitToast() {
  if (!exitToast) return;
  exitToast.textContent = i18n.t('doubleBackExit');
  exitToast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => exitToast.classList.add('hidden'), 1500);
}

function applySettingsRuntime() {
  i18n.setLanguage(settings.language);
  applyVisualSettings(settings);
  i18n.apply();
  audio.updateSettings(settings);
  renderer.updateSettings(settings);
  engine.updateSettings(settings);
  renderAll();
}

function applyVisualSettings(nextSettings) {
  themeManager.apply(nextSettings);
  const themeColor = getComputedStyle(document.documentElement).getPropertyValue('--bg-primary').trim() || '#2068D8';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor);
  document.body.className = accessibilityClassList(nextSettings).join(' ');
}

function syncSettingsForm() {
  document.getElementById('languageSelect').value = settings.language;
  document.getElementById('soundToggle').checked = settings.sound;
  document.getElementById('hapticToggle').checked = settings.haptics;
  document.getElementById('effectSelect').value = settings.effects;
  document.getElementById('reducedMotionToggle').checked = settings.reducedMotion;
  document.getElementById('themeSelect').value = settings.theme;
  document.getElementById('highContrastToggle').checked = settings.highContrast;
  document.getElementById('colorblindToggle').checked = settings.colorblind;
  document.getElementById('largerTextToggle').checked = settings.largerText;
  document.getElementById('uiScaleSelect').value = settings.uiScale;
  document.getElementById('strongerGridToggle').checked = settings.strongerGrid;
  document.getElementById('ddaToggle').checked = settings.dda;
  document.getElementById('boosterToggle').checked = settings.boosters;
  // Yeni ayarlar
  const undoToggle = document.getElementById('undoToggle');
  if (undoToggle) undoToggle.checked = settings.undoEnabled;
  const streakBonusToggle = document.getElementById('streakBonusToggle');
  if (streakBonusToggle) streakBonusToggle.checked = settings.streakBonus;
  const breakComboToggle = document.getElementById('breakComboToggle');
  if (breakComboToggle) breakComboToggle.checked = settings.breakComboOnInvalid;
  const speedBonusToggle = document.getElementById('speedBonusToggle');
  if (speedBonusToggle) speedBonusToggle.checked = settings.speedBonusEnabled;
}

function readSettingsForm() {
  const read = (id) => {
    const el = document.getElementById(id);
    return el?.type === 'checkbox' ? el.checked : el?.value ?? null;
  };
  return {
    language: read('languageSelect'),
    sound: read('soundToggle'),
    haptics: read('hapticToggle'),
    effects: read('effectSelect'),
    reducedMotion: read('reducedMotionToggle'),
    theme: read('themeSelect'),
    highContrast: read('highContrastToggle'),
    colorblind: read('colorblindToggle'),
    largerText: read('largerTextToggle'),
    uiScale: read('uiScaleSelect'),
    strongerGrid: read('strongerGridToggle'),
    dda: read('ddaToggle'),
    boosters: read('boosterToggle'),
    undoEnabled: read('undoToggle') ?? settings.undoEnabled,
    streakBonus: read('streakBonusToggle') ?? settings.streakBonus,
    breakComboOnInvalid: read('breakComboToggle') ?? settings.breakComboOnInvalid,
    speedBonusEnabled: read('speedBonusToggle') ?? settings.speedBonusEnabled,
  };
}

function destroyApp() {
  cancelAnimationFrame(resizeFrame);
  clearTimeout(toastTimer);
  dragController.destroy();
  appRouter.destroy();
  appListeners.destroy();
  [homeScreen, modeScreen, dailyScreen, themeScreen, settingsScreen, resultScreen, adventureMapScreen, levelDetailScreen]
    .forEach((screen) => screen?.destroy?.());
}

window.BlockBurstApp = { destroy: destroyApp };

wireControls();
appRouter.start({ route: 'home', mode: engine.state.mode });
renderAll();
