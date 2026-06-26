import { ListenerBag } from '../listenerBag.js';

export class SettingsScreen {
  constructor({ dialog, onBeforeOpen }) {
    this.dialog = dialog;
    this.onBeforeOpen = onBeforeOpen;
    this.listeners = new ListenerBag();
    this.tabs = Array.from(document.querySelectorAll('[data-settings-category]'));
    this.lines = Array.from(document.querySelectorAll('[data-setting-category]'));
    this.active = 'gameplay';
    this.tabs.forEach((tab) => {
      this.listeners.listen(tab, 'click', () => this.showCategory(tab.dataset.settingsCategory));
    });
    this.showCategory(this.active);
  }

  open(category = 'gameplay') {
    this.onBeforeOpen?.();
    this.showCategory(category);
    if (this.dialog && !this.dialog.open) this.dialog.showModal();
  }

  showCategory(category) {
    this.active = category;
    this.tabs.forEach((tab) => tab.classList.toggle('active', tab.dataset.settingsCategory === category));
    this.lines.forEach((line) => line.classList.toggle('hidden', line.dataset.settingCategory !== category));
  }

  destroy() {
    this.listeners.destroy();
  }
}
