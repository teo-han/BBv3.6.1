export function calculateScoreGain({ placedCells, lines, comboBeforeMove, perfectClear, comboHeat = 0, mode, moveTimeSec = null, setIndex = 0 }) {
  const placement = placedCells * (mode === 'endless' ? 5 : 6);

  if (lines === 0) {
    const setupBonus = Math.round(Math.max(0, comboHeat) * 65);
    return placement + setupBonus;
  }

  const lineScore = lines * 100;
  const multiLineBonus = lines >= 2 ? Math.round(Math.pow(lines, 2.2) * 38) : 0;
  const comboBonus = comboBeforeMove > 0 ? Math.round(Math.pow(comboBeforeMove, 1.6) * 46 * lines) : 0;
  const perfectBonus = perfectClear ? 450 : 0;
  const speedBonus = (moveTimeSec !== null && moveTimeSec < 3.0) ? Math.round((3.0 - Math.max(0, moveTimeSec)) * 15 * lines) : 0;
  const efficiencyBonus = lines >= 2 ? Math.round(placedCells * lines * 2.5) : 0;
  const endlessBonus = mode === 'endless' ? lines * 18 + comboBeforeMove * 12 : 0;
  return placement + lineScore + multiLineBonus + comboBonus + perfectBonus + speedBonus + efficiencyBonus + endlessBonus;
}
