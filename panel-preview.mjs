import { panelApps, launcherSvg, cleanPanels } from './panels-model.mjs';

export function createPanelPreview({canvas,icon,open}) {
  const sheet=new CSSStyleSheet();document.adoptedStyleSheets=[...document.adoptedStyleSheets,sheet];
  const layer=document.createElement('div');layer.className='preview-panel-layer';canvas.append(layer);
  let signature='',active='';
  const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
  const appIcon=(id)=>{const e=node('span',null,'panel-app-icon');
    // Preview symbols are original SVGs; the built Linux uses its native icon theme.
    e.innerHTML=icon(id==='files'?'folder':id==='terminal'?'terminal':id==='libreoffice'?'document':id==='firefox'||id==='chromium'?'browser':'settings');return e;};
  function showMenu(p,b) {
    const menu=canvas.querySelector('#preview-start-menu');const isSame=active===p.id&&!menu.hidden;menu.hidden=isSame;active=p.id;b.setAttribute('aria-expanded',String(!isSame));
    if(isSame)return;
    menu.dataset.menuStyle=p.menuStyle;
    menu.replaceChildren(node('strong',p.name+' · Εφαρμογές'));
    const search=node('input');search.type='search';search.placeholder='Αναζήτηση εφαρμογής…';search.setAttribute('aria-label','Αναζήτηση εφαρμογών προεπισκόπησης');
    const list=node('div',null,'preview-menu-apps');
    for(const id of [...new Set(['files','terminal',...p.apps])]){const app=panelApps.find(a=>a.id===id);const button=node('button');button.type='button';button.append(appIcon(id),node('span',app.name));button.addEventListener('click',()=>open(id==='terminal'?'terminal':'files'));list.append(button);}
    search.addEventListener('input',()=>{for(const item of list.children)item.hidden=!item.textContent.toLocaleLowerCase('el').includes(search.value.toLocaleLowerCase('el'));});
    menu.append(search,list,node('small','Δείγμα μενού · οι εφαρμογές ανοίγουν στο εγκατεστημένο Linux.'));
  }
  return {render(value,config) {
    layer.hidden=value===undefined;
    if(value===undefined)return;
    const panels=cleanPanels(value),next=JSON.stringify([panels,config.customization?.blur]);
    if(next===signature)return;signature=next;layer.replaceChildren();
    const rules=[];
    for(const p of panels) {
      const rail=node('div',null,'preview-panel designed-panel');rail.dataset.panelId=p.id;rail.dataset.edge=p.edge;rail.dataset.layout=p.layout;rail.dataset.opacity=p.opacity;rail.dataset.labels=String(p.labels);rail.dataset.autoHide=String(p.autoHide);rail.title=p.name+(p.autoHide?' · αυτόματη απόκρυψη στο Linux':'');rail.setAttribute('aria-label',p.name);
      const vertical=['left','right'].includes(p.edge),gap=p.layout==='edge'?0:8;
      let position=`top:auto;bottom:auto;left:auto;right:auto;${p.edge}:${gap}px;`;
      const along=vertical?'top':'left',axis=vertical?'height':'width',cross=vertical?'width':'min-height';
      const offset=p.alignment==='left'?gap:p.alignment==='right'?100-p.length:(100-p.length)/2;
      position+=`${along}:${p.alignment==='left'?gap+'px':offset+'%'};${axis}:${p.length}%;${cross}:${p.size}px;`;
      if(vertical)position+='flex-direction:column;';
      if(p.layout!=='edge')position+='border-radius:12px;border:1px solid var(--preview-line);';
      rules.push(`[data-panel-id="${p.id}"]{${position}}`);
      const button=(title,fn)=>{const b=node('button');b.type='button';b.title=title;b.setAttribute('aria-label',title);b.addEventListener('click',fn);return b;};
      for(const part of p.parts) {
        if(part==='launcher'){const b=button('Μενού εφαρμογών',()=>showMenu(p,b));const mark=node('span',null,'panel-launcher-mark');mark.innerHTML=launcherSvg(p,config.customization?.accent);b.append(mark);if(p.layout==='edge'&&!vertical)b.append(node('span','Εφαρμογές'));rail.append(b);}
        if(part==='tasks') {
          const tasks=node('div',null,'designed-panel-apps');
          for(const id of p.apps){const app=panelApps.find(a=>a.id===id),b=button(app.name+' · δείγμα',()=>open(id==='terminal'?'terminal':'files'));b.dataset.pinnedApp=id;b.append(appIcon(id));if(p.labels&&!vertical)b.append(node('span',app.name));tasks.append(b);}
          if(!p.apps.length)tasks.append(node('span','Παράθυρα','preview-task-placeholder'));
          rail.append(tasks);
        }
        if(part==='spacer')rail.append(node('span',null,'preview-panel-spacer'));
        if(part==='tray')rail.append(node('span','◉  ♪  ▰','preview-tray'));
        if(part==='clock')rail.append(node('time','12:00'));
        if(part==='desktop'){const b=button('Εμφάνιση desktop',()=>{for(const w of canvas.querySelectorAll('.preview-native-window'))w.hidden=true;});b.textContent='▯';rail.append(b);}
      }
      layer.append(rail);
    }
    sheet.replaceSync(rules.join('\n'));
  }};
}
