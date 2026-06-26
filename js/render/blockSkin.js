export function blockSkinClasses(colorIndex, { mini = false, rainbow = false, skin = 'classicCube', colorblind = false, highContrast = false } = {}) {
  const classes = ['block', `block-color-${(colorIndex % 7) + 1}`, `skin-${highContrast ? 'flatHighContrast' : skin}`];
  if (mini) classes.push('block-mini');
  if (rainbow) classes.push('block-rainbow');
  if (colorblind) classes.push('block-patterned');
  if (highContrast) classes.push('block-high-contrast');
  return classes.join(' ');
}

export function blockAriaLabel(colorIndex) {
  const names = ['red', 'blue', 'green', 'yellow', 'orange', 'violet', 'cyan'];
  return names[colorIndex % names.length];
}

export function blockSkinForTheme(theme = 'premiumClassic', highContrast = false) {
  if (highContrast || theme === 'highContrast') return 'flatHighContrast';
  if (theme === 'cozyWood') return 'woodTile';
  if (theme === 'jewel') return 'jewelGloss';
  if (theme === 'heartPet') return 'heartTile';
  return 'classicCube';
}
