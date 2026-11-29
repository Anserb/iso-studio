import assert from 'node:assert/strict';
import test from 'node:test';
import { appearanceFiles, appearancePackages } from '../desktop-appearance.mjs';
import { conkyManagerSource, conkyThemes, conkyWidgets } from '../conky-manager.mjs';
import { validateExtras } from '../studio-customization.mjs';
import { parseTheme, themePresets, validateThemeSettings } from '../theme-model.mjs';

const widgets = ['clock', 'cpu', 'temperature', 'processes', 'memory', 'disk', 'network'];
const manager = {
  ...themePresets[0].customization,
  widgets,
  widgetManager: true,
  widgetManagerOnly: true,
  widgetTheme: 'aurora',
  widgetAccent: '#55f4c7',
  widgetText: '#eafff8',
  widgetBackground: '#102d2b',
  widgetOpacity: 68,
  widgetFontSize: 14,
};
const options = { distro: 'debian', kernel: 'linux-image-amd64', desktop: 'xfce', appearance: 'default', name: 'conky-test', language: 'en_US.UTF-8', keyboard: 'us', apps: [], files: [], customization: manager };

test('Conky presets and richer live widgets are available and validated', () => {
  assert.equal(conkyThemes.length, 12);
  assert.equal(conkyWidgets.length, 8);
  assert.deepEqual(conkyWidgets.map(widget => widget.id), ['clock', 'cpu', 'temperature', 'processes', 'memory', 'disk', 'network', 'benchmark']);
  assert.doesNotThrow(() => validateThemeSettings(manager));
  assert.throws(() => validateThemeSettings({ ...manager, widgets: ['gpu-shell-command'] }));
  assert.throws(() => validateThemeSettings({ ...manager, widgetOpacity: 101 }));
  assert.throws(() => validateThemeSettings({ ...manager, widgetBackground: 'transparent' }));
});

test('manager-only customization works with default appearance without replacing desktop styling', () => {
  assert.doesNotThrow(() => validateExtras(options));
  const files = appearanceFiles('xfce', 'default', manager);
  assert.match(files['/etc/skel/.config/conky/linux-studio.conf'], /own_window_transparent = true/);
  assert.match(files['/etc/skel/.config/conky/linux-studio.conf'], /own_window_argb_value = 173/);
  assert.match(files['/etc/skel/.config/conky/linux-studio.conf'], /own_window_colour = '102d2b'/);
  assert.match(files['/etc/skel/.config/conky/linux-studio.conf'], /TOP PROCESSES/);
  assert.match(files['/usr/share/linux-studio/gpu-temperature.sh'], /nvidia-smi/);
  assert.match(files['/usr/share/linux-studio/conky-manager.py'], /ConkyManager/);
  assert.match(files['/usr/share/applications/linux-studio-conky-manager.desktop'], /Linux Studio Conky Manager/);
  assert.equal(files['/etc/skel/.config/gtk-3.0/gtk.css'], undefined);

  const baseline = appearanceFiles('xfce', 'nord', null);
  const withManager = appearanceFiles('xfce', 'nord', manager);
  assert.equal(withManager['/etc/skel/.config/gtk-3.0/gtk.css'], baseline['/etc/skel/.config/gtk-3.0/gtk.css']);
  assert.equal(withManager['/etc/skel/.config/xfce4/xfconf/xfce-perchannel-xml/xfce4-panel.xml'], baseline['/etc/skel/.config/xfce4/xfconf/xfce-perchannel-xml/xfce4-panel.xml']);
});

test('GTK, Conky and sensor package names match each supported Linux family', () => {
  assert.deepEqual(appearancePackages('debian', 'xfce', 'default', manager), ['conky', 'python3', 'python3-gi', 'gir1.2-gtk-3.0', 'fonts-dejavu-core', 'lm-sensors']);
  assert.deepEqual(appearancePackages('fedora', 'gnome', 'default', manager), ['conky', 'python3', 'gtk3', 'python3-gobject', 'dejavu-sans-fonts', 'lm_sensors']);
  assert.deepEqual(appearancePackages('arch', 'xfce', 'default', manager), ['conky', 'gtk3', 'python-gobject', 'ttf-dejavu', 'lm_sensors']);
  const themeWidgets = { ...manager, widgetManager: false, widgetManagerOnly: false };
  assert.ok(appearancePackages('debian', 'xfce', 'nord', themeWidgets).includes('lm-sensors'));
});

test('exported appearance themes do not preserve build-only manager separation', () => {
  const imported = parseTheme({ ...themePresets[0], customization: manager });
  assert.equal(imported.customization.widgetManager, true);
  assert.equal(Object.hasOwn(imported.customization, 'widgetManagerOnly'), false);
});

test('generated GTK manager source includes color, alpha and process controls', () => {
  const source = conkyManagerSource();
  assert.match(source, /own_window_argb_value = \{opacity\}/);
  assert.match(source, /own_window_colour = '\{settings\['background'\]\[1:\]\}'/);
  assert.match(source, /stderr=subprocess\.PIPE/);
  assert.match(source, /'temperature':/);
  assert.match(source, /'processes':/);
  assert.match(source, /def stop_conky\(\):/);
});
