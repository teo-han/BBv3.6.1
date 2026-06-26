import { ListenerBag } from '../listenerBag.js';
import { THEME_NAMES, THEME_TOKENS } from '../themeTokens.js';

export class ThemeScreen {
  constructor({ i18n, getSettings, onThemeSelect }) {
    this.i18n = i18n;
    this.getSettings = getSettings;
    this.onThemeSelect = onThemeSelect;
    this.listeners = new ListenerBag();
    this.preview = document.getElementById('themeLivePreview');
    this.container = document.getElementById('themeCardList');
    this.cards = [];
    this.build();
    this.listeners.listen(this.container, 'click', (event) => {
      const card = event.target?.closest?.('[data-theme-card]');
      if (card) this.onThemeSelect(card.dataset.themeCard);
    });
  }

  build() {
    if (!this.container) return;
    this.container.replaceChildren();
    this.cards = THEME_NAMES.map((themeName) => {
      const token = THEME_TOKENS[themeName];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'theme-card';
      card.dataset.themeCard = themeName;
      applyPreviewVars(card, token);

      const preview = document.createElement('span');
      preview.className = 'theme-preview-board';
      for (let i = 0; i < 9; i += 1) preview.appendChild(document.createElement('i'));

      const label = document.createElement('strong');
      label.dataset.themeLabel = themeName;
      const note = document.createElement('small');
      note.dataset.themeNote = themeName;
      const badges = document.createElement('span');
      badges.className = 'theme-badge-row';
      badges.dataset.themeBadges = themeName;
      const action = document.createElement('em');
      action.dataset.themeAction = themeName;
      const check = document.createElement('span');
      check.className = 'theme-selected-check';
      check.textContent = '✓';
      check.setAttribute('aria-hidden', 'true');

      card.append(preview, label, note, badges, action, check);
      this.container.appendChild(card);
      return card;
    });
  }

  render() {
    const settings = this.getSettings();
    const selectedName = activeThemeName(settings);
    this.renderLivePreview(selectedName);
    this.cards.forEach((card) => {
      const name = card.dataset.themeCard;
      const selected = name === selectedName;
      card.classList.toggle('selected', selected);
      card.setAttribute('aria-pressed', String(selected));
      const label = card.querySelector('[data-theme-label]');
      const note = card.querySelector('[data-theme-note]');
      const action = card.querySelector('[data-theme-action]');
      const badges = card.querySelector('[data-theme-badges]');
      if (label) label.textContent = this.i18n.t(`themeName_${name}`);
      if (note) note.textContent = this.i18n.t(`themeNote_${name}`);
      if (action) action.textContent = selected ? this.i18n.t('equipped') : this.i18n.t('equip');
      if (badges) badges.replaceChildren(...themeBadges(name, selected, this.i18n).map((text) => makeBadge(text)));
    });
  }

  renderLivePreview(themeName) {
    if (!this.preview) return;
    const token = THEME_TOKENS[themeName];
    applyPreviewVars(this.preview, token);
    const board = document.createElement('div');
    board.className = 'theme-live-board';
    for (let i = 0; i < 64; i += 1) {
      const cell = document.createElement('span');
      if ([18, 19, 27, 28, 36, 44, 45, 46].includes(i)) cell.className = 'sample-block';
      board.appendChild(cell);
    }

    const copy = document.createElement('div');
    copy.className = 'theme-live-copy';
    const title = document.createElement('strong');
    title.textContent = this.i18n.t(`themeName_${themeName}`);
    const note = document.createElement('small');
    note.textContent = this.i18n.t(`themeNote_${themeName}`);
    const chips = document.createElement('span');
    chips.className = 'theme-badge-row';
    chips.replaceChildren(...themeBadges(themeName, true, this.i18n).map((text) => makeBadge(text)));
    copy.append(title, note, chips);

    this.preview.replaceChildren(board, copy);
  }

  destroy() {
    this.listeners.destroy();
  }
}

function activeThemeName(settings = {}) {
  return settings.highContrast ? 'highContrast' : settings.theme ?? 'premiumClassic';
}

function applyPreviewVars(element, token) {
  element.style.setProperty('--preview-bg', token.css['--bg-primary']);
  element.style.setProperty('--preview-board', token.css['--board-bg']);
  element.style.setProperty('--preview-cell', token.css['--board-cell']);
  element.style.setProperty('--preview-action', token.css['--action-primary']);
}

function themeBadges(name, selected, i18n) {
  const badges = [];
  if (name === 'premiumClassic') badges.push(i18n.t('defaultTheme'));
  if (name === 'highContrast') badges.push(i18n.t('accessibilityBadge'));
  if (selected) badges.push(i18n.t('selectedTheme'));
  return badges;
}

function makeBadge(text) {
  const badge = document.createElement('span');
  badge.className = 'theme-badge';
  badge.textContent = text;
  return badge;
}
