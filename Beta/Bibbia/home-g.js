/* Home "G" per telefono, tablet e computer: filo del tempo, episodio del capitolo, mappa, prima e dopo, parola. Sul telefono le schede stanno una sotto l'altra. Per tornare indietro: togliere <script src=home-g.js> da index.html. */
(()=>{
const ERAS=[
  ['ori','Origini','prima dei patriarchi'],
  ['pat','Patriarchi','Abramo, Isacco, Giacobbe e Giuseppe'],
  ['esodo','Esodo','dall’Egitto ai Giudici'],
  ['reg','Regno unito','Saul, Davide e Salomone'],
  ['div','Regni divisi','Israele a nord, Giuda a sud'],
  ['esi','Esilio e ritorno','da Babilonia alla ricostruzione'],
  ['int','Tra i Testamenti','da Alessandro a Erode'],
  ['ges','Gesù e Roma','i Vangeli'],
  ['chi','Chiesa apostolica','gli Atti e le lettere']
];
/* note scritte a mano per alcuni passi: [libro, capitolo, versetto, Strong, parola, traslitterazione, significato, nota] */
const NOTE=[
  ['JHN',2,11,'G4592','σημεῖον','sēmeion','segno','Giovanni chiama «segni» i miracoli: indicano qualcosa oltre il fatto.'],
  ['JHN',2,19,'G3485','ναός','naos','santuario','Gesù parla del santuario del proprio corpo (Gv 2:21).'],
  ['JHN',3,3,'G0509','ἄνωθεν','anōthen','di nuovo, dall’alto','La parola ha due sensi: per questo Nicodemo fraintende «nato di nuovo».'],
  ['JHN',3,30,'G0837','αὐξάνω','auxanō','crescere','«Bisogna che egli cresca e che io diminuisca».'],
  ['JHN',4,10,'G5204','ὕδωρ','hydōr','acqua','Il dialogo passa dall’acqua del pozzo all’«acqua viva».']
];
const yearEra=y=>y<-1500?'pat':y<-1050?'esodo':y<-931?'reg':y<-586?'div':y<-332?'esi':y<-4?'int':y<33?'ges':'chi';

let dati=null,ctx=null,pick=null,era=null,token=0;
function carica(){
  return dati||(dati=Promise.all([
    jget('storia/data/events.json'),jget('storia/data/events_it.json').catch(()=>({t:{}})),
    jget('storia/data/books.json'),jget('mappa/data/places.json'),jget('mappa/data/base.json'),
    /* le schede in piu': se un file manca, manca solo la sua scheda */
    jget('storia/data/people.json').catch(()=>({people:[]})),jget('mappa/data/periods.json').catch(()=>({periods:[]})),jget('mappa/data/journeys.json').catch(()=>[])
  ]).then(([ev,it,bk,pl,base,pe,per,viaggi])=>{
    const byBook={};
    ev.events.forEach(e=>{const m=e.r&&e.r[1]&&e.r[1].match(/^(\w{3})-(\d+)-(\d+)/);if(!m)return;
      (byBook[m[1].toUpperCase()]||=[]).push({...e,c:+m[2],v:+m[3],titolo:it.t[e.n]||e.n});});
    Object.values(byBook).forEach(a=>a.sort((x,y)=>x.c-y.c||x.v-y.v));
    const tutti=Object.entries(byBook).flatMap(([b,a])=>a.map(e=>({...e,b}))).sort((x,y)=>x.y-y.y);
    return{byBook,tutti,books:new Map(bk.books.map(b=>[b.id,b])),places:new Map(pl.places.map(p=>[p.id,p])),base:geometria(base),people:pe.people,periods:new Map(per.periods.map(p=>[p.id,p])),viaggi};
  }).catch(e=>{dati=null;throw e;}));
}
/* la mappa c'e' sempre: luogo dell'episodio, poi uno citato nel capitolo, poi il piu' vicino nel libro */
function luogoMappa(e,bi,c,v1){
  const lg=luogo(e);if(lg)return{...lg,et:lg.n};
  const tutti=[...dati.v.places.values()].filter(p=>p.ll),base=(bi+1)*1e6,qui=base+c*1000+v1;
  let best=null;
  for(const p of tutti)for(const r of p.v){
    if(r<base||r>=base+1e6)continue;
    const cap=Math.floor((r-base)/1000),dist=Math.abs(cap-c)*1e6+(p.t==='settlement'?0:5e5)+(r>=qui?r-qui:1e4+qui-r);
    if(!best||dist<best.dist)best={p,cap,dist};
  }
  if(best)return{p:best.p,n:best.p.n,et:best.p.n+' · citato in '+B[bi].n+' '+best.cap};
  const g=tutti.find(p=>p.n==='Gerusalemme');
  return g?{p:g,n:g.n,et:g.n+' · riferimento generale'}:null;
}
/* coordinate di base.json: primo punto intero, poi differenze */
function geometria(b){
  const punti=a=>{const o=[];let x=0,y=0;for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];o.push([x/b.q,y/b.q]);}return o;};
  return{land:b.land.map(p=>p.map(punti)),lakes:b.lakes.map(p=>p.map(punti)),rivers:b.rivers.map(r=>punti(r.p))};
}
function luogo(e){
  if(!e||!e.l)return null;
  for(const n of e.l){const p=dati.v.places.get(e.lm&&e.lm[n]);if(p&&p.ll)return{p,n};}
  return null;
}
/* Rilievo della mappa: stesse fonti della mappa intera (quote "Terrarium" per i colori, ombreggiatura Esri).
   La mappa piatta compare subito; il rilievo arriva dopo, e le tessere restano salvate per l'uso senza rete. */
const TESSERE={
  quote:(z,x,y)=>'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+z+'/'+x+'/'+y+'.png',
  ombra:(z,x,y)=>'https://server.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/'+z+'/'+y+'/'+x
};
const CASSA='bibbia-tiles-v1',CASSA_MAX=360,memoria=new Map();
async function scarica(url){
  let cassa=null,r=null;
  try{cassa=await caches.open(CASSA);r=await cassa.match(url);}catch(e){}
  if(!r){
    const stop=new AbortController(),t=setTimeout(()=>stop.abort(),12000);
    try{
      r=await fetch(url,{mode:'cors',signal:stop.signal});
      if(!r.ok)throw new Error(r.status);
      const copia=new Response(await r.clone().blob(),{headers:r.headers});
      if(cassa)cassa.put(url,copia).then(()=>cassa.keys()).then(k=>Promise.all(k.slice(0,Math.max(0,k.length-CASSA_MAX)).map(x=>cassa.delete(x)))).catch(()=>{});
    }finally{clearTimeout(t);}
  }
  const img=new Image(),src=URL.createObjectURL(await r.blob());
  try{img.src=src;await img.decode();}finally{URL.revokeObjectURL(src);}
  return img;
}
/* quote -> due immagini: colori della terra per altitudine e profondita' del mare */
const QUOTE=[[0,169,196,127],[150,195,208,140],[400,226,220,158],[800,230,205,150],[1300,217,178,127],[2000,196,152,114],[3000,169,121,91],[4000,207,195,184],[5000,242,239,236]];
function colora(img,scuro){
  const n=256,tela=()=>{const c=document.createElement('canvas');c.width=c.height=n;return c;};
  const da=tela().getContext('2d',{willReadFrequently:true});da.drawImage(img,0,0,n,n);
  const d=da.getImageData(0,0,n,n).data,terra=tela(),mare=tela();
  const gt=terra.getContext('2d'),gm=mare.getContext('2d'),it=gt.createImageData(n,n),im=gm.createImageData(n,n);
  for(let o=0;o<d.length;o+=4){
    const q=d[o]*256+d[o+1]+d[o+2]/256-32768,e=Math.max(0,Math.min(5000,q));
    let i=1;while(i<QUOTE.length-1&&e>QUOTE[i][0])i++;
    const a=QUOTE[i-1],b=QUOTE[i],f=(e-a[0])/(b[0]-a[0]);
    for(let k=0;k<3;k++)it.data[o+k]=(a[k+1]+(b[k+1]-a[k+1])*f)*(scuro?.5:1);
    it.data[o+3]=255;
    if(q<0){const fondo=Math.max(0,Math.min(1,(-q-100)/2000));
      im.data.set(scuro?[0,0,0]:[47,95,125],o);im.data[o+3]=fondo*(scuro?110:95);}
  }
  gt.putImageData(it,0,0);gm.putImageData(im,0,0);
  return{terra,mare};
}
/* restituisce la tessera se e' pronta; altrimenti la chiede. Se fallisce, riprova dopo 30 secondi. */
function tessera(tipo,z,x,y){
  const url=TESSERE[tipo](z,x,y);let t=memoria.get(url);
  if(!t||(t.errore&&Date.now()-t.errore>30000)){
    if(memoria.size>120)memoria.delete(memoria.keys().next().value);
    t={img:null,errore:0};
    t.attesa=scarica(url).then(img=>{t.img=img;},()=>{t.errore=Date.now();});
    memoria.set(url,t);
  }
  return t;
}
const mercX=lon=>(lon+180)/360,mercY=lat=>.5-Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))/(2*Math.PI);
function disegna(){
  const cv=document.getElementById('gmap');if(!cv||!ctx||!ctx.luogo)return;
  const w=cv.clientWidth,hh=cv.clientHeight;if(!w||!hh)return;
  const dpr=Math.min(2,devicePixelRatio||1);cv.width=w*dpr;cv.height=hh*dpr;
  const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
  const scuro=document.documentElement.dataset.theme==='dark';
  const C=scuro?{mare:'#1f2b33',terra:'#34322d',riva:'#4d5a60',fiume:'#4f7486',ink:'#eae4d6',alone:'#34322d',punto:'#e08b6b'}
               :{mare:'#c9dce3',terra:'#f5f0e1',riva:'#9db8c2',fiume:'#7fa6b8',ink:'#3a3020',alone:'#f5f0e1',punto:'#a9492a'};
  const [lon,lat]=ctx.luogo.p.ll,mondo=hh/3.2*360*Math.cos(lat*Math.PI/180),u0=mercX(lon),v0=mercY(lat);
  const X=a=>(mercX(a)-u0)*mondo+w/2,Y=a=>(mercY(a)-v0)*mondo+hh/2;
  const tratto=r=>{r.forEach(([a,b],i)=>i?g.lineTo(X(a),Y(b)):g.moveTo(X(a),Y(b)));};
  /* tessere che coprono il riquadro */
  const z=Math.max(5,Math.min(9,Math.round(Math.log2(mondo/256)+.5))),n=2**z,lista=[];
  for(let x=Math.floor((u0-w/2/mondo)*n);x<=Math.floor((u0+w/2/mondo)*n);x++)
    for(let y=Math.max(0,Math.floor((v0-hh/2/mondo)*n));y<=Math.min(n-1,Math.floor((v0+hh/2/mondo)*n));y++){
      const x0=Math.round(((x/n-u0)*mondo+w/2)*dpr)/dpr,x1=Math.round((((x+1)/n-u0)*mondo+w/2)*dpr)/dpr;
      const y0=Math.round(((y/n-v0)*mondo+hh/2)*dpr)/dpr,y1=Math.round((((y+1)/n-v0)*mondo+hh/2)*dpr)/dpr;
      const xx=((x%n)+n)%n;
      lista.push({q:tessera('quote',z,xx,y),o:tessera('ombra',z,xx,y),r:[x0,y0,x1-x0,y1-y0]});
    }
  /* un livello si disegna solo se e' completo: niente mappe a chiazze */
  const quote=lista.every(t=>t.q.img),ombra=lista.every(t=>t.o.img);
  if(quote)lista.forEach(t=>{const k=scuro?'scuro':'chiaro';t.colori=(t.q[k]||=colora(t.q.img,scuro));});
  const tracciaTerre=()=>{const p=new Path2D();dati.v.base.land.forEach(pol=>pol.forEach(r=>{r.forEach(([a,b],i)=>i?p.lineTo(X(a),Y(b)):p.moveTo(X(a),Y(b)));p.closePath();}));return p;};
  const terre=tracciaTerre();
  g.fillStyle=C.mare;g.fillRect(0,0,w,hh);
  if(quote)lista.forEach(t=>g.drawImage(t.colori.mare,...t.r));
  g.save();g.clip(terre,'evenodd');g.fillStyle=C.terra;g.fillRect(0,0,w,hh);
  const colori=()=>{if(!quote)return;g.globalCompositeOperation=scuro?'color':'multiply';g.globalAlpha=scuro?.75:.8;lista.forEach(t=>g.drawImage(t.colori.terra,...t.r));};
  const rilievo=()=>{if(!ombra)return;g.globalCompositeOperation=scuro?'screen':'multiply';g.globalAlpha=scuro?.25:.55;lista.forEach(t=>g.drawImage(t.o.img,...t.r));};
  if(scuro){rilievo();colori();}else{colori();rilievo();}
  g.restore();
  g.strokeStyle=C.riva;g.lineWidth=1;g.stroke(terre);
  const aree=(polys,fill)=>polys.forEach(p=>{g.beginPath();p.forEach(r=>{tratto(r);g.closePath();});g.fillStyle=fill;g.fill('evenodd');g.strokeStyle=C.riva;g.lineWidth=1;g.stroke();});
  aree(dati.v.base.lakes,C.mare);
  /* avviso di caricamento; quando arriva qualcosa di nuovo si ridisegna */
  const attese=lista.flatMap(t=>[t.q,t.o]).filter(t=>!t.img&&!t.errore);
  const scatola=cv.parentElement;scatola.querySelector('.g-load')?.remove();
  if(attese.length){
    scatola.append(h('span',{class:'g-load',text:'Carico il rilievo…'}));
    const giro=disegna.giro=(disegna.giro||0)+1;
    Promise.all(attese.map(t=>t.attesa)).then(()=>{if(giro!==disegna.giro||!cv.isConnected)return;
      if(attese.some(t=>t.img))disegna();else scatola.querySelector('.g-load')?.remove();});
  }
  g.strokeStyle=C.fiume;g.lineWidth=1.2;dati.v.base.rivers.forEach(r=>{g.beginPath();tratto(r);g.stroke();});
  /* nomi dei luoghi vicini piu' citati, senza sovrapposizioni */
  const usati=[{x:w/2-70,y:hh/2-30,w:140,h:60},{x:0,y:hh-60,w:200,h:60}];
  g.textBaseline='middle';g.lineJoin='round';
  [...dati.v.places.values()].filter(p=>p.ll&&p.id!==ctx.luogo.p.id&&p.t==='settlement').sort((a,b)=>b.v.length-a.v.length).some((p,i,arr)=>{
    const x=X(p.ll[0]),y=Y(p.ll[1]);if(x<6||y<10||x>w-60||y>hh-10)return false;
    g.font='500 12px Inter,system-ui,sans-serif';const q={x:x-4,y:y-9,w:g.measureText(p.n).width+14,h:18};
    if(usati.some(u=>q.x<u.x+u.w&&q.x+q.w>u.x&&q.y<u.y+u.h&&q.y+q.h>u.y))return false;
    usati.push(q);g.fillStyle=C.punto;g.beginPath();g.arc(x,y,2.5,0,7);g.fill();
    g.strokeStyle=C.alone;g.lineWidth=3;g.strokeText(p.n,x+7,y);g.fillStyle=C.ink;g.fillText(p.n,x+7,y);
    return usati.length>14;
  });
  g.strokeStyle=C.punto;g.lineWidth=4;g.beginPath();g.arc(w/2,hh/2,15,0,7);g.stroke();
  g.fillStyle=C.punto;g.beginPath();g.arc(w/2,hh/2,4,0,7);g.fill();
}

/* parole del capitolo, in ordine: note a mano, poi nomi e verbi del passo (dal piu' raro nel libro), poi il resto del capitolo */
async function parole(bid,c,v1,v2,fine){
  const note=NOTE.filter(x=>x[0]===bid&&x[1]===c&&x[2]>=v1&&x[2]<=fine)
    .map(n=>({s:n[3],w:n[4],tr:n[5],sig:n[6],nota:n[7],he:false,v:n[2]}));
  const d=await getOr(bid),conta={};
  d.c.forEach(cap=>cap.forEach(vs=>vs.forEach(x=>{conta[x[3]]=(conta[x[3]]||0)+1;})));
  const passo=[],resto=[],visti=new Set(note.map(p=>p.s));
  (d.c[c-1]||[]).forEach((vs,i)=>{const v=i+1;for(const x of vs||[]){
    const s=x[3]||'',m=x[4]||'',he=s[0]==='H';
    const ok=he?/^H(?:[^/]*\/)*(N[cg]|V)/.test(m):(/^(N-|V-)/.test(m)&&!/^N-(PRI|LI|OI)|^N-.*-(L|P|T|LG|PG)$/.test(m));
    if(!ok||conta[s]<2||visti.has(s))continue;
    visti.add(s);
    (v>=v1&&v<=v2?passo:resto).push({s,w:x[0].replace(/[.,;·:!?"“”׃]/g,''),tr:x[1],en:String(x[2]).replace(/[[\]<>]/g,''),he,v,n:conta[s],
      nota:'Nel libro ricorre '+conta[s]+' volte.'});
  }});
  const rare=(a,b)=>a.n-b.n;
  return[...note,...passo.sort(rare),...resto.sort(rare)].slice(0,12);
}
const telefono=()=>matchMedia('(max-width:760px)').matches;
/* telefono: mostra il passo nella scheda in alto, dal versetto scelto, e ci riporta l'utente */
function nelTesto(bi,c,v){
  const lista=dati.v.byBook[B[bi].id]||[],prima=lista.filter(e=>e.c===c&&e.v<=v).pop();
  ctx.cercato=null;ctx.last={bi,c};ctx.ev=prima||lista.find(e=>e.c===c)||null;pick=null;era=null;ctx.salta=v;
  dipingi();risali();
}
function risali(){
  const home=document.getElementById('home'),main=document.querySelector('#hj .g-main');if(!main)return;
  const y=home.scrollTop+main.getBoundingClientRect().top-home.getBoundingClientRect().top-12;
  home.scrollTo({top:Math.max(0,y),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
}
const freccia=verso=>{const e=h('span',{class:'g-chev','aria-hidden':'true'});e.innerHTML='<svg viewBox="0 0 24 24"><path d="'+(verso<0?'M14.5 6l-6 6 6 6':'M9.5 6l6 6-6 6')+'"/></svg>';return e;};
/* due frecce in una sola pillola, come i pulsanti della barra */
function coppia(prima,poi,nomi){
  const tasto=(fn,verso,nome)=>{const b=h('button',{type:'button','aria-label':nome,title:nome},freccia(verso));if(fn)b.onclick=fn;else b.disabled=true;return b;};
  return[tasto(prima,-1,nomi[0]),tasto(poi,1,nomi[1])];
}
function schedaParola(elenco){
  const box=blocco('g-word');let i=0;
  const mostra=(k,fuoco)=>{
    i=k;const p=elenco[i];
    const sig=h('p',{class:'g-dim',text:p.tr+' · '+sdisp(p.s)+' · '+(p.sig||p.en)});
    const [su,giu]=coppia(i>0?()=>mostra(i-1,0):null,i<elenco.length-1?()=>mostra(i+1,1):null,['Parola precedente','Parola successiva']);
    box.replaceChildren(
      h('div',{class:'g-whead'},h('h2',{text:'Parola originale'}),h('span',{class:'g-count','aria-live':'polite',text:(i+1)+' di '+elenco.length}),h('div',{class:'g-navs'},su,giu)),
      h('button',{type:'button',class:'g-wl',lang:p.he?'he':'el',text:p.w,title:'Apri nel lessico',on:{click:()=>openStrong(p.s)}}),
      sig,h('p',{text:'Versetto '+p.v+'. '+p.nota}),
      h('button',{type:'button',class:'g-link',text:'Definizione e occorrenze',on:{click:()=>openStrong(p.s)}}));
    if(fuoco!=null){const t=box.querySelectorAll('.g-navs button');(t[fuoco].disabled?t[1-fuoco]:t[fuoco]).focus({preventScroll:true});}
    /* il lessico e' in inglese: si traduce come fa il Lessico, se c'e' rete */
    if(!p.sig)translateLexText(p.en).then(t=>{if(t&&sig.isConnected)sig.textContent=p.tr+' · '+sdisp(p.s)+' · '+t;}).catch(()=>{});
  };
  mostra(0);return box;
}

/* schede in piu' della colonna: compaiono solo se per il capitolo c'e' qualcosa da mostrare */
function epoca(ev,libro,bid){
  if(bid==='EXO')return'esodo';
  return ev?ev.e:libro&&libro.y!=null?yearEra(libro.y):null;
}
function periodo(ev,libro,bid){
  const y=ev?ev.y:libro&&libro.y,e=epoca(ev,libro,bid);
  const id={ori:'origini',pat:'patriarchi',esodo:['JOS','JDG','RUT','1SA'].includes(bid)?'giudici':'esodo',reg:'regno-unito',
    div:y<-722?'regni-divisi':'assiria-babilonia',esi:y<-539?'assiria-babilonia':'persiano',ges:'gesu',chi:'chiesa'}[e];
  return dati.v.periods.get(id);
}
function schede(bi,c,ev,libro){
  const bid=B[bi].id,base=(bi+1)*1e6+c*1000,nel=r=>r>=base&&r<base+1000,out=[];
  const scheda=(cls,titolo,...kids)=>out.push(blocco('g-extra '+cls,h('h2',{text:titolo}),...kids));
  const riga=(sx,dx,click)=>h('button',{type:'button',class:'g-row',on:{click}},h('span',{text:sx}),dx?h('span',{class:'g-dim',text:dx}):null);
  const vai=url=>()=>{location.href=url;};

  /* attenzione: in people.json i libri si contano da 0, in places.json da 1 */
  const gente=dati.v.people.map(p=>({p,n:p.v.filter(r=>nel(r+1e6)).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n);
  if(gente.length)scheda('g-people','Personaggi nel capitolo',...gente.map(({p})=>h('button',{type:'button',class:'g-person',on:{click:e=>{if(telefono())schedaPersona(p,e);else location.href='storia/index.html#p-'+p.id;}}},h('b',{text:p.n}),h('span',{class:'g-dim',text:p.r}))));

  const luoghi=[...dati.v.places.values()].filter(p=>p.ll&&p.v.some(nel));
  if(luoghi.length)scheda('g-places','Luoghi nel capitolo',h('div',{class:'g-chips'},...luoghi.map(p=>h('button',{type:'button',text:p.n,on:{click:vai('mappa/index.html?from='+bid.toLowerCase()+'-'+c+'#p='+p.id)}}))));

  const per=periodo(ev,libro,bid);
  if(per)scheda('g-context','Contesto storico',h('p',{class:'g-date',text:per.d}),h('p',{class:'g-sub',text:per.n}),h('p',{text:per.s}),
    h('button',{type:'button',class:'g-open',text:'Apri questa epoca in Storia',on:{click:()=>apriEra(epoca(ev,libro,bid))}}));

  if(libro){
    const fatti=h('dl',{class:'g-facts'});
    [['Autore',libro.a],['Datazione',libro.d],['Capitoli',libro.cap],['Versetti',libro.ver]].forEach(([k,v])=>{if(v)fatti.append(h('div',{},h('dt',{text:k}),h('dd',{text:String(v)})));});
    scheda('g-book','Il libro di '+libro.n,fatti,libro.alt?h('p',{class:'g-note',text:libro.alt}):null);
  }

  const tappe=dati.v.viaggi.map(j=>({j,s:j.stops.filter(s=>s.r&&s.r.startsWith(bid+' '+c+':'))})).filter(x=>x.s.length);
  if(tappe.length)scheda('g-trips','Viaggi che passano di qui',...tappe.map(({j,s})=>riga(j.t,s[0].note,vai('mappa/index.html?from='+bid.toLowerCase()+'-'+c+'#j='+j.id))));

  const paralleli=h('div',{class:'g-chips'}),boxP=blocco('g-extra g-parallel',h('h2',{text:'Passi paralleli'}),paralleli);
  boxP.hidden=true;out.push(boxP);
  getIt(bid).then(d=>{
    const visti=new Set();
    Object.values((d.hb&&d.hb[c])||{}).forEach(x=>(x.p||[]).forEach(t=>{const r=parseRefText(t);if(!r||visti.has(t))return;visti.add(t);
      paralleli.append(h('button',{type:'button',text:t,on:{click:()=>go(r.bi,r.c,r.v)}}));}));
    boxP.hidden=!visti.size;
  }).catch(()=>{});

  const mie=[];
  for(let v=1;v<=(B[bi].v[c-1]||0);v++){
    const k=bid+'.'+c+'.'+v,parti=[store.nt[k]||null,store.bm[k]?'segnalibro':null,store.hl[k]?'evidenziato':null].filter(Boolean);
    if(parti.length)mie.push(riga('Versetto '+v,parti.join(' · '),()=>go(bi,c,v)));
  }
  if(mie.length)scheda('g-mine','Le tue note',...mie);
  return out;
}
const PARENTI=[['father','Padre'],['mother','Madre'],['partners','Coniuge'],['siblings','Fratelli e sorelle'],['children','Figli']];
/* in people.json i versetti contano i libri da 0 */
function schedaPersona(p,ev){
  const pop=document.getElementById('pepop'),tutti=new Map(dati.v.people.map(x=>[x.id,x]));
  const vaiA=(bi,c,v)=>{closePops();nelTesto(bi,c,v);};
  const chip=(testo,click)=>h('button',{type:'button',text:testo,on:{click}});
  const parte=(titolo,...kids)=>h('section',{},h('h3',{text:titolo}),h('div',{class:'pe-chips'},...kids));
  const riempi=p=>{
    const epocaNome=(ERAS.find(e=>e[0]===p.e)||[])[1];
    const famiglia=PARENTI.map(([k,nome])=>{
      const l=[].concat(p.f&&p.f[k]||[]).map(id=>tutti.get(id)).filter(Boolean);
      return l.length?parte(nome,...l.map(q=>chip(q.n,e=>{e.stopPropagation();riempi(q);pop.scrollTop=0;}))):null;
    });
    const passi=(p.k||[]).concat(p.p?[p.p]:[]).filter((r,i,a)=>a.findIndex(x=>x[1]===r[1])===i).map(r=>{
      const m=r[1].match(/^(\w{3})-(\d+)-(\d+)/),bi=m?B.findIndex(b=>b.id===m[1].toUpperCase()):-1;
      return bi<0?null:chip(r[0],()=>vaiA(bi,+m[2],+m[3]));
    }).filter(Boolean);
    const bi=ctx.last.bi,c=ctx.last.c,base=bi*1e6+c*1000;
    const qui=(p.v||[]).filter(r=>r>=base&&r<base+1000).map(r=>chip('Versetto '+(r-base),()=>vaiA(bi,c,r-base)));
    pop.replaceChildren(...[
      epocaNome?h('p',{class:'pe-era',text:epocaNome}):null,
      h('h2',{text:p.n}),h('p',{class:'pe-ruolo',text:p.r}),
      p.s?h('p',{text:p.s}):null,
      p.a?h('p',{class:'pe-dim',text:'Detto anche: '+p.a}):null,
      p.d?h('p',{class:'pe-dim',text:p.d}):null,
      qui.length?parte('In '+B[bi].n+' '+c,...qui):null,
      passi.length?parte('Passi principali',...passi):null,
      ...famiglia,
      h('a',{class:'pe-storia',href:'storia/index.html#p-'+p.id,text:'Scheda completa in Storia'})
    ].filter(Boolean));
  };
  riempi(p);
  if(!pop.classList.contains('on'))togglePop('pepop',ev);
  pop.scrollTop=0;
}
/* apre Storia gia' posizionata sull'epoca */
function apriEra(id){try{sessionStorage.removeItem('bibbia:punto');}catch(e){}location.href='storia/index.html'+(id?'#era-'+id:'');}
const nomeRif=(c,v)=>B[ctx.last.bi].n+' '+c+(v?':'+v:'');
function blocco(cls,...kids){return h('section',{class:'g-card '+cls},...kids);}
function filo(attuale,incerto){
  const box=h('div',{class:'g-thread'});
  ERAS.forEach(([id,nome])=>box.append(h('button',{type:'button',class:'g-era'+(id===attuale?' on'+(incerto?' open':''):''),
    'aria-current':id===attuale?'true':'false',title:'Apri «'+nome+'» in Storia',on:{click:()=>apriEra(id)}},h('span',{class:'g-dot','aria-hidden':'true'}),h('span',{text:nome}))));
  return box;
}
function dipingi(){
  const tok=++token,root=document.getElementById('hj');if(!root||!ctx)return;
  const bi=ctx.last.bi,bid=B[bi].id,list=dati.v.byBook[bid]||[],libro=dati.v.books.get(bid);
  const ev=pick!=null?list[pick]:ctx.ev;
  const c=ev?ev.c:ctx.last.c;
  const nCap=B[bi].v[c-1]||1;
  const v1=ev?ev.v:1;
  const dopo=ev&&list[list.indexOf(ev)+1];
  const fine=dopo&&dopo.c===c&&dopo.v>v1?dopo.v-1:nCap;
  const v2=Math.min(v1+3,fine);
  const lg=luogo(ev),mappa=luogoMappa(ev,bi,c,v1);ctx.luogo=mappa;
  /* capitolo senza episodio: vale l'epoca del racconto (l'ultimo episodio precedente); solo se il libro non ne ha, quella di redazione */
  const vicino=ev||[...list].reverse().find(x=>x.c<=c)||list[0]||null;
  const attuale=!ev&&bid==='EXO'?'esodo':vicino?vicino.e:libro&&libro.y!=null?yearEra(libro.y):null;

  /* testo: il capitolo intero, impaginato come in Bibbia; toccando un versetto si apre li' */
  const testo=h('div',{class:'g-text',tabindex:0,'aria-label':'Testo di '+B[bi].n+' '+c},h('div',{class:'skeleton skel-line long'}),h('div',{class:'skeleton skel-line mid'}));
  const altrove=bi!==ctx.casa.bi||ctx.last.c!==ctx.casa.c;
  const salta=ctx.salta;ctx.salta=null;
  const daCapo=ctx.daCapo;ctx.daCapo=false;
  const inizio=salta||(pick!=null?v1:altrove||daCapo?1:ctx.verso);
  getIt(bid).then(d=>{if(tok!==token)return;testo.replaceChildren();testo.lang=VERSIONS[curVi()].lang;
    const titoli=(d.hb&&d.hb[c])||{};let para=null;
    (d.c[c-1]||[]).forEach((t,i)=>{
      const v=i+1,hd=titoli[v],k=bid+'.'+c+'.'+v;
      if(hd){if(hd.t)testo.append(h('h2',{class:'sec',text:hd.t}));para=null;}
      if(!para){para=h('div',{class:'para'});testo.append(para);}
      const apri=()=>telefono()?apriInterlineare(bi,c,v):go(bi,c,v);
      const sp=h('span',{class:'v','data-v':v,tabindex:0,role:'button','aria-label':'Apri il versetto '+v,
        on:{click:()=>{if(getSelection().isCollapsed)apri();},keydown:e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();apri();}}}},h('sup',{class:'vn',text:String(v)}));
      if(store.hl[k])sp.dataset.hl=store.hl[k];
      richInto(sp,t);sp.append(' ');para.append(sp);
      if(t.includes('\n'))para=null;
    });
    const el=inizio>1&&testo.querySelector('[data-v="'+inizio+'"]');
    if(el)testo.scrollTop+=el.getClientRects()[0].top-testo.getBoundingClientRect().top-8;
    if(salta)testo.querySelector('[data-v="'+salta+'"]')?.classList.add('g-qui');
  }).catch(()=>testo.replaceChildren(h('p',{text:'Testo non disponibile: scarica la versione per leggerla senza connessione.'})));
  const cercato=pick==null?ctx.cercato:null;
  const vai=()=>go(bi,c,cercato!=null?(cercato||null):pick!=null?ev.v:altrove?null:(ctx.verso>1?ctx.verso:null));
  const azioni=h('div',{class:'g-actions'},h('button',{type:'button',class:'g-go',text:pick!=null?'Leggi questo episodio':altrove||cercato!=null?'Leggi questo capitolo':ctx.hadLast?'Continua a leggere':'Inizia a leggere',on:{click:vai}}));
  if(pick!=null||altrove||cercato!=null)azioni.append(h('button',{type:'button',class:'g-back',text:'Torna a dove eri',on:{click:()=>mostra(ctx.casa.bi,ctx.casa.c)}}));
  const prima=c>1?{bi,c:c-1}:bi>0?{bi:bi-1,c:B[bi-1].v.length}:null;
  const poi=c<B[bi].v.length?{bi,c:c+1}:bi<B.length-1?{bi:bi+1,c:1}:null;
  azioni.append(h('div',{class:'g-navs'},...coppia(prima&&(()=>mostra(prima.bi,prima.c)),poi&&(()=>mostra(poi.bi,poi.c)),['Capitolo precedente','Capitolo successivo'])));
  const main=blocco('g-main',
    h('div',{class:'g-kicker',text:ev?(lg?lg.n+' · ':'')+ev.d:(ctx.hadLast?'Dove eri rimasto':'Per cominciare')}),
    h('h1',{text:ev?ev.titolo:B[bi].n+' '+c}),
    h('div',{class:'g-ref',text:(ev?nomeRif(c,v1)+' · ':'')+'capitolo '+c+' di '+B[bi].v.length}),
    testo,azioni);

  /* colonna destra */
  const lato=h('div',{class:'g-side',role:'region','aria-label':'Approfondimenti sul capitolo'});
  if(mappa){
    lato.append(h('button',{type:'button',class:'g-card g-mapbox','aria-label':'Apri '+mappa.n+' sulla mappa',
      on:{click:()=>{location.href='mappa/index.html?from='+bid.toLowerCase()+'-'+c+'#p='+mappa.p.id;}}},
      h('canvas',{id:'gmap','aria-hidden':'true'}),h('span',{class:'g-pill',text:mappa.et})));
  }
  /* prima e dopo: gli episodi del libro; se il libro non ne ha, quelli dello stesso periodo */
  const delLibro=list.length>0,fonte=delLibro?list:dati.v.tutti;
  let i=ev?fonte.indexOf(ev):fonte.findIndex(x=>delLibro?x.c>=c:x.y>=(libro&&libro.y!=null?libro.y:0));
  if(i<0)i=fonte.length-1;
  const elenco=blocco('g-list',h('h2',{text:delLibro?'Prima e dopo':'Nello stesso periodo'}));
  /* tutti gli episodi, in un riquadro che scorre: si parte da quello del capitolo aperto */
  const righe=h('div',{class:'g-rows',tabindex:0,role:'group','aria-label':delLibro?'Episodi del libro':'Episodi dello stesso periodo'});
  const sfuma=()=>{const sotto=righe.scrollHeight-righe.clientHeight-righe.scrollTop;
    righe.style.setProperty('--su',Math.min(righe.scrollTop,28)+'px');righe.style.setProperty('--giu',Math.max(0,Math.min(sotto,28))+'px');};
  righe.addEventListener('scroll',sfuma,{passive:true});
  elenco.append(righe);
  fonte.forEach((x,j)=>{
    const xi=delLibro?bi:B.findIndex(b=>b.id===x.b);
    righe.append(h('button',{type:'button',class:x===ev?'on':'','aria-current':x===ev?'true':'false',
      on:{click:()=>{
        if(telefono()){
          if(!delLibro){nelTesto(xi,x.c,x.v);return;}
          pick=list[j]===ctx.ev?null:j;era=null;ctx.salta=x.v;dipingi();risali();return;
        }
        if(!delLibro){go(xi,x.c,x.v);return;}pick=list[j]===ctx.ev?null:j;era=null;dipingi();}}},
      h('span',{text:x.titolo}),h('span',{text:abbrOf(xi)+' '+x.c+':'+x.v})));
  });
  lato.append(elenco);
  const segnaposto=blocco('g-word');segnaposto.hidden=true;
  lato.append(segnaposto);
  parole(bid,c,v1,ev?v2:Math.min(nCap,6),ev?fine:nCap).then(elenco=>{if(tok!==token||!elenco.length)return;segnaposto.replaceWith(schedaParola(elenco));}).catch(()=>{});
  lato.append(...schede(bi,c,vicino,libro));
  const chiave=bid+'.'+c,scorr=ctx.chiave===chiave?root.querySelector('.g-side')?.scrollTop||0:0;ctx.chiave=chiave;
  const dove=ctx.filoDi===chiave?root.querySelector('.g-thread')?.scrollLeft:null;ctx.filoDi=chiave;
  root.replaceChildren(filo(attuale,!ev),h('div',{class:'g-cols'},main,lato));
  lato.scrollTop=scorr;
  centra(dove);
  /* due righe di contesto sopra quella del capitolo */
  const qui=righe.children[i];if(qui)righe.scrollTop=qui.offsetTop-righe.firstElementChild.offsetTop-2*qui.offsetHeight;
  sfuma();
  disegna();
}

/* quando scorre, l'epoca del capitolo sta al centro; "dove" conserva il punto se si ridisegna lo stesso capitolo */
function centra(dove){
  const t=document.querySelector('#hj .g-thread');if(!t)return;
  t.classList.remove('scorre');
  if(t.scrollWidth<=t.clientWidth+1)return;
  t.classList.add('scorre');
  /* la linea continua fino ai bordi anche prima della prima epoca e dopo l'ultima */
  t.style.setProperty('--coda',Math.max(0,t.clientWidth/2-52)+'px');
  const q=t.querySelector('.g-era.on')||t.firstElementChild;
  t.scrollLeft=dove!=null?dove:q.offsetLeft-(t.clientWidth-q.offsetWidth)/2;
}

/* cambia il capitolo mostrato nella home, senza spostare il segno di lettura */
function mostra(bi,c){
  const casa=bi===ctx.casa.bi&&c===ctx.casa.c,nel=(dati.v.byBook[B[bi].id]||[]).filter(e=>e.c===c);
  ctx.cercato=null;ctx.last={bi,c};ctx.ev=casa?ctx.evCasa:nel[0]||null;pick=null;era=null;dipingi();
}
/* ricerca dal computer: mostra il passo cercato nella scheda della home, senza spostare il segno di lettura.
   v vuoto = tutto il capitolo dall'inizio. Restituisce false se la home non e' pronta (si apre allora in Bibbia). */
window.homeCerca=function(bi,c,v){
  if(!ctx||!document.body.classList.contains('home-g'))return false;
  c=Math.min(Math.max(1,c||1),B[bi].v.length);
  if(v)v=Math.min(Math.max(1,v),B[bi].v[c-1]);
  const lista=dati.v.byBook[B[bi].id]||[];
  ctx.last={bi,c};ctx.ev=(v&&lista.filter(e=>e.c===c&&e.v<=v).pop())||lista.find(e=>e.c===c)||null;pick=null;era=null;
  ctx.cercato=v||0;if(v)ctx.salta=v;else ctx.daCapo=true;
  dipingi();document.getElementById('home').scrollTo({top:0});
  return true;
};
window.homeG=function(last,hadLast){
  const root=document.getElementById('hj');
  const bid=B[last.bi].id;
  const verso=Math.max(1,(store.last&&store.last.id===bid&&store.last.c===last.c&&store.last.v)||1);
  const tok=++token;
  carica().then(v=>{
    dati.v=v;if(tok!==token)return;
    const nel=(v.byBook[bid]||[]).filter(e=>e.c===last.c);
    const ev=[...nel].reverse().find(e=>e.v<=verso)||nel[0]||null;
    ctx={last,casa:{bi:last.bi,c:last.c},hadLast,verso,ev,evCasa:ev};pick=null;era=null;
    document.body.classList.add('home-g');dipingi();
  }).catch(e=>{
    console.warn('Home: dati di Storia/Mappa non disponibili',e);
    document.body.classList.remove('home-g');root.replaceChildren();
  });
  return true;
};

/* scritta in alto, nel carattere di sistema di Apple (San Francisco) */
const marca=document.createElement('button');marca.id='gbrand';marca.type='button';marca.textContent='Bibbia';
marca.onclick=()=>{document.getElementById('home').scrollTo({top:0,behavior:'smooth'});};
document.getElementById('bar').append(marca);

const css=document.createElement('style');
css.textContent=`
#gbrand{display:none}
#pepop h2{margin:2px 0 0;font:700 24px/1.2 var(--ui);letter-spacing:-.02em}
#pepop p{margin:10px 0 0;font:400 15px/1.55 var(--ui)}
#pepop .pe-era{margin:0;font-size:13px;font-weight:600;color:var(--accent)}
#pepop .pe-ruolo{margin-top:4px;color:var(--ink2)}
#pepop .pe-dim{font-size:13px;color:var(--ink2)}
#pepop h3{margin:18px 0 8px;font:650 13px/1.3 var(--ui);color:var(--ink2)}
#pepop .pe-chips{display:flex;flex-wrap:wrap;gap:8px}
#pepop .pe-chips button{min-height:36px;padding:0 14px;border:0;border-radius:999px;background:var(--gfill);color:var(--ink);font:500 13.5px var(--ui);cursor:pointer}
#pepop .pe-storia{display:flex;align-items:center;justify-content:center;height:44px;margin-top:22px;border-radius:999px;background:var(--accent-soft);color:var(--accent);font:600 14px var(--ui);text-decoration:none}
@media (min-width:761px){
  body.home-on #bar#bar > #gbrand#gbrand#gbrand#gbrand#gbrand{display:block!important;position:absolute;left:24px;bottom:9px;height:40px;padding:0 4px;border:0;background:none;color:var(--ink);font:600 22px/40px -apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text",system-ui,sans-serif;letter-spacing:-.02em;pointer-events:auto;cursor:pointer}
  body.home-g #home#home .hwrap{max-width:1420px!important}
}
  body.home-g #home .hm-hero,body.home-g #home #hcont,body.home-g #home .hm-bento{display:none!important}
  @media (min-width:761px){body.home-g #home .htop{display:none!important}}
  body.home-g #home .hm-bento{grid-template-columns:minmax(0,1fr)}
  body.home-g #home #hj{display:block;margin:4px 0 24px}
  /* linea del tempo: se le nove epoche non ci stanno, scorre invece di comprimersi */
  #hj .g-thread{position:relative;display:grid;grid-template-columns:repeat(9,minmax(104px,1fr));overflow-x:auto;overflow-y:hidden;scrollbar-width:none;overscroll-behavior-x:contain}
  #hj .g-thread::-webkit-scrollbar{display:none}
  #hj .g-era{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:0 6px 6px 0;border:0;background:none;color:var(--ink2);font:600 12.5px/1.25 var(--ui);text-align:left;cursor:pointer}
  #hj .g-era::before{content:"";position:absolute;left:0;right:0;top:17px;height:2px;background:var(--line)}
  #hj .g-dot{position:relative}
  #hj .g-thread.scorre{padding-inline:calc(50% - 52px);grid-template-columns:repeat(9,104px);-webkit-mask-image:linear-gradient(90deg,transparent,#000 36px,#000 calc(100% - 36px),transparent);mask-image:linear-gradient(90deg,transparent,#000 36px,#000 calc(100% - 36px),transparent)}
  #hj .g-thread.scorre .g-era{align-items:center;text-align:center;padding:0 4px 6px}
  #hj .g-thread.scorre .g-era:first-child::before{left:calc(-1 * var(--coda,0px))}
  #hj .g-thread.scorre .g-era:last-child::before{right:calc(-1 * var(--coda,0px))}
  #hj .g-dot{width:12px;height:12px;margin:12px 0;border-radius:50%;background:var(--ink3)}
  #hj .g-era.on{color:var(--accent)}
  #hj .g-era.on .g-dot{width:26px;height:26px;margin:5px 0;background:var(--accent)}
  #hj .g-era.open .g-dot{box-sizing:border-box;background:var(--bg);border:4px solid var(--accent)}
  #hj .g-link{border:0;background:none;padding:0;color:var(--accent);font:600 13px var(--ui);cursor:pointer;text-decoration:underline}
  #hj .g-side{--apple:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text",system-ui,sans-serif}
  #hj .g-side,#hj .g-side h2,#hj .g-side p,#hj .g-side button,#hj .g-side span:not(.g-wl),#hj .g-side b,#hj .g-side dt,#hj .g-side dd{font-family:var(--apple)}
  #hj .g-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;align-items:stretch}
  #hj .g-card{margin:0;border:0;border-radius:24px;background:var(--card);color:var(--ink);text-align:left}
  #hj .g-main{height:clamp(520px,68vh,820px);height:clamp(520px,68dvh,820px);grid-column:1/-1;display:flex;flex-direction:column;align-items:flex-start;padding:26px 32px 20px;min-width:0}
  #hj .g-kicker{font:600 13px var(--ui);color:var(--accent)}
  #home#home #hj .g-main h1{margin:6px 0 0;font:600 clamp(24px,2.1vw,30px)/1.2 -apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text",system-ui,sans-serif;letter-spacing:-.02em}
  #hj .g-ref{align-self:stretch;margin-top:4px;padding-bottom:16px;border-bottom:1px solid var(--line);font:500 13px var(--ui);color:var(--ink2)}
  #hj .g-text{position:relative;flex:1 1 0;align-self:stretch;min-height:240px;overflow:auto;overflow-x:hidden;overscroll-behavior:contain;margin:0 -12px 16px 0;padding:14px 12px 32px 0;font-family:var(--read);font-size:var(--fs);line-height:var(--lh,1.72);-webkit-mask-image:linear-gradient(#000 calc(100% - 32px),transparent);mask-image:linear-gradient(#000 calc(100% - 32px),transparent)}
  #hj .g-text .para{margin:0 0 .8em}
  #hj .g-text .v.g-qui{background:var(--accent-soft);border-radius:4px}
  #hj .g-text h2.sec{margin:.6em 0 .4em;font:600 1.05em/1.3 var(--read)}
  #hj .g-actions{display:flex;flex-wrap:wrap;align-self:stretch;gap:12px}
  #hj .g-go,#hj .g-back{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:40px;min-height:0;margin:0;padding:0 20px;border:0;border-radius:999px;font:600 13.5px/1 var(--ui);cursor:pointer}
  #hj .g-go{background:var(--accent);color:var(--accent-ink)}
  #hj .g-back{background:var(--gfill);color:var(--ink)}
  #hj .g-navs{display:flex;align-items:center;gap:2px;box-sizing:border-box;height:40px;margin-left:auto;padding:0 4px;border-radius:999px;background:var(--gfill)}
  #hj .g-navs button{display:grid;place-items:center;width:32px;height:32px;min-height:0;margin:0;padding:0;border:0;border-radius:50%;background:none;color:var(--ink);cursor:pointer}
  #hj .g-navs button:hover:not(:disabled){background:var(--gfill)}
  #hj .g-navs button:disabled{opacity:.3;cursor:default}
  #hj .g-chev{display:block;width:18px;height:18px}
  #hj .g-chev svg{display:block;width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
  #hj .g-side{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;align-content:start}
  #home#home #hj .g-side h2{margin:0;font-size:16px;font-weight:650;letter-spacing:-.01em;line-height:1.3}
  #hj .g-mapbox{position:relative;height:270px;padding:0;overflow:hidden;cursor:pointer}
  #hj .g-mapbox canvas{display:block;width:100%;height:100%}
  #hj .g-load{position:absolute;right:12px;top:12px;padding:6px 11px;border-radius:999px;background:var(--card);color:var(--ink2);font:500 12px var(--ui);opacity:0;animation:g-appare .2s .35s forwards}
  @keyframes g-appare{to{opacity:.92}}
  #hj .g-pill{position:absolute;left:14px;bottom:14px;padding:9px 15px;border-radius:999px;background:var(--ink);color:var(--card);font:600 14px var(--ui)}
  #hj .g-extra{padding:18px 20px;font:400 14px/1.55 var(--ui);min-width:0}
  #home#home #hj .g-extra h2{margin-bottom:8px}
  #hj .g-extra p{margin:6px 0 0}
  #hj .g-extra .g-sub{font-size:22px;font-weight:700;letter-spacing:-.02em;line-height:1.25;margin:2px 0 0}
  #hj .g-context{background:linear-gradient(var(--accent-soft),var(--accent-soft)),var(--card)}
  #hj .g-context h2{color:var(--ink2)}
  #hj .g-extra .g-date{margin:0;font-weight:600;font-size:13px;color:var(--accent)}
  #hj .g-open{width:100%;height:40px;margin-top:14px;border:0;border-radius:999px;background:var(--card);color:var(--accent);font:600 13.5px var(--apple);cursor:pointer}
  #hj .g-facts{margin:0}
  #hj .g-facts>div{display:grid;grid-template-columns:88px minmax(0,1fr);gap:12px;padding:9px 0;border-top:1px solid var(--line)}
  #hj .g-facts dt{color:var(--ink2)}
  #hj .g-facts dd{margin:0;text-align:right;font-weight:600}
  #hj .g-extra .g-note{margin-top:4px;padding-top:10px;border-top:1px solid var(--line);font-size:13px;color:var(--ink2)}
  #hj .g-person,#hj .g-row{display:flex;width:100%;min-height:44px;padding:8px 0;border:0;border-top:1px solid var(--line);background:none;color:var(--ink);font:400 14px/1.4 var(--ui);text-align:left;cursor:pointer}
  #hj .g-person{flex-direction:column;gap:1px}
  #hj .g-row{justify-content:space-between;align-items:center;gap:12px}
  #hj .g-person b{font-weight:600}
  #hj .g-chips{display:flex;flex-wrap:wrap;gap:8px}
  #hj .g-chips button{min-height:36px;padding:0 14px;border:0;border-radius:999px;background:var(--gfill);color:var(--ink);font:500 13.5px var(--ui);cursor:pointer}
  #hj .g-extra[hidden]{display:none}
  #hj .g-dim{color:var(--ink2)}
  #hj .g-list{padding:14px 12px}
  #home#home #hj .g-list h2{padding:4px 12px 8px}
  #hj .g-rows{position:relative;max-height:220px;overflow-x:hidden;overflow-y:auto;-webkit-mask-image:linear-gradient(transparent,#000 var(--su,0px),#000 calc(100% - var(--giu,0px)),transparent);mask-image:linear-gradient(transparent,#000 var(--su,0px),#000 calc(100% - var(--giu,0px)),transparent)}
  #hj .g-list button{display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;min-height:44px;padding:6px 12px;border:0;border-radius:12px;background:none;color:var(--ink);font:500 14px/1.3 var(--ui);text-align:left;cursor:pointer}
  #hj .g-list button span+span{flex:none;font-variant-numeric:tabular-nums}
  #hj .g-list button:hover{background:var(--accent-soft)}
  #hj .g-list button.on{background:var(--accent);color:var(--accent-ink);font-weight:600}
  #hj .g-word{grid-column:1/-1;padding:14px 20px 16px;font:400 14px/1.5 var(--ui);min-width:0}
  #hj .g-word[hidden]{display:none}
  #hj .g-whead{display:flex;align-items:center;gap:10px}
  #hj .g-count{margin-left:auto;font-size:13px;color:var(--ink2);font-variant-numeric:tabular-nums}
  #hj .g-whead .g-navs{margin-left:0}
  #hj .g-word p{margin:4px 0 0}
  #hj .g-side .g-wl{display:block;min-height:48px;margin:6px 0 0;padding:0;border:0;background:none;font:400 36px/1.3 var(--greek);color:var(--accent);cursor:pointer}
  #hj .g-side .g-wl[lang="he"]{font-family:var(--hebrew)}
  #hj .g-word .g-link{margin-top:8px}
/* computer e tablet: le nove epoche stanno sempre tutte, distribuite su tutta la larghezza (scorre solo sul telefono) */
@media (min-width:761px){
  #hj .g-thread{grid-template-columns:repeat(9,minmax(0,1fr))}
  #hj .g-era{align-items:center;text-align:center;padding:0 3px 6px}
}
@media (min-width:761px){
  body.home-g #home#home #hj{margin-top:22px}
  #hj .g-thread{margin-bottom:24px}
  #hj .g-cols{gap:22px}
  #hj .g-side{gap:20px}
}
@media (max-width:760px){
  #hj .g-thread{margin-bottom:10px}
}
@media (min-width:761px) and (max-width:999px){
  #hj .g-era{font-size:12px}
  #hj .g-side{display:block;columns:2;column-gap:16px}
  #hj .g-side>*{display:block;width:100%;margin:0 0 16px;break-inside:avoid;box-sizing:border-box}
  #hj .g-side>[hidden]{display:none}
}
@media (min-width:1000px){
  #hj .g-cols{grid-template-columns:minmax(0,1.75fr) minmax(340px,1fr)}
  #hj .g-main{grid-column:1;align-self:start;height:clamp(500px,calc(100vh - 220px),860px);height:clamp(500px,calc(100dvh - 220px),860px)}
  #hj .g-side{grid-column:2;grid-template-columns:minmax(0,1fr);grid-auto-rows:max-content;align-self:start;height:clamp(500px,calc(100vh - 220px),860px);height:clamp(500px,calc(100dvh - 220px),860px);overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;border-radius:24px;-webkit-mask-image:linear-gradient(#000 calc(100% - 36px),transparent);mask-image:linear-gradient(#000 calc(100% - 36px),transparent);padding-bottom:36px;box-sizing:border-box}
}
@media (max-width:760px){
  body.home-g #home .htop{margin-bottom:12px}
  #hj .g-thread{margin-inline:calc(50% - 50vw)}
  #hj .g-cols{grid-template-columns:minmax(0,1fr);gap:12px}
  #hj .g-main{min-height:0;height:clamp(360px,calc(100vh - 390px),620px);height:clamp(360px,calc(100dvh - 390px),620px);padding:20px 18px 16px}
  #hj .g-text{overscroll-behavior:auto;min-height:100px}
  #hj .g-side{grid-template-columns:minmax(0,1fr);gap:12px}
}`;
document.head.append(css);

addEventListener('online',()=>{memoria.forEach((t,k)=>{if(t.errore)memoria.delete(k);});disegna();});
addEventListener('resize',()=>{clearTimeout(disegna.t);disegna.t=setTimeout(()=>{disegna();if(innerWidth!==centra.w){centra.w=innerWidth;centra();}},120);});
new MutationObserver(()=>requestAnimationFrame(disegna)).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
/* se la home era gia' stata disegnata prima che questo file arrivasse */
if(S.home&&B.length)renderHome();
})();
