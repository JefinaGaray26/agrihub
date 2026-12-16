
export const LAMP_THEMES = [
  {
    id: 'dark-burgundy',
    label: 'Dark Burgundy',
    color: '#A52E48',
    glow: '165, 46, 72',
  },
  {
    id: 'crimson-red',
    label: 'Crimson Red',
    color: '#D13B50',
    glow: '209, 59, 80',
  },
  {
    id: 'ruby-glow',
    label: 'Ruby Glow',
    color: '#B51F42',
    glow: '181, 31, 66',
  },
  {
    id: 'rosewood',
    label: 'Rosewood',
    color: '#873044',
    glow: '135, 48, 68',
  },
  {
    id: 'harvest-amber',
    label: 'Harvest Amber',
    color: '#C58A45',
    glow: '197, 138, 69',
  },
];

export const LAMP_THEME_STORAGE_KEY = 'agrihub.loginTheme.v1';

export function getSavedThemeIndex(storage) {
  try {
    const savedId = storage?.getItem(LAMP_THEME_STORAGE_KEY);
    const index = LAMP_THEMES.findIndex((theme) => theme.id === savedId);
    return index >= 0 ? index : 0;
  } catch {
    return 0;
  }
}

export function saveTheme(index, storage) {
  try {
    storage?.setItem(LAMP_THEME_STORAGE_KEY, LAMP_THEMES[index].id);
  } catch {
    // The lamp still works when browser storage is unavailable.
  }
}

export function nextThemeIndex(index) {
  return (index + 1) % LAMP_THEMES.length;
}
