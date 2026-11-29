export const gnomePanelExtension = `import St from 'gi://St';
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Shell from 'gi://Shell';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

export default class StudioPanels extends Extension {
 enable() {
  const [ok,data]=this.dir.get_child('panels.json').load_contents(null);
  if(!ok)return;
  this.config=JSON.parse(new TextDecoder().decode(data));this.actors=[];this.signals=[];this.timers=[];this.menu=null;
  this.panelWasVisible=Main.panel.visible;Main.panel.hide();
  this._render();
  const connect=(object,signal,fn)=>{this.signals.push([object,object.connect(signal,fn)]);};
  connect(Main.layoutManager,'monitors-changed',()=>this._render());
  connect(Main.overview,'showing',()=>{this._closeMenu();for(const actor of this.actors)actor.hide();});
  connect(Main.overview,'hidden',()=>{for(const actor of this.actors)actor.show();Main.panel.hide();});
  connect(Main.layoutManager,'startup-complete',()=>Main.overview.hide());Main.overview.hide();
  connect(Shell.AppSystem.get_default(),'app-state-changed',()=>this._refreshTasks());
  connect(global.display,'window-created',()=>this._refreshTasks());
  connect(global.display,'notify::focus-window',()=>this._refreshTasks());
  this.timers.push(GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT,15,()=>{for(const clock of this.clocks)clock.text=GLib.DateTime.new_now_local().format('%H:%M');return GLib.SOURCE_CONTINUE;}));
 }
 _clear() {this._closeMenu();for(const actor of this.actors)actor.destroy();this.actors=[];this.clocks=[];this.tasks=[];}
 _button(icon,text,fn,size) {
  const button=new St.Button({style_class:'studio-panel-button',reactive:true,can_focus:true,track_hover:true});
  const box=new St.BoxLayout({style:'spacing: 6px;'});
  if(icon)box.add_child(new St.Icon({icon_name:icon,icon_size:size||24}));
  if(text)box.add_child(new St.Label({text,y_align:Clutter.ActorAlign.CENTER}));
  button.set_child(box);button.connect('clicked',fn);return button;
 }
 _render() {
  this._clear();const monitor=Main.layoutManager.primaryMonitor;if(!monitor)return;
  const c=this.config;
  for(const p of c.panels) {
   const vertical=p.edge==='left'||p.edge==='right';const gap=p.layout==='edge'?0:8;
   const width=vertical?p.size:Math.round(monitor.width*p.length/100),height=vertical?Math.round(monitor.height*p.length/100):p.size;
   const offset=(length,total)=>p.alignment==='left'?gap:p.alignment==='right'?total-length-gap:(total-length)/2;
   const x=monitor.x+(p.edge==='left'?gap:p.edge==='right'?monitor.width-width-gap:offset(width,monitor.width));
   const y=monitor.y+(p.edge==='top'?gap:p.edge==='bottom'?monitor.height-height-gap:offset(height,monitor.height));
   const alpha=p.opacity==='translucent'?0.62:p.opacity==='adaptive'?0.88:1;
   const color=c.surface.match(/\\w\\w/g).map(x=>parseInt(x,16));
   const bar=new St.BoxLayout({vertical,reactive:true,track_hover:true,style_class:'studio-panel',style:'background-color: rgba('+color.join(',')+','+alpha+');color:'+c.text+';border-radius:'+(p.layout==='edge'?0:12)+'px;padding:4px;spacing:5px;'});
   bar.set_position(x,y);bar.set_size(width,height);
   if(c.blur&&alpha<1){try{const effect=new Shell.BlurEffect({brightness:1,mode:Shell.BlurMode.BACKGROUND});try{effect.set_property('radius',18);}catch{effect.set_property('sigma',18);}bar.add_effect(effect);}catch(e){console.warn('Linux Studio blur unavailable: '+e.message);}}
   for(const part of p.parts) {
    if(part==='launcher')bar.add_child(this._button('linux-studio-menu-'+p.id,'',()=>this._openMenu(p,bar),p.size-16));
    if(part==='tasks'){const tasks=new St.BoxLayout({vertical,style:'spacing:4px;'});bar.add_child(tasks);this.tasks.push({actor:tasks,panel:p});}
    if(part==='spacer')bar.add_child(new St.Widget({x_expand:!vertical,y_expand:vertical}));
    if(part==='clock'){const label=new St.Label({text:GLib.DateTime.new_now_local().format('%H:%M'),y_align:Clutter.ActorAlign.CENTER});bar.add_child(label);this.clocks.push(label);}
    if(part==='tray')bar.add_child(this._button('preferences-system-symbolic','',()=>Main.panel.statusArea.quickSettings.menu.toggle(),p.size-18));
    if(part==='desktop')bar.add_child(this._button('user-desktop-symbolic','',()=>{for(const actor of global.get_window_actors()){const w=actor.meta_window;if(w&&!w.skip_taskbar)w.minimize();}},p.size-18));
   }
   Main.layoutManager.addChrome(bar,{affectsStruts:!p.autoHide,trackFullscreen:true});this.actors.push(bar);
   if(p.autoHide){const trigger=new St.Widget({reactive:true,track_hover:true});trigger.set_position(x,y);trigger.set_size(width,height);Main.layoutManager.addChrome(trigger,{affectsStruts:false});this.actors.push(trigger);trigger.connect('enter-event',()=>{bar.opacity=255;return Clutter.EVENT_PROPAGATE;});bar.connect('leave-event',()=>{bar.opacity=0;return Clutter.EVENT_PROPAGATE;});bar.opacity=0;}
  }
  this._refreshTasks();
 }
 _refreshTasks() {
  if(!this.tasks)return;
  const system=Shell.AppSystem.get_default(),running=system.get_running();
  for(const {actor,panel:p} of this.tasks){actor.destroy_all_children();const pinned=p.apps.map(id=>system.lookup_app(this.config.appIds?.[id]||'linux-studio-'+id+'.desktop')).filter(Boolean),seen=new Set();
   for(const app of [...pinned,...running]){if(seen.has(app.get_id()))continue;seen.add(app.get_id());const b=new St.Button({style_class:'studio-panel-button',reactive:true,can_focus:true});const box=new St.BoxLayout({style:'spacing:5px;'});box.add_child(app.create_icon_texture(Math.max(16,p.size-16)));if(p.labels)box.add_child(new St.Label({text:app.get_name(),y_align:Clutter.ActorAlign.CENTER}));b.set_child(box);b.connect('clicked',()=>app.activate());actor.add_child(b);}
  }
 }
 _closeMenu(){if(this.menu){this.menu.destroy();this.menu=null;}}
 _openMenu(p,bar) {
  Main.overview.hide();
  if(this.menu){this._closeMenu();return;}
  const monitor=Main.layoutManager.primaryMonitor,menu=new St.BoxLayout({vertical:true,reactive:true,style_class:'studio-menu'});
  menu.set_size(p.menuStyle==='kicker'?320:420,Math.min(480,monitor.height-40));
  const search=new St.Entry({x_expand:true,hint_text:'Αναζήτηση εφαρμογών…',can_focus:true});menu.add_child(search);
  const fullscreen=p.menuStyle==='kickerdash',classic=p.menuStyle==='kicker',columns=fullscreen?6:3;
  const scroll=new St.ScrollView({x_expand:true,y_expand:true,style:'max-height:'+(fullscreen?monitor.height-130:420)+'px;min-width:280px;'}),list=new St.BoxLayout({vertical:true,style:'spacing:8px;'});scroll.set_child(list);menu.add_child(scroll);
  const apps=Shell.AppSystem.get_default().get_installed().filter(app=>app.should_show()).sort((a,b)=>a.get_name().localeCompare(b.get_name()));
  const draw=()=>{list.destroy_all_children();let index=0,row=null;const query=search.get_text().toLocaleLowerCase();for(const info of apps){if(!info.get_name().toLocaleLowerCase().includes(query))continue;const app=Shell.AppSystem.get_default().lookup_app(info.get_id());if(!app)continue;const b=this._button(null,info.get_name(),()=>{app.activate();this._closeMenu();});if(classic)list.add_child(b);else{const content=new St.BoxLayout({vertical:true,style:'padding:8px;spacing:6px;min-width:80px;'});content.set_width(fullscreen?160:108);content.add_child(app.create_icon_texture(32));content.add_child(new St.Label({text:info.get_name()}));b.set_child(content);if(index%columns===0){row=new St.BoxLayout({style:'spacing:8px;'});list.add_child(row);}row.add_child(b);index++;}}};
  search.clutter_text.connect('text-changed',draw);draw();
  const [x,y]=bar.get_transformed_position();menu.set_position(Math.min(x,monitor.x+monitor.width-320),p.edge==='bottom'?Math.max(monitor.y+10,y-480):Math.min(y+bar.height+8,monitor.y+monitor.height-480));
  if(fullscreen){menu.set_position(monitor.x+20,monitor.y+20);menu.set_size(monitor.width-40,monitor.height-40);}
  Main.uiGroup.add_child(menu);this.menu=menu;global.stage.set_key_focus(search.clutter_text);
  menu.connect('key-press-event',(_actor,event)=>{if(event.get_key_symbol()===Clutter.KEY_Escape){this._closeMenu();return Clutter.EVENT_STOP;}return Clutter.EVENT_PROPAGATE;});
 }
 disable(){this._clear();for(const [object,id] of this.signals||[])object.disconnect(id);for(const id of this.timers||[])GLib.source_remove(id);this.signals=[];this.timers=[];if(this.panelWasVisible)Main.panel.show();}
}
`;

export function gnomePanelFiles(files,c,appIds={}) {
  const uuid='panels@linuxstudio.pvgaming.uk',base='/usr/share/gnome-shell/extensions/'+uuid+'/';
  files[base+'extension.js']=gnomePanelExtension;
  files[base+'metadata.json']=JSON.stringify({uuid,name:'Linux Studio Panels',description:'Your custom Linux Studio desktop panels',version:1,'shell-version':['46','47','48','49','50']})+'\n';
  files[base+'panels.json']=JSON.stringify({panels:c.panels,appIds,surface:c.surface||'#20262d',text:c.text||'#edf0f3',blur:c.blur??true})+'\n';
  files[base+'stylesheet.css']='.studio-panel-button{padding:4px;border-radius:7px}.studio-panel-button:hover{background-color:rgba(255,255,255,.16)}.studio-menu{padding:16px;border-radius:12px;background-color:rgba(25,30,38,.97);color:white;spacing:8px;border:1px solid rgba(255,255,255,.2)}\n';
  const schema='/usr/share/glib-2.0/schemas/90_linux-studio.gschema.override',script='/usr/local/share/linux-studio/initial-gnome.sh';
  files[schema]=files[schema].replace("enabled-extensions=['dash-to-panel@jderose9.github.com']",`enabled-extensions=['${uuid}']`);
  files[script]=files[script].replace('gnome-extensions enable dash-to-panel@jderose9.github.com',`gnome-extensions disable dash-to-panel@jderose9.github.com 2>/dev/null || true\ngnome-extensions enable ${uuid}`);
  files[schema]=files[schema].replace("button-layout='appmenu:minimize,maximize,close'",`button-layout='${c.windowButtons==='left'?'close,minimize,maximize:':':minimize,maximize,close'}'`);
}
