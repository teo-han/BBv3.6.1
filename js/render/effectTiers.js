export const CLEAR_TIERS = Object.freeze({
  NONE: 'none',
  SINGLE: 'single',
  COMBO: 'combo',
  RAINBOW: 'rainbow',
  PERFECT: 'perfect'
});

export function clearTier({ lines = 0, combo = 0, perfect = false } = {}) {
  if (perfect) return CLEAR_TIERS.PERFECT;
  if (lines >= 3 || combo >= 5) return CLEAR_TIERS.RAINBOW;
  if (lines >= 2 || combo >= 2) return CLEAR_TIERS.COMBO;
  if (lines >= 1) return CLEAR_TIERS.SINGLE;
  return CLEAR_TIERS.NONE;
}

export function effectBudget(settings = {}) {
  const low = settings.effects === 'low';
  const none = settings.effects === 'none';
  const reduced = Boolean(settings.reducedMotion);
  if (none || reduced) return { particles: 0, durationScale: 0.45, glow: 0.35, shake: false };
  if (low) return { particles: 0.42, durationScale: 0.72, glow: 0.56, shake: false };
  return { particles: 1, durationScale: 1, glow: 1, shake: true };
}

export function particleCountForTier(tier, budget = effectBudget()) {
  const base = { none: 0, single: 8, combo: 18, rainbow: 30, perfect: 36 }[tier] ?? 0;
  return Math.max(0, Math.round(base * budget.particles));
}

export function clearClassForTier(tier) {
  return {
    single: 'clear-cell',
    combo: 'mega-clear-cell',
    rainbow: 'rainbow-clear-cell',
    perfect: 'perfect-clear-cell'
  }[tier] ?? 'clear-cell';
}

export function clearDurationForTier(tier, budget = effectBudget()) {
  const base = { none: 0, single: 460, combo: 560, rainbow: 720, perfect: 820 }[tier] ?? 460;
  return Math.round(base * budget.durationScale);
}

export function floatingVariantForTier(tier) {
  return tier === CLEAR_TIERS.PERFECT ? 'perfect' : tier === CLEAR_TIERS.RAINBOW || tier === CLEAR_TIERS.COMBO ? 'mega' : 'normal';
}
