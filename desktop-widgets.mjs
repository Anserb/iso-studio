import { conkyManagerSource, conkyRingsSource, conkyThemes, defaultConkyTheme } from './conky-manager.mjs';

export function widgetFiles(c, palette) {
  if (!c.widgets?.length) return {};
  const accent = c.widgetAccent || palette.accent;
  const text = c.widgetText || c.text || palette.text;
  const fontSize = c.widgetFontSize ?? c.fontSize ?? 12;
  const files = {
    '/etc/skel/.config/conky/linux-studio.conf': `conky.config = {
alignment = 'top_${c.widgetSide || 'right'}', gap_x = 30, gap_y = 72,
background = true, double_buffer = true, update_interval = 1,
own_window = true, own_window_type = 'normal', own_window_transparent = true,
own_window_argb_visual = true, own_window_argb_value = ${Math.round((c.widgetOpacity ?? 76) * 255 / 100)},
own_window_colour = '${(c.widgetBackground || defaultConkyTheme.background).slice(1)}',
own_window_hints = 'undecorated,sticky,skip_taskbar,skip_pager',
use_xft = true, font = 'DejaVu Sans:size=${fontSize}',
default_color = '${text.slice(1)}', color1 = '${accent.slice(1)}', color2 = '${text.slice(1)}',
lua_load = '/usr/share/linux-studio/conky-rings.lua', lua_draw_hook_pre = 'conky_draw_dashboard',
minimum_width = 440, maximum_width = 440, minimum_height = 560,
};
conky.text = [[${'${font DejaVu Sans:size=1}${color}${voffset 560}'} ]];
`,
    '/usr/share/linux-studio/conky-rings.lua': conkyRingsSource({ widgets: c.widgets, accent, text, fontSize }),
    '/etc/skel/.config/autostart/linux-studio-widgets.desktop': `[Desktop Entry]\nType=Application\nName=Linux Studio Widgets\nExec=${c.widgetManager ? '/usr/bin/python3 /usr/share/linux-studio/conky-manager.py --autostart' : '/usr/local/share/linux-studio/widgets.sh'}\nTerminal=false\n`,
  };
  if (c.widgets.includes('temperature')) files['/usr/share/linux-studio/gpu-temperature.sh'] = '#!/bin/sh\nif command -v nvidia-smi >/dev/null 2>&1; then\n  nvidia-smi --query-gpu=temperature.gpu --format=csv,noheader,nounits 2>/dev/null | sed -n \'1p\'\nelif command -v sensors >/dev/null 2>&1; then\n  value=$(sensors 2>/dev/null | awk \'/edge:|junction:/ {gsub(/[^0-9.]/, "", $2); print $2; exit}\')\n  [ -n "$value" ] || value=N/A\n  printf \'%s\\n\' "$value"\nelse\n  printf \'N/A\\n\'\nfi\n';
  files['/usr/local/share/linux-studio/widgets.sh'] = '#!/bin/sh\nexec conky --pause=8 -c "$HOME/.config/conky/linux-studio.conf"\n';
  if (c.widgetManager) {
    const theme = conkyThemes.find(item => item.id === c.widgetTheme) || defaultConkyTheme;
    const settings = { theme: theme.id, accent: c.widgetAccent || theme.accent, text: c.widgetText || theme.text, background: c.widgetBackground || theme.background, opacity: c.widgetOpacity ?? 76, font_size: c.widgetFontSize ?? c.fontSize ?? 12, side: c.widgetSide || 'right', widgets: c.widgets };
    files['/usr/share/linux-studio/conky-manager.py'] = conkyManagerSource();
    files['/etc/skel/.config/linux-studio/conky-manager.json'] = JSON.stringify(settings, null, 2) + '\n';
    files['/usr/share/applications/linux-studio-conky-manager.desktop'] = '[Desktop Entry]\nType=Application\nName=Linux Studio Conky Manager\nComment=Προσαρμογή διαφανών widgets επιφάνειας εργασίας\nExec=/usr/bin/python3 /usr/share/linux-studio/conky-manager.py\nTerminal=false\nIcon=utilities-system-monitor\nCategories=Settings;DesktopSettings;\n';
  }
  if (c.widgets.includes('benchmark')) {
    files['/usr/share/linux-studio/cpu-benchmark.py'] = `import hashlib, time, pathlib
print('Linux Studio SHA256 benchmark: single process, 5 seconds. This is not a standardized cross-system score.')
data = b'x' * (1024 * 1024)
start = time.perf_counter()
count = 0
while time.perf_counter() - start < 5:
    hashlib.sha256(data).digest()
    count += 1
elapsed = time.perf_counter() - start
result = f'{count / elapsed:.1f} MiB/s (SHA256, one process)'
folder = pathlib.Path.home() / '.cache' / 'linux-studio'
folder.mkdir(parents=True, exist_ok=True)
(folder / 'benchmark.txt').write_text(result)
print(result)
input('Press Enter to close...')
`;
    files['/etc/skel/Desktop/linux-studio-benchmark.desktop'] = '[Desktop Entry]\nType=Application\nName=Linux Studio CPU Benchmark\nExec=python3 /usr/share/linux-studio/cpu-benchmark.py\nTerminal=true\nIcon=utilities-system-monitor\n';
    files['/usr/share/applications/linux-studio-benchmark.desktop'] = files['/etc/skel/Desktop/linux-studio-benchmark.desktop'];
  }
  return files;
}
