import { wallpapers, wallpaperSvg, findWallpaper, photoWallpapers } from './wallpaper-library.mjs';
import { catalog } from './catalog.mjs';
import { palettes } from './desktop-appearance.mjs';
import { parseTheme, themePresets } from './theme-model.mjs';

export function initThemeBuilder({ configuration, applyOptions, setExtras, preview, notice, download }) {
  const $ = id => document.getElementById(id);
  const node = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  const action = (label, fn) => { const b = node('button', label, 'secondary'); b.type = 'button'; b.addEventListener('click', () => { Promise.resolve().then(fn).catch(e=>notice(e.message,true)); }); return b; };
  $('theme-editor').append($('customization-lab'));
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem('linux-studio-themes-v1') || '[]').map(parseTheme).slice(0, 80); } catch { notice('Δεν φορτώθηκε η τοπική βιβλιοθήκη θεμάτων. Μπορείς να εισαγάγεις ξανά τα αρχεία σου.', true); }
  function persist(next) { localStorage.setItem('linux-studio-themes-v1', JSON.stringify(next)); saved = next; renderSaved(); }
  function supported(desktop) { const distro = catalog.distros.find(d => d.id === configuration().distro); return !distro.desktops || distro.desktops.includes(desktop); }
  async function apply(theme) {
    const current = configuration();
    if(findWallpaper(theme.customization.wallpaperPreset)?.animated && (theme.desktop !== 'kde' || current.distro === 'ubuntu')) throw Error('Αυτό το animated θέμα χρειάζεται KDE Plasma 6 σε Debian ή Fedora.');
    if (!supported(theme.desktop)) throw Error('Το desktop αυτού του θέματος δεν υποστηρίζεται στην επιλεγμένη διανομή. Διάλεξε άλλη βάση ή διανομή.');
    applyOptions({ ...current, desktop: theme.desktop, appearance: theme.appearance });
    let wallpaper = current.customization?.wallpaper || ''; let files=current.files;
    const photo=photoWallpapers.find(w=>w.id===theme.customization.wallpaperPhoto);
    if(photo){
      const response=await fetch(photo.url); if(!response.ok)throw Error('Η εικόνα δεν είναι διαθέσιμη στο εγκατεστημένο πακέτο.');
      const blob=await response.blob(); const content=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;reader.readAsDataURL(blob);});
      wallpaper='Studio-'+photo.id+'.png'; files=[...files.filter(f=>f.name!==wallpaper),{name:wallpaper,destination:'Pictures',content}];
      if(files.length>30 || files.reduce((n,f)=>n+f.content.length*.75,0)>20*1024**2)throw Error('Δεν υπάρχει διαθέσιμος χώρος στα προσωπικά αρχεία για αυτή την ταπετσαρία.');
    }
    setExtras({ files, customization: { ...theme.customization, wallpaper } });
    $('theme-name').value = theme.name; sync(); notice(`Το «${theme.name}» είναι ενεργό στο τρέχον ISO. Αποθήκευσέ το για να το κρατήσεις.`);
  }
  function currentTheme() {
    const c = configuration();
    return parseTheme({ format: 'linux-studio-theme', version: 1, name: $('theme-name').value, desktop: c.desktop, appearance: c.appearance, customization: c.customization });
  }
  function renderSaved() {
    $('saved-themes').replaceChildren();
    if (!saved.length) $('saved-themes').append(node('p', 'Τα δικά σου θέματα θα εμφανίζονται εδώ. Η βιβλιοθήκη μένει σε αυτόν τον υπολογιστή.', 'studio-help'));
    saved.forEach((theme, index) => {
      const row = node('article', null, 'studio-card'); row.append(node('h3', theme.name), node('p', `${theme.desktop} · ${theme.appearance}`, 'studio-help'));
      const actions = node('div', null, 'studio-actions');
      actions.append(action('Επεξεργασία', () => apply(theme)), action('Εξαγωγή', () => download('linux-studio-theme.json', theme)), action('Διαγραφή', () => persist(saved.filter((_, i) => i !== index)))); row.append(actions); $('saved-themes').append(row);
    });
  }
  const swatchSheet = new CSSStyleSheet();
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, swatchSheet];
  swatchSheet.replaceSync(themePresets.map((theme, i) => `.theme-base-${i}{--base-bg:${palettes[theme.appearance].background};--base-accent:${palettes[theme.appearance].accent};--base-surface:${palettes[theme.appearance].surface}}`).join(''));
  function renderBases() {
    const query = $('theme-search').value.toLowerCase(); const family = $('theme-family').value;
    $('theme-bases').replaceChildren(...themePresets.flatMap((theme, i) => {
      if ((family && family !== theme.family) || !`${theme.name} ${theme.family}`.toLowerCase().includes(query)) return [];
      const b = action('', () => apply(theme)); b.className = `theme-base theme-base-${i}`; b.disabled = !supported(theme.desktop);
      const art = node('span', null, 'theme-base-art'); art.setAttribute('aria-hidden', 'true'); art.append(node('i'), node('i'), node('i'));
      b.append(art, node('strong', theme.name), node('small', `${theme.family} · ${theme.desktop}${b.disabled ? ' · μη διαθέσιμο' : ''}`)); return [b];
    }));
  }
  $('theme-search').addEventListener('input', renderBases); $('theme-family').addEventListener('change', renderBases);
  $('theme-save').addEventListener('click', () => { try { const theme = currentTheme(); if (saved.length >= 80) throw Error('Εξήγαγε ή διέγραψε ένα από τα 80 θέματα πριν προσθέσεις άλλο.'); persist([...saved, theme]); notice(`Αποθηκεύτηκε το «${theme.name}» ως ξεχωριστό θέμα.`); } catch (e) { notice(e.message, true); } });
  $('theme-export').addEventListener('click', () => { try { download('linux-studio-theme.json', currentTheme()); } catch (e) { notice(e.message, true); } });
  $('theme-import').addEventListener('change', async () => { try { const file = $('theme-import').files[0]; if (!file) return; if (file.size > 65536) throw Error('Το αρχείο θέματος είναι πολύ μεγάλο.'); const theme = parseTheme(JSON.parse(await file.text())); if (saved.length >= 80) throw Error('Η βιβλιοθήκη είναι γεμάτη.'); persist([...saved, theme]); notice('Το θέμα εισήχθη στη βιβλιοθήκη. Πάτησε Επεξεργασία για να το εφαρμόσεις.'); } catch (e) { notice(e.message, true); } finally { $('theme-import').value = ''; } });
  const wallpaperSelect=$('custom-wallpaperPreset'); wallpaperSelect.append(...wallpapers.map(w=>new Option(w.name+(w.animated?' · Animated':''),w.id)));
  function renderWallpapers(){
    const c=configuration(); const animatedAllowed=c.desktop==='kde' && c.distro!=='ubuntu';
    for(const option of wallpaperSelect.options) option.disabled=Boolean(wallpapers.find(w=>w.id===option.value)?.animated && !animatedAllowed);
    $('wallpaper-gallery').replaceChildren(...[...photoWallpapers,...wallpapers].filter(w=>(!$('wallpaper-category').value||w.category===$('wallpaper-category').value)&&(!$('wallpaper-motion').value||w.animated===($('wallpaper-motion').value==='animated'))).map(w=>{
      const b=action('',()=>{const c=configuration(); if(!c.customization) throw Error('Διάλεξε πρώτα μια βάση θέματος.'); if(w.url)return apply({name:$('theme-name').value,desktop:c.desktop,appearance:c.appearance,customization:{...c.customization,wallpaperPreset:'',wallpaperPhoto:w.id}}); setExtras({...c,customization:{...c.customization,wallpaperPreset:w.id,wallpaperPhoto:'',wallpaper:''}});}); b.className='wallpaper-card';b.disabled=w.animated&&!animatedAllowed;b.setAttribute('aria-pressed',String(c.customization?.wallpaperPreset===w.id || c.customization?.wallpaperPhoto===w.id));
      const img=node('img');img.alt='';img.loading='lazy';img.src=w.url || 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(wallpaperSvg(w.id,false));b.append(img,node('strong',w.name),node('small',w.animated?'Animated · Plasma 6':w.url?'Φωτογραφικό / AI':'Στατικό'));return b;
    }));
  }
  $('wallpaper-category').addEventListener('change',renderWallpapers);$('wallpaper-motion').addEventListener('change',renderWallpapers);
  function sync() {
    const c = configuration(); $('theme-desktop').value = c.desktop; $('theme-palette').value = c.appearance;
    for (const opt of $('theme-desktop').options) opt.disabled = !supported(opt.value);
    const base = palettes[c.appearance];
    for (const key of ['background', 'surface', 'text', 'secondary']) if (base && !c.customization) $(`custom-${key}`).value = base[key];
    $('theme-active').textContent = `${c.distro} / ${c.desktop} / ${c.appearance} · Οι αλλαγές εφαρμόζονται στο τρέχον ISO.`;
    renderBases(); renderWallpapers();
  }
  $('theme-desktop').append(...catalog.desktops.filter(d=>d.id !== 'standard').map(d=>new Option(d.name,d.id)));
  $('theme-palette').append(...catalog.appearances.filter(a=>a.id !== 'default').map(a=>new Option(a.name,a.id)));
  for (const id of ['theme-desktop', 'theme-palette']) $(id).addEventListener('change', () => {
    const c = configuration(); const appearance = $('theme-palette').value || 'windows-light';
    applyOptions({ ...c, desktop: $('theme-desktop').value || 'xfce', appearance });
    setExtras({ files: c.files, customization: { font: 'Sans', icons: 'auto', cursor: 'auto', panel: 'bottom', accent: palettes[appearance].accent, ...c.customization,
      ...(id === 'theme-palette' ? { ...palettes[appearance] } : {}),
      ...($('theme-desktop').value !== 'kde' && findWallpaper(c.customization?.wallpaperPreset)?.animated ? {wallpaperPreset:''} : {}) } }); preview();
  });
  renderSaved(); sync();
  return { sync };
}
