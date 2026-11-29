import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const target=join(root,'docs/desktop');
const modules=['app.mjs','catalog.mjs','app-library.mjs','linux-apps.mjs','studio-ui.mjs','studio-customization.mjs','desktop-preview.mjs','desktop-appearance.mjs','theme-builder.mjs','theme-model.mjs','taskbar-model.mjs','gnome-panels.mjs','panels-model.mjs','panel-designer.mjs','panel-preview.mjs','upstream-themes.mjs','desktop-widgets.mjs','wallpaper-library.mjs','conky-manager.mjs'];
const css=['style.css','desktop-preview.css'];
const assets=['assets/linux-studio-logo.svg',...['DejaVuSans','DejaVuSerif','DejaVuSansMono'].map(name=>`assets/fonts/${name}.ttf`),...['upstream-fluent-light','upstream-fluent-dark','upstream-win10-light','upstream-win10-dark','gaming-city','office-architecture','nature-alpine','space-orbit'].map(name=>`assets/wallpapers/${name}.png`)];
const version=(await readFile(join(root,'updates.mjs'),'utf8')).match(/export const version = '([^']+)'/)[1];
for(const name of ['index.html',...modules,...css,...assets]) {await mkdir(dirname(join(target,name)),{recursive:true});await copyFile(join(root,name),join(target,name));}
await writeFile(join(target,'manifest.json'),JSON.stringify({version,modules,css,assets},null,2)+'\n');
console.log(`Web preview ${version}: ${modules.length} modules, ${assets.length} assets`);
