import { panelStyles, launcherIcons,launcherSvg, panelParts, panelApps, makePanel, cleanPanels, availablePanelApp } from './panels-model.mjs';

export function initPanelDesigner({configuration,preview,notice}) {
  const $=id=>document.getElementById(id);
  const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
  const action=(text,fn,cls='secondary')=>{const b=node('button',text,cls);b.type='button';b.addEventListener('click',()=>{try{fn();}catch(e){notice(e.message,true);}});return b;};
  const root=node('section',null,'panel-designer');
  const input=node('input');input.type='hidden';input.id='custom-panels';input.value='[]';
  const title=node('div',null,'designer-heading');title.append(node('span','DESKTOP COMPOSER','designer-kicker'),node('h3','Οι μπάρες σου. Οι κανόνες σου.'),node('p','Χτίσε έως τέσσερις ανεξάρτητες μπάρες — μία σε κάθε πλευρά. Σύρε τα στοιχεία, διάλεξε εφαρμογές και δώσε στη διάταξη τη δική σου μορφή.'));
  const toolbar=node('div',null,'designer-toolbar'),tabs=node('div',null,'panel-tabs');tabs.setAttribute('aria-label','Οι μπάρες του desktop');
  const add=action('+ Νέα μπάρα',()=>{
    const panels=read();if(panels.length===4)throw Error('Έχεις ήδη μία μπάρα σε κάθε πλευρά.');
    const p=makePanel('glass',nextId(panels));p.edge=['bottom','top','left','right'].find(edge=>!panels.some(p=>p.edge===edge));p.apps=[];p.parts=[];panels.push(p);selected=p.id;commit(panels);
  });
  toolbar.append(tabs,add);
  const editor=node('fieldset',null,'bar-editor');
  const empty=node('div',null,'designer-empty');empty.append(node('strong','Ένας κενός καμβάς.'),node('p','Πρόσθεσε την πρώτη σου μπάρα ή ξεκίνησε με μία από τις παρακάτω διατάξεις.'));
  const styles=node('div',null,'bar-style-grid');
  for(const style of panelStyles) {
    const button=action('',()=>{const panels=read(),old=panels.find(p=>p.id===selected);const p=makePanel(style.id,old?.id||nextId(panels));p.apps=old?.apps||['files','terminal'];
      if(panels.some(other=>other.id!==p.id&&other.edge===p.edge)){p.edge=old?.edge||['bottom','top','left','right'].find(edge=>!panels.some(o=>o.edge===edge));}
      if(!p.edge)throw Error('Διάλεξε πρώτα ποια μπάρα θέλεις να αλλάξεις.');
      if(!p.parts.includes('tasks'))p.apps=[];
      selected=p.id;commit(old?panels.map(o=>o.id===p.id?p:o):[...panels,p]);
    },'bar-style');button.dataset.style=style.id;
    const sample=node('span',null,'bar-style-sample');sample.dataset.edge=style.edge;sample.dataset.layout=style.layout;sample.dataset.opacity=style.opacity;
    const rail=node('i');for(const part of style.parts){const bit=node('b');bit.dataset.part=part;rail.append(bit);}sample.append(rail);
    button.append(sample,node('strong',style.name),node('small',style.detail));styles.append(button);
  }
  const styleDetails=node('details',null,'bar-style-browser');styleDetails.open=true;styleDetails.append(node('summary','Διατάξεις εκκίνησης · 8 διαφορετικές συνθέσεις'),styles);
  root.append(input,title,toolbar,empty,editor,styleDetails);
  document.querySelector('.theme-controls').prepend(root);
  for(const id of ['custom-panel','custom-panelSize'])$(id).closest('label').hidden=true;
  for(const id of ['custom-windowButtons','custom-blur'])root.append($(id).closest('label'));
  let selected='',last='',dragPart=null,adjusting=false;
  const read=()=>JSON.parse(input.value);
  const nextId=panels=>{let i=1;while(panels.some(p=>p.id==='bar-'+i))i++;return 'bar-'+i;};
  function commit(panels) {
    input.value=JSON.stringify(cleanPanels(panels));last='';
    preview();
  }
  function update(key,value){commit(read().map(p=>p.id===selected?{...p,[key]:value}:p));}
  const field=(title,key,options,p)=>{
    const label=node('label',title);const select=node('select');select.dataset.barField=key;select.setAttribute('aria-label',title);
    for(const [value,text] of options) {const opt=new Option(text,String(value));if(key==='edge'&&read().some(o=>o.id!==p.id&&o.edge===value))opt.disabled=true;select.append(opt);}
    select.value=String(p[key]);select.addEventListener('change',()=>update(key,key==='autoHide'||key==='labels'?select.value==='true':select.value));label.append(select);return label;
  };
  const range=(title,key,min,max,p)=>{const label=node('label',title);const row=node('span',null,'designer-range');const control=node('input');control.type='range';control.min=min;control.max=max;control.value=p[key];control.dataset.barField=key;control.setAttribute('aria-label',title);const value=node('output',String(p[key])+(key==='length'?'%':' px'));control.addEventListener('change',()=>{adjusting=false;last='';draw();});control.addEventListener('input',()=>{adjusting=true;value.textContent=control.value+(key==='length'?'%':' px');update(key,Number(control.value));});row.append(control,value);label.append(row);return label;};
  function draw() {
    const config=configuration(),panels=read();
    root.hidden=!['kde','xfce','gnome'].includes(config.desktop);
    if(!panels.some(p=>p.id===selected))selected=panels[0]?.id||'';
    const signature=JSON.stringify([panels,selected,config.distro,config.desktop,Boolean(config.customization)]);
    if(signature===last||adjusting)return;last=signature;
    add.disabled=panels.length>=4||!config.customization;
    tabs.replaceChildren(...panels.map(p=>{const b=action(p.name,()=>{selected=p.id;last='';draw();});b.dataset.barTab=p.id;b.setAttribute('aria-pressed',String(p.id===selected));return b;}));
    editor.disabled=!config.customization;const p=panels.find(p=>p.id===selected);empty.hidden=Boolean(p);editor.hidden=!p;editor.replaceChildren();
    root.classList.toggle('is-disabled',!config.customization);
    for(const b of styles.children)b.disabled=!config.customization;
    if(!p)return;
    const head=node('div',null,'bar-editor-heading'),nameLabel=node('label','Όνομα μπάρας');const name=node('input');name.value=p.name;name.maxLength=60;name.dataset.barField='name';name.addEventListener('change',()=>update('name',name.value.trim()||'Η μπάρα μου'));nameLabel.append(name);
    head.append(nameLabel,action('Αντιγραφή',()=>{const all=read(),copy={...p,id:nextId(all),name:p.name+' · 2',parts:[...p.parts],apps:[...p.apps]};copy.edge=['bottom','top','left','right'].find(e=>!all.some(o=>o.edge===e));if(!copy.edge)throw Error('Δεν υπάρχει ελεύθερη πλευρά.');selected=copy.id;commit([...all,copy]);}),action('Διαγραφή μπάρας',()=>commit(read().filter(o=>o.id!==p.id))));
    const fields=node('div',null,'designer-fields');fields.append(
      field('Πλευρά οθόνης','edge',[['bottom','Κάτω'],['top','Πάνω'],['left','Αριστερά'],['right','Δεξιά']],p),
      field('Μορφή','layout',[['edge','Μέχρι την άκρη'],['floating','Floating'],['dock','Dock']],p),
      field('Στοίχιση','alignment',[['left','Αρχή'],['center','Κέντρο'],['right','Τέλος']],p),
      field('Διαφάνεια','opacity',[['opaque','Συμπαγής'],['translucent','Διάφανη'],['adaptive','Προσαρμοστική']],p),
      range('Μήκος','length',20,100,p),range('Ύψος / πλάτος','size',24,72,p),
      field('Αυτόματη απόκρυψη','autoHide',[[false,'Πάντα ορατή'],[true,'Απόκρυψη όταν δεν χρησιμοποιείται']],p),
      field('Ετικέτες εφαρμογών','labels',[[false,'Μόνο εικονίδια'],[true,'Εικονίδια και τίτλοι']],p));
    if(config.desktop!=='xfce')fields.append(field('Μενού εφαρμογών','menuStyle',[['kickoff','Σύγχρονο'],['kicker','Κατηγορίες'],['kickerdash','Πλήρης οθόνη']],p));
    const iconPicker=node('div',null,'launcher-icon-picker');iconPicker.append(node('h4','Το σύμβολο του μενού σου'));
    const choices=node('div',null,'launcher-icon-choices');
    for(const option of launcherIcons.filter(i=>i.id!=='custom')){const b=action('',()=>update('launcherIcon',option.id));b.dataset.launcherIcon=option.id;b.setAttribute('aria-label',option.name);b.setAttribute('aria-pressed',String((p.launcherIcon||'grid')===option.id));const art=node('span');art.innerHTML=launcherSvg({launcherIcon:option.id},configuration().customization?.accent);b.append(art,node('small',option.name));choices.append(b);}
    const upload=node('input');upload.type='file';upload.accept='image/png,image/jpeg,image/webp';upload.id='menu-icon-upload';upload.setAttribute('aria-label','Δική σου εικόνα μενού');
    upload.addEventListener('change',async()=>{try{const file=upload.files[0];if(!file)return;if(file.size>5*1024**2)throw Error('Διάλεξε εικόνα έως 5 MB.');const bitmap=await createImageBitmap(file);const size=128,canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;const ctx=canvas.getContext('2d'),ratio=Math.min(size/bitmap.width,size/bitmap.height),w=bitmap.width*ratio,h=bitmap.height*ratio;ctx.drawImage(bitmap,(size-w)/2,(size-h)/2,w,h);bitmap.close();const image=canvas.toDataURL('image/png').split(',')[1];commit(read().map(o=>o.id===p.id?{...o,launcherIcon:'custom',launcherImage:image}:o));}catch(e){notice(e.message,true);}});
    const uploadLabel=node('label','Ή ανέβασε τη δική σου εικόνα');uploadLabel.append(upload);
    if(p.launcherIcon==='custom'){const current=node('img');current.src='data:image/png;base64,'+p.launcherImage;current.alt='Το εικονίδιό σου';current.width=40;current.height=40;iconPicker.append(current);}
    iconPicker.append(choices,uploadLabel);
    const parts=node('div',null,'bar-parts');parts.setAttribute('aria-label','Σειρά στοιχείων της μπάρας');
    function reorder(from,to){if(to<0||to>=p.parts.length)return;const next=[...p.parts];const [item]=next.splice(from,1);next.splice(to,0,item);update('parts',next);}
    p.parts.forEach((part,i)=>{
      const chip=node('div',null,'bar-part');chip.draggable=true;chip.dataset.barPart=part;
      chip.addEventListener('dragstart',e=>{dragPart={panel:p.id,index:i};e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',part);});
      chip.addEventListener('dragover',e=>{if(dragPart?.panel===p.id)e.preventDefault();});chip.addEventListener('drop',e=>{e.preventDefault();if(dragPart?.panel===p.id)reorder(dragPart.index,i);dragPart=null;});
      chip.append(node('span','⠿','bar-grip'),node('strong',panelParts[part]),action('←',()=>reorder(i,i-1)),action('→',()=>reorder(i,i+1)),action('×',()=>{const all=read();commit(all.map(o=>o.id===p.id?{...o,parts:o.parts.filter((_,index)=>index!==i),apps:part==='tasks'?[]:o.apps}:o));}));parts.append(chip);
    });
    const addParts=node('div',null,'bar-add-parts');for(const [id,title] of Object.entries(panelParts)){const b=action('+ '+title,()=>update('parts',[...p.parts,id]));b.dataset.addPart=id;b.disabled=p.parts.length>=12||(id!=='spacer'&&p.parts.includes(id));addParts.append(b);}
    const appSection=node('details',null,'pinned-app-browser');appSection.open=p.apps.length>0;appSection.append(node('summary',`Εφαρμογές στη μπάρα · ${p.apps.length}/12`));
    const pinned=node('div',null,'pinned-app-order');p.apps.forEach((id,i)=>{const app=panelApps.find(a=>a.id===id),row=node('div',null,'pinned-app-chip');row.append(node('strong',app.name),action('←',()=>{if(i){const next=[...p.apps];[next[i-1],next[i]]=[next[i],next[i-1]];update('apps',next);}}),action('→',()=>{if(i<p.apps.length-1){const next=[...p.apps];[next[i+1],next[i]]=[next[i],next[i+1]];update('apps',next);}}),action('×',()=>update('apps',p.apps.filter(x=>x!==id))));pinned.append(row);});
    const appGrid=node('div',null,'pinned-app-grid');for(const app of panelApps){const b=action(app.name,()=>{const next=read().map(o=>o.id===p.id?{...o,parts:o.parts.includes('tasks')?o.parts:[...o.parts,'tasks'],apps:[...o.apps,app.id]}:o);commit(next);});b.dataset.pinApp=app.id;b.disabled=p.apps.includes(app.id)||p.apps.length>=12||!availablePanelApp(app.id,config.distro);if(!availablePanelApp(app.id,config.distro))b.title='Δεν διατίθεται στα αποθετήρια αυτής της διανομής.';appGrid.append(b);}
    appSection.append(node('p','Οι επιλεγμένες εφαρμογές προστίθενται και στα πακέτα του ISO. Η σειρά εδώ είναι η σειρά τους στη μπάρα.','studio-help'),pinned,appGrid);
    editor.append(head,fields,iconPicker,node('h4','Σύνθεση · σύρε για να αλλάξεις σειρά'),parts,addParts,appSection);
  }
  return {sync:draw};
}
