import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getSavedThemeIndex,
  LAMP_THEMES,
  LAMP_THEME_STORAGE_KEY,
  nextThemeIndex,
  saveTheme,
} from '../src/components/lamp/lampThemes.js';

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
  };
}

test('lamp has five distinct color themes', () => {
  assert.equal(LAMP_THEMES.length, 5);
  assert.equal(new Set(LAMP_THEMES.map((theme) => theme.id)).size, 5);
});

test('saved theme is restored and unknown values fall back to the first theme', () => {
  const storage = memoryStorage({ [LAMP_THEME_STORAGE_KEY]: 'magenta' });
  assert.equal(getSavedThemeIndex(storage), 3);
  assert.equal(getSavedThemeIndex(memoryStorage()), 0);
  assert.equal(getSavedThemeIndex(memoryStorage({ [LAMP_THEME_STORAGE_KEY]: 'unknown' })), 0);
});

test('theme selection cycles and wraps around', () => {
  assert.equal(nextThemeIndex(0), 1);
  assert.equal(nextThemeIndex(3), 4);
  assert.equal(nextThemeIndex(4), 0);
});

test('theme selection persists safely', () => {
  const storage = memoryStorage();
  saveTheme(2, storage);
  assert.equal(storage.getItem(LAMP_THEME_STORAGE_KEY), 'orchid-purple');
  assert.doesNotThrow(() => saveTheme(0, { setItem() { throw new Error('blocked'); } }));
  assert.equal(getSavedThemeIndex({ getItem() { throw new Error('blocked'); } }), 0);
});
