import { validatePanels,composePanels } from './panels-model.mjs';
export const taskbarParts = {launcher:'Μενού εφαρμογών',tasks:'Ανοιχτά παράθυρα',spacer:'Ελεύθερος χώρος',tray:'Εικονίδια συστήματος',clock:'Ρολόι',desktop:'Εμφάνιση desktop'};
export const defaultTaskbar = ['launcher','tasks','spacer','tray','clock','desktop'];
export function validateTaskbar(c) {
 if(c.panels!==undefined)validatePanels(c.panels);
 if(c.taskbar !== undefined && (!Array.isArray(c.taskbar) || c.taskbar.length>6 || new Set(c.taskbar).size!==c.taskbar.length || c.taskbar.some(id=>!Object.hasOwn(taskbarParts,id)))) throw Error('Μη έγκυρη σύνθεση taskbar.');
 if(c.menuStyle!==undefined && !['kickoff','kicker','kickerdash'].includes(c.menuStyle)) throw Error('Μη έγκυρο μενού.');
 if(c.panelOpacity!==undefined && !['adaptive','opaque','translucent'].includes(c.panelOpacity))throw Error('Μη έγκυρη διαφάνεια.');
 if(c.windowButtons!==undefined && !['left','right'].includes(c.windowButtons))throw Error('Μη έγκυρη θέση κουμπιών.');
 if(c.blur!==undefined && typeof c.blur!=='boolean')throw Error('Μη έγκυρη ρύθμιση blur.');
 return c;
}
export function composeTaskbar(files,desktop,c) {
 if(c?.panels!==undefined && ['kde','xfce','gnome'].includes(desktop)){composePanels(files,desktop,c);return;}
 if(!c?.taskbar || !['kde','xfce'].includes(desktop))return;
 validateTaskbar(c);const parts=c.taskbar;
 if(desktop==='kde') {
 const key='/etc/skel/.config/';
 files[key+'plasmashellrc']='[PlasmaViews][Panel 2]\npanelOpacity='+({adaptive:0,opaque:1,translucent:2}[c.panelOpacity||'adaptive'])+'\n[PlasmaViews][Panel 2][Defaults]\nthickness='+(c.panelSize||40)+'\n';
 const decoration=c.windowButtons==='left'?'ButtonsOnLeft=XAI\nButtonsOnRight=\n':'ButtonsOnLeft=\nButtonsOnRight=IAX\n';
 files[key+'kwinrc']=(files[key+'kwinrc'] || '[org.kde.kdecoration2]\n')+decoration+'\n[Plugins]\nblurEnabled='+(c.blur??true)+'\n';
 const path='/etc/skel/.config/plasma-org.kde.plasma.desktop-appletsrc';
 const plugins={launcher:'org.kde.plasma.'+(c.menuStyle||'kickoff'),tasks:'org.kde.plasma.icontasks',spacer:'org.kde.plasma.panelspacer',tray:'org.kde.plasma.systemtray',clock:'org.kde.plasma.digitalclock',desktop:'org.kde.plasma.showdesktop'};
 files[path]=files[path].replace(/AppletOrder=[^\n]*/, 'AppletOrder='+parts.map((_,i)=>i+3).join(';')).split(/(?=\n\[)/).filter(part=>!part.startsWith('\n[Containments][2][Applets]')).join('');
 files[path]+=parts.map((id,i)=>`\n[Containments][2][Applets][${i+3}]\nimmutability=1\nplugin=${plugins[id]}\n`).join('');
 } else {
 const path='/etc/skel/.config/xfce4/xfconf/xfce-perchannel-xml/xfce4-panel.xml';const plugins={launcher:'whiskermenu',tasks:'tasklist',spacer:'separator',tray:'systray',clock:'clock',desktop:'showdesktop'};
 files[path]=files[path].replace(/<property name="plugin-ids" type="array">[\s\S]*?<\/property>/,`<property name="plugin-ids" type="array">${parts.map((_,i)=>`<value type="int" value="${i+1}"/>`).join('')}</property>`).replace(/  <property name="plugins" type="empty">[\s\S]*?<\/channel>/,`  <property name="plugins" type="empty">${parts.map((id,i)=>`<property name="plugin-${i+1}" type="string" value="${plugins[id]}">${id==='spacer'?'<property name="expand" type="bool" value="true"/>':''}</property>`).join('')}</property>\n</channel>`);
 }
}
