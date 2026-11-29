import { gnomePanelFiles } from './gnome-panels.mjs';
import { catalog, choicesFor } from './catalog.mjs';

export const panelParts = { launcher:'Μενού', tasks:'Εφαρμογές / παράθυρα', spacer:'Ελεύθερος χώρος', tray:'Σύστημα', clock:'Ρολόι', desktop:'Desktop' };
export const launcherIcons=[{id:'windows',name:'Τετραγωνάκια'},{id:'mountain',name:'Βουνό'},{id:'grid',name:'Πλέγμα'},{id:'circle',name:'Κύκλος'},{id:'terminal',name:'Terminal'},{id:'custom',name:'Δική σου εικόνα'}];
export function launcherSvg(panel,accent='#68d6bb') {
  const color=/^#[a-f\d]{6}$/i.test(accent)?accent:'#68d6bb';
  const art={windows:'<path d="M5 5h11v11H5zm15 0h11v11H20zM5 20h11v11H5zm15 0h11v11H20z"/>',mountain:'<path d="m18 3 15 29H3L18 3zm0 10-5 10 5-3 5 3-5-10z" fill-rule="evenodd"/>',grid:'<path d="M5 5h6v6H5zm10 0h6v6h-6zm10 0h6v6h-6zM5 15h6v6H5zm10 0h6v6h-6zm10 0h6v6h-6zM5 25h6v6H5zm10 0h6v6h-6zm10 0h6v6h-6z"/>',circle:'<circle cx="18" cy="18" r="13" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="18" cy="18" r="5"/>',terminal:'<path d="m7 10 9 8-9 8 3 3 12-11L10 7zm13 16h10v4H20z"/>'};
  if(panel.launcherIcon==='custom'&&panel.launcherImage)return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="128" height="128" viewBox="0 0 128 128"><image width="128" height="128" xlink:href="data:image/png;base64,${panel.launcherImage}"/></svg>\n`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36" color="${color}" fill="${color}">${art[panel.launcherIcon]||art.grid}</svg>\n`;
}
export const panelApps = [
  {id:'files',name:'Αρχεία',icon:'system-file-manager'},
  {id:'terminal',name:'Τερματικό',icon:'utilities-terminal'},
  ...['firefox','chromium','thunderbird','libreoffice','keepassxc','remmina','vlc','gimp','inkscape','krita','blender','kdenlive','audacity','obs-studio','supertuxkart','steam'].map(id=>({id,name:catalog.apps.find(a=>a.id===id).name,icon:id==='libreoffice'?'libreoffice-writer':id})),
];
export const panelStyles = [
  {id:'windows',name:'Windows · Classic',detail:'Πλήρης μπάρα με ετικέτες και μενού αριστερά',edge:'bottom',layout:'edge',alignment:'left',length:100,size:42,opacity:'opaque',labels:true,parts:['launcher','tasks','spacer','tray','clock','desktop']},
  {id:'centered',name:'Windows · Center',detail:'Κεντραρισμένες εφαρμογές σε αιωρούμενη μπάρα',edge:'bottom',layout:'floating',alignment:'center',length:90,size:48,opacity:'translucent',parts:['spacer','launcher','tasks','spacer','tray','clock']},
  {id:'glass',name:'Glass Dock',detail:'Διάφανο dock με blur και μεγάλα εικονίδια',edge:'bottom',layout:'dock',alignment:'center',length:62,size:58,opacity:'translucent',parts:['launcher','tasks','desktop']},
  {id:'studio',name:'Studio Strip',detail:'Λεπτή επάνω μπάρα για χώρο εργασίας',edge:'top',layout:'edge',alignment:'left',length:100,size:30,opacity:'adaptive',parts:['launcher','tasks','spacer','clock','tray']},
  {id:'side',name:'Side Dock',detail:'Κάθετο dock στην αριστερή πλευρά',edge:'left',layout:'dock',alignment:'center',length:70,size:52,opacity:'translucent',parts:['launcher','tasks','spacer','desktop']},
  {id:'compact',name:'Compact',detail:'Μικρή μπάρα εφαρμογών χωρίς περισπασμούς',edge:'bottom',layout:'dock',alignment:'center',length:44,size:36,opacity:'opaque',parts:['tasks']},
  {id:'right',name:'Right Shelf',detail:'Δεξιά στήλη για εφαρμογές και ρολόι',edge:'right',layout:'floating',alignment:'center',length:82,size:48,opacity:'adaptive',parts:['launcher','tasks','spacer','clock']},
  {id:'status',name:'Status Bar',detail:'Ρολόι και σύστημα σε ξεχωριστή μπάρα',edge:'top',layout:'floating',alignment:'center',length:45,size:32,opacity:'translucent',parts:['spacer','tray','clock']},
];

export const desktopDesigns = [
  {id:'windows-studio',name:'Windows Studio',detail:'Κεντρική κάτω μπάρα · φωτεινά παράθυρα',appearance:'windows-light',photo:'office-architecture',styles:['centered']},
  {id:'night-city',name:'Night City',detail:'Διάφανο dock · σκούρο desktop',appearance:'midnight',photo:'gaming-city',styles:['glass']},
  {id:'alpine',name:'Alpine Workspace',detail:'Πάνω πληροφορίες · κάτω εφαρμογές',appearance:'nord',photo:'nature-alpine',styles:['studio','glass']},
  {id:'orbit',name:'Orbit',detail:'Πλαϊνό dock · επάνω κατάσταση συστήματος',appearance:'graphite',photo:'space-orbit',styles:['side','status']},
  {id:'classic-desk',name:'Classic Desk',detail:'Πλήρης taskbar · εφαρμογές με τίτλους',appearance:'ivory',photo:'office-architecture',styles:['windows']},
  {id:'crimson',name:'Crimson Desk',detail:'Κάτω dock · δεξιά συντομεύσεις',appearance:'sunset',photo:'gaming-city',styles:['compact','right']},
];
export function designPanels(design) {
  return design.styles.map((id,i)=>{const p=makePanel(id,'bar-'+(i+1));if(!p.parts.includes('tasks'))p.apps=[];return p;});
}

export function makePanel(styleId='glass',id='bar-1') {
  const style=panelStyles.find(s=>s.id===styleId) || panelStyles[2];
  return {id,name:style.name,edge:style.edge,layout:style.layout,alignment:style.alignment,length:style.length,size:style.size,opacity:style.opacity,labels:style.labels||false,autoHide:false,menuStyle:'kickoff',launcherIcon:({windows:'windows',centered:'windows',side:'mountain',right:'mountain',glass:'circle',compact:'terminal'}[style.id]||'grid'),parts:[...style.parts],apps:style.parts.includes('tasks')?['files','terminal']:[]};
}
export function validatePanels(panels) {
  if(!Array.isArray(panels)||panels.length>4)throw Error('Πρόσθεσε έως τέσσερις μπάρες, μία σε κάθε πλευρά.');
  const ids=new Set(),edges=new Set();
  for(const p of panels) {
    if(!p||typeof p!=='object'||Array.isArray(p)||!/^bar-[a-z0-9]{1,16}$/.test(p.id)||ids.has(p.id)
      ||typeof p.name!=='string'||!p.name.trim()||p.name.length>60||/[\r\n\x00-\x1f]/.test(p.name)
      ||!['bottom','top','left','right'].includes(p.edge)||edges.has(p.edge)
      ||!['edge','floating','dock'].includes(p.layout)||!['left','center','right'].includes(p.alignment)
      ||!Number.isInteger(p.size)||p.size<24||p.size>72||!Number.isInteger(p.length)||p.length<20||p.length>100
      ||!['adaptive','opaque','translucent'].includes(p.opacity)||!['kickoff','kicker','kickerdash'].includes(p.menuStyle)
      ||typeof p.autoHide!=='boolean'||typeof p.labels!=='boolean'
      ||!Array.isArray(p.parts)||p.parts.length>12||new Set(p.parts.filter(id=>id!=='spacer')).size!==p.parts.filter(id=>id!=='spacer').length||p.parts.some(id=>!Object.hasOwn(panelParts,id))
      ||!Array.isArray(p.apps)||p.apps.length>12||new Set(p.apps).size!==p.apps.length||p.apps.some(id=>!panelApps.some(a=>a.id===id))
      ||(p.apps.length&&!p.parts.includes('tasks')))throw Error('Μη έγκυρη σύνθεση μπάρας. Κάθε πλευρά δέχεται μία μπάρα και οι εφαρμογές χρειάζονται το στοιχείο «Εφαρμογές / παράθυρα».');
    ids.add(p.id);edges.add(p.edge);
    if(p.launcherIcon!==undefined&&!launcherIcons.some(i=>i.id===p.launcherIcon))throw Error('Άγνωστο εικονίδιο μενού.');
    if(p.launcherImage!==undefined&&p.launcherImage!=='') {
      if(typeof p.launcherImage!=='string'||p.launcherImage.length>180000||!/^[A-Za-z0-9+/]+={0,2}$/.test(p.launcherImage)||p.launcherImage.length%4)throw Error('Το εικονίδιο χρειάζεται μικρή εικόνα PNG.');
      const data=atob(p.launcherImage),bytes=Uint8Array.from(data,c=>c.charCodeAt(0));
      if(bytes.length<33||![137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n))throw Error('Μη έγκυρη εικόνα PNG.');
      const view=new DataView(bytes.buffer),width=view.getUint32(16),height=view.getUint32(20);
      if(width<1||height<1||width>512||height>512)throw Error('Το εικονίδιο πρέπει να είναι έως 512×512 pixel.');
    }
    if(p.launcherIcon==='custom'&&!p.launcherImage)throw Error('Πρόσθεσε τη δική σου εικόνα μενού.');
  }
  return panels;
}
export function cleanPanels(panels) {
  validatePanels(panels);
  const keys=['id','name','edge','layout','alignment','length','size','opacity','menuStyle','autoHide','labels','parts','apps','launcherIcon','launcherImage'];
  return panels.map(p=>Object.fromEntries(keys.filter(k=>p[k]!==undefined).map(k=>[k,Array.isArray(p[k])?[...p[k]]:p[k]])));
}
export function readPanels(c) {
  if(c?.panels!==undefined)return cleanPanels(c.panels);
  const p=makePanel('windows');p.parts=[...(c?.taskbar||['launcher','tasks','spacer','tray','clock','desktop'])];p.apps=[];
  p.size=c?.panelSize||40;p.opacity=c?.panelOpacity||'adaptive';p.menuStyle=c?.menuStyle||'kickoff';p.edge=c?.panel==='top'?'top':'bottom';p.layout=c?.panel==='dock'?'dock':'edge';p.length=c?.panel==='dock'?65:100;
  return [p];
}
export function availablePanelApp(app,distro) {
  return ['files','terminal'].includes(app)||choicesFor(catalog.distros.find(d=>d.id===distro)).apps.some(a=>a.id===app);
}
export function panelPackages(distro,desktop,c) {
  if(!c?.panels||!['kde','xfce','gnome'].includes(desktop))return [];
  const ids=[...new Set(c.panels.flatMap(p=>p.apps))];
  return [...(desktop==='kde'?[distro==='fedora'?'qt6-qttools':distro==='arch'?'qt6-tools':'qdbus-qt6']:[]),
    ...(desktop==='xfce'&&c.panels.some(p=>p.layout!=='edge')?[distro==='arch'?'python-gobject':distro==='fedora'?'python3-gobject':'python3-gi',...(['debian','ubuntu'].includes(distro)?['gir1.2-gtk-3.0']:[])]:[]),...ids.map(id=>{
    if(!availablePanelApp(id,distro))throw Error('Η εφαρμογή '+id+' δεν διατίθεται για αυτή τη διανομή.');
    if(id==='files')return desktop==='kde'?'dolphin':desktop==='gnome'?'nautilus':'thunar';
    if(id==='terminal')return desktop==='kde'?'konsole':desktop==='gnome'?'gnome-terminal':'xfce4-terminal';
    const app=catalog.apps.find(a=>a.id===id);return app.packages?.[distro]??id;
  })];
}
const appCommand=(id,desktop)=>({files:desktop==='kde'?'dolphin':desktop==='gnome'?'nautilus':'thunar',terminal:desktop==='kde'?'konsole':desktop==='gnome'?'gnome-terminal':'xfce4-terminal',libreoffice:'libreoffice --writer','obs-studio':'obs',firefox:'firefox',...{}}[id]||id);
const desktopEntry=(id,desktop)=>`[Desktop Entry]\nType=Application\nName=${panelApps.find(a=>a.id===id).name}\nExec=${appCommand(id,desktop)}\nIcon=${panelApps.find(a=>a.id===id).icon}\nTerminal=false\nCategories=Utility;\n`;
export function nativePanelAppId(id,desktop) {
  if(desktop==='kde'&&id==='files')return 'org.kde.dolphin.desktop';
  if(desktop==='kde'&&id==='terminal')return 'org.kde.konsole.desktop';
  if(desktop==='gnome'&&id==='files')return 'org.gnome.Nautilus.desktop';
  if(desktop==='gnome'&&id==='terminal')return 'org.gnome.Terminal.desktop';
  return 'linux-studio-'+id+'.desktop';
}

export function composePanels(files,desktop,c) {
  const panels=cleanPanels(c.panels),key='/etc/skel/.config/';
  const apps=[...new Set(panels.flatMap(p=>p.apps))];
  for(const p of panels)files['/usr/share/icons/hicolor/scalable/apps/linux-studio-menu-'+p.id+'.svg']=launcherSvg(p,c.accent);
  for(const id of apps)files['/usr/share/applications/linux-studio-'+id+'.desktop']=desktopEntry(id,desktop);
  if(desktop==='kde') {
    const path=key+'plasma-org.kde.plasma.desktop-appletsrc';
    // Preserve only the desktop containment; replace all generated panels together.
    let text=files[path].split(/(?=\n\[)/).filter(section=>!/^\n?\[Containments\]\[(?!1\])/.test(section)).join('');
    let shell='',nextApplet=10;
    for(const [index,p] of panels.entries()) {
      const cid=index+2,ids=p.parts.map(()=>nextApplet++),vertical=['left','right'].includes(p.edge);
      const group=`[Containments][${cid}]`;
      text+=`\n${group}\nactivityId=\nformfactor=${vertical?3:2}\nimmutability=1\nlastScreen=0\nlocation=${{bottom:4,top:3,left:5,right:6}[p.edge]}\nplugin=org.kde.panel\n\n${group}[General]\nAppletOrder=${ids.join(';')}\n`;
      p.parts.forEach((part,i)=>{
        const plugin=part==='launcher'?p.menuStyle:part==='tasks'?(p.labels?'taskmanager':'icontasks'):({spacer:'panelspacer',tray:'systemtray',clock:'digitalclock',desktop:'showdesktop'}[part]);
        const applet=group+`[Applets][${ids[i]}]`;
        text+=`\n${applet}\nimmutability=1\nplugin=org.kde.plasma.${plugin}\n`;
        if(part==='launcher')text+=`\n${applet}[Configuration][General]\nicon=/usr/share/icons/hicolor/scalable/apps/linux-studio-menu-${p.id}.svg\nuseCustomButtonImage=true\ncustomButtonImage=file:///usr/share/icons/hicolor/scalable/apps/linux-studio-menu-${p.id}.svg\n`;
        if(part==='tasks')text+=`\n${applet}[Configuration][General]\nlaunchers=${p.apps.map(id=>'applications:'+nativePanelAppId(id,desktop)).join(',')}\n`;
      });
      shell+=`[PlasmaViews][Panel ${cid}]\npanelOpacity=${{adaptive:0,opaque:1,translucent:2}[p.opacity]}\npanelVisibility=${p.autoHide?1:0}\nalignment=${{left:1,center:4,right:2}[p.alignment]}\nfloating=${p.layout!=='edge'}\npanelLengthMode=${p.length===100?0:2}\n\n[PlasmaViews][Panel ${cid}][Defaults]\nthickness=${p.size}\nminLength=${Math.round(p.length*10)}\nmaxLength=${Math.round(p.length*10)}\nlength=${Math.round(p.length*10)}\n\n`;
    }
    files[path]=text;files[key+'plasmashellrc']=shell;
    const decoration=c.windowButtons==='left'?'ButtonsOnLeft=XAI\nButtonsOnRight=\n':'ButtonsOnLeft=\nButtonsOnRight=IAX\n';
    files[key+'kwinrc']=(files[key+'kwinrc']||'[org.kde.kdecoration2]\n')+decoration+'\n[Plugins]\nblurEnabled='+(c.blur??true)+'\n';
    // Set percentage lengths after the actual screen size is known (Plasma 5/6 API).
    const script=panels.map((p,i)=>`var p=panelById(${i+2}); if(p){var size=Math.round(screenGeometry(0).${['left','right'].includes(p.edge)?'height':'width'}*${p.length}/100);p.height=${p.size};p.minimumLength=size;p.maximumLength=size;p.length=size;p.alignment='${p.alignment}';p.offset=0;}`).join('\n') + ((c.wallpaper||c.wallpaperPreset)&&!text.includes('wallpaperplugin=org.linuxstudio.motion') ? `\ndesktops().forEach(function(d){d.wallpaperPlugin='org.kde.image';d.currentConfigGroup=['Wallpaper','org.kde.image','General'];d.writeConfig('Image','file:///usr/share/backgrounds/${c.wallpaperPreset?'linux-studio-gallery.svg':'linux-studio-wallpaper'}');});` : '');
    files['/usr/local/share/linux-studio/panel-layout.js']=script+'\n';
    files['/usr/local/share/linux-studio/panel-layout.sh']=`#!/bin/sh\nset -eu\nstate="\${XDG_CONFIG_HOME:-$HOME/.config}/linux-studio"\n[ ! -f "$state/panels-applied" ] || exit 0\nfor attempt in 1 2 3 4 5 6 7 8 9 10; do\n  for tool in qdbus6 qdbus-qt6 qdbus; do\n    if command -v "$tool" >/dev/null && "$tool" org.kde.plasmashell /PlasmaShell org.kde.PlasmaShell.evaluateScript "$(cat /usr/local/share/linux-studio/panel-layout.js)"; then\n      mkdir -p "$state"; touch "$state/panels-applied"; exit 0\n    fi\n  done\n  sleep 2\ndone\nexit 1\n`;
    files[key+'autostart/linux-studio-panels.desktop']='[Desktop Entry]\nType=Application\nName=Linux Studio panel layout\nExec=/bin/sh /usr/local/share/linux-studio/panel-layout.sh\nOnlyShowIn=KDE;\n';
  } else if(desktop==='gnome') {gnomePanelFiles(files,c,Object.fromEntries(apps.map(id=>[id,nativePanelAppId(id,desktop)])));
  } else if(desktop==='xfce') {
    const wm=key+'xfce4/xfconf/xfce-perchannel-xml/xfwm4.xml';if(files[wm])files[wm]=files[wm].replace('value="O|HMC"', 'value="'+(c.windowButtons==='left'?'CHM|O':'O|HMC')+'"');
    let next=1,plugins='';const prop=(name,type,value)=>`<property name="${name}" type="${type}" value="${value}"/>`;
    const panelXml=panels.map((p,i)=>{
      const ids=[];
      const add=(plugin,content='')=>{const id=next++;ids.push(id);plugins+=`<property name="plugin-${id}" type="string" value="${plugin}">${content}</property>`;return id;};
      for(const part of p.parts) {
        if(part==='tasks') {
          for(const app of p.apps) {const id=next;add('launcher',`<property name="items" type="array"><value type="string" value="linux-studio-${app}.desktop"/></property>`);files[key+`xfce4/panel/launcher-${id}/linux-studio-${app}.desktop`]=desktopEntry(app,desktop);}
          add('tasklist',prop('show-labels','bool',p.labels));
        } else {
          const id=add({launcher:'whiskermenu',spacer:'separator',tray:'systray',clock:'clock',desktop:'showdesktop'}[part],part==='spacer'?prop('expand','bool',true)+prop('style','uint',0):'');
          if(part==='launcher')files[key+`xfce4/panel/whiskermenu-${id}.rc`]=`button-icon=linux-studio-menu-${p.id}\nshow-button-title=false\n`;
        }
      }
      return `<property name="panel-${i+1}" type="empty">${prop('position','string',`p=${{bottom:{left:8,center:10,right:4},top:{left:6,center:9,right:2},left:{left:6,center:7,right:8},right:{left:2,center:3,right:4}}[p.edge][p.alignment]};x=0;y=0`)}${prop('position-locked','bool',true)}${prop('mode','uint',['left','right'].includes(p.edge)?1:0)}${prop('length','uint',p.length)}${prop('size','uint',p.size)}${prop('icon-size','uint',Math.max(16,p.size-12))}${prop('background-style','uint',1)}<property name="background-rgba" type="array">${(c.surface||'#20262d').slice(1).match(/../g).map(v=>`<value type="double" value="${(parseInt(v,16)/255).toFixed(6)}"/>`).join('')}<value type="double" value="${p.opacity==='translucent'?0.62:1}"/></property>${prop('background-alpha','uint',p.opacity==='translucent'?65:100)}${prop('autohide-behavior','uint',p.autoHide?2:0)}<property name="plugin-ids" type="array">${ids.map(id=>`<value type="int" value="${id}"/>`).join('')}</property></property>`;
    }).join('');
    files[key+'xfce4/xfconf/xfce-perchannel-xml/xfce4-panel.xml']=`<?xml version="1.0" encoding="UTF-8"?>\n<channel name="xfce4-panel" version="1.0">${prop('configver','int',2)}<property name="panels" type="array">${panels.map((_,i)=>`<value type="int" value="${i+1}"/>`).join('')}${panelXml}</property><property name="plugins" type="empty">${plugins}</property></channel>\n`;
    const rgb=(c.surface||'#20262d').slice(1).match(/../g).map(v=>parseInt(v,16));
    files[key+'gtk-3.0/gtk.css']=(files[key+'gtk-3.0/gtk.css']||'')+'\n'+panels.map((p,i)=>`.xfce4-panel.panel-${i+1}{border-radius:${p.layout==='edge'?0:12}px;background-color:rgba(${rgb.join(',')},${p.opacity==='translucent'?0.62:1});}`).join('\n')+'\n';
    if(panels.some(p=>p.layout!=='edge')) {
      files['/usr/local/share/linux-studio/xfce-panels.py']=`import gi,subprocess\ngi.require_version('Gdk','3.0')\nfrom gi.repository import Gdk\ndisplay=Gdk.Display.get_default()\nif display is None: raise SystemExit(0)\nmonitor=display.get_primary_monitor() or display.get_monitor(0)\nr=monitor.get_geometry()\npanels=${JSON.stringify(panels.map((p,i)=>({index:i+1,edge:p.edge,layout:p.layout,alignment:p.alignment,length:p.length,size:p.size})))}\nfor p in panels:\n if p['layout']=='edge': continue\n vertical=p['edge'] in ['left','right']\n width=p['size'] if vertical else round(r.width*p['length']/100)\n height=round(r.height*p['length']/100) if vertical else p['size']\n def offset(total,length):\n  return length//2+8 if p['alignment']=='left' else total-length//2-8 if p['alignment']=='right' else total//2\n x=r.x+(p['size']//2+8 if p['edge']=='left' else r.width-p['size']//2-8 if p['edge']=='right' else offset(r.width,width))\n y=r.y+(p['size']//2+8 if p['edge']=='top' else r.height-p['size']//2-8 if p['edge']=='bottom' else offset(r.height,height))\n subprocess.run(['xfconf-query','-c','xfce4-panel','-p','/panels/panel-'+str(p['index'])+'/position','-s','p=0;x='+str(x)+';y='+str(y)],check=True)\n`;
      files['/usr/local/share/linux-studio/xfce-panels.sh']='#!/bin/sh\nset -eu\nsleep 3\nexec python3 /usr/local/share/linux-studio/xfce-panels.py\n';
      files[key+'autostart/linux-studio-xfce-panels.desktop']='[Desktop Entry]\nType=Application\nName=Linux Studio floating panels\nExec=/bin/sh /usr/local/share/linux-studio/xfce-panels.sh\nOnlyShowIn=XFCE;\n';
    }
  }
}
