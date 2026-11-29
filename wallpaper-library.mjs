export const photoWallpapers = [
  {id:'gaming-city',name:'Neon City',category:'Gaming',url:'/assets/wallpapers/gaming-city.png',animated:false},
  {id:'office-architecture',name:'Quiet Architecture',category:'Office',url:'/assets/wallpapers/office-architecture.png',animated:false},
  {id:'nature-alpine',name:'Alpine Dawn',category:'Nature',url:'/assets/wallpapers/nature-alpine.png',animated:false},
  {id:'space-orbit',name:'Orbital Blue',category:'Space',url:'/assets/wallpapers/space-orbit.png',animated:false},
];
// A colour variant is not a separate wallpaper. Each entry has its own composition.
const entries = [
  ['horizon','Horizon','Office','#e6e0d6','#aab9b0','#586f68'],
  ['paper','Folded Paper','Office','#ddd9d0','#f5f1e8','#a7a298'],
  ['ink','Ink & Stone','Office','#e7e5df','#20272c','#8a969a'],
  ['grid','Graphite Grid','Office','#181c21','#343c46','#7e9699'],
  ['dune','Dune','Nature','#e9d2af','#b8825d','#6c5547'],
  ['summit','Summit','Nature','#c7d6db','#687b84','#273e46'],
  ['canopy','Canopy','Nature','#0c2421','#315e4e','#9bac79'],
  ['coast','Coastline','Ocean','#d5e0df','#3d8f99','#e7cfac'],
  ['swell','Deep Swell','Ocean','#0a2539','#1d667c','#80c1c6'],
  ['depth','Depth Lines','Ocean','#132c36','#31606a','#80a3a2'],
  ['eclipse','Eclipse','Space','#090c16','#d4a36d','#1d283e'],
  ['rings','Saturn Rings','Space','#14131f','#937d98','#d4b79e'],
  ['atlas','Star Atlas','Space','#101a2b','#5b7899','#dee7eb'],
  ['prism','Prism','Abstract','#ece8e0','#577f8d','#c87552'],
  ['ribbon','Vermilion Ribbon','Abstract','#1f2025','#df6e50','#b39b8e'],
  ['mosaic','Modern Mosaic','Abstract','#dfddd5','#263c44','#bf7859'],
  ['arcade','Arcade','Gaming','#111526','#ce6c6c','#7479b8'],
  ['circuit','Circuit Board','Gaming','#101c23','#438d88','#a6beb0'],
  ['aurora','Northern Lights','Nature','#091c27','#4dbea5','#7787c6','aurora'],
  ['orbit','Slow Orbit','Space','#101322','#d3a57b','#647ca8','orbit'],
  ['tide','Tidal Motion','Ocean','#102b39','#3e8d9a','#a2d7cf','tide'],
  ['particles','Floating Light','Abstract','#191a2e','#9c90b7','#d2ac89','particles'],
  ['spectrum','Spectrum','Gaming','#14141f','#bf6c7f','#677fc0','spectrum'],
  ['rain','Rain on Glass','Office','#17282d','#46707b','#92b0b2','rain'],
];
export const wallpapers = entries.map(([id,name,category,...rest])=>({id,name,category,colors:rest.slice(0,3),scene:rest[3],animated:Boolean(rest[3])}));
const legacy = {gaming:['arcade','circuit','prism'],office:['horizon','paper','ink','grid'],nature:['dune','summit','canopy'],space:['eclipse','rings','atlas'],abstract:['prism','ribbon','mosaic'],ocean:['coast','swell','depth']};
const legacyMotion = {gaming:'spectrum',office:'rain',nature:'aurora',space:'orbit',abstract:'particles',ocean:'tide'};
export function findWallpaper(id) {
  const old=/^(gaming|office|nature|space|abstract|ocean)-(\d{1,2})$/.exec(id||'');
  if(old){const n=Number(old[2]);if(n<1||n>12)return;id=n>=9?legacyMotion[old[1]]:legacy[old[1]][(n-1)%legacy[old[1]].length];}
  return wallpapers.find(w=>w.id===id);
}
const paths=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('');
export function wallpaperSvg(id,animate=true){
  const w=findWallpaper(id);if(!w)throw Error('Άγνωστη ταπετσαρία.');
  const [bg,a,b]=w.colors;let art='';
  switch(w.id){
    case 'horizon':art=`<path d="M0 550Q700 470 1920 580V1080H0Z" fill="${a}"/><path d="M0 780Q1300 640 1920 820V1080H0Z" fill="${b}"/>`;break;
    case 'paper':art=`<path d="M0 0H1490L720 1080H0Z" fill="${a}"/><path d="M1490 0L1210 1080H720Z" fill="${b}" opacity=".5"/><path d="M1490 0L720 1080" stroke="white" opacity=".5"/>`;break;
    case 'ink':art=`<circle cx="1280" cy="540" r="330" fill="${a}"/><circle cx="1280" cy="540" r="420" fill="none" stroke="${b}" stroke-width="2"/><path d="M0 880H1920" stroke="${b}"/>`;break;
    case 'grid':art=`<path d="${paths(20,i=>`M${i*108} 0V1080 `)+paths(12,i=>`M0 ${i*108}H1920 `)}" fill="none" stroke="${a}"/><rect x="1080" y="324" width="324" height="324" rx="4" fill="none" stroke="${b}" stroke-width="3"/>`;break;
    case 'dune':art=`<circle cx="1350" cy="280" r="100" fill="#f9e5c3"/><path d="M0 760Q560 250 1160 770T2300 750V1080H0Z" fill="${a}"/><path d="M0 920Q1200 400 1920 800V1080H0Z" fill="${b}"/>`;break;
    case 'summit':art=`<path d="M0 1080L670 220L1270 1080Z" fill="${a}"/><path d="M390 580L670 220L930 590L690 470L600 530Z" fill="#edf1ed"/><path d="M570 1080L1260 380L1920 1080Z" fill="${b}"/><path d="M1050 600L1260 380L1460 590L1270 520Z" fill="#e2e9e5"/>`;break;
    case 'canopy':art=paths(9,i=>`<path d="M${i*240-150} 1150Q${i*210+80} 400 ${i*250+400} -80" fill="none" stroke="${i%2?a:b}" stroke-width="${45+i*6}" opacity="${.15+i*.06}"/>`);break;
    case 'coast':art=`<path d="M0 0H1920V1080H0Z" fill="${a}"/><path d="M1500 0Q1040 260 1380 550T950 1080H1920V0Z" fill="${b}"/><path d="M1450 0Q990 260 1330 550T900 1080" stroke="${bg}" stroke-width="22" fill="none" opacity=".85"/>`;break;
    case 'swell':art=paths(7,i=>`<path d="M-100 ${330+i*115}Q400 ${i*120} 950 ${430+i*90}T2100 ${300+i*105}" fill="none" stroke="${i%2?a:b}" stroke-width="${25+i*5}" opacity="${.12+i*.07}"/>`);break;
    case 'depth':art=paths(14,i=>`<path d="M-480 -80C-440 -300 -110 -340 70 -180S510 -100 450 160 90 300 -90 170 -490 170 -480 -80Z" transform="translate(1190 550) scale(${.3+i*.12})" fill="none" stroke="${i%3?a:b}" stroke-width="2" opacity=".65"/>`);break;
    case 'eclipse':art=`<circle cx="1260" cy="510" r="285" fill="${a}"/><circle cx="1230" cy="490" r="280" fill="${bg}"/><circle cx="1260" cy="510" r="290" stroke="${a}" opacity=".2" fill="none"/>`;break;
    case 'rings':art=`<ellipse cx="1180" cy="540" rx="610" ry="150" fill="none" stroke="${b}" stroke-width="42" transform="rotate(-25 1180 540)"/><circle cx="1180" cy="540" r="230" fill="${a}"/><path d="M1010 690Q1210 760 1460 600" stroke="${b}" stroke-width="38" fill="none" transform="rotate(-25 1180 540)"/>`;break;
    case 'atlas':art=paths(65,i=>`<circle cx="${(i*317+90)%1920}" cy="${(i*i*41+60)%1080}" r="${i%6===0?3:1.2}" fill="${b}" opacity="${.3+(i%5)*.12}"/>`)+`<path d="M760 230L1120 400L1020 700L1410 800L1530 490L1120 400" fill="none" stroke="${a}" stroke-width="2"/>`;break;
    case 'prism':art=`<path d="M1020 160L1500 900H560Z" fill="${a}"/><path d="M1020 160L1320 900H1500Z" fill="${b}"/><path d="M1020 160L560 900H900Z" fill="#c9cfc9"/>`;break;
    case 'ribbon':art=`<path d="M-200 800C300 -300 750 1500 1200 300S2050 200 2100 800" stroke="${a}" stroke-width="170" fill="none"/><path d="M-200 860C300 -240 750 1560 1200 360S2050 260 2100 860" stroke="${b}" stroke-width="10" fill="none"/>`;break;
    case 'mosaic':art=`<rect x="760" y="180" width="350" height="350" fill="${a}"/><path d="M1120 180A350 350 0 0 1 1470 530H1120Z" fill="${b}"/><circle cx="930" cy="720" r="170" fill="${b}"/><path d="M1120 550H1470L1120 900Z" fill="${a}"/>`;break;
    case 'arcade':art=`<path d="M0 1080L960 170L1920 1080" stroke="${a}" stroke-width="5" fill="none"/>${paths(9,i=>`<path d="M${960-i*105} ${190+i*93}H${960+i*105}" stroke="${b}" opacity=".5"/>`)}<circle cx="960" cy="370" r="120" fill="${a}" opacity=".65"/>`;break;
    case 'circuit':art=`<path d="M0 340H700L860 500H1300V800H1920M0 720H580L840 460V150H1500V0M1200 1080V850L1560 490H1920" fill="none" stroke="${a}" stroke-width="7"/>${[[700,340],[1300,800],[840,150],[1560,490]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="21" fill="${bg}" stroke="${b}" stroke-width="5"/>`).join('')}`;break;
    default:art=motionPoster(w,animate);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080"><rect width="1920" height="1080" fill="${bg}"/>${art}</svg>`;
}
function motionPoster(w,animate){
  const [bg,a,b]=w.colors;
  if(w.scene==='aurora')return `<defs><linearGradient id="curtain" x2="0" y2="1"><stop stop-color="${bg}"/><stop offset=".4" stop-color="${a}"/><stop offset=".75" stop-color="${b}"/><stop offset="1" stop-color="${bg}"/></linearGradient></defs>${paths(4,i=>`<path d="M${700+i*200} 1200C${1200+i*80} 780 ${500+i*120} 200 ${1400+i*80} -160" stroke="url(#curtain)" stroke-width="100" fill="none" opacity=".45">${animate?'<animateTransform attributeName="transform" type="translate" values="0 0;100 -40;0 0" dur="18s" repeatCount="indefinite"/>':''}</path>`)}`;
  if(w.scene==='tide')return paths(6,i=>`<ellipse cx="1250" cy="560" rx="${90+i*100}" ry="${30+i*34}" fill="none" stroke="${i%2?a:b}" stroke-width="5" opacity="${.7-i*.08}">${animate?`<animate attributeName="rx" values="0;700" dur="12s" begin="-${i*2}s" repeatCount="indefinite"/><animate attributeName="ry" values="0;235" dur="12s" begin="-${i*2}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".8;0" dur="12s" begin="-${i*2}s" repeatCount="indefinite"/>`:''}</ellipse>`);
  if(w.scene==='orbit')return `<circle cx="1200" cy="540" r="155" fill="${a}"/><g><ellipse cx="1200" cy="540" rx="390" ry="240" fill="none" stroke="${b}"/><circle cx="1590" cy="540" r="34" fill="${b}"/>${animate?'<animateTransform attributeName="transform" type="rotate" values="0 1200 540;360 1200 540" dur="40s" repeatCount="indefinite"/>':''}</g>`;
  if(w.scene==='particles')return paths(16,i=>`<circle cx="${(i*317)%1920}" cy="${(i*193)%1080}" r="${30+i*4}" fill="${i%2?a:b}" opacity=".22">${animate?`<animate attributeName="opacity" values=".1;.4;.1" dur="${4+i%5}s" repeatCount="indefinite"/>`:''}</circle>`);
  if(w.scene==='rain')return paths(38,i=>`<path d="M${i*61} ${(i*137)%1080}l-40 140" stroke="${i%2?a:b}" opacity=".45" stroke-width="3">${animate?'<animateTransform attributeName="transform" type="translate" values="0 -300;-120 200" dur="3s" repeatCount="indefinite"/>':''}</path>`);
  if(w.scene==='spectrum')return `<g>${paths(6,i=>`<rect x="${640+i*120}" y="260" width="65" height="560" rx="32" fill="${i%2?a:b}" opacity=".65"/>`)}${animate?'<animateTransform attributeName="transform" type="skewX" values="-12;12;-12" dur="12s" repeatCount="indefinite"/>':''}</g>`;
  return paths(5,i=>`<path d="M-50 ${300+i*120}Q600 ${50+i*60} 1050 ${450+i*70}T2000 ${300+i*120}" fill="none" stroke="${i%2?a:b}" stroke-width="${w.scene==='aurora'?90:25}" opacity=".3">${animate?`<animateTransform attributeName="transform" type="translate" values="0 0;50 ${i%2?35:-35};0 0" dur="${10+i*2}s" repeatCount="indefinite"/>`:''}</path>`);
}
export function wallpaperFiles(c,desktop){
  if(!c.wallpaperPreset)return {};
  const w=findWallpaper(c.wallpaperPreset);if(!w)throw Error('Άγνωστη ταπετσαρία.');
  const files={'/usr/share/backgrounds/linux-studio-gallery.svg':wallpaperSvg(w.id,false)};
  if(!w.animated)return files;
  if(desktop!=='kde')throw Error('Οι κινούμενες ταπετσαρίες χρειάζονται KDE Plasma 6.');
  const root='/usr/share/plasma/wallpapers/org.linuxstudio.motion';
  files[root+'/metadata.json']=JSON.stringify({KPackageStructure:'Plasma/Wallpaper',KPlugin:{Id:'org.linuxstudio.motion',Name:w.name,Version:'1.1',License:'MIT',Authors:[{Name:'Linux Studio'}]},'X-Plasma-API':'declarativeappletscript','X-Plasma-API-Minimum-Version':'6.0','X-Plasma-MainScript':'ui/main.qml'});
  const [bg,a,b]=w.colors;
  files[root+'/contents/ui/main.qml']=`import QtQuick
import org.kde.plasma.plasmoid
WallpaperItem {
  id: root
  property real phase: 0
  Timer { interval: 50; repeat: true; running: root.visible; onTriggered: root.phase = (root.phase + Math.PI/240) % (Math.PI*2) }
  onPhaseChanged: art.requestPaint()
  Canvas {
    id: art; width: Math.min(root.width,1280); height: width*root.height/Math.max(1,root.width); scale: root.width/Math.max(1,width); transformOrigin: Item.TopLeft; renderStrategy: Canvas.Threaded
    onPaint: {
      var ctx=getContext('2d'), w=width, h=height, t=root.phase;
      ctx.fillStyle='${bg}';ctx.fillRect(0,0,w,h);
      var a='${a}',b='${b}',kind='${w.scene}';
      if(kind==='orbit') {
        ctx.fillStyle=a;ctx.beginPath();ctx.arc(w*.625,h*.5,h*.14,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle=b;ctx.beginPath();ctx.ellipse(w*.425,h*.28,w*.4,h*.44);ctx.stroke();
        ctx.fillStyle=b;ctx.beginPath();ctx.arc(w*.625+Math.cos(t)*w*.2,h*.5+Math.sin(t)*h*.22,h*.03,0,Math.PI*2);ctx.fill();
      } else if(kind==='aurora') {
        var glow=ctx.createLinearGradient(0,0,0,h);glow.addColorStop(0,'${bg}');glow.addColorStop(.4,a);glow.addColorStop(.75,b);glow.addColorStop(1,'${bg}');ctx.strokeStyle=glow;ctx.lineWidth=w*.055;ctx.globalAlpha=.45;
        for(var i=0;i<4;i++){ctx.beginPath();for(var y=0;y<=h+20;y+=15){var x=w*(.36+i*.1)+Math.sin(y/h*4+t+i*.5)*w*.13;if(y===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();}ctx.globalAlpha=1;
      } else if(kind==='tide') {
        for(var i=0;i<6;i++){var size=((i/6+t/(Math.PI*2))%1);var radius=size*w*.4;ctx.strokeStyle=i%2?a:b;ctx.lineWidth=3;ctx.globalAlpha=(1-size)*.7;ctx.beginPath();ctx.ellipse(w*.65-radius,h*.52-radius*.34,radius*2,radius*.68);ctx.stroke();}ctx.globalAlpha=1;
      } else if(kind==='particles') {
        for(var i=0;i<16;i++){ctx.globalAlpha=.22+.12*Math.sin(t+i);ctx.fillStyle=i%2?a:b;ctx.beginPath();ctx.arc((i*317%1920)/1920*w,(i*193%1080)/1080*h,h*(.03+i*.003),0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
      } else if(kind==='rain') {
        ctx.strokeStyle=b;ctx.lineWidth=2;ctx.globalAlpha=.5;
        for(var i=0;i<38;i++){var y=((i*137+t*250)%1300-160)/1080*h;ctx.beginPath();ctx.moveTo(i*w/32,y);ctx.lineTo(i*w/32-w*.025,y+h*.13);ctx.stroke();}ctx.globalAlpha=1;
      } else if(kind==='spectrum') {
        for(var i=0;i<6;i++){ctx.fillStyle=i%2?a:b;ctx.globalAlpha=.7;var size=h*(.3+.2*Math.sin(t+i*.8));ctx.fillRect(w*(.34+i*.065),h*.5-size*.5,w*.035,size);}ctx.globalAlpha=1;
      } else {
        for(var i=0;i<5;i++){ctx.beginPath();ctx.lineWidth=h*(kind==='aurora' ? 0.08 : 0.025);ctx.strokeStyle=i%2?a:b;ctx.globalAlpha=.3;for(var x=0;x<=w+30;x+=24){var y=h*(.25+i*.11)+Math.sin(x/w*5+t+i*.5)*h*.12;if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();}ctx.globalAlpha=1;
      }
    }
  }
}
`;
  return files;
}
