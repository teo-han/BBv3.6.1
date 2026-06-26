import { MAX_LEVEL } from './constants.js';
import { generateTray } from './dda.js';
import { levelProfile } from './levels.js';
import { dailyCompletionGoal } from '../services/dailyService.js';
import { createEmptyBoard } from './rules.js';
import { deriveRuntimeState, deriveStatus, initialBoosts as initialBoostInventory, derivePlayerModel, reduceBoost, reduceDrop, reduceHint, reduceShuffle, reduceUndo, reducePause, reduceResume, zeroBoosts } from '../engine/blockEngineFacade.js';

export class GameEngine extends EventTarget {
  constructor({ settings, saveData, storage, audio, i18n }) {
    super();
    this.settings = settings;
    this.saveData = saveData;
    this.storage = storage;
    this.audio = audio;
    this.i18n = i18n;
    this.state = null;
    this.lastTelemetry = null;
    this.activeRunOptions = { runKind: saveData.lastMode === 'endless' ? 'classic' : 'adventure' };
    this.start(saveData.lastMode ?? 'level', saveData.currentLevel ?? 1, this.activeRunOptions);
  }

  start(mode = 'level', level = 1, runOptions = {}) {
    this.activeRunOptions = { ...runOptions };
    let profile = levelProfile(level, mode);
    if (runOptions.runKind === 'daily' && runOptions.daily) {
      const goal = dailyCompletionGoal(runOptions.daily);
      profile = { ...profile, targetLines: goal.targetLines, targetScore: goal.targetScore, dailySeed: runOptions.daily.seed };
    }
    const board = createEmptyBoard();
    let state = {
      mode,
      level,
      profile,
      board,
      tray: [],
      score: 0,
      lines: 0,
      combo: 0,
      bestCombo: 0,
      moves: 0,
      setCounter: 0,
      drought: 0,
      invalid: 0,
      status: 'playing',
      runKind: runOptions.runKind ?? (mode === 'endless' ? 'classic' : 'adventure'),
      dailyDate: runOptions.daily?.key ?? null,
      dailySeed: runOptions.daily?.seed ?? null,
      dailyObjectiveType: runOptions.daily?.objectiveType ?? null,
      dailyRewardXp: runOptions.daily?.rewardXp ?? 0,
      message: this.i18n.t('dragStart'),
      hint: null,
      lastClears: [],
      floatingText: '',
      visualEffectId: 0,
      recentClearHistory: [],
      moveQualityHistory: [],
      recentTrayDifficulty: [],
      recentShapeNames: [],
      recentInvalidDrops: [],
      recentComboHistory: [],
      recentValidMoveHistory: [],
      recentDangerHistory: [],
      nearDeathCount: 0,
      boosters: this.initialBoosts(),
      pressure: 0,
      metrics: null,
      lastTraySignature: '',
      streak: null,
      lastMoveTimestamp: Date.now(),
      hesitationHistory: [],
      undoSnapshot: null,
      nextTray: null,
      xp: 0,
      sessionStartTime: Date.now(),
      totalPausedMs: 0,
      isFlowState: false,
      flowIntensity: 0,
      isFrustrated: false,
      improvementTrend: 0,
    };
    state.tray = this.generateTrayFor(state);
    this.state = deriveRuntimeState(deriveStatus(state, this.i18n));
    this.deriveAndPersist();
    this.emit('start');
  }

  updateSettings(nextSettings) {
    const prevBoosters = this.settings.boosters;
    this.settings = nextSettings;
    if (this.state && !prevBoosters && nextSettings.boosters) {
      this.state = { ...this.state, boosters: this.initialBoosts() };
    }
    if (this.state && prevBoosters && !nextSettings.boosters) {
      this.state = { ...this.state, boosters: zeroBoosts(), hint: null };
    }
    this.deriveAndPersist();
    this.emit('settings');
  }

  setMode(mode) {
    if (mode === this.state.mode && this.state.runKind !== 'daily') return;
    const level = mode === 'level' ? (this.saveData.currentLevel ?? 1) : Math.min(MAX_LEVEL, Math.max(1, this.saveData.currentLevel ?? 1));
    this.start(mode, level, { runKind: mode === 'endless' ? 'classic' : 'adventure' });
  }

  startDaily(challenge) {
    this.start('level', challenge.level ?? 1, { runKind: 'daily', daily: challenge });
  }

  restart() {
    this.start(this.state.mode, this.state.level, this.activeRunOptions);
  }

  nextLevel() {
    const next = Math.min(MAX_LEVEL, this.state.level + 1);
    this.saveData.currentLevel = Math.max(this.saveData.currentLevel ?? 1, next);
    this.storage.saveProgress(this.saveData);
    this.start('level', next, { runKind: 'adventure' });
  }

  tryPlace(pieceIndex, row, col) {
    const result = reduceDrop(this.state, { pieceIndex, row, col }, this.services());
    return this.applyReducerResult(result);
  }

  requestHint() {
    return this.applyReducerResult(reduceHint(this.state, this.services()));
  }

  shuffleTray() {
    return this.applyReducerResult(reduceShuffle(this.state, this.services()));
  }

  useLaser() {
    return this.applyReducerResult(reduceBoost(this.state, 'laser', this.services()));
  }

  useBomb() {
    return this.applyReducerResult(reduceBoost(this.state, 'bomb', this.services()));
  }

  tryUndo() {
    return this.applyReducerResult(reduceUndo(this.state, this.services()));
  }

  pause() {
    return this.applyReducerResult(reducePause(this.state));
  }

  resume() {
    return this.applyReducerResult(reduceResume(this.state));
  }

  applyReducerResult(result) {
    if (!result || result.state === this.state && (!result.effects || result.effects.length === 0)) return false;
    const oldStatus = this.state?.status;
    this.state = deriveRuntimeState(result.state);
    this.lastTelemetry = result.telemetry ?? null;
    const effects = result.effects ?? [];
    for (const effect of effects) {
      if (effect.type === 'sound') this.audio.play(effect.id);
    }
    if (oldStatus !== this.state.status && this.state.status === 'complete') this.saveData.currentLevel = Math.max(this.saveData.currentLevel ?? 1, Math.min(MAX_LEVEL, this.state.level + 1));
    this.deriveAndPersist();
    const eventEffect = [...effects].reverse().find((effect) => effect.type === 'event');
    this.emit(eventEffect?.name ?? 'change');
    return effects.some((effect) => effect.type === 'event' && effect.name !== 'invalid');
  }

  generateTrayFor(state, forceFriendly = false) {
    const model = derivePlayerModel({
      ...state,
      setCounter: state.setCounter + (forceFriendly ? 17 : 0),
      drought: forceFriendly ? Math.max(state.drought, 2) : state.drought
    });
    return generateTray(state.board, model, state.profile, this.settings);
  }

  deriveAndPersist() {
    if (!this.state) return;
    this.state = deriveRuntimeState(this.state);
    const bestKey = this.bestKeyForState(this.state);
    this.saveData[bestKey] = Math.max(this.saveData[bestKey] ?? 0, this.state.score);
    this.saveData.lastMode = this.state.runKind === 'daily' ? 'level' : this.state.mode;
    if (this.state.mode === 'level' && this.state.runKind !== 'daily') this.saveData.currentLevel = Math.max(this.saveData.currentLevel ?? 1, this.state.level);
    this.storage.saveProgress(this.saveData);
  }



  bestKeyForState(state) {
    if (state.runKind === 'daily' && state.dailyDate) return `bestDaily_${state.dailyDate}`;
    return state.mode === 'endless' ? 'bestEndless' : `bestLevelScore_${state.level}`;
  }

  initialBoosts() {
    return initialBoostInventory(this.settings.boosters);
  }

  services() {
    return { settings: this.settings, i18n: this.i18n };
  }

  emit(kind) {
    this.dispatchEvent(new CustomEvent('change', { detail: { kind, state: this.state, telemetry: this.lastTelemetry } }));
  }
}
