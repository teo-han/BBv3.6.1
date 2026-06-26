export const THEME_NAMES = Object.freeze(['premiumClassic', 'cozyWood', 'jewel', 'heartPet', 'highContrast']);
export const SKIN_NAMES = Object.freeze(['classicCube', 'woodTile', 'jewelGloss', 'heartTile', 'flatHighContrast']);

export const THEME_TOKENS = Object.freeze({
  premiumClassic: {
    skin: 'classicCube',
    css: {
      '--bg-primary': '#2f6fe4', '--bg-secondary': '#174fb6', '--bg-glow': 'rgba(255,255,255,.52)',
      '--board-bg': '#0d204a', '--board-cell': '#172f67', '--board-grid': 'rgba(5,18,54,.52)', '--board-frame': '#10275b',
      '--text-primary': '#153065', '--text-secondary': '#6278a6', '--score-gold': '#ffd12c', '--combo-fire': '#ff8c22',
      '--panel-bg': 'rgba(255,255,255,.92)', '--panel-strong': '#ffffff', '--action-primary': '#ffb321', '--action-secondary': '#e6f2ff',
      '--danger': '#ff405a', '--warning': '#ffbd31', '--success': '#26c966', '--shadow-soft': 'rgba(28,70,143,.28)', '--shadow-block': 'rgba(0,0,0,.20)'
    }
  },
  cozyWood: {
    skin: 'woodTile',
    css: {
      '--bg-primary': '#b97943', '--bg-secondary': '#7b4b2d', '--bg-glow': 'rgba(255,228,186,.38)',
      '--board-bg': '#3b281f', '--board-cell': '#5a3a27', '--board-grid': 'rgba(41,24,15,.62)', '--board-frame': '#6e4428',
      '--text-primary': '#3a2517', '--text-secondary': '#7c5a42', '--score-gold': '#ffd76a', '--combo-fire': '#df7d28',
      '--panel-bg': 'rgba(255,241,218,.92)', '--panel-strong': '#fff4df', '--action-primary': '#e99735', '--action-secondary': '#f6dfbd',
      '--danger': '#d34b3d', '--warning': '#e4a63b', '--success': '#6dbd5b', '--shadow-soft': 'rgba(84,45,22,.26)', '--shadow-block': 'rgba(50,25,10,.24)'
    }
  },
  jewel: {
    skin: 'jewelGloss',
    css: {
      '--bg-primary': '#5852c8', '--bg-secondary': '#242b7a', '--bg-glow': 'rgba(130,230,255,.36)',
      '--board-bg': '#10143d', '--board-cell': '#222957', '--board-grid': 'rgba(5,9,35,.65)', '--board-frame': '#202a73',
      '--text-primary': '#172052', '--text-secondary': '#6870a3', '--score-gold': '#ffe173', '--combo-fire': '#ff52b6',
      '--panel-bg': 'rgba(246,247,255,.92)', '--panel-strong': '#ffffff', '--action-primary': '#ffca42', '--action-secondary': '#e6e7ff',
      '--danger': '#ff4d78', '--warning': '#ffd94a', '--success': '#52f59b', '--shadow-soft': 'rgba(42,35,130,.28)', '--shadow-block': 'rgba(0,0,0,.25)'
    }
  },
  heartPet: {
    skin: 'heartTile',
    css: {
      '--bg-primary': '#4fa08f', '--bg-secondary': '#32786b', '--bg-glow': 'rgba(255,255,255,.34)',
      '--board-bg': '#14392f', '--board-cell': '#1c493d', '--board-grid': 'rgba(10,35,29,.60)', '--board-frame': '#22584b',
      '--text-primary': '#17392f', '--text-secondary': '#537d73', '--score-gold': '#ffe681', '--combo-fire': '#ff6b86',
      '--panel-bg': 'rgba(239,255,249,.92)', '--panel-strong': '#ffffff', '--action-primary': '#ffcf48', '--action-secondary': '#daf6eb',
      '--danger': '#fa4967', '--warning': '#f7c843', '--success': '#39cf70', '--shadow-soft': 'rgba(29,88,75,.26)', '--shadow-block': 'rgba(0,0,0,.20)'
    }
  },
  highContrast: {
    skin: 'flatHighContrast',
    css: {
      '--bg-primary': '#071225', '--bg-secondary': '#020814', '--bg-glow': 'rgba(255,255,255,.10)',
      '--board-bg': '#000612', '--board-cell': '#13213b', '--board-grid': 'rgba(255,255,255,.34)', '--board-frame': '#ffffff',
      '--text-primary': '#ffffff', '--text-secondary': '#d7e4ff', '--score-gold': '#ffdf37', '--combo-fire': '#ff8a00',
      '--panel-bg': 'rgba(8,16,34,.96)', '--panel-strong': '#0d1b38', '--action-primary': '#ffdf37', '--action-secondary': '#18315e',
      '--danger': '#ff5570', '--warning': '#ffdf37', '--success': '#54ff86', '--shadow-soft': 'rgba(0,0,0,.42)', '--shadow-block': 'rgba(0,0,0,.38)'
    }
  },
  fx: { normalParticles: 16, lowParticles: 7, rainbowParticles: 34, lowRainbowParticles: 12, reducedMotionParticles: 0 },
  classes: { pressureCalm: 'pressure-calm', pressureWarm: 'pressure-warm', pressureHot: 'pressure-hot' }
});

export function normalizeThemeName(name, highContrast = false) {
  if (highContrast) return 'highContrast';
  return THEME_NAMES.includes(name) ? name : 'premiumClassic';
}

export function themeSkinName(name, highContrast = false) {
  return THEME_TOKENS[normalizeThemeName(name, highContrast)].skin;
}

export function applyThemeTokens(root = document.documentElement, settings = {}) {
  const themeName = normalizeThemeName(settings.theme, settings.highContrast);
  const tokens = THEME_TOKENS[themeName].css;
  for (const [key, value] of Object.entries(tokens)) root.style.setProperty(key, value);
  root.dataset.theme = themeName;
  root.dataset.skin = themeSkinName(settings.theme, settings.highContrast);
  root.dataset.contrast = settings.highContrast ? 'high' : 'standard';
  root.dataset.colorblind = settings.colorblind ? 'on' : 'off';
  root.dataset.motion = settings.reducedMotion ? 'reduced' : 'normal';
  root.dataset.effects = effectLevel(settings);
  root.dataset.grid = settings.strongerGrid ? 'strong' : 'standard';
  root.dataset.uiScale = settings.uiScale ?? 'normal';
  root.style.setProperty('--motion-fast', settings.reducedMotion ? '1ms' : '120ms');
  root.style.setProperty('--motion-medium', settings.reducedMotion ? '1ms' : '240ms');
  root.style.setProperty('--motion-pop', settings.reducedMotion ? '1ms' : '360ms');
  root.style.setProperty('--block-radius', themeName === 'highContrast' ? '5px' : '9px');
  root.style.setProperty('--block-gloss', themeName === 'highContrast' ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.48)');
}

export function effectLevel(settings = {}) {
  if (settings.reducedMotion) return 'low';
  return settings.effects ?? 'normal';
}
