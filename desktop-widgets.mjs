export function widgetFiles(c, palette) {
  if (!c.widgets?.length) return {};
  const blocks = {
    clock: '${time %H:%M}\n${time %A %d %B}',
    cpu: 'CPU ${cpu}%\n${cpubar 8,220}\n${cpugraph 36,220}',
    memory: 'RAM ${mem} / ${memmax}\n${membar 8,220}',
    disk: 'DISK ${fs_used /} / ${fs_size /}\n${fs_bar 8,220 /}',
    network: 'NETWORK\nDown ${downspeed $gw_iface}\nUp ${upspeed $gw_iface}',
    benchmark: 'SHA256 CPU benchmark\n${execi 15 cat ~/.cache/linux-studio/benchmark.txt 2>/dev/null}',
  };
  const files = {
    '/etc/skel/.config/conky/linux-studio.conf': `conky.config = {
alignment = 'top_${c.widgetSide || 'right'}', gap_x = 28, gap_y = 80,
background = true, double_buffer = true, update_interval = 1,
own_window = true, own_window_type = 'normal', own_window_transparent = true,
own_window_hints = 'undecorated,sticky,skip_taskbar,skip_pager',
use_xft = true, font = '${c.font}:size=${c.fontSize || 10}',
default_color = '${palette.text.slice(1)}', color1 = '${palette.accent.slice(1)}',
minimum_width = 240, maximum_width = 280,
};
conky.text = [[
${c.widgets.map(id => blocks[id]).join('\n\n')}
]];
`,
    '/etc/skel/.config/autostart/linux-studio-widgets.desktop': '[Desktop Entry]\nType=Application\nName=Linux Studio Widgets\nExec=sh /usr/local/share/linux-studio/widgets.sh\nTerminal=false\n',
  };
  files['/usr/local/share/linux-studio/widgets.sh'] = '#!/bin/sh\nexec conky --pause=8 -c "$HOME/.config/conky/linux-studio.conf"\n';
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
