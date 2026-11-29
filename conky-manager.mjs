export const conkyThemes = [
  { id: 'aurora', name: 'Aurora glass', accent: '#55f4c7', text: '#eafff8', background: '#102d2b' },
  { id: 'synthwave', name: 'Synthwave', accent: '#ff58d6', text: '#fff0fb', background: '#321347' },
  { id: 'ocean', name: 'Deep ocean', accent: '#43d9ff', text: '#e6f8ff', background: '#10283c' },
  { id: 'emerald', name: 'Emerald', accent: '#69ef8e', text: '#effff3', background: '#123527' },
  { id: 'sunset', name: 'Sunset glow', accent: '#ff9c62', text: '#fff4ea', background: '#402524' },
  { id: 'rose', name: 'Rose quartz', accent: '#ff79ac', text: '#fff0f6', background: '#3c2032' },
  { id: 'amethyst', name: 'Amethyst', accent: '#c49aff', text: '#f6efff', background: '#2c2145' },
  { id: 'amber', name: 'Amber', accent: '#ffd166', text: '#fff8e4', background: '#3b3020' },
  { id: 'arctic', name: 'Arctic', accent: '#91d9ff', text: '#f1f8ff', background: '#263846' },
  { id: 'citrus', name: 'Citrus pop', accent: '#d3f45b', text: '#f8ffe9', background: '#29341d' },
  { id: 'coral', name: 'Coral reef', accent: '#ff796d', text: '#fff2ee', background: '#402522' },
  { id: 'midnight', name: 'Midnight', accent: '#a7bcff', text: '#f0f3ff', background: '#20243c' },
];

export const conkyWidgets = [
  { id: 'clock', name: 'Ρολόι και ημερομηνία' },
  { id: 'cpu', name: 'CPU με γράφημα' },
  { id: 'temperature', name: 'Θερμοκρασίες CPU / GPU' },
  { id: 'processes', name: 'Κορυφαίες διεργασίες' },
  { id: 'memory', name: 'Μνήμη RAM' },
  { id: 'disk', name: 'Χώρος δίσκου' },
  { id: 'network', name: 'Δίκτυο με γράφημα' },
  { id: 'benchmark', name: 'Αποτέλεσμα benchmark' },
];

export const defaultConkyTheme = conkyThemes[0];

export function conkyManagerSource() {
  const themes = JSON.stringify(conkyThemes);
  const widgets = JSON.stringify(conkyWidgets);
  return `#!/usr/bin/env python3
import json
import os
import signal
import subprocess
import sys
import time
from pathlib import Path

import gi
gi.require_version('Gtk', '3.0')
from gi.repository import Gdk, Gtk

THEMES = ${themes}
WIDGETS = ${widgets}
DEFAULT_WIDGETS = ['clock', 'cpu', 'temperature', 'processes', 'memory', 'disk', 'network']
CONFIG = Path.home() / '.config' / 'conky' / 'linux-studio.conf'
SETTINGS = Path.home() / '.config' / 'linux-studio' / 'conky-manager.json'
PID_FILE = Path(os.environ.get('XDG_RUNTIME_DIR', str(Path.home() / '.cache'))) / 'linux-studio-conky.pid'
LABELS = {item['id']: item['name'] for item in WIDGETS}
BLOCKS = {
	'clock': '@@OPEN@@font DejaVu Sans:bold:size=34@@END@@@@OPEN@@time %H:%M@@END@@@@OPEN@@font@@END@@\\n@@OPEN@@color2@@END@@@@OPEN@@time %A, %d %B %Y@@END@@@@OPEN@@color@@END@@',
	'cpu': '@@OPEN@@color1@@END@@◉ PROC / CPU@@OPEN@@color@@END@@  @@OPEN@@cpu@@END@@%\\n@@OPEN@@cpubar 7,240@@END@@\\n@@OPEN@@cpugraph 30,240 __ACCENT__ __TEXT__@@END@@',
	'temperature': '@@OPEN@@color1@@END@@TEMPERATURE@@OPEN@@color@@END@@\\nCPU  @@OPEN@@acpitemp@@END@@\\nGPU  @@OPEN@@execi 15 sh /usr/share/linux-studio/gpu-temperature.sh@@END@@',
	'processes': '@@OPEN@@color1@@END@@TOP PROCESSES@@OPEN@@color@@END@@\\n@@OPEN@@top name 1@@END@@  @@OPEN@@top cpu 1@@END@@%\\n@@OPEN@@top name 2@@END@@  @@OPEN@@top cpu 2@@END@@%\\n@@OPEN@@top name 3@@END@@  @@OPEN@@top cpu 3@@END@@%\\n@@OPEN@@top name 4@@END@@  @@OPEN@@top cpu 4@@END@@%\\n@@OPEN@@top name 5@@END@@  @@OPEN@@top cpu 5@@END@@%',
	'memory': '@@OPEN@@color1@@END@@◉ MEM@@OPEN@@color@@END@@  @@OPEN@@mem@@END@@ / @@OPEN@@memmax@@END@@\\n@@OPEN@@membar 7,240@@END@@\\nAvailable  @@OPEN@@memfree@@END@@  Cached  @@OPEN@@cached@@END@@',
	'disk': '@@OPEN@@color1@@END@@◉ STORE@@OPEN@@color@@END@@\\n@@OPEN@@fs_used /@@END@@ / @@OPEN@@fs_size /@@END@@\\n@@OPEN@@fs_bar 7,240 /@@END@@\\nFree  @@OPEN@@fs_free /@@END@@',
	'network': '@@OPEN@@color1@@END@@◉ NET@@OPEN@@color@@END@@  @@OPEN@@gw_iface@@END@@\\n↓ @@OPEN@@downspeed $gw_iface@@END@@   ↑ @@OPEN@@upspeed $gw_iface@@END@@\\n@@OPEN@@downspeedgraph $gw_iface 30,240 __ACCENT__ __TEXT__@@END@@',
	'benchmark': '@@OPEN@@color1@@END@@SHA256 BENCHMARK@@OPEN@@color@@END@@\\n@@OPEN@@execi 15 cat ~/.cache/linux-studio/benchmark.txt 2>/dev/null@@END@@',
}


def home_settings():
	theme = dict(THEMES[0])
	return {'theme': theme['id'], 'accent': theme['accent'], 'text': theme['text'],
			'background': theme['background'], 'opacity': 76, 'font_size': 12,
			'side': 'right', 'widgets': DEFAULT_WIDGETS.copy()}


def safe_settings():
	value = home_settings()
	try:
		incoming = json.loads(SETTINGS.read_text(encoding='utf-8'))
		if isinstance(incoming, dict):
			value.update(incoming)
	except (OSError, ValueError):
		pass
	theme_ids = {item['id'] for item in THEMES}
	value['theme'] = value['theme'] if value.get('theme') in theme_ids else THEMES[0]['id']
	selected = value.get('widgets', DEFAULT_WIDGETS)
	value['widgets'] = [item for item in selected if item in LABELS] if isinstance(selected, list) else DEFAULT_WIDGETS.copy()
	for key, fallback in [('accent', THEMES[0]['accent']), ('text', THEMES[0]['text']), ('background', THEMES[0]['background'])]:
		color = value.get(key)
		value[key] = color if isinstance(color, str) and len(color) == 7 and color.startswith('#') and all(ch in '0123456789abcdefABCDEF' for ch in color[1:]) else fallback
	for key, fallback, low, high in [('opacity', 76, 10, 100), ('font_size', 12, 9, 24)]:
		try:
			value[key] = max(low, min(high, int(value.get(key, fallback))))
		except (TypeError, ValueError):
			value[key] = fallback
	value['side'] = value.get('side') if value.get('side') in ('left', 'right') else 'right'
	return value


def conky_config(settings):
	opacity = round(settings['opacity'] * 255 / 100)
	accent = settings['accent'][1:]
	text = settings['text'][1:]
	blocks = [BLOCKS[item].replace('__ACCENT__', accent).replace('__TEXT__', text).replace('@@OPEN@@', '$' + '{').replace('@@END@@', '}') for item in settings['widgets']]
	content = '\\n\\n'.join(blocks)
	return f\"\"\"conky.config = {{
	alignment = 'top_{settings['side']}',
	gap_x = 30,
	gap_y = 72,
	background = true,
	double_buffer = true,
	update_interval = 1,
	own_window = true,
	own_window_type = 'normal',
	own_window_transparent = true,
	own_window_argb_visual = true,
	own_window_argb_value = {opacity},
	own_window_colour = '{settings['background'][1:]}',
	own_window_hints = 'undecorated,sticky,skip_taskbar,skip_pager',
	use_xft = true,
	font = 'DejaVu Sans:size={settings['font_size']}',
	default_color = '{settings['text'][1:]}',
	color1 = '{settings['accent'][1:]}',
	color2 = '{settings['text'][1:]}',
	color3 = '{settings['accent'][1:]}',
	minimum_width = 250,
	maximum_width = 300,
}};
conky.text = [[
{content}
]];
\"\"\"


def save_and_start(settings):
	CONFIG.parent.mkdir(parents=True, exist_ok=True)
	SETTINGS.parent.mkdir(parents=True, exist_ok=True)
	CONFIG.write_text(conky_config(settings), encoding='utf-8')
	SETTINGS.write_text(json.dumps(settings, ensure_ascii=False, indent=2) + '\\n', encoding='utf-8')
	CONFIG.chmod(0o600)
	SETTINGS.chmod(0o600)
	stop_conky()
	process = subprocess.Popen(['conky', '-c', str(CONFIG)], stdin=subprocess.DEVNULL,
							   stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True,
							   start_new_session=True)
	time.sleep(0.25)
	if process.poll() is not None:
		_, error = process.communicate()
		raise RuntimeError(error.strip() or 'Το Conky τερματίστηκε πριν εμφανίσει τα widgets.')
	PID_FILE.parent.mkdir(parents=True, exist_ok=True)
	PID_FILE.write_text(str(process.pid), encoding='ascii')
	return process.pid


def stop_conky():
	try:
		pid = int(PID_FILE.read_text(encoding='ascii').strip())
		command = Path('/proc') / str(pid) / 'cmdline'
		args = command.read_bytes().replace(b'\\x00', b' ').decode(errors='replace')
		if 'conky' in args and str(CONFIG) in args:
			os.kill(pid, signal.SIGTERM)
			for _ in range(20):
				try:
					os.kill(pid, 0)
				except ProcessLookupError:
					break
				time.sleep(0.05)
	except (OSError, ValueError):
		pass
	try:
		PID_FILE.unlink()
	except OSError:
		pass


def rgba(hex_color, alpha):
	red, green, blue = (int(hex_color[i:i + 2], 16) / 255 for i in (1, 3, 5))
	return Gdk.RGBA(red, green, blue, alpha)


class ConkyManager(Gtk.Window):
	def __init__(self):
		super().__init__(title='Linux Studio · Conky Manager')
		self.set_default_size(800, 720)
		self.set_border_width(24)
		self.connect('destroy', Gtk.main_quit)
		self.settings = safe_settings()
		self._building = True
		root = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=16)
		self.add(root)
		heading = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=5)
		title = Gtk.Label(label='Conky Manager', xalign=0)
		title.get_style_context().add_class('title')
		subtitle = Gtk.Label(label='Φτιάξε τα δικά σου διαφανή widgets επιφάνειας εργασίας.', xalign=0)
		subtitle.set_line_wrap(True)
		heading.pack_start(title, False, False, 0)
		heading.pack_start(subtitle, False, False, 0)
		root.pack_start(heading, False, False, 0)
		scroll = Gtk.ScrolledWindow()
		scroll.set_policy(Gtk.PolicyType.NEVER, Gtk.PolicyType.AUTOMATIC)
		root.pack_start(scroll, True, True, 0)
		content = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=15)
		scroll.add(content)
		content.pack_start(self.theme_section(), False, False, 0)
		content.pack_start(self.preview_section(), False, False, 0)
		content.pack_start(self.widget_section(), False, False, 0)
		content.pack_start(self.tuning_section(), False, False, 0)
		actions = Gtk.Box(spacing=10)
		self.status = Gtk.Label(label='Οι αλλαγές αποθηκεύονται στο προφίλ σου.', xalign=0)
		self.status.set_line_wrap(True)
		actions.pack_start(self.status, True, True, 0)
		apply = Gtk.Button(label='Αποθήκευση και εφαρμογή')
		apply.get_style_context().add_class('suggested-action')
		apply.connect('clicked', self.apply)
		stop = Gtk.Button(label='Απόκρυψη widgets')
		stop.connect('clicked', self.stop)
		actions.pack_start(stop, False, False, 0)
		actions.pack_start(apply, False, False, 0)
		root.pack_start(actions, False, False, 0)
		self._building = False
		self.refresh_preview()

	def card(self, title):
		frame = Gtk.Frame(label=title)
		frame.set_shadow_type(Gtk.ShadowType.NONE)
		return frame

	def theme_section(self):
		frame = self.card('12 χρωματικές παραλλαγές')
		box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=10)
		box.set_border_width(12)
		frame.add(box)
		self.theme = Gtk.ComboBoxText()
		for item in THEMES:
			self.theme.append(item['id'], item['name'])
		self.theme.set_active_id(self.settings['theme'])
		self.theme.connect('changed', self.theme_changed)
		box.pack_start(self.theme, False, False, 0)
		self.theme_dots = Gtk.Label(xalign=0)
		box.pack_start(self.theme_dots, False, False, 0)
		return frame

	def preview_section(self):
		frame = self.card('Ζωντανή προεπισκόπηση')
		box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=7)
		box.set_border_width(16)
		frame.add(box)
		self.preview = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=8)
		self.preview.set_border_width(16)
		self.preview.get_style_context().add_class('widget-preview')
		box.pack_start(self.preview, False, False, 0)
		self.preview_note = Gtk.Label(label='Οι αριθμοί στην προεπισκόπηση είναι δείγματα. Στην επιφάνεια εργασίας εμφανίζονται ζωντανές μετρήσεις.', xalign=0)
		self.preview_note.set_line_wrap(True)
		box.pack_start(self.preview_note, False, False, 0)
		return frame

	def widget_section(self):
		frame = self.card('Widgets')
		box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=8)
		box.set_border_width(12)
		frame.add(box)
		self.checks = {}
		for item in WIDGETS:
			check = Gtk.CheckButton(label=item['name'])
			check.set_active(item['id'] in self.settings['widgets'])
			check.connect('toggled', self.refresh_preview)
			self.checks[item['id']] = check
			box.pack_start(check, False, False, 0)
		return frame

	def tuning_section(self):
		frame = self.card('Χρώμα, διαφάνεια και θέση')
		grid = Gtk.Grid(column_spacing=12, row_spacing=12)
		grid.set_border_width(12)
		frame.add(grid)
		self.accent = self.color_button(self.settings['accent'])
		self.text = self.color_button(self.settings['text'])
		self.background = self.color_button(self.settings['background'])
		for row, label, control in [(0, 'Χρώμα έμφασης', self.accent), (1, 'Χρώμα κειμένου', self.text), (2, 'Χρώμα γυαλιού', self.background)]:
			grid.attach(Gtk.Label(label=label, xalign=0), 0, row, 1, 1)
			grid.attach(control, 1, row, 1, 1)
		self.opacity = Gtk.Scale.new_with_range(Gtk.Orientation.HORIZONTAL, 10, 100, 1)
		self.opacity.set_value(self.settings['opacity'])
		self.opacity.set_value_pos(Gtk.PositionType.RIGHT)
		self.opacity.set_hexpand(True)
		grid.attach(Gtk.Label(label='Διαφάνεια', xalign=0), 0, 3, 1, 1)
		grid.attach(self.opacity, 1, 3, 1, 1)
		self.font_size = Gtk.SpinButton.new_with_range(9, 24, 1)
		self.font_size.set_value(self.settings['font_size'])
		grid.attach(Gtk.Label(label='Μέγεθος γραμματοσειράς', xalign=0), 0, 4, 1, 1)
		grid.attach(self.font_size, 1, 4, 1, 1)
		self.side = Gtk.ComboBoxText()
		self.side.append('right', 'Δεξιά')
		self.side.append('left', 'Αριστερά')
		self.side.set_active_id(self.settings['side'])
		grid.attach(Gtk.Label(label='Πλευρά οθόνης', xalign=0), 0, 5, 1, 1)
		grid.attach(self.side, 1, 5, 1, 1)
		for control in (self.accent, self.text, self.background, self.opacity):
			control.connect('color-set' if isinstance(control, Gtk.ColorButton) else 'value-changed', self.refresh_preview)
		self.font_size.connect('value-changed', self.refresh_preview)
		self.side.connect('changed', self.refresh_preview)
		return frame

	def color_button(self, value):
		color = Gdk.RGBA()
		color.parse(value)
		button = Gtk.ColorButton.new_with_rgba(color)
		button.set_use_alpha(False)
		return button

	def theme_changed(self, *_):
		if self._building:
			return
		item = next((entry for entry in THEMES if entry['id'] == self.theme.get_active_id()), THEMES[0])
		for button, key in ((self.accent, 'accent'), (self.text, 'text'), (self.background, 'background')):
			color = Gdk.RGBA()
			color.parse(item[key])
			button.set_rgba(color)
		self.refresh_preview()

	def collect(self):
		selected = self.theme.get_active_id()
		return {'theme': selected if selected in {item['id'] for item in THEMES} else THEMES[0]['id'],
				'accent': self.hex_color(self.accent),
				'text': self.hex_color(self.text),
				'background': self.hex_color(self.background),
				'opacity': int(self.opacity.get_value()), 'font_size': self.font_size.get_value_as_int(),
				'side': self.side.get_active_id() or 'right',
				'widgets': [item['id'] for item in WIDGETS if self.checks[item['id']].get_active()]}

	def hex_color(self, button):
		color = button.get_rgba()
		return '#{:02x}{:02x}{:02x}'.format(round(color.red * 255), round(color.green * 255), round(color.blue * 255))

	def refresh_preview(self, *_):
		if self._building:
			return
		accent, text = self.hex_color(self.accent), self.hex_color(self.text)
		background = self.hex_color(self.background)
		alpha = self.opacity.get_value() / 100
		self.preview.override_background_color(Gtk.StateFlags.NORMAL, rgba(background, alpha))
		self.preview.override_color(Gtk.StateFlags.NORMAL, rgba(text, 1))
		self.theme_dots.set_markup('<span foreground="{}">●</span>  <span foreground="{}">●</span>  <span foreground="{}">●</span>'.format(accent, text, background))
		for child in self.preview.get_children():
			self.preview.remove(child)
		selected = [item['id'] for item in WIDGETS if self.checks[item['id']].get_active()]
		if not selected:
			self.preview.pack_start(Gtk.Label(label='Διάλεξε ένα ή περισσότερα widgets.', xalign=0), False, False, 0)
		else:
			labels = {'clock': '12:48    Κυριακή, 29 Νοεμβρίου', 'cpu': 'PROC   CPU 24%    ▰▰▰▰▱▱▱', 'temperature': 'CPU 44°C    GPU 33°C (ενδεικτικά)', 'processes': 'TOP PROCESSES    conky 0.25% · Xorg 0.17%', 'memory': 'MEM   4.8 / 16 GB    Available 10 GB', 'disk': 'STORE   128 / 512 GB    ▰▰▰▱', 'network': 'NET   ↓ 8.2 MB/s      ↑ 1.4 MB/s', 'benchmark': 'SHA256   διαθέσιμο μετά το benchmark'}
			for index, item in enumerate(selected):
				row = Gtk.Box(spacing=8)
				marker = Gtk.Label(label='●')
				marker.override_color(Gtk.StateFlags.NORMAL, rgba(accent, 1))
				label = Gtk.Label(label=labels[item], xalign=0)
				label.override_color(Gtk.StateFlags.NORMAL, rgba(text, 1))
				row.pack_start(marker, False, False, 0)
				row.pack_start(label, True, True, 0)
				self.preview.pack_start(row, False, False, 0)
		self.preview.show_all()

	def apply(self, *_):
		settings = self.collect()
		if not settings['widgets']:
			self.status.set_text('Επίλεξε τουλάχιστον ένα widget για να εφαρμοστεί στο desktop.')
			return
		try:
			pid = save_and_start(settings)
			self.status.set_text('Αποθηκεύτηκε και εφαρμόστηκε. Conky PID: ' + str(pid))
		except (OSError, RuntimeError, subprocess.SubprocessError) as error:
			self.status.set_text('Δεν ήταν δυνατή η εφαρμογή: ' + str(error))

	def stop(self, *_):
		stop_conky()
		self.status.set_text('Τα widgets αποκρύφτηκαν. Οι αποθηκευμένες ρυθμίσεις διατηρούνται.')


def main():
	if '--autostart' in sys.argv:
		settings = safe_settings()
		if settings['widgets']:
			save_and_start(settings)
		return
	window = ConkyManager()
	window.show_all()
	Gtk.main()


if __name__ == '__main__':
	main()
`;
}
