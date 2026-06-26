export const ACCESSIBILITY_DEFAULTS = Object.freeze({
  highContrast: false,
  colorblind: false,
  largerText: false,
  uiScale: 'normal',
  strongerGrid: false,
  reducedMotion: false,
  effects: 'normal',
  haptics: true
});

export const TOUCH_TARGET = Object.freeze({
  minCssPx: 48,
  recommendedGapCssPx: 8
});

export function normalizeAccessibilitySettings(settings = {}) {
  return {
    highContrast: Boolean(settings.highContrast),
    colorblind: Boolean(settings.colorblind),
    largerText: Boolean(settings.largerText),
    uiScale: ['compact', 'normal', 'large'].includes(settings.uiScale) ? settings.uiScale : 'normal',
    strongerGrid: Boolean(settings.strongerGrid),
    reducedMotion: Boolean(settings.reducedMotion),
    effects: ['normal', 'low'].includes(settings.effects) ? settings.effects : 'normal',
    haptics: settings.haptics !== false
  };
}

export function accessibilityClassList(settings = {}) {
  const normalized = normalizeAccessibilitySettings(settings);
  return [
    normalized.highContrast && 'a11y-high-contrast',
    normalized.colorblind && 'a11y-colorblind',
    normalized.largerText && 'a11y-large-text',
    normalized.strongerGrid && 'a11y-strong-grid',
    normalized.reducedMotion && 'a11y-reduced-motion',
    `ui-scale-${normalized.uiScale}`,
    `effects-${normalized.effects}`
  ].filter(Boolean);
}
