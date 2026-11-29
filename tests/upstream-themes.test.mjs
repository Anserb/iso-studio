import test from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { upstreamThemes } from '../upstream-themes.mjs';
import { upstreamPayloads } from '../upstream-payloads.mjs';
import { appearanceFiles } from '../desktop-appearance.mjs';
import { appearanceSetup } from '../upstream-install.mjs';
import { themePresets, parseTheme } from '../theme-model.mjs';
import { makeRecipe } from '../recipe.mjs';
import { catalog, choicesFor } from '../catalog.mjs';

for(const source of upstreamThemes) test('real upstream '+source.id+' is offline, licensed, compatible and preserved',()=>{
 const compressed=Buffer.from(upstreamPayloads[source.id],'base64');
 assert.equal(createHash('sha256').update(compressed).digest('hex'),source.sha256);
 const tar=gunzipSync(compressed);const paths=[];
 for(let offset=0;offset+512<=tar.length;){const header=tar.subarray(offset,offset+512);const name=header.subarray(0,100).toString().replace(/\0.*$/s,'');if(!name)break;assert(!name.startsWith('/') && !name.split('/').includes('..'));assert(['0','x'].includes(String.fromCharCode(header[156])));paths.push(name);const size=parseInt(header.subarray(124,136).toString(),8);offset+=512+Math.ceil(size/512)*512;}
 assert(paths.some(p=>/LICENSE|COPYING/.test(p)));
 assert(paths.some(p=>source.desktop==='xfce'?p.endsWith('/gtk-3.0/gtk.css'):p.endsWith('.colors')));
 const base={...themePresets.find(t=>t.desktop===source.desktop),appearance:source.dark?'windows-dark':'windows-light'};
 const theme=parseTheme({...base,customization:{...base.customization,upstreamTheme:source.id}});
 assert.equal(theme.customization.upstreamTheme,source.id);
 const files=appearanceFiles(theme.desktop,theme.appearance,theme.customization);
 assert(!Object.keys(files).some(p=>p.endsWith('/gtk.css')));
 assert(Object.values(files).some(text=>text.includes(source.desktop==='xfce'?source.theme:source.scheme)));
 assert.throws(()=>parseTheme({...theme,desktop:source.desktop==='xfce'?'kde':'xfce'}));
 for(const distro of catalog.distros) if(choicesFor(distro).desktops.some(d=>d.id===source.desktop)) {
 const recipe=makeRecipe({distro:distro.id,kernel:distro.kernels[0].id,desktop:source.desktop,appearance:theme.appearance,name:'real-theme',language:'en_US.UTF-8',keyboard:'us',apps:[],firmware:false,installer:false,customization:theme.customization});
 assert(recipe.script.includes(upstreamPayloads[source.id]));assert(recipe.script.includes('tar -xz -C'));
 }
 assert(appearanceSetup(theme.desktop,theme.appearance,'test-root',theme.customization).includes("-C 'test-root'"));
});
test('untrusted upstream IDs cannot select payloads or shell commands',()=>{
 const theme=themePresets[0];for(const id of ['../bad',"';id;#",'https://example.com/a.tar.gz']) assert.throws(()=>parseTheme({...theme,customization:{...theme.customization,upstreamTheme:id}}));
});
