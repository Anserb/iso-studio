const frame=document.querySelector('#desktop-preview');
const indicator=document.querySelector('#preview-status');

// Demo state exists only in this sandbox. Never send install/build requests to the host.
function previewApi(version){
  const note='Αυτή η λειτουργία χρειάζεται την εγκατεστημένη εφαρμογή.';
  let theme='dark',enabled=false,themeLibrary=[],themeRevision=0;
  const storage=new Map(),profiles=new Map();
  Object.defineProperty(window,'localStorage',{value:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,String(value)),removeItem:key=>storage.delete(key)}});
  const nativeFetch=window.fetch.bind(window);
  window.fetch=async(path,options={})=>{
    if(typeof path!=='string'||!path.startsWith('/api/'))return nativeFetch(path,options);
    const method=options.method||'GET';const body=options.body?JSON.parse(options.body):{};
    if(path==='/api/appearance'){if(method==='POST')theme=body.theme==='light'?'light':'dark';return Response.json({theme});}
    if(path==='/api/themes') {
      if(method==='POST'){
        if(body.revision!==themeRevision)return Response.json({error:'Η βιβλιοθήκη άλλαξε.'},{status:409});
        themeLibrary=body.themes;themeRevision++;
      }
      return Response.json({themes:themeLibrary,revision:themeRevision});
    }
    if(path==='/api/status')return Response.json({statuses:Object.fromEntries(['debian','ubuntu','arch','fedora'].map(id=>[id,{available:false,setup:false,message:note}])),platform:'preview'});
    if(path==='/api/apps/status')return Response.json({canInstall:false,installed:[],flatpak:false,distro:'Δοκιμή στον browser',message:note});
    if(path==='/api/apps/installed')return Response.json({apps:[],canManage:false,message:note});
    if(path==='/api/history')return Response.json([]);
    if(path==='/api/profiles'){
      if(method==='POST'){const id=crypto.randomUUID();const profile={id,label:body.label,options:body.options,updatedAt:new Date().toISOString()};profiles.set(id,profile);return Response.json(profile);}
      return Response.json([...profiles.values()]);
    }
    if(path==='/api/profiles/delete'){profiles.delete(body.id);return Response.json({ok:true});}
    if(path.startsWith('/api/profiles/'))return profiles.has(path.split('/').pop())?Response.json(profiles.get(path.split('/').pop())):Response.json({error:'Το προφίλ δεν βρέθηκε.'},{status:404});
    if(path==='/api/update/settings'){if(method==='POST')enabled=Boolean(body.enabled);return Response.json({enabled,intervalSeconds:60,lastCheck:null});}
    if(['/api/update','/api/update/check','/api/update/acknowledge'].includes(path))return Response.json({current:version,status:'current',canInstall:false});
    if(path==='/api/host-appearance')return Response.json({platform:'Browser',desktop:'Προεπισκόπηση',targets:[],detail:note});
    if(path==='/api/usb')return Response.json({available:false,disks:[],message:note});
    if(path==='/api/vm')return Response.json({available:false,maxMemory:0,message:note});
    if(path==='/api/preflight')return Response.json({checks:[{name:'Δοκιμαστικό περιβάλλον',state:'warning',detail:note}]});
    return Response.json({error:note},{status:403});
  };
  document.addEventListener('click',event=>{const a=event.target.closest('a[href^="#"]');if(a){event.preventDefault();location.hash=a.getAttribute('href');}});
}

async function openPreview(){
  try{
    const base='/desktop/';
    const manifestResponse=await fetch(base+'manifest.json',{signal:AbortSignal.timeout(10000)});
    if(!manifestResponse.ok)throw Error('Manifest unavailable');
    const manifest=await manifestResponse.json();
    const names=['index.html',...manifest.modules,...manifest.css,...manifest.assets];
    if(names.some(name=>!/^[a-zA-Z0-9_./-]+$/.test(name)||name.split('/').includes('..')))throw Error('Invalid preview manifest');
    const files=Object.fromEntries(await Promise.all(names.map(async name=>{
      const response=await fetch(base+name,{signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error('Missing '+name);
      if(manifest.assets.includes(name)){
        const bytes=new Uint8Array(await response.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
        const mime=name.endsWith('.ttf')?'font/ttf':name.endsWith('.svg')?'image/svg+xml':'image/png';
        return [name,`data:${mime};base64,${btoa(binary)}`];
      }
      return [name,await response.text()];
    })));
    const imports=Object.fromEntries(manifest.modules.map(name=>{
      let source=files[name].replace(/(\bfrom\s*['"])\.\/([\w.-]+\.mjs)(['"])/g,(_,start,dep,end)=>{if(!manifest.modules.includes(dep))throw Error('Missing module '+dep);return start+'desktop/'+dep+end;});
      for(const asset of manifest.assets)source=source.replaceAll('/'+asset,files[asset]);
      return ['desktop/'+name,'data:text/javascript;charset=utf-8,'+encodeURIComponent(source)];
    }));
    let html=files['index.html'];
    for(const name of manifest.css){let css=files[name];for(const asset of manifest.assets)css=css.replaceAll('/'+asset,files[asset]);html=html.replace(new RegExp('<link[^>]+href="/'+name.replaceAll('.','\\.')+'"[^>]*>'),()=>'<style>'+css.replace(/<\/style/gi,'<\\/style')+'</style>');}
    html=html.replace(/\/logo\.svg(?:\?v=[\w-]+)?/g,()=>files['assets/linux-studio-logo.svg']).replace(/<script[^>]+src="\/app\.mjs"[^>]*><\/script>/,'');
    const csp="default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src data:; base-uri 'none'; form-action 'none'";
    const scripts='<script>('+previewApi.toString()+')('+JSON.stringify(manifest.version)+')</script><script type="importmap">'+JSON.stringify({imports})+'</script><script type="module">import "desktop/app.mjs";</script>';
    frame.srcdoc=html.replace('<head>','<head><meta http-equiv="Content-Security-Policy" content="'+csp+'">'+scripts);
    frame.hidden=false;indicator.textContent='Δοκιμαστική προεπισκόπηση · '+manifest.version;
  }catch{indicator.textContent='Η προεπισκόπηση δεν φορτώθηκε. Μπορείς να κατεβάσεις την εφαρμογή ή να δοκιμάσεις ξανά.';}
}
void openPreview();
