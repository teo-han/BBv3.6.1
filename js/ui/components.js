export function setHidden(element, hidden) {
  if (!element) return;
  element.classList.toggle('hidden', Boolean(hidden));
  element.setAttribute('aria-hidden', hidden ? 'true' : 'false');
}

export function setPressed(buttons, activeValue, attr = 'data-target-screen') {
  buttons.forEach((button) => {
    const active = button.getAttribute(attr) === activeValue;
    button.classList.toggle('active', active);
    button.setAttribute('aria-current', active ? 'page' : 'false');
  });
}

export function formatToday(locale = 'tr-TR') {
  return new Intl.DateTimeFormat(locale, { weekday: 'short', day: '2-digit', month: 'short' }).format(new Date());
}

export function bestScoreFor(saveData = {}, state = {}) {
  const levelKey = `bestLevelScore_${state.level ?? saveData.currentLevel ?? 1}`;
  return Math.max(saveData.bestEndless ?? 0, saveData[levelKey] ?? 0);
}
