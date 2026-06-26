import { applyThemeTokens, normalizeThemeName, themeSkinName, THEME_NAMES, SKIN_NAMES } from './themeTokens.js';

export class ThemeManager {
  constructor({ root = document.documentElement, storage = null } = {}) {
    this.root = root;
    this.storage = storage;
    this.settings = {};
  }

  apply(settings = {}) {
    this.settings = { ...settings, theme: normalizeThemeName(settings.theme, settings.highContrast) };
    applyThemeTokens(this.root, this.settings);
    return this.snapshot();
  }

  snapshot() {
    return {
      theme: normalizeThemeName(this.settings.theme, this.settings.highContrast),
      skin: themeSkinName(this.settings.theme, this.settings.highContrast),
      highContrast: Boolean(this.settings.highContrast),
      colorblind: Boolean(this.settings.colorblind),
      reducedMotion: Boolean(this.settings.reducedMotion),
      strongerGrid: Boolean(this.settings.strongerGrid),
      uiScale: this.settings.uiScale ?? 'normal'
    };
  }
}

export { THEME_NAMES, SKIN_NAMES };
