import { readPanels } from './panels-model.mjs';
import { findWallpaper } from './wallpaper-library.mjs';
import { palettes } from './desktop-appearance.mjs';
import { creationPresets } from './studio-customization.mjs';
import { initThemeBuilder } from './theme-builder.mjs';
import { createDesktopPreview } from './desktop-preview.mjs';
import { conkyThemes, conkyWidgets, defaultConkyTheme } from './conky-manager.mjs';

export function initStudio({ getOptions, applyOptions, onBusy, checkUpdates }) {
  const $ = id => document.getElementById(id);
  let themeBuilder, upstreamTheme = '';
  let files = [], busy = false, otherBusy = false, selectedIso;
  const el = (tag, text, className) => { const node = document.createElement(tag); if (text !== undefined) node.textContent = text; if (className) node.className = className; return node; };
  const button = (text, action, className = 'secondary') => { const node = el('button', text, className); node.type = 'button'; node.addEventListener('click', () => void attempt(action)); return node; };
  const api = async (path, data) => {
    const response = await fetch(path, data === undefined ? undefined : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Η ενέργεια δεν ολοκληρώθηκε.');
    return result;
  };
  function notice(message, error = false) { $('studio-notice').textContent = message; $('studio-notice').hidden = !message; $('studio-notice').toggleAttribute('data-error', error); }
  async function attempt(action) { try { notice(''); return await action(); } catch (error) { notice(error.message, true); } }
  const date = value => value ? new Date(value).toLocaleString('el-GR') : '—';
  function fileList() {
    $('personal-file-list').replaceChildren(...files.map(file => {
      const item = el('li');
      const destination = el('select'); destination.setAttribute('aria-label', `Φάκελος για ${file.name}`);
      destination.append(...['LinuxStudio', 'Documents', 'Pictures', 'Desktop'].map(name => new Option(name, name)));
      destination.value = file.destination || 'LinuxStudio'; destination.addEventListener('change', () => { file.destination = destination.value; });
      item.append(el('span', `${file.name} · ${(file.content.length * .75 / 1024).toFixed(0)} KB`), destination, button('Αφαίρεση', () => { files = files.filter(item => item !== file); fileList(); preview(); })); return item;
    }));
    const value = $('custom-wallpaper').value;
    $('custom-wallpaper').replaceChildren(new Option('Χρώματα θέματος', ''), ...files.filter(file => /\.(png|jpe?g)$/i.test(file.name)).map(file => new Option(file.name, file.name)));
    $('custom-wallpaper').value = files.some(file => file.name === value) ? value : '';
  }
  const checkedWidgets = () => [...$('theme-widget-list').querySelectorAll('input:checked')].map(input => input.value);
  function extras() {
    const options = getOptions();
    const graphics = options.desktop !== 'standard';
    const themeEnabled = $('custom-enabled').checked && graphics && options.appearance !== 'default';
    let customization = themeEnabled ? { upstreamTheme, ...(['kde','xfce','gnome'].includes(options.desktop)?{panels:JSON.parse($('custom-panels').value)}:{}), panelOpacity:$('custom-panelOpacity').value,windowButtons:$('custom-windowButtons').value,blur:$('custom-blur').value==='true', taskbar: JSON.parse($('custom-taskbar').value), menuStyle: $('custom-menuStyle').value, font: $('custom-font').value, icons: $('custom-icons').value, cursor: $('custom-cursor').value, panel: $('custom-panel').value, accent: $('custom-accent').value, wallpaper: $('custom-wallpaper').value, ...Object.fromEntries(['background','surface','text','secondary','widgetSide','wallpaperPreset','wallpaperPhoto'].map(key => [key, $(`custom-${key}`).value])), fontSize: Number($('custom-fontSize').value), panelSize: Number($('custom-panelSize').value), widgets: checkedWidgets() } : null;
    if ($('widget-manager-enabled').checked) {
      const palette = conkyThemes.find(item => item.id === $('widget-manager-theme').value) || defaultConkyTheme;
      customization ||= { upstreamTheme:'', panelOpacity:'adaptive', windowButtons:'right', blur:true, taskbar:['launcher','tasks','spacer','tray','clock','desktop'], menuStyle:'kickoff', font:'DejaVu Sans', icons:'auto', cursor:'auto', panel:'bottom', accent:palette.accent, background:palette.background, surface:palette.background, text:palette.text, secondary:palette.background, fontSize:10, panelSize:40, wallpaper:'', wallpaperPreset:'', wallpaperPhoto:'', widgets:checkedWidgets() };
      Object.assign(customization, { widgetManager:true, widgetManagerOnly:!themeEnabled, widgetTheme:palette.id, widgetAccent:$('widget-manager-accent').value, widgetText:$('widget-manager-text').value, widgetBackground:$('widget-manager-background').value, widgetOpacity:Number($('widget-manager-opacity').value), widgetFontSize:Number($('widget-manager-font-size').value), widgetSide:$('custom-widgetSide').value, widgets:checkedWidgets() });
    }
    return { files, ...(customization ? { customization } : {}) };
  }
  function setExtras(options) {
    files = options.files || []; fileList();
    const c = options.customization; $('custom-panels').value=JSON.stringify(readPanels(c));for(const [key,fallback] of Object.entries({panelOpacity:'adaptive',windowButtons:'right',blur:true}))$('custom-'+key).value=String(c?.[key]??fallback); $('custom-taskbar').value=JSON.stringify(c?.taskbar || ['launcher','tasks','spacer','tray','clock','desktop']);$('custom-menuStyle').value=c?.menuStyle || 'kickoff'; upstreamTheme = c?.upstreamTheme || '';
    $('custom-enabled').checked = Boolean(c && !c.widgetManagerOnly && (options.appearance || 'default') !== 'default');
    if (c) for (const key of ['font', 'icons', 'cursor', 'panel', 'accent', 'wallpaper', 'background', 'surface', 'text', 'secondary', 'fontSize', 'panelSize', 'widgetSide', 'wallpaperPreset', 'wallpaperPhoto']) $(`custom-${key}`).value = (key === 'wallpaperPreset' ? findWallpaper(c[key])?.id : c[key]) ?? ({fontSize:10,panelSize:40,widgetSide:'right',...palettes[options.appearance]}[key] || '');
    $('widget-manager-enabled').checked = Boolean(c?.widgetManager ?? c?.widgets?.length);
    const theme = conkyThemes.find(item => item.id === c?.widgetTheme) || defaultConkyTheme;
    $('widget-manager-theme').value = theme.id;
    $('widget-manager-accent').value = c?.widgetAccent || theme.accent;
    $('widget-manager-text').value = c?.widgetText || theme.text;
    $('widget-manager-background').value = c?.widgetBackground || theme.background;
    $('widget-manager-opacity').value = c?.widgetOpacity ?? 76;
    $('widget-manager-font-size').value = c?.widgetFontSize ?? c?.fontSize ?? 12;
    for (const input of $('theme-widget-list').querySelectorAll('input')) input.checked = Boolean(c?.widgets?.includes(input.value));
    if(c?.widgets) for(const id of c.widgets) $('theme-widget-list').append($('theme-widget-list').querySelector(`[data-widget="${id}"]`));
    syncConkyThemeCards(); preview();
  }
  function download(name, object) {
    const href = URL.createObjectURL(new Blob([JSON.stringify(object, null, 2)], { type: 'application/json' }));
    const link = el('a'); link.download = name; link.href = href; link.click(); setTimeout(() => URL.revokeObjectURL(href), 1000);
  }
  const configuration = () => ({ ...getOptions(), ...extras() });
  const livePreview = createDesktopPreview({ getConfiguration: configuration });

  for(const { id, name } of conkyWidgets) {
    const row=el('div',undefined,'theme-widget-row'); row.dataset.widget=id;
    const field=el('label'); const input=el('input'); input.type='checkbox'; input.value=id; field.append(input,document.createTextNode(name));
    row.append(field,button('Πάνω',()=>{if(row.previousElementSibling) row.previousElementSibling.before(row);preview();}),button('Κάτω',()=>{if(row.nextElementSibling) row.nextElementSibling.after(row);preview();})); $('theme-widget-list').append(row);
  }
  themeBuilder=initThemeBuilder({configuration,applyOptions,setExtras,preview,notice,download});
  $('widget-manager-options').append($('custom-widgets'));
  for (const theme of conkyThemes) {
    $('widget-manager-theme').append(new Option(theme.name, theme.id));
    const card = el('button', undefined, 'conky-theme-card'); card.type = 'button'; card.dataset.theme = theme.id;
    const swatches = el('span', undefined, 'conky-theme-swatches');
    for (const color of [theme.accent, theme.text, theme.background]) { const dot = el('i'); dot.style.backgroundColor = color; swatches.append(dot); }
    card.append(swatches, el('strong', theme.name));
    card.addEventListener('click', () => { $('widget-manager-theme').value = theme.id; $('widget-manager-accent').value = theme.accent; $('widget-manager-text').value = theme.text; $('widget-manager-background').value = theme.background; preview(); });
    $('conky-theme-choices').append(card);
  }
  function syncConkyThemeCards() {
    const selected = $('widget-manager-theme').value;
    for (const card of $('conky-theme-choices').querySelectorAll('.conky-theme-card')) card.setAttribute('aria-pressed', String(card.dataset.theme === selected));
  }
  function updateConkyPreview() {
    const opacity = Number($('widget-manager-opacity').value) / 100;
    $('widget-manager-opacity-value').value = `${$('widget-manager-opacity').value}%`;
    const card = $('conky-manager-preview');
    card.style.backgroundColor = $('widget-manager-background').value + Math.round(opacity * 255).toString(16).padStart(2, '0');
    card.style.color = $('widget-manager-text').value;
    card.style.borderColor = $('widget-manager-accent').value;
    card.style.setProperty('--conky-accent', $('widget-manager-accent').value);
    const samples = {
      clock: { title: 'TIME', value: '12:48', fraction: 0.8, detail: 'Κυριακή · 29 Νοε' },
      cpu: { title: 'CPU', value: '24%', fraction: 0.24, detail: 'Επεξεργαστής' },
      temperature: { title: 'CPU TEMP', value: '44°', fraction: 0.44, detail: 'GPU 33° · δείγμα' },
      processes: { title: 'PROCESS', value: '12%', fraction: 0.12, detail: 'conky · Xorg · systemd' },
      memory: { title: 'MEMORY', value: '30%', fraction: 0.30, detail: '4,8 / 16 GB' },
      disk: { title: 'STORAGE', value: '25%', fraction: 0.25, detail: '128 / 512 GB' },
      network: { title: 'NETWORK', value: '8.2', fraction: 0.33, detail: '↓ / ↑ 1,4 MB/s' },
      benchmark: { title: 'SHA256 TEST', value: '—', fraction: null, detail: 'Δεν εκτελέστηκε' },
    };
    const selected = checkedWidgets();
    $('conky-preview-items').replaceChildren(...selected.map(id => {
      const sample = samples[id];
      const card = el('article', undefined, 'conky-gauge-card');
      card.style.setProperty('--conky-accent', $('widget-manager-accent').value);
      card.setAttribute('aria-label', `${sample.title}: ${sample.value}. ${sample.detail}. Ενδεικτική τιμή.`);
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 100 100');
      svg.setAttribute('role', 'img');
      const svgTitle = document.createElementNS(svg.namespaceURI, 'title');
      svgTitle.textContent = `${sample.title}: ${sample.value}`;
      svg.append(svgTitle);
      const circle = (radius, className) => {
        const node = document.createElementNS(svg.namespaceURI, 'circle');
        node.setAttribute('cx', '50'); node.setAttribute('cy', '50'); node.setAttribute('r', String(radius));
        node.setAttribute('class', className);
        svg.append(node);
        return node;
      };
      circle(43, 'conky-gauge-track');
      const progress = circle(43, 'conky-gauge-progress');
      const circumference = 2 * Math.PI * 43;
      progress.setAttribute('stroke-dasharray', String(circumference));
      progress.setAttribute('stroke-dashoffset', String(sample.fraction === null ? circumference : circumference * (1 - sample.fraction)));
      const value = document.createElementNS(svg.namespaceURI, 'text');
      value.setAttribute('x', '50'); value.setAttribute('y', '55'); value.setAttribute('class', 'conky-gauge-value');
      value.textContent = sample.value; svg.append(value);
      card.append(svg, el('strong', sample.title), el('small', sample.detail));
      return card;
    }));
    if (!selected.length) $('conky-preview-items').append(el('p', 'Επίλεξε τουλάχιστον ένα widget.', 'studio-help'));
    const active = $('widget-manager-enabled').checked;
    const graphical = getOptions().desktop !== 'standard';
    $('widget-manager-note').textContent = !graphical && active ? 'Το επιλεγμένο ISO είναι μόνο τερματικό. Διάλεξε KDE, Xfce ή GNOME για να συμπεριλάβεις Conky.' : active ? 'Ενεργό για το ISO. Θα προστεθεί ξεχωριστή εφαρμογή Conky Manager στο μενού και η επιλεγμένη όψη θα ξεκινά κατά τη σύνδεση.' : 'Προεπισκόπηση μόνο. Ενεργοποίησε την ενσωμάτωση για να συμπεριληφθούν στο ISO.';
    syncConkyThemeCards();
  }
  for (const preset of creationPresets) {
    const card = button('', async () => { applyOptions({ ...getOptions(), desktop: preset.desktop, appearance: preset.appearance, apps: preset.apps }, true); setExtras({ files }); location.hash = 'desktop'; });
    card.classList.add('creation-preset'); card.append(el('strong', preset.name), el('small', preset.detail)); $('creation-presets').append(card);
  }
  $('personal-files').addEventListener('change', () => void attempt(async () => {
    const incoming = [...$('personal-files').files];
    if (incoming.length + files.length > 30) throw new Error('Μπορείς να προσθέσεις έως 30 αρχεία.');
    const additions = [];
    for (const file of incoming) {
      if (!/^[\p{L}\p{N}_ .()-]{1,100}$/u.test(file.name) || file.name.startsWith('.') || file.name.includes('..')) throw new Error('Χρησιμοποίησε απλό όνομα αρχείου, χωρίς ειδικούς χαρακτήρες ή διαδρομές.');
      if (file.size > 8 * 1024 ** 2) throw new Error('Κάθε αρχείο μπορεί να είναι έως 8 MB.');
      const content = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onerror = reject; reader.onload = () => resolve(reader.result.split(',')[1]); reader.readAsDataURL(file); });
      additions.push({ name: file.name, content, destination: 'LinuxStudio' });
    }
    const next = [...files.filter(file => !additions.some(item => item.name === file.name)), ...additions];
    if (next.reduce((sum, file) => sum + file.content.length * .75, 0) > 20 * 1024 ** 2) throw new Error('Το σύνολο αρχείων μπορεί να είναι έως 20 MB.');
    files = next; fileList(); preview(); $('personal-files').value = ''; notice('Διάλεξε τον φάκελο προορισμού για κάθε αρχείο. Οι φάκελοι δημιουργούνται στο home του νέου χρήστη.');
  }));
  function preview() {
    const eligible = document.querySelector('[name="appearance"]:checked')?.value !== 'default' && document.querySelector('[name="desktop"]:checked')?.value !== 'standard';
    const graphics = document.querySelector('[name="desktop"]:checked')?.value !== 'standard';
    $('widget-manager-enabled').disabled = !graphics && !$('widget-manager-enabled').checked;
    $('custom-enabled').disabled = !eligible;
    const enabled = eligible && $('custom-enabled').checked;
    $('custom-controls').disabled = !enabled;
    $('custom-widgets').disabled = !graphics || !$('widget-manager-enabled').checked;
    livePreview.render(); themeBuilder?.sync(); updateConkyPreview();
  }
  for (const input of document.querySelectorAll('#customization-lab input, #customization-lab select, #conky-manager input, #conky-manager select')) input.addEventListener('input', preview);
  for (const input of document.querySelectorAll('#customization-lab input, #customization-lab select, #conky-manager input, #conky-manager select')) input.addEventListener('change', preview);
  $('widget-manager-enabled').addEventListener('change', () => {
    if ($('widget-manager-enabled').checked && !checkedWidgets().length) for (const id of ['clock', 'cpu', 'temperature', 'processes', 'memory', 'disk', 'network']) { const input = $('theme-widget-list').querySelector(`input[value="${id}"]`); if (input) input.checked = true; }
    preview();
  });
  $('widget-manager-theme').value = defaultConkyTheme.id;
  $('widget-manager-theme').addEventListener('change', () => { const theme = conkyThemes.find(item => item.id === $('widget-manager-theme').value) || defaultConkyTheme; $('widget-manager-accent').value = theme.accent; $('widget-manager-text').value = theme.text; $('widget-manager-background').value = theme.background; preview(); });
  $('custom-wallpaper').addEventListener('change',()=>{if($('custom-wallpaper').value){$('custom-wallpaperPreset').value='';$('custom-wallpaperPhoto').value='';preview();}});
  document.querySelector('#configuration').addEventListener('input', preview);
  $('save-profile').addEventListener('click', () => void attempt(async () => {
    const label = $('profile-label').value.trim();
    await api('/api/profiles', { label, options: configuration() });
    notice(`Αποθηκεύτηκε το προφίλ «${label}».`); await profiles();
  }));
  $('export-current').addEventListener('click', () => download('linux-studio-profile.json', { format: 'linux-studio-profile', version: 1, label: $('profile-label').value || 'Το Linux μου', options: configuration() }));
  $('import-profile').addEventListener('change', () => void attempt(async () => {
    const file = $('import-profile').files[0]; if (!file) return;
    if (file.size > 32 * 1024 ** 2) throw new Error('Το προφίλ είναι πολύ μεγάλο.');
    const imported = JSON.parse(await file.text());
    if (imported.format !== 'linux-studio-profile' || imported.version !== 1) throw new Error('Δεν είναι προφίλ Linux Studio.');
    const saved = await api('/api/profiles', { label: imported.label, options: imported.options });
    applyOptions(imported.options); setExtras(imported.options); $('profile-label').value = saved.label;
    $('import-profile').value = ''; await profiles(); notice('Το προφίλ εισήχθη και φορτώθηκε.'); location.hash = 'summary';
  }));
  async function profiles() {
    const data = await api('/api/profiles');
    $('profile-list').replaceChildren(...data.map(profile => {
      const item = el('article', undefined, 'studio-card');
      item.append(el('h3', profile.label), el('p', `${profile.options.distro} / ${profile.options.desktop} · ${date(profile.updatedAt)}`));
      const actions = el('div', undefined, 'studio-actions');
      actions.append(button('Φόρτωση', async () => { const full = await api(`/api/profiles/${profile.id}`); applyOptions(full.options); setExtras(full.options); $('profile-label').value = full.label; location.hash = 'summary'; }),
        button('Εξαγωγή', async () => { const full = await api(`/api/profiles/${profile.id}`); download('linux-studio-profile.json', { format: 'linux-studio-profile', version: 1, label: full.label, options: full.options }); }),
        button('Διαγραφή', async () => { if (confirm(`Να διαγραφεί το προφίλ «${profile.label}»;`)) { await api('/api/profiles/delete', { id: profile.id }); await profiles(); } }));
      item.append(actions); return item;
    }));
    if (!data.length) $('profile-list').append(el('p', 'Δεν έχεις αποθηκεύσει προφίλ ακόμη. Ρύθμισε το ISO σου και πάτησε «Αποθήκευση προφίλ».', 'empty-note'));
  }

  async function hostTheme() {
    try {
      const host=await api('/api/host-appearance'); $('host-theme-system').textContent=host.platform+' / '+host.desktop; $('host-theme-state').textContent='Τρέχουσα εμφάνιση: '+(host.mode||'—'); $('host-theme-detail').textContent=host.detail;
      const labels={theme:'Αλλαγή θέματος',wallpaper:'Ταπετσαρία',fonts:'Γραμματοσειρές',taskbar:'Γραμμή εργασιών'};
      $('host-theme-actions').replaceChildren(...host.targets.map(target=>button(labels[target],()=>api('/api/host-appearance/open',{target}))));
    }catch(e){$('host-theme-state').textContent=e.message;}
  }
  $('host-theme-refresh').addEventListener('click',()=>void hostTheme());
  window.addEventListener('hashchange',()=>{if(location.hash==='#host-theme')void hostTheme();});
  if(location.hash==='#host-theme')void hostTheme();
  async function preflight() {
    const button = $('preflight-check'); button.disabled = true;
    $('preflight-results').textContent = 'Έλεγχος χώρου, εργαλείων και σύνδεσης…';
    try {
      const result = await api('/api/preflight', configuration());
      $('preflight-results').replaceChildren(...result.checks.map(check => { const row = el('div', undefined, 'preflight-row'); row.dataset.state = check.state; row.append(el('strong', `${check.state === 'ready' ? '✓' : check.state === 'warning' ? '!' : '×'} ${check.name}`), el('p', check.detail)); return row; }));
    } finally { button.disabled = false; }
  }
  $('preflight-check').addEventListener('click', () => void attempt(preflight));
  function lock(value) { busy = value; onBusy(value); for (const button of document.querySelectorAll('[data-operation]')) button.disabled = value || otherBusy; }
  document.addEventListener('studio-busy', event => { otherBusy = event.detail; for (const button of document.querySelectorAll('[data-operation]')) button.disabled = busy || otherBusy; });

  async function installedApps() {
    const data = await api('/api/apps/installed');
    $('managed-apps').replaceChildren(...data.apps.map(app => {
      const row = el('article', undefined, 'studio-card'); row.append(el('h3', app.name), el('p', `${app.id} · ${app.scope === 'user' ? 'Προσωπική εγκατάσταση' : 'Εγκατάσταση συστήματος'}`));
      const actions = el('div', undefined, 'studio-actions');
      for (const [label, action] of [['Άνοιγμα', 'launch'], ['Ενημέρωση', 'update'], ['Απεγκατάσταση', 'uninstall']]) {
        const control = button(label, async () => {
          if (busy || otherBusy) return;
          if (action === 'uninstall' && !confirm(`Να απεγκατασταθεί το ${app.name}; Τα προσωπικά δεδομένα της εφαρμογής θα διατηρηθούν.`)) return;
          if (action === 'launch') { await api('/api/apps/launch', { id: app.id, scope: app.scope }); notice(`Ζητήθηκε το άνοιγμα του ${app.name}.`); }
          else await manage(action, [app]);
        }); control.dataset.operation = ''; control.disabled = busy || otherBusy; actions.append(control);
      }
      row.append(actions); return row;
    }));
    if (!data.apps.length) $('managed-apps').append(el('p', data.platform === 'linux' ? 'Δεν βρέθηκαν εγκατεστημένες εφαρμογές Flatpak.' : 'Άνοιξε το Linux Studio στο Linux για διαχείριση των εγκατεστημένων εφαρμογών του.', 'empty-note'));
  }
  async function followApps(id) {
    lock(true); $('manager-job').hidden = false;
    try {
      while (true) {
        const job = await api(`/api/apps/jobs/${id}`);
        $('manager-status').textContent = job.state === 'running' ? `Εργασία: ${job.current || 'προετοιμασία'}…` : job.error || (job.state === 'ready' ? 'Η εργασία ολοκληρώθηκε.' : 'Η εργασία ολοκληρώθηκε με σφάλματα. Δες την καταγραφή.');
        $('manager-log').textContent = job.log;
        if (job.state !== 'running') break;
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    } finally { lock(false); await installedApps(); }
  }
  async function manage(action, apps = []) { const job = await api('/api/apps/manage', { action, apps: apps.map(({ id, scope }) => ({ id, scope })) }); await followApps(job.id); }
  $('managed-refresh').addEventListener('click', () => void attempt(installedApps));
  $('update-all-apps').addEventListener('click', () => void attempt(() => manage('update-all')));

  async function history() {
    const data = await api('/api/history');
    $('history-list').replaceChildren(...data.map(entry => {
      const card = el('article', undefined, 'studio-card');
      const states = { ready: 'Ολοκληρώθηκε', failed: 'Απέτυχε', interrupted: 'Διακόπηκε', running: 'Σε εξέλιξη' };
      card.append(el('h3', entry.filename || ({ applications: 'Εφαρμογές Linux', usb: 'Εγγραφή USB', setup: 'Προετοιμασία εργαλείων' }[entry.kind]) || 'Εργασία'), el('p', `${states[entry.state] || entry.state} · ${date(entry.createdAt || entry.updatedAt)}`));
      if (entry.bytes) card.append(el('p', `${(entry.bytes / 1024 ** 3).toFixed(2)} GB`));
      if (entry.sha256) card.append(el('code', `SHA-256 ${entry.sha256}`, 'iso-digest'));
      const actions = el('div', undefined, 'studio-actions');
      if (entry.kind === 'build' && entry.options) actions.append(button('Δημιουργία ξανά', async () => { const full = await api(`/api/history/${entry.id}`); applyOptions(full.options); setExtras(full.options); location.hash = 'summary'; }));
      if (entry.kind === 'build' && entry.state === 'ready') {
        const link = el('a', 'Λήψη ISO', 'secondary'); link.href = `/api/builds/${entry.id}/iso`; link.download = entry.filename; actions.append(link);
        actions.append(button('Δοκιμή / USB', async () => { selectedIso = entry.id; await tools(); $('tool-iso').value = entry.id; location.hash = 'tools'; }));
      }
      const details = el('details'); details.append(el('summary', 'Καταγραφή')); details.append(el('pre', entry.log || 'Χωρίς καταγραφή.', 'studio-log')); card.append(actions, details); return card;
    }));
    if (!data.length) $('history-list').append(el('p', 'Εδώ θα εμφανίζονται οι δημιουργίες ISO, οι εγκαταστάσεις εφαρμογών και οι εγγραφές USB.', 'empty-note'));
  }

  let usbDisks = [];
  async function tools() {
    const [history, usb, vm] = await Promise.all([api('/api/history'), api('/api/usb'), api('/api/vm')]);
    const images = history.filter(entry => entry.kind === 'build' && entry.state === 'ready');
    const value = selectedIso || $('tool-iso').value;
    $('tool-iso').replaceChildren(new Option('Επίλεξε ολοκληρωμένο ISO', ''), ...images.map(entry => new Option(entry.filename, entry.id)));
    if (images.some(entry => entry.id === value)) $('tool-iso').value = value;
    usbDisks = usb.disks;
    $('usb-device').replaceChildren(new Option('Επίλεξε αφαιρούμενο USB', ''), ...usbDisks.map(disk => { const option = new Option(`${disk.path} · ${disk.model} · ${(disk.bytes / 1024 ** 3).toFixed(1)} GB${disk.mounted ? ' · Κάνε unmount' : ''}`, disk.path); option.disabled = disk.mounted; return option; }));
    $('usb-help').textContent = usb.message;
    $('usb-write').disabled = !usb.available || busy || otherBusy;
    $('vm-help').textContent = vm.available
      ? `QEMU διαθέσιμο · Έως ${vm.maxMemory} MB RAM. Το ISO ανοίγει σε ξεχωριστό παράθυρο, χωρίς δίσκο του υπολογιστή σου.`
      : (navigator.platform.startsWith('Win')
        ? 'Χρειάζεται QEMU για Windows (qemu-system-x86_64). Η έκδοση Windows του Linux Studio εντοπίζει εγκατάσταση στο PATH ή στο C:\\Program Files\\qemu.'
        : 'Χρειάζεται QEMU στο σύστημα. Linux: πακέτο qemu-system-x86 (Debian/Ubuntu), qemu-desktop (Arch) ή qemu-system-x86-core και qemu-ui-gtk (Fedora).');
    $('vm-memory').max = vm.maxMemory;
    if (Number($('vm-memory').value) > vm.maxMemory) $('vm-memory').value = vm.maxMemory;
    $('vm-start').disabled = !vm.available || ['running', 'starting'].includes(vm.state) || busy || otherBusy;
    $('vm-status').textContent = `Κατάσταση: ${vm.state}${vm.log ? '\n' + vm.log : ''}`;
    $('vm-stop').disabled = !['running', 'starting'].includes(vm.state);
  }
  $('tool-refresh').addEventListener('click', () => void attempt(tools));
  $('vm-start').addEventListener('click', () => void attempt(async () => { await api('/api/vm/start', { id: $('tool-iso').value, memory: Number($('vm-memory').value) }); await tools(); }));
  $('vm-stop').addEventListener('click', () => void attempt(async () => { await api('/api/vm/stop', {}); await tools(); }));
  $('usb-device').addEventListener('change', () => { $('usb-confirm-label').textContent = `Πληκτρολόγησε ΔΙΑΓΡΑΦΗ ${$('usb-device').value || '/dev/…'}`; $('usb-confirm').value = ''; });
  $('usb-write').addEventListener('click', () => void attempt(async () => {
    const disk = usbDisks.find(item => item.path === $('usb-device').value);
    if (!disk) throw new Error('Επίλεξε αφαιρούμενο USB.');
    const confirmation = `ΔΙΑΓΡΑΦΗ ${disk.path}`;
    if ($('usb-confirm').value !== confirmation) throw new Error(`Πληκτρολόγησε ακριβώς: ${confirmation}`);
    if (!confirm(`Θα διαγραφούν τα δεδομένα του ${disk.path} (${disk.model}, ${(disk.bytes / 1024 ** 3).toFixed(1)} GB). Να γραφτεί το ISO;`)) return;
    const { id } = await api('/api/usb/write', { id: $('tool-iso').value, device: disk.path, identity: disk.identity, serial: disk.serial, bytes: disk.bytes, confirmation });
    await followUsb(id);
  }));
  async function followUsb(id) {
    lock(true); $('usb-job').hidden = false;
    try {
      while (true) {
        const job = await api(`/api/builds/${id}`);
        $('usb-log').textContent = job.log;
        const progress = [...job.log.matchAll(/(WRITE|VERIFY) (\d+) (\d+)/g)].at(-1);
        $('usb-progress').value = progress ? (progress[1] === 'VERIFY' ? 50 : 0) + Number(progress[2]) / Number(progress[3]) * 50 : 0;
        $('usb-status').textContent = job.state === 'ready' ? 'Έτοιμο. Η εγγραφή επιβεβαιώθηκε με SHA-256.' : job.state === 'failed' ? 'Η εγγραφή απέτυχε. Δες την καταγραφή.' : progress?.[1] === 'VERIFY' ? 'Επαλήθευση δεδομένων στο USB…' : 'Προετοιμασία και εγγραφή USB…';
        if (job.state !== 'running') break;
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    } finally { lock(false); await tools(); }
  }
  async function updates() {
    const settings = await api('/api/update/settings'); $('auto-update-enabled').checked = settings.enabled;
    $('auto-update-detail').textContent = `Έλεγχος ανά ${settings.intervalSeconds} δευτερόλεπτα. Τελευταίος έλεγχος: ${date(settings.lastCheck)}.${settings.error ? ' ' + settings.error : ''}`;
    const info = await api('/api/update'); $('center-update-version').textContent = `Τρέχουσα έκδοση: ${info.current}${info.version ? ` · Νέα έκδοση: ${info.version}` : ''}`;
    $('center-update-install').disabled = info.status !== 'ready' || !info.canInstall || busy || otherBusy;
    const applications = await api('/api/apps/status'); $('update-all-apps').disabled = !applications.flatpak || !applications.canInstall || busy || otherBusy;
    $('center-update-state').textContent = ({ current: 'Έχεις την τελευταία έκδοση.', checking: 'Έλεγχος…', downloading: 'Λήψη και επαλήθευση…', ready: 'Το πακέτο είναι έτοιμο.', installed: 'Η ενημέρωση εγκαταστάθηκε.', unavailable: 'Ο έλεγχος δεν ήταν διαθέσιμος. Θα επαναληφθεί.' })[info.status] || 'Προγραμματισμένος έλεγχος ενημερώσεων.';
  }
  $('auto-update-enabled').addEventListener('change', () => void attempt(async () => { await api('/api/update/settings', { enabled: $('auto-update-enabled').checked }); await updates(); }));
  $('center-update-check').addEventListener('click', () => { checkUpdates(); void attempt(updates); });
  $('center-update-install').addEventListener('click', () => $('update-install').click());
  async function route() {
    const routes = { profiles, history, 'my-apps': installedApps, tools, 'updates-center': updates };
    const action = routes[location.hash.slice(1)]; if (action) await attempt(action);
  }
  window.addEventListener('hashchange', route);
  document.addEventListener('studio-history-changed', () => { if (location.hash === '#history') void attempt(history); });
  setInterval(() => { if (location.hash === '#updates-center') void attempt(updates); }, 10_000);
  preview(); void route();
  void attempt(async () => {
    const state = await api('/api/apps/status');
    if (state.latestJob) { const job = await api(`/api/apps/jobs/${state.latestJob}`); if (job.action && job.action !== 'install' && job.state === 'running') void attempt(() => followApps(job.id)); }
  });
  return { extras, setExtras };
}
