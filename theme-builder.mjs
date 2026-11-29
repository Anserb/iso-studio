import { desktopDesigns,designPanels } from './panels-model.mjs';
import { initPanelDesigner } from './panel-designer.mjs';
import { wallpapers, wallpaperSvg, findWallpaper, photoWallpapers } from './wallpaper-library.mjs';
import { taskbarParts, defaultTaskbar } from './taskbar-model.mjs';
import { upstreamThemes } from './upstream-themes.mjs';
import { catalog } from './catalog.mjs';
import { palettes } from './desktop-appearance.mjs';
import { parseTheme, themePresets } from './theme-model.mjs';

export function initThemeBuilder({ configuration, applyOptions, setExtras, preview, notice, download }) {
  const $ = id => document.getElementById(id);
  const node = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  const action = (label, fn) => { const b = node('button', label, 'secondary'); b.type = 'button'; b.addEventListener('click', () => { Promise.resolve().then(fn).catch(e=>notice(e.message,true)); }); return b; };
  $('theme-editor').append($('customization-lab'));
  const lab = $('customization-lab');
  const scene = $('desktop-live-preview');
  const previewHelp = scene.previousElementSibling;
  const workspace = node('div', null, 'theme-workspace');
  const controls = node('div', null, 'theme-controls');
  const previewArea = node('div', null, 'theme-preview-area');
  const previewTitle = node('h3', 'Προεπισκόπηση desktop');
  previewArea.append(previewTitle, scene, previewHelp);
  controls.append(...lab.childNodes);
  workspace.append(controls, previewArea); lab.append(workspace);
  const composition=node('section',null,'taskbar-composer');
  const taskbar=node('input');taskbar.type='hidden';taskbar.id='custom-taskbar';taskbar.value=JSON.stringify(defaultTaskbar);
  const menu=node('select');menu.id='custom-menuStyle';for(const [id,label] of [['kickoff','Κανονικό μενού'],['kicker','Κλασικές κατηγορίες'],['kickerdash','Πλήρης οθόνη']])menu.append(new Option(label,id));
  const menuLabel=node('label','Μενού εφαρμογών · KDE');menuLabel.append(menu);
  const parts=node('div',null,'taskbar-composition');const add=node('div',null,'studio-actions');
  const change=next=>{taskbar.value=JSON.stringify(next);taskbar.dispatchEvent(new Event('input',{bubbles:true}));draw();preview();};
  function draw(){const current=JSON.parse(taskbar.value);parts.replaceChildren(...current.map((id,i)=>{const row=node('div',null,'theme-widget-row');row.append(node('strong',taskbarParts[id]),action('←',()=>{if(i>0){const next=[...current];[next[i-1],next[i]]=[next[i],next[i-1]];change(next);}}),action('→',()=>{if(i<current.length-1){const next=[...current];[next[i+1],next[i]]=[next[i],next[i+1]];change(next);}}),action('Αφαίρεση',()=>change(current.filter(x=>x!==id))));return row;}));for(const b of add.children)b.disabled=current.includes(b.dataset.part);}
  for(const [id,label] of Object.entries(taskbarParts)){const b=action('+ '+label,()=>change([...JSON.parse(taskbar.value),id]));b.dataset.part=id;add.append(b);}
  composition.append(node('h3','Σύνθεσε τη δική σου taskbar'),node('p','Πρόσθεσε στοιχεία, άλλαξε τη σειρά τους και αφαίρεσε όσα δεν θέλεις. Η σύνθεση εφαρμόζεται στο ISO για KDE και Xfce. Τα διαφορετικά μενού διατίθενται στο KDE.','studio-help'),taskbar,parts,add,menuLabel,action('Άδεια taskbar',()=>change([])));
  const advanced=node('div',null,'field-grid');
  for(const [id,title,options] of [['panelOpacity','Taskbar · διαφάνεια',[['adaptive','Προσαρμοστική'],['opaque','Συμπαγής'],['translucent','Διάφανη']]],['windowButtons','Κουμπιά παραθύρων',[['right','Δεξιά'],['left','Αριστερά']]],['blur','Θόλωση φόντου · KDE',[['true','Ενεργή'],['false','Ανενεργή']]]]){const label=node('label',title);const select=node('select');select.id='custom-'+id;for(const [value,text] of options)select.append(new Option(text,value));label.append(select);advanced.append(label);}
  composition.append(advanced);composition.hidden=true;$('custom-controls').append(composition);
  const panelDesigner=initPanelDesigner({configuration,preview,notice});
  const newTheme=action('Νέο θέμα από το μηδέν',async()=>{const desktop=supported('kde')?'kde':'xfce';const base=themePresets.find(t=>t.desktop===desktop);await apply({...base,name:'Το δικό μου desktop',customization:{...base.customization,taskbar:[],panels:[],menuStyle:'kickoff'}},{clearWallpaper:true});});
  const designs=node('section',null,'desktop-designs');designs.append(node('h3','Μια διάταξη για να ξεκινήσεις. Ή λευκός καμβάς.'));
  const designGrid=node('div',null,'desktop-design-grid');
  for(const design of desktopDesigns){const b=action('',async()=>{const desktop=supported('kde')?'kde':'xfce';const base=themePresets.find(t=>t.desktop===desktop);await apply({...base,name:design.name,appearance:design.appearance,customization:{...base.customization,...palettes[design.appearance],wallpaperPhoto:design.photo,panels:designPanels(design),upstreamTheme:''}});});b.className='desktop-design';b.dataset.design=design.id;
   const image=node('img');image.src=photoWallpapers.find(photo=>photo.id===design.photo).url;image.alt='';image.loading='lazy';
   const caption=node('span');caption.append(node('strong',design.name),node('small',design.detail));b.append(image,caption);designGrid.append(b);}
  designs.append(designGrid,newTheme);$('theme-editor').prepend(designs);
  let saved = [], applySequence = 0, baseKey = '', wallpaperKey = '', legacyClean = true;
  try {
    const stored = JSON.parse(localStorage.getItem('linux-studio-themes-v1') || '[]');
    if (!Array.isArray(stored)) throw Error('Invalid library');
    let rejected = 0;
    saved = stored.slice(0, 80).flatMap(value => { try { return [parseTheme(value)]; } catch { rejected++; return []; } });
    if (rejected) { legacyClean=false;notice('Ορισμένα παλιά θέματα δεν μπόρεσαν να φορτωθούν. Τα υπόλοιπα διατηρήθηκαν.', true); }
  } catch { legacyClean=false;notice('Η τοπική βιβλιοθήκη δεν διαβάζεται. Το αποθηκευμένο αρχείο δεν έχει διαγραφεί.', true); }
  let revision=0, libraryAvailable=false, libraryLoading=true;
  async function libraryApi(data) {
    const response=await fetch('/api/themes',data ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)} : undefined);
    const value=await response.json();
    if(!response.ok) throw Error(value.error || 'Η βιβλιοθήκη δεν αποθηκεύτηκε.');
    return value;
  }
  async function persist(next) {
    if(!libraryAvailable) throw Error('Η αποθήκευση θεμάτων δεν είναι διαθέσιμη. Μπορείς να εξαγάγεις το θέμα σε αρχείο.');
    const result=await libraryApi({themes:next,revision});
    revision=result.revision; saved=result.themes.map(parseTheme);renderSaved();
  }
  const libraryReady=(async()=>{
    try {
      const stored=await libraryApi();revision=stored.revision;
      const remote=stored.themes.map(parseTheme);
      const merged=[...remote,...saved.filter(theme=>!remote.some(item=>JSON.stringify(item)===JSON.stringify(theme)))];
      if(merged.length>80)throw Error('Η παλιά και η νέα βιβλιοθήκη ξεπερνούν τα 80 θέματα. Εξήγαγε πρώτα τα παλιά θέματα.');
      saved=merged; libraryAvailable=true;
      if(merged.length!==remote.length)await persist(merged);
      if(legacyClean)try{localStorage.removeItem('linux-studio-themes-v1');}catch{}
    } catch(error) { libraryAvailable=false;notice(error.message,true); }
    finally { libraryLoading=false;$('theme-save').disabled=!libraryAvailable;$('theme-import').disabled=!libraryAvailable;renderSaved(); }
  })();
  $('theme-save').disabled=true;$('theme-import').disabled=true;
  $('saved-themes').before(action('Ανανέωση βιβλιοθήκης',async()=>{await libraryReady;const result=await libraryApi();saved=result.themes.map(parseTheme);revision=result.revision;libraryAvailable=true;$('theme-save').disabled=false;$('theme-import').disabled=false;renderSaved();notice('Η βιβλιοθήκη ανανεώθηκε.');}));
  function supported(desktop) { const distro = catalog.distros.find(d => d.id === configuration().distro); return !distro.desktops || distro.desktops.includes(desktop); }
  async function apply(theme,{clearWallpaper=false}={}) {
    const sequence = ++applySequence;
    const current = configuration();
    if(findWallpaper(theme.customization.wallpaperPreset)?.animated && (theme.desktop !== 'kde' || current.distro === 'ubuntu')) throw Error('Αυτό το animated θέμα χρειάζεται KDE Plasma 6 σε Debian ή Fedora.');
    if (!supported(theme.desktop)) throw Error('Το desktop αυτού του θέματος δεν υποστηρίζεται στην επιλεγμένη διανομή. Διάλεξε άλλη βάση ή διανομή.');
    let wallpaper = clearWallpaper?'':current.customization?.wallpaper || ''; let files=current.files;
    const photo=photoWallpapers.find(w=>w.id===theme.customization.wallpaperPhoto);
    if(photo){
      const response=await fetch(photo.url, { signal: AbortSignal.timeout(15000) }); if(!response.ok)throw Error('Η εικόνα δεν είναι διαθέσιμη στο εγκατεστημένο πακέτο.');
      const blob=await response.blob(); const content=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;reader.readAsDataURL(blob);});
      if(sequence !== applySequence) return;
      wallpaper='Studio-'+photo.id+'.png'; files=[...configuration().files.filter(f=>f.name!==wallpaper),{name:wallpaper,destination:'Pictures',content}];
      if(files.length>30 || files.reduce((n,f)=>n+f.content.length*.75,0)>20*1024**2)throw Error('Δεν υπάρχει διαθέσιμος χώρος στα προσωπικά αρχεία για αυτή την ταπετσαρία.');
    }
    if(sequence !== applySequence) return;
    const latest = configuration();
    if(!supported(theme.desktop)) throw Error('Η διανομή άλλαξε όσο φορτωνόταν το θέμα. Επίλεξέ το ξανά.');
    applyOptions({ ...latest, desktop: theme.desktop, appearance: theme.appearance });
    setExtras({ files, customization: { ...theme.customization, wallpaper } });
    $('theme-name').value = theme.name;
    if ($('theme-base-browser')) $('theme-base-browser').open = false;
    sync(); notice(`Επιλέχθηκε το «${theme.name}».`);
  }
  function currentTheme() {
    const c = configuration();
    return parseTheme({ format: 'linux-studio-theme', version: 1, name: $('theme-name').value, desktop: c.desktop, appearance: c.appearance, customization: c.customization });
  }
  function renderSaved() {
    $('saved-themes').replaceChildren();
    if (!saved.length) $('saved-themes').append(node('p', libraryLoading ? 'Φόρτωση θεμάτων…' : libraryAvailable ? 'Τα δικά σου θέματα θα εμφανίζονται εδώ. Αποθηκεύονται στον φάκελο δεδομένων της εφαρμογής.' : 'Η βιβλιοθήκη δεν φορτώθηκε. Η εξαγωγή του τρέχοντος θέματος παραμένει διαθέσιμη.', 'studio-help'));
    saved.forEach((theme, index) => {
      const row = node('article', null, 'studio-card'); row.append(node('h3', theme.name), node('p', `${theme.desktop} · ${theme.appearance}`, 'studio-help'));
      const actions = node('div', null, 'studio-actions');
      actions.append(action('Φόρτωση θέματος', () => apply(theme)), action('Εξαγωγή', () => download('linux-studio-theme.json', theme)), action('Διαγραφή', () => persist(saved.filter((_, i) => i !== index)))); row.append(actions); $('saved-themes').append(row);
    });
  }
  const upstreamCards=node('div');
  const swatchSheet = new CSSStyleSheet();
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, swatchSheet];
  swatchSheet.replaceSync(themePresets.map((theme, i) => `.theme-base-${i}{--base-bg:${palettes[theme.appearance].background};--base-accent:${palettes[theme.appearance].accent};--base-surface:${palettes[theme.appearance].surface}}`).join(''));
  function renderBases() {
    const query = $('theme-search').value.toLowerCase(); const family = $('theme-family').value;
    $('theme-bases').replaceChildren(...themePresets.flatMap((theme, i) => {
      if ((family && family !== theme.family) || !`${theme.name} ${theme.family}`.toLowerCase().includes(query)) return [];
      const b = action('', () => apply(theme)); b.className = `theme-base theme-base-${i}`; b.disabled = !supported(theme.desktop); b.title = b.disabled ? 'Το desktop δεν υποστηρίζεται στην επιλεγμένη διανομή.' : `Χρήση ${theme.name}`;
      const art = node('span', null, 'theme-base-art'); art.setAttribute('aria-hidden', 'true'); art.append(node('i'), node('i'), node('i'));
      b.append(art, node('strong', theme.name), node('small', `${theme.family} · ${theme.desktop}${b.disabled ? ' · μη διαθέσιμο' : ''}`)); return [b];
    }));
    if (!$('theme-bases').children.length) $('theme-bases').append(node('p', 'Δεν βρέθηκαν βάσεις με αυτά τα φίλτρα.', 'empty-note'));
  }
  $('theme-search').addEventListener('input', renderBases); $('theme-family').addEventListener('change', renderBases);
  $('theme-save').addEventListener('click', async () => { try { await libraryReady;const theme = currentTheme(); if (saved.length >= 80) throw Error('Εξήγαγε ή διέγραψε ένα από τα 80 θέματα πριν προσθέσεις άλλο.'); await persist([...saved, theme]); notice(`Αποθηκεύτηκε το «${theme.name}».`); } catch (e) { notice(e.message, true); } });
  $('theme-export').addEventListener('click', () => { try { download('linux-studio-theme.json', currentTheme()); } catch (e) { notice(e.message, true); } });
  $('theme-import').addEventListener('change', async () => { try { await libraryReady;const file = $('theme-import').files[0]; if (!file) return; if (file.size > 65536) throw Error('Το αρχείο θέματος είναι πολύ μεγάλο.'); const theme = parseTheme(JSON.parse(await file.text())); if (saved.length >= 80) throw Error('Η βιβλιοθήκη είναι γεμάτη.'); await persist([...saved, theme]); notice('Το θέμα εισήχθη στη βιβλιοθήκη. Πάτησε Επεξεργασία για να το εφαρμόσεις.'); } catch (e) { notice(e.message, true); } finally { $('theme-import').value = ''; } });
  const wallpaperSelect=$('custom-wallpaperPreset'); wallpaperSelect.append(...wallpapers.map(w=>new Option(w.name+(w.animated?' · Animated':''),w.id)));
  function renderWallpapers(){
    const c=configuration(); const animatedAllowed=c.desktop==='kde' && c.distro!=='ubuntu';
    for(const option of wallpaperSelect.options) option.disabled=Boolean(wallpapers.find(w=>w.id===option.value)?.animated && !animatedAllowed);
    $('wallpaper-gallery').replaceChildren(...[...photoWallpapers,...wallpapers].filter(w=>(!$('wallpaper-category').value||w.category===$('wallpaper-category').value)&&(!$('wallpaper-motion').value||w.animated===($('wallpaper-motion').value==='animated'))).map(w=>{
      const b=action('',()=>{const c=configuration(); if(!c.customization) throw Error('Διάλεξε πρώτα μια βάση θέματος.'); if(w.url)return apply({name:$('theme-name').value,desktop:c.desktop,appearance:c.appearance,customization:{...c.customization,wallpaperPreset:'',wallpaperPhoto:w.id}}); ++applySequence;setExtras({...c,customization:{...c.customization,wallpaperPreset:w.id,wallpaperPhoto:'',wallpaper:''}});}); b.className='wallpaper-card';b.disabled=w.animated&&!animatedAllowed;b.setAttribute('aria-pressed',String(findWallpaper(c.customization?.wallpaperPreset)?.id===w.id || c.customization?.wallpaperPhoto===w.id));
      b.title = b.disabled ? 'Χρειάζεται KDE Plasma 6 σε Debian ή Fedora.' : w.name;
      const img=node('img');img.alt='';img.loading='lazy';img.decoding='async';img.width=320;img.height=180;
      const poster = w.url || 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(wallpaperSvg(w.id,false));img.src=poster;
      if(w.animated){const play=()=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(wallpaperSvg(w.id));};b.addEventListener('mouseenter',play);b.addEventListener('focus',play);b.addEventListener('mouseleave',()=>{img.src=poster;});b.addEventListener('blur',()=>{img.src=poster;});}
      b.append(img,node('strong',w.name),node('small',w.animated?'Κινούμενη · Plasma 6':w.url?'Εικόνα':'Σχέδιο'));return b;
    }));
    if (!$('wallpaper-gallery').children.length) $('wallpaper-gallery').append(node('p', 'Δεν υπάρχουν ταπετσαρίες με αυτά τα φίλτρα.', 'empty-note'));
  }
  $('wallpaper-category').addEventListener('change',renderWallpapers);$('wallpaper-motion').addEventListener('change',renderWallpapers);
  function sync() {
    const c = configuration();panelDesigner.sync();composition.hidden=true;menu.disabled=c.desktop!=='kde';for(const id of ['panelOpacity','windowButtons','blur'])$('custom-'+id).disabled=id==='blur'&&c.desktop==='xfce';$('custom-blur').closest('label').title=c.desktop==='xfce'?'Το Xfwm υποστηρίζει διαφάνεια, χωρίς εγγενές blur.':'';
    const real=upstreamThemes.find(t=>t.id===c.customization?.upstreamTheme);
    previewTitle.textContent=real ? real.name+' · Ενδεικτική διάταξη' : 'Προεπισκόπηση desktop';
    for(const key of ['accent','background','surface','text','secondary']) $('custom-'+key).disabled=Boolean(real);
    for(const card of upstreamCards.children) {const entry=upstreamThemes.find(t=>t.id===card.dataset.upstreamTheme);const b=card.querySelector('button');b.disabled=!supported(entry.desktop);b.textContent=real?.id===entry.id?'Επιλεγμένο για το ISO':'Χρήση στο ISO';card.toggleAttribute('data-selected',real?.id===entry.id);}
    $('theme-desktop').value = c.desktop; $('theme-palette').value = c.appearance;
    for (const opt of $('theme-desktop').options) opt.disabled = !supported(opt.value);
    const base = palettes[c.appearance];
    for (const key of ['background', 'surface', 'text', 'secondary']) if (base && !c.customization) $(`custom-${key}`).value = base[key];
    const distro=catalog.distros.find(d=>d.id===c.distro)?.name || c.distro;
    const desktop=catalog.desktops.find(d=>d.id===c.desktop)?.name || c.desktop;
    $('theme-active').textContent = `${distro} · ${desktop} · Ρυθμίσεις για το επόμενο ISO`;
    const nextBaseKey=JSON.stringify([c.distro]);
    if(nextBaseKey!==baseKey){baseKey=nextBaseKey;/* Removed old preset gallery. */}
    const nextWallpaperKey=JSON.stringify([c.distro,c.desktop,c.customization?.wallpaperPreset,c.customization?.wallpaperPhoto]);
    if(nextWallpaperKey!==wallpaperKey){wallpaperKey=nextWallpaperKey;renderWallpapers();}
  }
  $('theme-desktop').append(...catalog.desktops.filter(d=>d.id !== 'standard').map(d=>new Option(d.name,d.id)));
  $('theme-palette').append(...catalog.appearances.filter(a=>a.id !== 'default').map(a=>new Option(a.name,a.id)));
  for (const id of ['theme-desktop', 'theme-palette']) $(id).addEventListener('change', () => {
    const c = configuration(); const appearance = $('theme-palette').value || 'windows-light';
    applyOptions({ ...c, desktop: $('theme-desktop').value || 'xfce', appearance });
    setExtras({ files: c.files, customization: { font: 'Sans', icons: 'auto', cursor: 'auto', panel: 'bottom', accent: palettes[appearance].accent, ...c.customization,
      upstreamTheme:'',
      ...(id === 'theme-palette' ? { ...palettes[appearance] } : {}),
      ...($('theme-desktop').value !== 'kde' && findWallpaper(c.customization?.wallpaperPreset)?.animated ? {wallpaperPreset:''} : {}) } }); preview();
  });
  document.querySelector('#customization-lab').addEventListener('input',()=>{applySequence++;});
  renderSaved(); sync();
  return { sync };
}
