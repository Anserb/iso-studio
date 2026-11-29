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
  { id: 'cpu', name: 'Κυκλικός μετρητής CPU' },
  { id: 'temperature', name: 'Κυκλική θερμοκρασία CPU / GPU' },
  { id: 'processes', name: 'Κυκλική ένδειξη διεργασιών' },
  { id: 'memory', name: 'Κυκλικός μετρητής RAM' },
  { id: 'disk', name: 'Κυκλικός χώρος δίσκου' },
  { id: 'network', name: 'Κυκλική ένδειξη δικτύου' },
  { id: 'benchmark', name: 'Αποτέλεσμα benchmark' },
];

export const defaultConkyTheme = conkyThemes[0];

export function conkyRingsSource({ widgets = conkyWidgets.map(item => item.id), accent = defaultConkyTheme.accent, text = defaultConkyTheme.text, fontSize = 12 } = {}) {
  const enabled = widgets.filter(id => id === '__WIDGETS__' || conkyWidgets.some(item => item.id === id));
  const luaWidgets = enabled.map(id => JSON.stringify(id)).join(', ');
  const colorTable = value => {
    if (value === '#__ACCENT__' || value === '#__TEXT__') return value.slice(1);
    const hex = /^#[0-9a-f]{6}$/i.test(value) ? value.slice(1) : defaultConkyTheme.accent.slice(1);
    return `{${[0, 2, 4].map(index => (parseInt(hex.slice(index, index + 2), 16) / 255).toFixed(4)).join(', ')}}`;
  };
  const size = fontSize === '__FONT_SIZE__' ? '__FONT_SIZE__ / 12' : `${Number.isFinite(fontSize) ? Math.min(24, Math.max(9, Math.round(fontSize))) : 12} / 12`;
  return `local widgets = {${luaWidgets}}
local accent = ${colorTable(accent)}
local foreground = ${colorTable(text)}
local font_scale = math.min(1.35, math.max(0.75, ${size}))
local tau = math.pi * 2

local function color(cr, value, alpha)
  cairo_set_source_rgba(cr, value[1], value[2], value[3], alpha or 1)
end

local function text_at(cr, x, y, size, value, shade, bold)
  local label = tostring(value or '')
  cairo_select_font_face(cr, 'DejaVu Sans', 0, bold and 1 or 0)
  cairo_set_font_size(cr, size * font_scale)
  color(cr, shade or foreground, 1)
  cairo_move_to(cr, x, y)
  cairo_show_text(cr, label)
end

local function center_text(cr, x, y, size, value, shade, bold)
  local label = tostring(value or '')
  cairo_select_font_face(cr, 'DejaVu Sans', 0, bold and 1 or 0)
  cairo_set_font_size(cr, size * font_scale)
  local width = #label * size * font_scale * 0.29
  color(cr, shade or foreground, 1)
  cairo_move_to(cr, x - width / 2, y)
  cairo_show_text(cr, label)
end

local function read_value(expression)
  local raw = conky_parse(expression) or ''
  local clean = string.gsub(raw, '^%s*(.-)%s*$', '%1')
  local number = tonumber(string.match(clean, '[%-]?%d+%.?%d*'))
  return number, clean
end

local function draw_ring(cr, x, y, radius, value, maximum)
  cairo_new_path(cr)
  cairo_set_line_width(cr, 5 * font_scale)
  color(cr, foreground, 0.16)
  cairo_arc(cr, x, y, radius, 0, tau)
  cairo_stroke(cr)
  if value ~= nil then
    local fraction = math.max(0, math.min(1, value / maximum))
    if fraction > 0 then
      cairo_new_path(cr)
      cairo_set_line_width(cr, 5 * font_scale)
      cairo_set_line_cap(cr, 1)
      color(cr, accent, 1)
      cairo_arc(cr, x, y, radius, -math.pi / 2, -math.pi / 2 + fraction * tau)
      cairo_stroke(cr)
    end
  end
end

local function metric(cr, x, y, value, fraction, title, detail)
  draw_ring(cr, x, y, 31 * font_scale, fraction, 100)
  center_text(cr, x, y + 4 * font_scale, 12, value, foreground, true)
  center_text(cr, x, y + 50 * font_scale, 8, title, accent, true)
  center_text(cr, x, y + 63 * font_scale, 7, detail or '', foreground, false)
end

local function draw_widget(cr, id, x, y)
  if id == 'clock' then
    local now = os.date('*t')
    draw_ring(cr, x, y, 31 * font_scale, now.min, 60)
    center_text(cr, x, y + 4 * font_scale, 11, os.date('%H:%M'), foreground, true)
    center_text(cr, x, y + 50 * font_scale, 8, 'TIME', accent, true)
    center_text(cr, x, y + 63 * font_scale, 7, os.date('%a %d %b'), foreground, false)
  elseif id == 'cpu' then
    local value = read_value('\${cpu}')
    metric(cr, x, y, value and string.format('%.0f%%', value) or 'N/A', value, 'CPU', 'PROCESSOR')
  elseif id == 'temperature' then
    local cpu = read_value('\${acpitemp}')
    local gpu = read_value('\${execi 15 sh /usr/share/linux-studio/gpu-temperature.sh}')
    metric(cr, x, y, cpu and string.format('%.0f°', cpu) or 'N/A', cpu, 'CPU TEMP', gpu and string.format('GPU %.0f°', gpu) or 'GPU N/A')
  elseif id == 'processes' then
    local value = read_value('\${top cpu 1}')
    local name = select(2, read_value('\${top name 1}'))
    local second = select(2, read_value('\${top name 2}'))
    local third = select(2, read_value('\${top name 3}'))
    if name == '' then name = 'TOP PROCESS' end
    metric(cr, x, y, value and string.format('%.0f%%', value) or 'N/A', value, string.sub(name, 1, 13), string.sub((second ~= '' and second or '—') .. ' · ' .. (third ~= '' and third or '—'), 1, 19))
  elseif id == 'memory' then
    local value = read_value('\${memperc}')
    local used = select(2, read_value('\${mem}'))
    local total = select(2, read_value('\${memmax}'))
    metric(cr, x, y, value and string.format('%.0f%%', value) or 'N/A', value, 'MEMORY', used .. ' / ' .. total)
  elseif id == 'disk' then
    local value = read_value('\${fs_used_perc /}')
    local used = select(2, read_value('\${fs_used /}'))
    local total = select(2, read_value('\${fs_size /}'))
    metric(cr, x, y, value and string.format('%.0f%%', value) or 'N/A', value, 'STORAGE', used .. ' / ' .. total)
  elseif id == 'network' then
    local interface = conky_parse('\${gw_iface}') or ''
    interface = string.match(interface, '[%w_.-]+') or ''
    local down, up = 0, 0
    if interface ~= '' then
      down = tonumber(conky_parse('\${downspeedf ' .. interface .. '}')) or 0
      up = tonumber(conky_parse('\${upspeedf ' .. interface .. '}')) or 0
    end
    local receive = down / 1048576
    local transmit = up / 1048576
    metric(cr, x, y, string.format('%.1f', receive), math.max(receive, transmit) / 25 * 100, 'NETWORK MB/S', string.format('UP %.1f MB/S', transmit))
  elseif id == 'benchmark' then
    local result = select(2, read_value('\${execi 15 cat ~/.cache/linux-studio/benchmark.txt 2>/dev/null}'))
    local done = result ~= ''
    metric(cr, x, y, done and 'READY' or '—', done and 100 or nil, 'SHA256 TEST', done and string.sub(result, 1, 18) or 'NOT RUN')
  end
end

function conky_draw_dashboard()
  if conky_window == nil then return end
  local surface = cairo_xlib_surface_create(conky_window.display, conky_window.drawable, conky_window.visual, conky_window.width, conky_window.height)
  local cr = cairo_create(surface)
  text_at(cr, 22, 27, 11, 'LINUX STUDIO', accent, true)
  local active = os.date('%a %d %b')
  local enabled_count = #widgets
  text_at(cr, 22, 45, 7, active .. '  ·  ' .. enabled_count .. ' LIVE WIDGETS', foreground, false)
  for index, id in ipairs(widgets) do
    local column = (index - 1) % 2
    local row = math.floor((index - 1) / 2)
    draw_widget(cr, id, 112 + column * 216, 104 + row * 112)
  end
  text_at(cr, 22, conky_window.height - 12, 6, 'LIVE SYSTEM DATA  ·  SENSOR / BENCHMARK VALUES MAY BE UNAVAILABLE', foreground, false)
  cairo_destroy(cr)
  cairo_surface_destroy(surface)
end
`;
}

export function conkyManagerSource() {
  const themes = JSON.stringify(conkyThemes);
  const widgets = JSON.stringify(conkyWidgets);
  const ringTemplate = conkyRingsSource({ widgets: ['__WIDGETS__'], accent: '#__ACCENT__', text: '#__TEXT__', fontSize: '__FONT_SIZE__' });
  return `#!/usr/bin/env python3
import json
import math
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
RING_SCRIPT = CONFIG.parent / 'linux-studio-rings.lua'
SETTINGS = Path.home() / '.config' / 'linux-studio' / 'conky-manager.json'
PID_FILE = Path(os.environ.get('XDG_RUNTIME_DIR', str(Path.home() / '.cache'))) / 'linux-studio-conky.pid'
LABELS = {item['id']: item['name'] for item in WIDGETS}
RING_TEMPLATE = ${JSON.stringify(ringTemplate)}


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


def lua_color(hex_value):
	return '{' + ', '.join(f'{int(hex_value[index:index + 2], 16) / 255:.4f}' for index in (1, 3, 5)) + '}'


def conky_config(settings):
	opacity = round(settings['opacity'] * 255 / 100)
	lua_path = json.dumps(str(RING_SCRIPT))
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
	lua_load = {lua_path},
	lua_draw_hook_pre = 'conky_draw_dashboard',
	minimum_width = 440,
	maximum_width = 440,
	minimum_height = 560,
}};
conky.text = [[\${{font DejaVu Sans:size=1}}\${{color}}\${{voffset 560}} ]];
\"\"\"


def save_and_start(settings):
	CONFIG.parent.mkdir(parents=True, exist_ok=True)
	SETTINGS.parent.mkdir(parents=True, exist_ok=True)
	widget_source = ', '.join(json.dumps(item) for item in settings['widgets'])
	ring_source = RING_TEMPLATE.replace('\\\"__WIDGETS__\\\"', widget_source)
	ring_source = ring_source.replace('__ACCENT__', lua_color(settings['accent']))
	ring_source = ring_source.replace('__TEXT__', lua_color(settings['text']))
	ring_source = ring_source.replace('__FONT_SIZE__', str(settings['font_size']))
	RING_SCRIPT.write_text(ring_source, encoding='utf-8')
	RING_SCRIPT.chmod(0o600)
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


class RingGauge(Gtk.DrawingArea):
	def __init__(self, accent, text, title, value, fraction, detail):
		super().__init__()
		self.set_size_request(126, 112)
		self.accent = Gdk.RGBA()
		self.accent.parse(accent)
		self.text = Gdk.RGBA()
		self.text.parse(text)
		self.title = title
		self.value = value
		self.fraction = fraction
		self.detail = detail
		self.connect('draw', self.draw_ring)

	def draw_ring(self, _widget, cr):
		width = self.get_allocated_width()
		center = width / 2
		radius = 31
		cr.set_line_width(5)
		cr.set_source_rgba(self.text.red, self.text.green, self.text.blue, 0.18)
		cr.arc(center, 37, radius, 0, math.pi * 2)
		cr.stroke()
		if self.fraction is not None and self.fraction > 0:
			cr.set_source_rgba(self.accent.red, self.accent.green, self.accent.blue, 1)
			cr.set_line_cap(1)
			cr.arc(center, 37, radius, -math.pi / 2, -math.pi / 2 + min(1, max(0, self.fraction)) * math.pi * 2)
			cr.stroke()
		cr.select_font_face('DejaVu Sans', 0, 1)
		cr.set_font_size(11)
		extents = cr.text_extents(self.value)
		cr.set_source_rgba(self.text.red, self.text.green, self.text.blue, 1)
		cr.move_to(center - extents[4] / 2, 41)
		cr.show_text(self.value)
		cr.set_font_size(8)
		extents = cr.text_extents(self.title.upper())
		cr.set_source_rgba(self.accent.red, self.accent.green, self.accent.blue, 1)
		cr.move_to(center - extents[4] / 2, 82)
		cr.show_text(self.title.upper())
		cr.set_font_size(7)
		detail = self.detail[:23]
		extents = cr.text_extents(detail)
		cr.set_source_rgba(self.text.red, self.text.green, self.text.blue, 0.85)
		cr.move_to(center - extents[4] / 2, 98)
		cr.show_text(detail)
		return False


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
		frame = self.card('Κυκλική προεπισκόπηση dashboard')
		box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=7)
		box.set_border_width(16)
		frame.add(box)
		self.preview = Gtk.Grid(column_spacing=12, row_spacing=10)
		self.preview.set_border_width(16)
		self.preview.get_style_context().add_class('widget-preview')
		box.pack_start(self.preview, False, False, 0)
		self.preview_note = Gtk.Label(label='Οι τιμές στους κυκλικούς μετρητές είναι ενδεικτικά δείγματα. Στο desktop οι δακτύλιοι ενημερώνονται από ζωντανά δεδομένα Conky.', xalign=0)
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
		samples = {
			'clock': ('12:48', 0.8, 'TIME', 'Κυριακή · 29 Νοε'),
			'cpu': ('24%', 0.24, 'CPU', 'Επεξεργαστής'),
			'temperature': ('44°', 0.44, 'CPU TEMP', 'GPU 33° δείγμα'),
			'processes': ('12%', 0.12, 'CONKY', 'Xorg · systemd'),
			'memory': ('30%', 0.30, 'MEMORY', '4.8 / 16 GB'),
			'disk': ('25%', 0.25, 'STORAGE', '128 / 512 GB'),
			'network': ('8.2', 0.33, 'NETWORK', '↑ 1.4 MB/s'),
			'benchmark': ('—', None, 'SHA256 TEST', 'Δεν εκτελέστηκε'),
		}
		if not selected:
			self.preview.attach(Gtk.Label(label='Διάλεξε ένα ή περισσότερα widgets.', xalign=0), 0, 0, 2, 1)
		else:
			for index, item in enumerate(selected):
				value, fraction, title, detail = samples[item]
				gauge = RingGauge(accent, text, title, value, fraction, detail)
				self.preview.attach(gauge, index % 2, index // 2, 1, 1)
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
