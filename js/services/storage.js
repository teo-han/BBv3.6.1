import { DEFAULT_SETTINGS, SETTINGS_KEY, STORAGE_KEY, STREAK_KEY, ACHIEVEMENTS_KEY } from '../core/constants.js';

const STORAGE_KEY_V1 = 'block-burst-save-v1';

export class StorageService {
  // ── Ayarlar ──────────────────────────────────────────────────────────────
  loadSettings() {
    try {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  saveSettings(settings) {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }

  // ── Oyun ilerlemesi (v1→v2 migration ile) ──────────────────────────────
  loadProgress() {
    // Önce v2'yi dene
    const v2 = this._tryLoad(STORAGE_KEY);
    if (v2) return this._defaultProgress(v2);

    // v2 yoksa v1'den oku ve v2'ye migrate et
    const v1 = this._tryLoad(STORAGE_KEY_V1);
    if (v1) {
      const migrated = this._migrateV1toV2(v1);
      this.saveProgress(migrated);
      return migrated;
    }

    return this._defaultProgress({});
  }

  saveProgress(progress) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // localStorage dolu olabilir — sessizce başarısız ol
    }
  }

  // ── Streak ──────────────────────────────────────────────────────────────
  loadStreak() {
    try {
      return JSON.parse(localStorage.getItem(STREAK_KEY) || 'null') ?? this._defaultStreak();
    } catch {
      return this._defaultStreak();
    }
  }

  saveStreak(streak) {
    try {
      localStorage.setItem(STREAK_KEY, JSON.stringify(streak));
    } catch {
      // sessiz
    }
  }

  // ── Achievement ─────────────────────────────────────────────────────────
  loadAchievements() {
    try {
      return JSON.parse(localStorage.getItem(ACHIEVEMENTS_KEY) || '{}');
    } catch {
      return {};
    }
  }

  saveAchievements(achievements) {
    try {
      localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(achievements));
    } catch {
      // sessiz
    }
  }

  // ── Tüm veriyi temizle (debug/test) ─────────────────────────────────────
  clearAll() {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(STORAGE_KEY_V1);
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(STREAK_KEY);
    localStorage.removeItem(ACHIEVEMENTS_KEY);
  }

  // ── Private ────────────────────────────────────────────────────────────
  _tryLoad(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
      return null;
    } catch {
      return null;
    }
  }

  _defaultProgress(base = {}) {
    return { currentLevel: 1, bestEndless: 0, lastMode: 'level', totalXp: 0, ...base };
  }

  _defaultStreak() {
    return {
      dailyStreak: 0, longestDailyStreak: 0, lastPlayDate: null,
      currentClearStreak: 0, bestClearStreak: 0,
      currentComboStreak: 0, bestComboStreak: 0,
      totalDaysPlayed: 0, lastStreakBreakDate: null, activeMultiplier: 1.0,
    };
  }

  _migrateV1toV2(v1) {
    return {
      ...v1,
      totalXp: v1.totalXp ?? 0,
      levelXp: v1.levelXp ?? {},
      levelStars: v1.levelStars ?? {},
      completedLevels: v1.completedLevels ?? {},
      achievements: v1.achievements ?? {},
      bestEndless: v1.bestEndless ?? 0,
      daily: v1.daily ?? {},
      dailyStreak: v1.dailyStreak ?? 0,
    };
  }
}
