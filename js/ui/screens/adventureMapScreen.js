import { ListenerBag } from '../listenerBag.js';
import { buildAdventureChapters } from '../../core/adventureProgress.js';

export class AdventureMapScreen {
  constructor({ i18n, onSelectLevel }) {
    this.i18n = i18n;
    this.onSelectLevel = onSelectLevel;
    this.listeners = new ListenerBag();
    this.container = document.getElementById('adventureChapterList');
    this.listeners.listen(this.container, 'click', (event) => {
      const button = event.target?.closest?.('[data-level]');
      if (button && !button.disabled) this.onSelectLevel(Number(button.dataset.level));
    });
  }

  render({ saveData = {} }) {
    if (!this.container) return;
    const chapters = buildAdventureChapters(saveData);
    this.container.replaceChildren(...chapters.map((chapter) => this.renderChapter(chapter)));
  }

  renderChapter(chapter) {
    const section = document.createElement('section');
    section.className = 'chapter-card';
    const title = document.createElement('h2');
    title.textContent = `${this.i18n.t('chapter')} ${chapter.index}`;
    const meta = document.createElement('small');
    meta.textContent = `${chapter.start}-${chapter.end}`;
    const grid = document.createElement('div');
    grid.className = 'level-node-grid';
    chapter.levels.forEach((node) => grid.appendChild(this.renderNode(node)));
    section.append(title, meta, grid);
    return section;
  }

  renderNode(node) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `level-node ${node.status}`;
    button.dataset.level = String(node.level);
    button.disabled = node.status === 'locked';
    button.setAttribute('aria-label', `${this.i18n.t('level')} ${node.level} ${this.i18n.t(node.status)}`);
    const label = document.createElement('strong');
    label.textContent = String(node.level);
    const reward = document.createElement('small');
    reward.textContent = node.reward === 'chest' ? '🎁' : node.reward === 'themeXp' ? '◆' : node.stars ? '★'.repeat(node.stars) : '•';
    button.append(label, reward);
    return button;
  }

  destroy() {
    this.listeners.destroy();
  }
}
