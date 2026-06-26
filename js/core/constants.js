export const GRID_SIZE = 8;
export const TRAY_SIZE = 3;
export const EMPTY = 0;
export const MAX_LEVEL = 100;
export const LEVELS_PER_CHAPTER = 10;

// ── Renk paleti ────────────────────────────────────────────────────────────
export const COLORS = [
  { name: 'red',    css: 'linear-gradient(180deg,#ff6a55,#e43235)' },
  { name: 'blue',   css: 'linear-gradient(180deg,#4cd7ff,#1689f2)' },
  { name: 'green',  css: 'linear-gradient(180deg,#54e974,#19b84c)' },
  { name: 'yellow', css: 'linear-gradient(180deg,#ffe45a,#ffb51c)' },
  { name: 'orange', css: 'linear-gradient(180deg,#ff9d4d,#ff6a24)' },
  { name: 'violet', css: 'linear-gradient(180deg,#b57aff,#7645dc)' },
  { name: 'cyan',   css: 'linear-gradient(180deg,#5ce6f8,#23abc5)' },
];

// ── Varsayılan ayarlar ──────────────────────────────────────────────────────
export const DEFAULT_SETTINGS = Object.freeze({
  language:             'tr',
  sound:                true,
  dda:                  true,
  boosters:             false,
  haptics:              true,
  effects:              'normal',
  reducedMotion:        false,
  theme:                'premiumClassic',
  highContrast:         false,
  colorblind:           false,
  largerText:           false,
  uiScale:              'normal',
  strongerGrid:         false,
  undoEnabled:          false,
  streakBonus:          true,
  cascadeMode:          false,
  showPassiveHints:     true,
  breakComboOnInvalid:  true,
  telemetryEnabled:     true,
  speedBonusEnabled:    true,
});

// ── Storage anahtarları ─────────────────────────────────────────────────────
export const STORAGE_KEY         = 'block-burst-save-v2';
export const SETTINGS_KEY        = 'block-burst-settings-v1';
export const STREAK_KEY          = 'block-burst-streak-v1';
export const ACHIEVEMENTS_KEY    = 'block-burst-achievements-v1';
export const REPLAY_KEY_PREFIX   = 'block-burst-replay-';

// ── XP / İlerleme sistemi ──────────────────────────────────────────────────
export const XP_TABLE = Object.freeze(
  Array.from({ length: MAX_LEVEL + 1 }, (_, i) =>
    i === 0 ? 0 : Math.round(80 + i * 22 + Math.floor(i / 10) * 80)
  )
);

export function xpForLevel(level) {
  return XP_TABLE[Math.max(1, Math.min(MAX_LEVEL, level))] ?? 0;
}

export function xpGainForAction({ lines, combo, perfectClear, isLevelComplete, isDaily }) {
  let xp = 2;
  xp += lines * 10;
  xp += Math.max(0, combo - 1) * 5;
  if (perfectClear) xp += 50;
  if (isLevelComplete) xp += 100;
  if (isDaily) xp += 200;
  return xp;
}

// ── Achievement ID'leri ─────────────────────────────────────────────────────
export const ACHIEVEMENT = Object.freeze({
  FIRST_CLEAR:          'first_clear',
  FIRST_COMBO:          'first_combo',
  COMBO_5:              'combo_5',
  COMBO_10:             'combo_10',
  COMBO_15:             'combo_15',
  PERFECT_CLEAR:        'perfect_clear',
  PERFECT_CLEAR_3X:     'perfect_clear_3x',
  SURVIVE_100:          'survive_100',
  SURVIVE_200:          'survive_200',
  SURVIVE_500:          'survive_500',
  NO_HINT_10_SETS:      'no_hint_10_sets',
  NO_HINT_25_SETS:      'no_hint_25_sets',
  SCORE_1K:             'score_1000',
  SCORE_5K:             'score_5000',
  SCORE_10K:            'score_10000',
  SCORE_50K:            'score_50000',
  NEAR_MISS_SURVIVED:   'near_miss_survived',
  NEAR_MISS_5X:         'near_miss_5x',
  DAILY_STREAK_3:       'daily_streak_3',
  DAILY_STREAK_7:       'daily_streak_7',
  DAILY_STREAK_30:      'daily_streak_30',
  FLOW_STATE:           'flow_state',
  FLOW_STATE_5X:        'flow_state_5x',
  CLEAR_STREAK_5:       'clear_streak_5',
  CLEAR_STREAK_10:      'clear_streak_10',
  ALL_LEVELS:           'all_levels_complete',
  CHAPTER_1:            'chapter_1_complete',
  USE_ALL_BOOSTS:       'use_all_boosts',
  SPEED_MASTER:         'speed_master',
  MASTERY_PEAK:         'mastery_peak',
});

// ── Boost tipleri ──────────────────────────────────────────────────────────
export const BOOST_TYPES = Object.freeze([
  'hint', 'shuffle', 'laser', 'bomb', 'undo', 'rowClear', 'colClear', 'freeze',
]);

export const BOOST_INITIAL_WITH    = Object.freeze({ hint: 2, shuffle: 1, laser: 0, bomb: 0, undo: 0, rowClear: 0, colClear: 0, freeze: 0 });
export const BOOST_INITIAL_WITHOUT = Object.freeze({ hint: 0, shuffle: 0, laser: 0, bomb: 0, undo: 0, rowClear: 0, colClear: 0, freeze: 0 });

export const BOOST_MAX = Object.freeze({
  hint:     8,
  shuffle:  4,
  laser:    3,
  bomb:     2,
  undo:     1,
  rowClear: 2,
  colClear: 2,
  freeze:   2,
});

// ── Streak sabitleri ────────────────────────────────────────────────────────
export const STREAK_BONUS_THRESHOLDS = Object.freeze([
  { minStreak: 2,  multiplier: 1.2 },
  { minStreak: 3,  multiplier: 1.5 },
  { minStreak: 5,  multiplier: 2.0 },
  { minStreak: 8,  multiplier: 2.5 },
  { minStreak: 12, multiplier: 3.0 },
]);

export function clearStreakMultiplier(currentClearStreak) {
  let m = 1.0;
  for (const t of STREAK_BONUS_THRESHOLDS) {
    if (currentClearStreak >= t.minStreak) m = t.multiplier;
  }
  return m;
}

// ── Oyun modu sabitleri ────────────────────────────────────────────────────
export const GAME_MODES = Object.freeze(['level', 'endless']);
export const RUN_KINDS  = Object.freeze(['adventure', 'classic', 'daily']);

// ── Near-miss eşikleri ─────────────────────────────────────────────────────
export const NEAR_MISS_DANGER_THRESHOLD = 0.76;
export const NEAR_MISS_LEGAL_THRESHOLD  = 4;

// ── Telemetry event tipleri ────────────────────────────────────────────────
export const TELEMETRY_EVENTS = Object.freeze([
  'drop', 'invalid', 'hint', 'shuffle', 'boost', 'undo',
  'start', 'restart', 'game_over', 'complete', 'level_up',
  'achievement', 'streak_update', 'flow_state_enter', 'flow_state_exit',
  'near_miss', 'perfect_clear',
]);

// ── Flow state eşikleri ────────────────────────────────────────────────────
export const FLOW_MIN_COMBO_RATE   = 0.60;
export const FLOW_MIN_CLEAR_RATE   = 0.70;
export const FLOW_MIN_MASTERY      = 0.55;
export const FLOW_MIN_BOARD_HEALTH = 0.55;

// ── Speed bonus ────────────────────────────────────────────────────────────
export const SPEED_BONUS_THRESHOLD_SEC = 3.0;
export const SPEED_BONUS_PER_SEC       = 15;

// ── Cascade (Color Block varyantı) ────────────────────────────────────────
export const CASCADE_MIN_GROUP_SIZE = 3;
export const CASCADE_MAX_ITERATIONS = 10;
