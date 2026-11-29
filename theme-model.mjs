import { cleanPanels } from './panels-model.mjs';
import { validateTaskbar } from './taskbar-model.mjs';
import { findUpstreamTheme } from './upstream-themes.mjs';
import { findWallpaper, photoWallpapers } from './wallpaper-library.mjs';
import { palettes } from './desktop-appearance.mjs';
import { conkyThemes, conkyWidgets } from './conky-manager.mjs';

export const widgetTypes = conkyWidgets.map(({ id }) => id);
const conkyThemeIds = new Set(conkyThemes.map(({ id }) => id));
export function validateThemeSettings(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) throw Error('Μη έγκυρο θέμα.');
  if (c.upstreamTheme !== undefined && c.upstreamTheme !== '' && !findUpstreamTheme(c.upstreamTheme)) throw Error('Άγνωστο έτοιμο θέμα.');
  validateTaskbar(c);
  for (const key of ['background', 'surface', 'text', 'secondary']) {
    if (c[key] !== undefined && !/^#[a-f\d]{6}$/i.test(c[key])) throw Error('Χρησιμοποίησε έγκυρα χρώματα HEX.');
  }
  for (const [key, min, max] of [['fontSize', 9, 24], ['panelSize', 24, 64]]) {
    if (c[key] !== undefined && (!Number.isInteger(c[key]) || c[key] < min || c[key] > max)) throw Error('Μη έγκυρο μέγεθος εμφάνισης.');
  }
  if (c.widgetSide !== undefined && !['left', 'right'].includes(c.widgetSide)) throw Error('Μη έγκυρη θέση widgets.');
  if (c.widgets !== undefined && (!Array.isArray(c.widgets) || c.widgets.length > 8 || new Set(c.widgets).size !== c.widgets.length || c.widgets.some(id => !widgetTypes.includes(id)))) throw Error('Μη έγκυρα widgets.');
  if (c.widgetManager !== undefined && typeof c.widgetManager !== 'boolean') throw Error('Μη έγκυρη ρύθμιση Conky Manager.');
  if (c.widgetManagerOnly !== undefined && typeof c.widgetManagerOnly !== 'boolean') throw Error('Μη έγκυρος διαχωρισμός εμφάνισης Conky.');
  if (c.widgetManagerOnly && !c.widgetManager) throw Error('Η αυτόνομη εμφάνιση χρειάζεται ενεργό Conky Manager.');
  if (c.widgetManager && (!conkyThemeIds.has(c.widgetTheme) || !Array.isArray(c.widgets) || !c.widgets.length)) throw Error('Διάλεξε έγκυρη εμφάνιση Conky και τουλάχιστον ένα widget.');
  for (const key of ['widgetAccent', 'widgetText', 'widgetBackground']) if (c[key] !== undefined && !/^#[a-f\d]{6}$/i.test(c[key])) throw Error('Χρησιμοποίησε έγκυρα χρώματα HEX για τα widgets.');
  if (c.widgetOpacity !== undefined && (!Number.isInteger(c.widgetOpacity) || c.widgetOpacity < 10 || c.widgetOpacity > 100)) throw Error('Η διαφάνεια Conky πρέπει να είναι από 10 έως 100%.');
  if (c.widgetFontSize !== undefined && (!Number.isInteger(c.widgetFontSize) || c.widgetFontSize < 9 || c.widgetFontSize > 24)) throw Error('Το μέγεθος γραμματοσειράς Conky πρέπει να είναι από 9 έως 24.');
  if(c.wallpaperPreset !== undefined && c.wallpaperPreset !== '' && !findWallpaper(c.wallpaperPreset)) throw Error('Άγνωστη ταπετσαρία.');
  if(c.wallpaperPhoto && !photoWallpapers.some(w=>w.id===c.wallpaperPhoto)) throw Error('Άγνωστη φωτογραφική ταπετσαρία.');
  return c;
}
export function parseTheme(value) {
  if (!value || value.format !== 'linux-studio-theme' || value.version !== 1 || typeof value.name !== 'string' || !value.name.trim() || value.name.length > 80
    || !['xfce', 'kde', 'gnome'].includes(value.desktop) || !Object.hasOwn(palettes, value.appearance)) throw Error('Δεν είναι έγκυρο θέμα Linux Studio.');
  const c = validateThemeSettings(value.customization);
  if (!['Sans', 'DejaVu Sans', 'DejaVu Serif', 'DejaVu Sans Mono'].includes(c.font)
    || !['auto', 'Papirus', 'Papirus-Dark', 'Papirus-Light'].includes(c.icons) || !['auto', 'Adwaita'].includes(c.cursor)
    || !['bottom', 'top', 'dock'].includes(c.panel) || !/^#[a-f\d]{6}$/i.test(c.accent)) throw Error('Μη έγκυρες επιλογές θέματος.');
  if (c.upstreamTheme && findUpstreamTheme(c.upstreamTheme).desktop !== value.desktop) throw Error('Το έτοιμο θέμα χρειάζεται συμβατό desktop.');
  // A theme never imports commands, personal files or wallpaper paths.
  const keys = ['panels','panelOpacity','windowButtons','blur','taskbar','menuStyle','upstreamTheme', 'font', 'icons', 'cursor', 'panel', 'accent', 'background', 'surface', 'text', 'secondary', 'fontSize', 'panelSize', 'widgetSide', 'widgets', 'widgetManager', 'widgetTheme', 'widgetAccent', 'widgetText', 'widgetBackground', 'widgetOpacity', 'widgetFontSize', 'wallpaperPreset', 'wallpaperPhoto'];
  return { format: value.format, version: 1, name: value.name.trim(), desktop: value.desktop, appearance: value.appearance,
    customization: Object.fromEntries(keys.filter(key => c[key] !== undefined).map(key => [key, key === 'panels' ? cleanPanels(c[key]) : key === 'wallpaperPreset' && c[key] ? findWallpaper(c[key]).id : c[key]])) };
}

const bases = [
  ['Windows 11 Light', 'Windows', 'kde', 'windows-light', 'bottom'],
  ['Windows 11 Dark', 'Windows', 'kde', 'windows-dark', 'bottom'],
  ['Windows Classic', 'Windows', 'xfce', 'graphite', 'bottom'],
  ['Plasma Breeze', 'KDE', 'kde', 'windows-light', 'bottom'],
  ['Plasma Night', 'KDE', 'kde', 'midnight', 'dock'],
  ['Plasma Nord', 'KDE', 'kde', 'nord', 'top'],
  ['GNOME Light', 'GNOME', 'gnome', 'ivory', 'top'],
  ['GNOME Dark', 'GNOME', 'gnome', 'graphite', 'top'],
  ['GNOME Ocean', 'GNOME', 'gnome', 'ocean', 'dock'],
  ['Xfce Classic', 'Xfce', 'xfce', 'windows-light', 'bottom'],
  ['Xfce Minimal', 'Xfce', 'xfce', 'graphite', 'top'],
  ['Xfce Studio', 'Xfce', 'xfce', 'nord', 'dock'],
  ...['kde','gnome'].flatMap(desktop=>['dracula','forest','sunset','rose','ivory','midnight','ocean','nord'].map(id=>[`${desktop === 'kde' ? 'Plasma' : 'GNOME'} ${id}`,desktop === 'kde' ? 'KDE' : 'GNOME',desktop,id,desktop === 'gnome'?'top':'bottom'])),
  ...['dracula', 'forest', 'sunset', 'rose', 'ivory', 'midnight', 'ocean', 'nord'].map(id => [id[0].toUpperCase() + id.slice(1), 'Χρώματα', 'xfce', id, 'bottom']),
];
export const themePresets = bases.map(([name, family, desktop, appearance, panel], index) => ({
  id: `base-${index}`, family, ...parseTheme({ format: 'linux-studio-theme', version: 1, name, desktop, appearance,
    customization: { ...Object.fromEntries(Object.entries(palettes[appearance]).filter(([key]) => key !== 'dark')), font: 'DejaVu Sans', fontSize: 10, panelSize: 40, icons: 'auto', cursor: 'auto', panel, widgetSide: 'right', widgets: [] } }),
}));
