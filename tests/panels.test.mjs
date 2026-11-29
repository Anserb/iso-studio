import test from 'node:test';import assert from 'node:assert/strict';
import {makePanel,validatePanels,cleanPanels,designPanels,desktopDesigns,launcherSvg,panelPackages} from '../panels-model.mjs';
import {appearanceFiles} from '../desktop-appearance.mjs';import {themePresets,parseTheme} from '../theme-model.mjs';import {catalog,choicesFor} from '../catalog.mjs';import {makeRecipe} from '../recipe.mjs';
test('multi-panel themes round trip without executable extras or shared references',()=>{
 const panels=designPanels(desktopDesigns[2]);const source={...themePresets[0],customization:{...themePresets[0].customization,panels}};source.customization.panels[0].command='bad';
 const parsed=parseTheme(source);assert.equal(parsed.customization.panels.length,2);assert.equal(parsed.customization.panels[0].command,undefined);panels[0].apps.push('gimp');assert(!parsed.customization.panels[0].apps.includes('gimp'));
 for(const patch of [{id:'../../bad'},{name:'bad\n[Group]'},{length:1000},{size:'40;id'},{parts:['clock','clock']},{apps:['$(id)']},{launcherIcon:'https://example.com/icon.svg'},{launcherImage:'PHN2Zz4='}])assert.throws(()=>validatePanels([{...makePanel(),...patch}]));
 assert.throws(()=>validatePanels([makePanel(),makePanel('glass','bar-2')]));assert.throws(()=>validatePanels([{...makePanel(),launcherIcon:'custom'}]));assert.deepEqual(cleanPanels([]),[]);
});
test('all supported graphical distro combinations receive composed native bars and pinned packages',()=>{
 let count=0;
 for(const distro of catalog.distros)for(const desktop of choicesFor(distro).desktops.filter(d=>d.id!=='standard')){
  const panels=designPanels(desktopDesigns[2]);panels[0].launcherIcon='mountain';
  const c={...themePresets[0].customization,panels};const files=appearanceFiles(desktop.id,'nord',c);
  assert(Object.keys(files).some(k=>k.endsWith('linux-studio-menu-bar-1.svg')));
  const options={distro:distro.id,kernel:distro.kernels[0].id,desktop:desktop.id,appearance:'nord',name:'panels-test',language:'en_US.UTF-8',keyboard:'us',apps:[],firmware:false,installer:false,customization:c};
  const script=makeRecipe(options).script;assert(script.includes('linux-studio-terminal.desktop'));assert(script.includes('linux-studio-files.desktop'));
  assert(panelPackages(distro.id,desktop.id,c).length>=2);
  if(desktop.id==='kde'){const value=files['/etc/skel/.config/plasma-org.kde.plasma.desktop-appletsrc'];assert.match(value,/location=4/);assert.match(value,/location=3/);assert.match(value,/launchers=applications:linux-studio-files.desktop,applications:linux-studio-terminal.desktop/);assert(!/undefined/.test(value));}
  if(desktop.id==='gnome'){const ext=Object.keys(files).find(k=>k.endsWith('/extension.js'));assert(ext);assert(!ext.includes('dash-to-panel'));assert.match(files['/usr/share/glib-2.0/schemas/90_linux-studio.gschema.override'],/enabled-extensions=\['panels@linuxstudio.pvgaming.uk'\]/);}
  if(desktop.id==='xfce'){const value=files['/etc/skel/.config/xfce4/xfconf/xfce-perchannel-xml/xfce4-panel.xml'];assert.match(value,/panel-1/);assert.match(value,/panel-2/);assert.match(value,/background-alpha.*value="65"/);assert(Object.keys(files).some(k=>k.includes('launcher-')&&k.endsWith('.desktop')));}
  count++;
 }
 assert.equal(count,10);
});
test('unsupported pinned app cannot be turned into an arbitrary package or command',()=>{
 const p=makePanel();p.apps=['firefox'];assert.throws(()=>panelPackages('ubuntu','kde',{panels:[p]}));
 const icon=launcherSvg({...p,launcherIcon:'mountain'},'\" onload=bad');assert(!icon.includes('onload'));assert.match(icon,/viewBox="0 0 36 36"/);
});
