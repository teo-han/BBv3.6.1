import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const screenDir = 'js/ui/screens';
const lifecycleScreens = readdirSync(screenDir)
  .filter((name) => name.endsWith('Screen.js') && name !== 'rewardScreen.js');

for (const fileName of lifecycleScreens) {
  const text = readFileSync(join(screenDir, fileName), 'utf8');
  assert.match(text, /ListenerBag/, `${fileName} should use ListenerBag for listener cleanup`);
  assert.match(text, /destroy\(\)\s*\{[\s\S]*?this\.listeners\.destroy\(\)/, `${fileName} should expose destroy() and clean listeners`);
}
const main = readFileSync('js/main.js', 'utf8');
for (const name of ['homeScreen', 'modeScreen', 'dailyScreen', 'themeScreen', 'settingsScreen', 'resultScreen', 'adventureMapScreen', 'levelDetailScreen']) {
  assert.match(main, new RegExp(`${name}.*destroy|destroy.*${name}`, 's'), `main destroy should include ${name}`);
}
console.log('ui-screen-lifecycle-v35 passed');
