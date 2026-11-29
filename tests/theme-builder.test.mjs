import test from 'node:test';
import assert from 'node:assert/strict';
import { themePresets, parseTheme } from '../theme-model.mjs';
import { wallpapers, photoWallpapers, wallpaperSvg } from '../wallpaper-library.mjs';
import { appearanceFiles, appearancePackages } from '../desktop-appearance.mjs';
import { makeRecipe } from '../recipe.mjs';
import { catalog, choicesFor } from '../catalog.mjs';
import { validateExtras } from '../studio-customization.mjs';
import { findWallpaper } from '../wallpaper-library.mjs';
import { createStudioStore } from '../studio-store.mjs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('imported themes reject shell/config injection and keep only supported fields', () => {
  const theme = themePresets[0];
  for (const patch of [{ background:"';touch /tmp/test" }, { fontSize:1000 }, { panelSize:'40\nexec' }, { widgetSide:'right\nexec' }, { widgets:['${exec bad}'] }, { widgets:['cpu','cpu'] }, { wallpaperPreset:'../../file' }, { wallpaperPhoto:'https://example.com' }]) {
    assert.throws(() => parseTheme({...theme,customization:{...theme.customization,...patch}}));
  }
  assert.equal(parseTheme({...theme,customization:{...theme.customization,command:'ignored',wallpaper:'/private/file'}}).customization.command,undefined);
  assert.equal(parseTheme({...theme,customization:{...theme.customization,wallpaper:'/private/file'}}).customization.wallpaper,undefined);
  assert.equal(new Set(themePresets.map(t=>t.name)).size,themePresets.length);
});

test('every supported graphical ISO receives colors, fonts, panel size, widgets and static wallpaper', () => {
  let count=0;
  const customization={...themePresets[0].customization,background:'#123456',surface:'#234567',text:'#f0e0d0',fontSize:14,panelSize:52,widgets:['clock','cpu','memory','disk','network','benchmark'],widgetSide:'left',wallpaperPreset:'nature-2'};
  for(const distro of catalog.distros) for(const desktop of choicesFor(distro).desktops.filter(d=>d.id!=='standard')) {
    const options={distro:distro.id,kernel:distro.kernels[0].id,desktop:desktop.id,appearance:'nord',name:'theme-test',language:'en_US.UTF-8',keyboard:'us',apps:[],firmware:false,installer:false,files:[],customization};
    validateExtras(options);
    const recipe=makeRecipe(options);
    assert.match(recipe.script,/linux-studio-gallery.svg/);
    assert.match(recipe.script,/conky\/linux-studio.conf/);
    assert.match(recipe.script,/alignment = 'top_left'/);
    assert.match(recipe.script,/cpu-benchmark.py/);
    const files=appearanceFiles(desktop.id,'nord',customization);
    assert.match(files['/etc/skel/.config/gtk-3.0/gtk.css'],/#123456/);
    assert.match(files['/etc/skel/.config/conky/linux-studio.conf'],/size=14/);
    if(desktop.id==='kde') assert.match(files['/etc/skel/.config/plasmashellrc'],/thickness=52/);
    if(desktop.id==='xfce') assert.match(files['/etc/skel/.config/xfce4/xfconf/xfce-perchannel-xml/xfce4-panel.xml'],/name="size" type="uint" value="52"/);
    if(desktop.id==='gnome') assert.match(files['/usr/local/share/linux-studio/initial-gnome.sh'],/panel-sizes '\{"0":52\}'/);
    const conkyPackage = distro.id === 'debian' || distro.id === 'ubuntu' ? 'conky-all' : 'conky';
    assert.ok(appearancePackages(distro.id,desktop.id,'nord',customization).includes(conkyPackage));
    count++;
  }
  assert.equal(count,10);
});

test('animated wallpapers generate real Plasma plugin and reject unsupported desktops', () => {
  const c={...themePresets[0].customization,wallpaperPreset:'gaming-9'};
  const files=appearanceFiles('kde','windows-dark',c);
  assert.match(files['/etc/skel/.config/plasma-org.kde.plasma.desktop-appletsrc'],/wallpaperplugin=org.linuxstudio.motion/);
  assert.match(files['/usr/share/plasma/wallpapers/org.linuxstudio.motion/contents/ui/main.qml'],/Timer/);
  assert.equal(JSON.parse(files['/usr/share/plasma/wallpapers/org.linuxstudio.motion/metadata.json']).KPackageStructure,'Plasma/Wallpaper');
  for(const [distro,desktop] of [['ubuntu','kde'],['debian','gnome'],['debian','xfce']]) assert.throws(()=>validateExtras({distro,desktop,appearance:'nord',customization:c}));
  assert.equal(wallpapers.length,24);assert.equal(wallpapers.filter(w=>w.animated).length,6);assert.equal(photoWallpapers.length,4);
  assert.match(wallpaperSvg('gaming-9'),/animateTransform/);
  assert.doesNotMatch(wallpaperSvg('gaming-9',false),/animateTransform/);
});

test('0.10.0 wallpaper IDs still load and export as canonical IDs', () => {
  for (const category of ['gaming','office','nature','space','abstract','ocean']) {
    for (let n=1;n<=12;n++) {
      const old=`${category}-${n}`;
      const wallpaper=findWallpaper(old);
      assert.ok(wallpaper,old);
      assert.equal(wallpaper.animated,n>=9,old);
      const theme=parseTheme({...themePresets[0],customization:{...themePresets[0].customization,wallpaperPreset:old}});
      assert.equal(theme.customization.wallpaperPreset,wallpaper.id);
      assert.equal(wallpaperSvg(old),wallpaperSvg(wallpaper.id));
    }
  }
  assert.equal(findWallpaper('gaming-13'),undefined);
});

test('theme library survives a new server store and rejects stale updates',async()=>{
  const prefix=join(tmpdir(),'studio-theme-store-');
  const directory=await mkdtemp(prefix);
  try {
    const first=createStudioStore(directory);
    assert.deepEqual(await first.themes(),{themes:[],revision:0});
    const results=await Promise.allSettled([first.saveThemes([themePresets[0]],0),first.saveThemes([themePresets[1]],0)]);
    assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
    assert.equal(results.find(r=>r.status==='rejected').reason.code,'THEME_CONFLICT');
    const second=createStudioStore(directory);
    const stored=await second.themes();assert.equal(stored.revision,1);assert.equal(stored.themes[0].name,themePresets[0].name);
    await second.saveThemes([...stored.themes,themePresets[2]],stored.revision);
    assert.equal((await createStudioStore(directory).themes()).themes.length,2);
    assert.throws(()=>second.saveThemes([{...themePresets[0],customization:{...themePresets[0].customization,accent:'invalid'}}],2));
    assert.equal((await second.themes()).themes.length,2);
  } finally { if(!directory.startsWith(prefix))throw Error('Unexpected test directory');await rm(directory,{recursive:true,force:true}); }
});
