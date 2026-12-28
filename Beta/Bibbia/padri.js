/* Padri apostolici: libreria e lettura */
(()=>{
const BASE='../contenuti/commentari/padri-apostolici/',CASSA='bibbia-padri-v1';
const G=[['Insegnamenti','#b4532a',['didache','barnaba','a-diogneto']],['Roma','#2b4c9b',['1-clemente','2-clemente']],
['Ignazio','#11695f',['efesini','magnesii','tralliani','romani','filadelfiesi','smirnesi','policarpo'].map(x=>'ignazio-'+x)],
['Smirne e Asia','#8a2846',['policarpo-filippesi','martirio-policarpo','papia-frammenti']],['Erma','#96690f',['erma-visioni','erma-precetti','erma-similitudini']]];
const T={'didache':['Didaché','Dottrina dei dodici apostoli','Anonimo'],'barnaba':['Barnaba','Lettera','Pseudo-Barnaba'],'a-diogneto':['A Diogneto','Lettera','Anonimo'],
'1-clemente':['1 Clemente','Ai Corinzi','Clemente'],'2-clemente':['2 Clemente','Omelia antica','Attribuita'],'policarpo-filippesi':['Filippesi','Lettera','Policarpo'],
'martirio-policarpo':['Martirio','di Policarpo','Chiesa di Smirne'],'papia-frammenti':['Papia','Frammenti','Papia'],'erma-visioni':['Visioni','Il Pastore','Erma'],'erma-precetti':['Precetti','Il Pastore','Erma'],'erma-similitudini':['Similitudini','Il Pastore','Erma']};
const titolo=id=>T[id]||[id.slice(8).replace(/^./,c=>c.toUpperCase()).replace('Policarpo','A Policarpo'),'Lettera','Ignazio'];
const ICONA='<svg viewBox="0 0 24 24" style="width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round"><path d="M5 4v16M10.500 4v16M14.500 4.500l5 15"/></svg>';
const $=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const btn=(c,x,f,l)=>{const b=$('button',c,x);b.type='button';b.onclick=f;if(l)b.setAttribute('aria-label',l);return b};
/* prima la copia salvata (subito, anche senza rete); intanto la si aggiorna in sottofondo */
const cassa=async()=>{try{return await caches.open(CASSA)}catch(e){return null}};
async function rete(p,c){const stop=new AbortController(),t=setTimeout(()=>stop.abort(),12000);
 try{const r=await fetch(BASE+p,{signal:stop.signal});if(!r.ok)throw Error(p);const copia=r.clone(),dati=await r.json();
  if(c)try{await c.put(BASE+p,copia)}catch(e){}return dati}finally{clearTimeout(t)}}
async function json(p){const c=await cassa(),m=c&&await c.match(BASE+p);
 if(m){rete(p,c).catch(()=>{});return m.json()}return rete(p,c)}
const percorsi=()=>['indice.json',...G.flatMap(x=>x[2]).map(id=>`opere/${id}.json`)];
async function scarica(b){const P=percorsi(),c=await cassa();let n=0,errori=0;
 if(!c){b.textContent='Questo browser non supporta l’uso offline';return}
 b.disabled=true;try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
 for(const p of P){try{if(!await c.match(BASE+p)){await rete(p,c);if(!await c.match(BASE+p))throw Error(p)}}catch(e){errori++}b.textContent=`Scarico… ${Math.round(++n/P.length*100)}%`}
 b.disabled=false;b.textContent=errori?'Padri apostolici: riprova':'✓ Padri apostolici scaricati'}
let giro=0;
const ricorda=v=>{try{localStorage.setItem('padri-pos',JSON.stringify(v))}catch(e){}};
const percento=p=>p>=.995?100:Math.floor(p*100);
const ultimo=()=>{try{return JSON.parse(localStorage.getItem('padri-pos'))}catch(e){return null}};
let box,indice,filtro=null;
const css=$('style');css.textContent=`
#padri{position:fixed;inset:0;z-index:1000;background:var(--bg);color:var(--ink);overflow:auto;font-family:var(--ui);padding:env(safe-area-inset-top) 0 0}
#padri :where(button){}
:where(#padri) button{font:inherit;color:inherit;border:0;background:none;cursor:pointer}
#padri .pa-w{max-width:1100px;margin:auto;padding:0 18px}#padri .pa-top{position:sticky;top:0;background:var(--bg);display:flex;gap:8px;align-items:center;padding:12px 0;z-index:1}
#padri .pa-pl{background:var(--card);border:1px solid var(--line);border-radius:99px;min-height:40px;padding:0 14px;white-space:nowrap}
#padri .pa-pl[aria-pressed=true]{background:var(--ink);color:var(--bg)}#padri .pa-x{margin-left:auto}
#padri h1{font-size:26px;margin:8px 0 14px}#padri .pa-chips{display:flex;gap:8px;overflow-x:auto;padding-bottom:16px}
#padri .pa-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:14px}
#padri .pa-cv{aspect-ratio:2/3;border-radius:10px;color:#fff;container-type:inline-size;display:flex;flex-direction:column;text-align:left;padding:0;overflow:hidden;box-shadow:0 8px 18px -10px rgba(0,0,0,.5)}
#padri .pa-cv span{display:flex;flex-direction:column;height:100%;box-sizing:border-box;padding:9cqw}#padri .pa-cv b{font-size:13.5cqw;letter-spacing:-.04em}#padri .pa-cv em{font-style:normal;font-size:max(10px,9cqw);margin-top:4px}#padri .pa-cv small{margin-top:auto;font-size:max(9px,8cqw);line-height:1.45}
#padri article{max-width:680px;margin:auto;font-family:var(--serif)}#padri article h2{font-size:36px;margin:20px 0 2px}#padri article h3{font-size:20px}
#padri article p{font-size:19px;line-height:1.85}#padri sup{color:var(--accent);font:700 11px var(--ui);margin-right:4px}`;
css.textContent+=`
#padri .pa-bar{padding-left:10px;padding-right:10px;position:fixed;top:0;left:0;right:0;display:flex;gap:6px;align-items:center;background:var(--bg);box-sizing:border-box;}
#padri .pa-bar::after{content:"";position:absolute;top:100%;left:0;right:0;height:36px;background:linear-gradient(var(--bg),transparent);pointer-events:none}
#padri .pa-sotto{position:fixed;left:0;right:0;bottom:0;height:calc(env(safe-area-inset-bottom) + 40px);background:linear-gradient(transparent,var(--bg));pointer-events:none}
#padri .pa-nav{display:flex;align-items:center;box-sizing:border-box}#padri .pa-fr{display:grid;place-items:center;padding:0;min-width:34px}#padri .pa-fr svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2}#padri button:disabled{opacity:.35}
#padri .pa-tit{white-space:nowrap;max-width:44vw;overflow:hidden;text-overflow:ellipsis;padding:0 4px}
#padri .pa-tondo{display:grid;place-items:center;box-sizing:border-box;min-width:46px}#padri .pa-tondo svg{width:20px;height:20px}#padri .pa-bar .pa-x{margin-left:auto}
#padri .pa-w.pa-leggi{max-width:none;padding:calc(env(safe-area-inset-top) + 66px) 0 0}#padri article{box-sizing:border-box;margin:auto}#padri article h2,#padri article h3{margin-left:0;margin-right:0}
#padri .pa-velo{position:fixed;inset:0;z-index:3;background:rgba(0,0,0,.18);display:flex;align-items:flex-end}
#padri .pa-foglio{width:100%;max-height:80%;overflow:auto;background:var(--card);border-radius:26px 26px 0 0;padding:8px 18px calc(env(safe-area-inset-bottom) + 24px);box-shadow:var(--shadow);animation:pa-su .28s ease}
#padri .pa-maniglia{width:38px;height:5px;border-radius:9px;background:var(--line);margin:0 auto 14px}#padri .pa-foglio h4{margin:0 0 12px;font-size:17px}
@keyframes pa-su{from{transform:translateY(100%)}}`;
css.textContent+=`
#padribtn,#padri .pa-bar .pa-tondo:not(.pa-x){display:inline-flex;align-items:center;justify-content:center;gap:7px;white-space:nowrap}
#bar #padribtn{padding:0 14px}#padri .pa-bar .pa-tondo:not(.pa-x){padding:0 14px}
#padri .pa-bar .pa-x{flex:none;min-width:0;border-radius:50%}
@media(min-width:761px){.pa-nome{display:none}#bar #padribtn,#padri .pa-bar .pa-tondo:not(.pa-x){padding:0 10px}}`;
css.textContent+=`
#padri article,#padri article *{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}
#padri article sup{-webkit-user-select:none;user-select:none}#padri article ::selection{background:var(--accent-soft)}
#padri article p{font-family:var(--read);font-size:var(--fs);line-height:var(--lh,1.72)}
#padri .pa-v{border-radius:5px;cursor:pointer;-webkit-box-decoration-break:clone;box-decoration-break:clone}
#padri .pa-v[data-hl=yellow]{background:var(--hl-yellow)}#padri .pa-v[data-hl=green]{background:var(--hl-green)}#padri .pa-v[data-hl=blue]{background:var(--hl-blue)}#padri .pa-v[data-hl=pink]{background:var(--hl-pink)}
#padri .pa-v.pa-scelto:not([data-hl]){background:var(--accent-soft)}
#padri .pa-v[data-bm] sup{text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:3px}
#padri .pa-fila{display:flex;gap:6px;align-items:center;flex:1;min-width:0;overflow-x:auto;scrollbar-width:none}#padri .pa-fila>*{flex:none}#padri .pa-fila .pa-pl{height:40px}
#padri .pa-bar .pa-tondo.pa-icona{min-width:0;border-radius:50%}#padri .pa-icona svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round}
#padri .pa-velo.pa-chiaro{background:transparent}
#padri .pa-azioni{display:flex;gap:8px;margin-bottom:14px}#padri .pa-azioni button{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px}
#padri .pa-azioni svg,#padri .pa-etichetta svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round}
#padri .pa-colori{display:flex;align-items:center;gap:12px}#padri .pa-colori span{margin-right:auto;color:var(--ink2);font-size:14px}
#padri .pa-sw{width:36px;height:36px;border-radius:50%;border:1px solid var(--line);padding:0}#padri .pa-sw[aria-pressed=true]{box-shadow:0 0 0 2px var(--card),0 0 0 4px var(--ink)}
#padri .pa-voce{display:block;width:100%;text-align:left;padding:12px 0;border-top:1px solid var(--line)}#padri .pa-voce b{display:flex;align-items:center;gap:8px;font-size:15px}
#padri .pa-voce>span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:var(--ink2);font-size:14px;line-height:1.45;margin-top:3px}
#padri .pa-punto{width:10px;height:10px;border-radius:50%}#padri .pa-etichetta{color:var(--accent);display:flex;margin-left:auto}
#padri .pa-vuoto{color:var(--ink2);line-height:1.5}
body.pa-aperto #scrim{z-index:1001}body.pa-aperto #pop{z-index:1002}
#padri .pa-w.pa-leggi.pa-lib{max-width:1100px;padding-left:18px;padding-right:18px}
#padri .pa-cv{position:relative}#padri .pa-perc{position:absolute;right:6cqw;bottom:8cqw;font-style:normal;font-weight:700;font-size:max(9px,8cqw);line-height:1;padding:4px 5px;border-radius:99px;background:rgba(255,255,255,.22)}
#padri{overscroll-behavior:contain;-webkit-overflow-scrolling:touch}body.pa-aperto{overflow:hidden;overscroll-behavior:none}
#padri .pa-bar{z-index:2}#padri .pa-lib h1{margin-top:22px}
#padri .pa-fila{padding:14px 10px;margin:-14px -10px}
@media(min-width:761px){
#padri{z-index:79}
#padri .pa-sopra{position:fixed;top:0;left:0;right:0;height:92px;z-index:2;background:linear-gradient(var(--bg) 66px,color-mix(in srgb,var(--bg) 82%,transparent) 72px,color-mix(in srgb,var(--bg) 45%,transparent) 79px,color-mix(in srgb,var(--bg) 14%,transparent) 86px,transparent);pointer-events:none}
#padri .pa-sotto{display:none}
body.pa-aperto .pop{z-index:1002}
body.pa-aperto #bar#bar #pl{visibility:visible}
body.pa-aperto #bar#bar #navpill,body.pa-aperto #bar#bar>#gbrand#gbrand#gbrand#gbrand#gbrand#gbrand{display:none!important}
body.pa-aperto #psw#psw:not(.esce)::before{opacity:0!important}
body.pa-aperto #psw#psw>button{color:var(--ink2)!important;font-weight:600!important}
body.pa-aperto #bar#bar #pcap>#padribtn{color:var(--accent)!important}
#pa-sin .pa-fila{display:flex;gap:8px;align-items:center}
body #bar#bar #pa-sin button{display:inline-flex!important;align-items:center;justify-content:center;width:auto;min-width:40px;height:40px!important;margin:0;padding:0;border:0!important;border-radius:999px;background:var(--card)!important;box-shadow:0 0 0 1px rgba(0,0,0,.04),0 6px 22px rgba(0,0,0,.07)!important;color:var(--ink2);font:600 13.5px var(--ui)!important;white-space:nowrap;cursor:pointer}
body #bar#bar #pa-sin .pa-pl{padding:0 16px}
body #bar#bar #pa-sin .pa-icona{width:40px}
body #bar#bar #pa-sin svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#pa-sin .pa-nav{display:flex;align-items:center;height:40px;border-radius:999px;background:var(--card);box-shadow:0 0 0 1px rgba(0,0,0,.04),0 6px 22px rgba(0,0,0,.07)}
body #bar#bar #pa-sin .pa-nav button{background:transparent!important;box-shadow:none!important}
body #bar#bar #pa-sin .pa-tit{color:var(--ink);padding:0 6px}
body #bar#bar #pa-sin button:disabled{opacity:.35}
#pa-sin .pa-fila.pa-isola{gap:0;box-sizing:border-box;height:40px;padding:0 4px;border-radius:999px;background:var(--card);box-shadow:0 0 0 1px rgba(0,0,0,.04),0 6px 22px rgba(0,0,0,.07)}
body #bar#bar #pa-sin .pa-isola button{height:32px!important;min-height:0;background:transparent!important;box-shadow:none!important}
body #bar#bar #pa-sin .pa-isola .pa-icona{width:32px;min-width:32px}
body #bar#bar #pa-sin .pa-isola .pa-vai{gap:9px;padding:0 12px 0 2px;text-align:left}
#pa-sin .pa-tondino{width:28px;height:28px;border-radius:50%;flex:none}
#pa-sin .pa-due{display:flex;flex-direction:column}
#pa-sin .pa-due b{font:650 13px/16px var(--ui);color:var(--ink)}
#pa-sin .pa-due small{font:500 11px/13px var(--ui);color:var(--ink2)}
#pa-sin .pa-sep{width:1px;height:20px;margin:0 2px;background:var(--line);flex:none}
#pa-sin .pa-isola .pa-nav{height:32px;background:transparent;box-shadow:none}
body #bar#bar #pa-sin .pa-isola .pa-fr{display:none!important}
body #bar#bar #pa-sin .pa-isola .pa-tit{padding:0 12px}
#padri .pa-latovelo{position:fixed;inset:0;z-index:3}
#padri .pa-lato{position:fixed;z-index:4;left:12px;bottom:12px;width:288px;display:flex;flex-direction:column;overflow:hidden;border-radius:28px;background:var(--card);box-shadow:0 0 0 1px rgba(0,0,0,.04),0 6px 22px rgba(0,0,0,.07);animation:pa-lato .5s cubic-bezier(.32,.72,0,1)}
#padri .pa-lato .navhead{position:static;flex:none;background:var(--card);padding:12px 14px 8px;cursor:default}
#padri .pa-lato .navhead::before{display:none}
#padri .pa-lato .seg{display:flex;width:100%}#padri .pa-lato .seg>button{flex:1;height:30px;font:600 13.5px var(--ui)}
#padri .pa-latolista{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding-bottom:12px}
#padri .pa-latolista .books{padding-bottom:0}#padri .pa-latolista .chips{grid-template-columns:repeat(5,1fr)}
#padri .pa-salvati{padding:4px 12px 12px}}
@keyframes pa-lato{from{transform:translateX(calc(-100% - 24px))}}
@media(min-width:761px) and (max-width:1180px){#padri .pa-lato{width:340px}#padri .pa-latovelo{background:rgba(0,0,0,.18)}}
@media(prefers-reduced-motion:reduce){#padri .pa-lato{animation:none}}
#padri .pa-velo,#padri .pa-foglio{overscroll-behavior:contain}#padri:has(.pa-velo){overflow:hidden}
@media(min-width:761px){
#padri .pa-w.pa-leggi.pa-lib{max-width:1160px;padding-left:40px;padding-right:40px}
#padri .pa-bar.pa-libbar{padding-left:max(40px,calc((100% - 1080px)/2))!important;padding-right:max(40px,calc((100% - 1080px)/2))!important}
#padri .pa-g{grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:20px}
#padri .pa-velo{justify-content:center}#padri .pa-foglio{max-width:560px;border-radius:26px;margin-bottom:24px;max-height:70%}}`;
/* fondo pagina, come in Bibbia: sul telefono qui non c'è la barra in basso, resta solo il respiro sotto l'ultimo pulsante */
css.textContent+=`
#padri .pa-w.pa-leggi .pager,#padri .pa-w.pa-leggi.pa-lib{padding-bottom:calc(40px + env(safe-area-inset-bottom))}
@media(min-width:761px){#padri .pa-w.pa-leggi .pager,#padri .pa-w.pa-leggi.pa-lib{padding-bottom:calc(72px + env(safe-area-inset-bottom))}}`;
css.textContent+=`
#padri .pa-foglio .chips,#padri .pa-foglio .vpickhead{margin-left:-10px;margin-right:-10px}
#padri .pa-v.pa-flash{animation:verseflash 1.3s ease-out forwards}#padri .pa-v.pa-flash[data-hl]{animation-name:verseflashline;text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:4px}`;
css.textContent+=`
#padri .pa-bar .pa-chiudi{flex:none;display:grid;place-items:center;width:44px;height:44px;margin-left:auto;padding:0;border-radius:999px;background:var(--bg2);color:var(--ink2)}
#padri .pa-chiudi svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}
#padri .pa-fila .pa-vai{flex:0 1 auto;min-width:0;display:flex;align-items:center;gap:9px;height:40px;padding:0 14px 0 6px;border-radius:999px;text-align:left}
#padri .pa-vai .pa-tondino{width:28px;height:28px;border-radius:50%;flex:none}
#padri .pa-vai .pa-due{display:flex;flex-direction:column;min-width:0}
#padri .pa-vai :where(b,small){white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#padri .pa-vai b{font:650 13px/16px var(--ui)}#padri .pa-vai small{font:500 11px/13px var(--ui);color:var(--ink2)}
#padri .pa-bar .pa-tondo.pa-segni{gap:7px;padding:0 14px;border-radius:999px}
@media(max-width:379px){#padri .pa-libbar .pa-tondino{display:none}#padri .pa-fila .pa-vai{padding:0 12px}#padri .pa-bar .pa-tondo.pa-segni{padding:0 10px}}`;
/* sfumature: l'opacità cala lungo una curva morbida, così non si vede dove finiscono */
const velatura=verso=>`linear-gradient(${verso},${[[100,0],[95,10],[84,22],[68,35],[50,48],[32,62],[17,75],[6,88]].map(([a,p])=>`color-mix(in srgb,var(--bg) ${a}%,transparent) ${p}%`).join(',')},transparent)`;
css.textContent+=`
#padri .pa-bar::after{height:48px;background:${velatura('to bottom')}}
#padri .pa-sotto{height:calc(env(safe-area-inset-bottom) + 48px);background:${velatura('to top')}}
/* sul telefono la riga che scorre si ferma prima della X e si dissolve ai lati, invece di essere tagliata */
@media(max-width:760px){#padri .pa-bar .pa-fila{margin-right:-4px;padding-right:4px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 var(--sx,0px),#000 calc(100% - var(--dx,0px)),transparent);mask-image:linear-gradient(90deg,transparent,#000 var(--sx,0px),#000 calc(100% - var(--dx,0px)),transparent)}}`;
document.head.append(css);
/* scorrimento col dito, con le stesse soglie della Bibbia */
function dito(el){let x=null,y=0,t=0;
 el.addEventListener('touchstart',e=>{x=e.touches.length===1&&!e.target.closest('.pa-bar,.pa-velo,.pa-lato,.pa-latovelo')?e.touches[0].clientX:null;if(x!=null){y=e.touches[0].clientY;t=Date.now()}},{passive:true});
 el.addEventListener('touchend',e=>{if(x==null)return;const p=e.changedTouches[0],dx=p.clientX-x,dy=p.clientY-y;x=null;
  if(salta&&Date.now()-t<600&&Math.abs(dx)>85&&Math.abs(dy)<45&&!String(getSelection()).length)salta(dx<0?1:-1)},{passive:true})}
function apri(){if(!box){box=$('div');dito(box);box.addEventListener('scroll',()=>{clearTimeout(pausa);pausa=setTimeout(annota,250)},{passive:true});box.id='padri';box.setAttribute('role','dialog');box.setAttribute('aria-label','Padri apostolici');document.body.append(box)}box.hidden=false;box.style.display='';document.body.classList.add('pa-aperto');firma=aspetto();libreria()}
const chiudi=()=>{annota();lettura=null;svuota();giro++;box.style.display='none';box.querySelectorAll('.pa-velo,.pa-lato,.pa-latovelo').forEach(x=>x.remove());document.body.classList.remove('pa-aperto');chiudiPannelli()};
function pagina(){annota();lettura=null;svuota();salta=null;vista=null;
 chiudiLato();box.querySelectorAll('.pa-velo').forEach(chiudiFoglio);[...box.children].forEach(x=>{if(!x.dataset.via)x.remove()});box.scrollTop=0;const w=$('div','pa-w'),top=$('div','pa-top');w.append(top);box.append(w);return [w,top]}
async function libreria(){const mio=++giro;const[w]=pagina();w.textContent='';const top=barra();top.classList.add('pa-libbar');w.classList.add('pa-leggi','pa-lib');const fila=$('div','pa-fila');fila.append(tastoSegni(),tastoAspetto());top.append(fila,chiusura());inAlto(top);vista=()=>libreria();misura(w);
 w.append($('h1',null,'Padri apostolici'));
 const chips=$('div','pa-chips'),g=$('div','pa-g');
 [['Tutti'],...G].forEach(([n])=>{const k=n==='Tutti'?null:n,b=btn('pa-pl',n,()=>{filtro=k;libreria()});b.setAttribute('aria-pressed',filtro===k);chips.append(b)});
 const attesa=indice?null:skelCopertine(G.filter(x=>!filtro||x[0]===filtro).reduce((n,x)=>n+x[2].length,0));
 if(attesa)w.append(chips,attesa);
 try{indice=indice||Object.fromEntries((await json('indice.json')).opere.map(o=>[o.id,o]))}catch(e){if(attesa)attesa.replaceWith($('p',null,'Non riesco a caricare i libri. Controlla la connessione e riprova.'));return}
 if(mio!==giro)return;
 const u=ultimo();if(u&&indice[u.id]){const t=titolo(u.id)[0],vai=()=>leggi(u.id,u.i,null,true);
  /* cerchio del colore dell'opera, titolo e quanto letto: su tablet e computer nell'isola con i segnalibri, sul telefono da solo */
  const b=btn('pa-vai','',vai,`Riprendi: ${t}`),c=$('i','pa-tondino'),d=$('span','pa-due'),p=punto(u.id);
  c.style.background=(G.find(x=>x[2].includes(u.id))||[])[1]||'var(--accent)';
  d.append($('b',null,t),$('small',null,p&&p.p!=null?`Riprendi · ${percento(p.p)}%`:'Riprendi'));b.append(c,d);
  if(sinistra()){const isola=q('#pa-sin .pa-fila');isola.classList.add('pa-isola');isola.prepend(b,$('i','pa-sep'))}
  else fila.prepend(copia('#navpill',b,['backgroundColor','boxShadow']))}
 if(!sinistra())sfumaFila(fila);
 if(attesa)attesa.remove();
 G.filter(x=>!filtro||x[0]===filtro).forEach(([,col,ids])=>ids.filter(id=>indice[id]).forEach(id=>{const t=titolo(id),pos=punto(id),b=btn('pa-cv','',()=>leggi(id,pos?pos.i:0,null,true)),s=$('span'),m=$('small');b.style.background=col;
  m.append(t[2],$('br'),indice[id].data||'');s.append($('b',null,t[0]),$('em',null,t[1]),m);b.append(s);
  if(pos&&pos.p!=null){const pc=percento(pos.p),e=$('i','pa-perc',pc+'%');e.setAttribute('aria-label',`Letto al ${pc}%`);b.append(e)}g.append(b)}));
 w.append(chips,g)}
/* skeleton: ricalcano la pagina che sta arrivando (stile .skeleton dell'app) */
css.textContent+=`
#padri .pa-sk-cv{aspect-ratio:2/3;border-radius:10px;background:var(--gfill);container-type:inline-size;display:flex;flex-direction:column;overflow:hidden}
#padri .pa-sk-cv>div{display:flex;flex-direction:column;height:100%;box-sizing:border-box;padding:9cqw}
#padri .pa-sk-cv i{display:block;flex:none;height:8cqw;border-radius:99px;margin-bottom:6cqw}#padri .pa-sk-cv i:first-child{height:13cqw}#padri .pa-sk-cv i:nth-child(3){margin-top:auto}
#padri .pa-sk-riga{display:flex;align-items:center;height:calc(var(--fs,19px)*var(--lh,1.72))}
#padri .pa-sk-riga i{display:block;height:calc(var(--fs,19px)*.62);border-radius:6px}
#padri .pa-sk-testa{display:block;border-radius:8px}`;
const barretta=(larga,c)=>{const e=$('i','skeleton'+(c?' '+c:''));e.style.width=larga;return e};
function skelCopertine(quante){const g=$('div','pa-g');g.setAttribute('aria-busy','true');g.setAttribute('aria-label','Caricamento');
 for(let k=0;k<quante;k++){const cv=$('div','pa-sk-cv'),d=$('div');d.append(barretta(k%3?'78%':'62%'),barretta('54%'),barretta('46%'),barretta('34%'));cv.append(d);g.append(cv)}return g}
/* titolo dell'opera, capitolo e righe di testo, con margini e grandezze della lettura vera */
function skelLettura(){const a=copia('#chapter',$('article'),['paddingLeft','paddingRight','paddingTop','maxWidth']);a.setAttribute('aria-busy','true');a.setAttribute('aria-label','Caricamento');
 const testa=(w,h,m)=>{const e=barretta(w,'pa-sk-testa');e.style.height=h;e.style.margin=m;a.append(e)};
 testa('30%','12px','0 0 14px');testa('52%','34px','0 0 12px');testa('22%','13px','0 0 30px');testa('44%','20px','0 0 18px');
 [96,100,92,98,88,100,95,61,0,97,100,90,99,93,48].forEach(w=>{const r=$('div','pa-sk-riga');if(w)r.append(barretta(w+'%'));a.append(r)});return a}
/* la lettura copia gli stili veri della Bibbia, così segue tema, font e grandezza scelti */
const q=x=>document.querySelector(x);
const TESTO=['fontFamily','fontSize','fontWeight','fontStyle','lineHeight','letterSpacing','textTransform','color','marginTop','marginBottom','textAlign'];
const PILLOLA=['backgroundColor','borderTopWidth','borderTopStyle','borderTopColor','borderRadius','boxShadow','height','paddingLeft','paddingRight','fontFamily','fontSize','fontWeight','color','backdropFilter'];
function copia(da,a,p){const e=typeof da==='string'?q(da):da;if(!e)return a;const c=getComputedStyle(e);p.forEach(k=>a.style[k]=c[k]);
 if(p.includes('borderTopWidth')){a.style.borderWidth=c.borderTopWidth;a.style.borderStyle=c.borderTopStyle;a.style.borderColor=c.borderTopColor}return a}
function freccia(id,segno,f,l){const b=btn('pa-fr','',f,l),o=q('#'+id);if(o&&o.querySelector('svg'))b.append(o.querySelector('svg').cloneNode(true));else b.textContent=segno;return copia(o,b,['width','height','color'])}
/* secondo passo, identico alla Bibbia (stesse classi, quindi stessi colori): «‹ Capitoli», «Apri capitolo» e i versetti */
function sceltaVersetto(id,k,o,torna){const c=o.capitoli[k],t=`${titolo(id)[0]} ${c.n??k+1}`,testa=$('div','vpickhead'),g=$('div','chips vchips');
 testa.append(btn('vpback','‹ Capitoli',torna,'Torna ai capitoli'),$('span','vptitle',t),btn('vpgo','Apri capitolo',()=>leggi(id,k)));
 c.versetti.forEach(v=>g.append(btn('',v.n,()=>leggi(id,k,v.n),`${t} versetto ${v.n}`)));return[testa,g]}
function tendina(o,i,id){const[,f]=foglio(titolo(id)[0]),w=$('div');f.append(w);
 const capitoli=()=>{const g=$('div','chips');
  o.capitoli.forEach((c,k)=>g.append(btn(k===i?'on':'',c.n??k+1,()=>{w.replaceChildren(...sceltaVersetto(id,k,o,capitoli));f.scrollTop=0},`${titolo(id)[0]} capitolo ${k+1}`)));
  w.replaceChildren(g)};
 capitoli()}
/* la sfumatura ai lati compare solo dove c'è altro da scorrere */
function sfumaFila(f){const agg=()=>{const resto=f.scrollWidth-f.clientWidth-f.scrollLeft;
  f.style.setProperty('--sx',Math.min(32,Math.max(0,f.scrollLeft))+'px');f.style.setProperty('--dx',Math.min(48,Math.max(0,resto))+'px')};
 f.addEventListener('scroll',agg,{passive:true});agg();document.fonts&&document.fonts.ready.then(agg)}
/* barra: stessi margini di quella della Bibbia, compreso il comando «Abbassa la barra» */
function barra(){const bar=$('div','pa-bar');copia('#bar',bar,['paddingTop','paddingBottom','height','boxSizing','alignItems']);return bar}
/* il testo parte dove parte in Bibbia: 66px più il margine alto di #chapter, che comprende già la tacca */
const misura=w=>{w.style.paddingTop='66px'};
/* la X è quella delle tendine di Storia */
function chiusura(){const x=btn('pa-x pa-chiudi','',chiudi,'Chiudi');x.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';return x}
const svg=(c,d)=>{const e=$('span',c);e.setAttribute('aria-hidden','true');e.innerHTML=`<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;return e};
/* fine capitolo: gli stessi pulsanti della Bibbia; dopo l'ultimo capitolo si passa all'opera seguente */
function vicino(id,i,n,d){if(i+d>=0&&i+d<n)return{id,i:i+d};const ids=G.flatMap(x=>x[2]),o=ids[ids.indexOf(id)+d];
 return o&&indice&&indice[o]?{id:o,i:d>0?0:indice[o].capitoli-1}:null}
const nome=v=>`${titolo(v.id)[0]} ${v.i+1}`;
let salta=null;
async function leggi(id,i,al,riprendi){const mio=++giro;let o=letti[id];const[w,top]=pagina();if(!o){w.classList.add('pa-leggi');misura(w);top.className='pa-bar';copia('#bar',top,['paddingTop','paddingBottom','height','boxSizing','alignItems']);w.append(skelLettura())}
 top.append(btn('pa-pl','Libreria',libreria),...(sinistra()?[]:[chiusura()]));
 try{if(!o)o=letti[id]=await json(`opere/${id}.json`)}catch(e){if(mio!==giro)return;w.lastChild.remove();w.append($('p',null,'Non riesco a caricare questo libro. Controlla la connessione e riprova.'));return}
 if(mio!==giro)return;
 const n=o.capitoli.length;i=Math.max(0,Math.min(n-1,i));const c=o.capitoli[i],t=titolo(id);ricorda({id,i});
 w.textContent='';w.classList.add('pa-leggi');
 const bar=barra();
 const pill=copia('#navpill',$('div','pa-nav'),PILLOLA);
 const prev=freccia('prev','‹',()=>leggi(id,i-1),'Capitolo precedente'),next=freccia('next','›',()=>leggi(id,i+1),'Capitolo successivo');prev.disabled=!i;next.disabled=i===n-1;
 const tit=copia('#titlebtn',btn('pa-tit',`${t[0]} ${c.n??i+1}`,()=>sinistra()?lato('libri',id,i):tendina(o,i,id),'Scegli il capitolo'),['fontFamily','fontSize','fontWeight','color']);
 pill.append(prev,tit,next);
 const lib=copia('#navpill',btn('pa-tondo','',libreria,'Libreria'),PILLOLA);lib.innerHTML=ICONA+'<span class="pa-nome">Libreria</span>';lib.style.padding=innerWidth<761?'0 14px':'0 12px';if(q('#padribtn'))['fontSize','fontWeight','color','letterSpacing'].forEach(k=>lib.style[k]=getComputedStyle(q('#padribtn'))[k]);
 const segni_=tastoSegni();if(!sinistra())['fontSize','fontWeight','color','letterSpacing'].forEach(k=>segni_.style[k]=lib.style[k]);
 const fila=$('div','pa-fila');fila.append(pill,lib,segni_,tastoAspetto());bar.append(fila,chiusura());
 const a=copia('#chapter',$('article'),['paddingLeft','paddingRight','paddingTop','maxWidth']);
 const r=q('#chapter');const metti=(el,da)=>{a.append(copia(da,el,TESTO));return el};
 metti($('div',null,'Padri apostolici'),r&&r.firstElementChild);
 metti($('h2',null,t[0]),'#chapter h1');
 metti($('div',null,`Capitolo ${c.n??i+1}`),r&&r.querySelector('h1')&&r.querySelector('h1').nextElementSibling);
 if(c.titolo)metti($('h3',null,c.titolo),'#chapter h2.sec');
 const p=metti($('p'),'#chapter .para');
 c.versetti.forEach(v=>{const k=`${id}:${i}:${v.n}`,riga=$('span','pa-v');riga.dataset.k=k;
  riga.append(copia('#chapter sup.vn',$('sup',null,v.n),['fontFamily','fontSize','fontWeight','color','marginRight','verticalAlign']),v.testo);segna(riga);
  riga.onclick=()=>{if(getSelection().isCollapsed)versetto(riga,{k,id,i,r:`${t[0]} ${c.n??i+1},${v.n}`,n:v.n,testo:v.testo})};
  p.append(riga,' ')});
 inAlto(bar);w.append(a);
 /* la barra ha già il margine della tacca: lo spazio sopra il testo si misura su di lei */
 misura(w);
 if(!sinistra())sfumaFila(fila);
 vista=()=>leggi(id,i);
 const dopo=vicino(id,i,n,1),prima=vicino(id,i,n,-1),pg=$('div','pager');
 if(dopo){const b=btn('pg-next','',()=>leggi(dopo.id,dopo.i)),sp=$('span');sp.append($('small',null,'Continua con'),$('b',null,nome(dopo)));b.append(sp,svg('pg-arr','M5 12h14M13 6l6 6-6 6'));pg.append(b)}
 if(prima)pg.append(btn('pg-prev','‹\u00a0 '+nome(prima),()=>leggi(prima.id,prima.i),'Capitolo precedente: '+nome(prima)));
 w.append(pg);salta=d=>{const v=d>0?dopo:prima;if(v)leggi(v.id,v.i)};
 const pos=riprendi&&punto(id);
 if(pos&&pos.i===i&&pos.v!=null){const el=[...p.children].find(x=>x.dataset.k===`${id}:${i}:${pos.v}`);if(el)box.scrollTop+=el.getClientRects()[0].top-pos.o}
 lettura={id,i,n,p};
 if(al!=null){const el=[...p.children].find(x=>x.dataset.k===`${id}:${i}:${al}`);if(el){if(al!==c.versetti[0].n)el.scrollIntoView({block:'center'});el.classList.add('pa-flash');setTimeout(()=>el.classList.remove('pa-flash'),1400)}}
 annota()}
/* segnalibri ed evidenziazioni dei Padri: separati da quelli biblici, ma dentro le preferenze dell'app */
const segni=()=>store.padri||(store.padri={});
function segna(el){const s=segni()[el.dataset.k]||{};if(s.hl)el.dataset.hl=s.hl;else delete el.dataset.hl;if(s.bm)el.dataset.bm='1';else delete el.dataset.bm}
function scrivi(x,cambio){const P=segni(),s={...P[x.k],...cambio,r:x.r,t:x.testo.slice(0,140),q:Date.now()};
 if(s.hl||s.bm)P[x.k]=s;else delete P[x.k];save()}
function foglio(titoloFoglio){const velo=$('div','pa-velo'),f=$('div','pa-foglio');velo.onclick=e=>{if(e.target===velo)velo.chiudi()};
 velo.chiudi=()=>chiudiFoglio(velo);f.append($('div','pa-maniglia'),$('h4',null,titoloFoglio));velo.append(f);box.append(velo);trascina(velo,f);return [velo,f]}
/* le finestre si chiudono con l'effetto con cui si aprono, al contrario; mentre escono non ricevono tocchi */
function uscita(velo,pan,verso,durata,curva){
 const fine=()=>{pan.remove();velo.remove()};
 if(!pan.animate||matchMedia('(prefers-reduced-motion:reduce)').matches){fine();return}
 velo.dataset.via=pan.dataset.via='1';velo.style.pointerEvents=pan.style.pointerEvents='none';
 const moto={duration:durata,easing:curva,fill:'forwards'};
 velo.animate([{backgroundColor:'transparent'}],moto);pan.animate([{transform:verso}],moto).onfinish=fine}
const chiudiFoglio=velo=>{if(!velo.dataset.via)uscita(velo,velo.firstChild,'translateY(100%)',280,'ease')};
/* la tendina si abbassa col dito, come nella Bibbia; intanto la pagina sotto resta ferma */
function trascina(velo,f){let y0=null,x0=0,dy=0,t0=0,preso=false,alto=false,yp=0;
 velo.addEventListener('touchstart',e=>{const t=e.touches[0];x0=t.clientX;y0=yp=t.clientY;dy=0;t0=Date.now();preso=false;alto=t.clientY-f.getBoundingClientRect().top<56},{passive:true});
 velo.addEventListener('touchmove',e=>{const t=e.touches[0],passo=t.clientY-yp;yp=t.clientY;
  if(y0!=null){dy=t.clientY-y0;
   if(!preso&&f.contains(e.target)&&Math.abs(dy)>8&&Math.abs(dy)>Math.abs(t.clientX-x0)&&(alto||(f.scrollTop<=0&&dy>0)))preso=true}
  if(preso){if(e.cancelable)e.preventDefault();f.style.transition='none';f.style.transform=`translateY(${Math.max(dy,0)}px)`;return}
  /* scorre solo il contenuto della tendina, mai la pagina */
  const fine=f.scrollTop+f.clientHeight>=f.scrollHeight-1;
  if(e.cancelable&&(!f.contains(e.target)||(passo>0&&f.scrollTop<=0)||(passo<0&&fine)))e.preventDefault()},{passive:false});
 const su=()=>{if(preso){const via=dy>90||(Date.now()-t0<280&&dy>35);f.style.transition='transform .2s ease';f.style.transform=via?'translateY(100%)':'';if(via)setTimeout(()=>velo.chiudi(),180)}y0=null;preso=false};
 velo.addEventListener('touchend',su);velo.addEventListener('touchcancel',su);
 velo.addEventListener('wheel',e=>{if(!f.contains(e.target))e.preventDefault()},{passive:false})}
const SEGNO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>';
const COPIA='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>';
/* tocco su un versetto: segnalibro, copia ed evidenziazione, come in Bibbia */
function versetto(el,x){const[velo,f]=foglio(x.r);el.classList.add('pa-scelto');velo.classList.add('pa-chiaro');
 velo.chiudi=()=>{el.classList.remove('pa-scelto');chiudiFoglio(velo)};
 const azioni=$('div','pa-azioni'),colori=$('div','pa-colori');
 const disegna=()=>{const s=segni()[x.k]||{};azioni.textContent='';colori.textContent='';
  const bm=btn('pa-pl','',()=>{scrivi(x,{bm:s.bm?0:1});segna(el);disegna()});bm.innerHTML=SEGNO+(s.bm?'Togli segnalibro':'Segnalibro');bm.setAttribute('aria-pressed',!!s.bm);
  const cp=btn('pa-pl','',async()=>{let ok=true;try{await navigator.clipboard.writeText(`«${x.n} ${x.testo}» — ${x.r}`)}catch(e){ok=false}cp.lastChild.textContent=ok?'Copiato':'Copia non consentita'});cp.innerHTML=COPIA+'<span>Copia</span>';
  azioni.append(bm,cp);
  const via=btn('pa-sw','×',()=>{scrivi(x,{hl:null});segna(el);disegna()},'Nessuna evidenziazione');via.setAttribute('aria-pressed',!s.hl);colori.append($('span',null,'Evidenzia'),via);
  Object.keys(HLC).forEach(c=>{const b=btn('pa-sw','',()=>{scrivi(x,{hl:c});segna(el);disegna()},'Evidenzia '+c);b.style.background=HLC[c];b.setAttribute('aria-pressed',s.hl===c);colori.append(b)})};
 disegna();f.append(azioni,colori)}
function elenco(){const[,f]=foglio('Segnalibri dei Padri'),ids=G.flatMap(x=>x[2]);
 const voci=Object.entries(segni()).map(([k,s])=>{const[id,i,n]=k.split(':');return{id,i:+i,n:+n,s}}).filter(v=>ids.includes(v.id)).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id)||a.i-b.i||a.n-b.n);
 if(!voci.length){f.append($('p','pa-vuoto','Nessun segnalibro. Tocca un versetto per aggiungerne uno o per evidenziarlo.'));return}
 voci.forEach(v=>{const b=btn('pa-voce','',()=>leggi(v.id,v.i,v.n)),r=$('b');
  if(v.s.hl){const d=$('i','pa-punto');d.style.background=HLC[v.s.hl];r.append(d)}
  r.append(v.s.r);if(v.s.bm){const m=$('span','pa-etichetta');m.innerHTML=SEGNO;r.append(m)}
  b.append(r,$('span',null,v.s.t));f.append(b)})}
function tastoSegni(){const b=copia('#navpill',btn('pa-tondo pa-icona','',()=>sinistra()?lato('salvati',lettura&&lettura.id,lettura&&lettura.i):elenco(),'Segnalibri dei Padri'),PILLOLA);b.innerHTML=SEGNO;
 if(sinistra())return quadrato(b);
 /* sul telefono porta anche la scritta */
 b.classList.add('pa-segni');b.style.padding='0 14px';b.append($('span',null,'Segnalibri'));return b}
/* la rotellina apre lo stesso pannello «Aspetto» della Bibbia: le impostazioni sono una sola cosa */
function tastoAspetto(){const b=copia('#navpill',btn('pa-tondo pa-icona','',null,'Impostazioni'),PILLOLA);b.dataset.pop='pop';b.onclick=e=>togglePop('pop',e);
 const g=q('#setbtn svg');if(g){const c=g.cloneNode(true);c.removeAttribute('class');b.append(c)}else b.textContent='Aa';return quadrato(b)}
function quadrato(b){const h=q('#navpill')&&getComputedStyle(q('#navpill')).height;b.style.width=b.style.height=parseFloat(h)?h:'40px';b.style.padding='0';return b}
function chiudiPannelli(){if(document.body.classList.contains('pop-open')){closePops();q('#scrim').classList.remove('on')}}
/* se cambiano grandezza, tema, carattere o altezza della barra, la pagina aperta si ridisegna */
const aspetto=()=>[store.set.fs,store.set.th,store.set.ac,store.set.ff,store.set.top,document.documentElement.getAttribute('data-theme')].join('|');
let firma='',vista=null,attesa=0;const letti={};
function ridisegna(){const y=box.scrollTop,v=vista;if(!v)return;Promise.resolve(v()).then(()=>{box.scrollTop=y})}
new MutationObserver(()=>{if(!box||box.style.display==='none'||aspetto()===firma)return;firma=aspetto();clearTimeout(attesa);
 attesa=setTimeout(()=>{ridisegna();document.fonts&&document.fonts.ready.then(ridisegna)},120)}).observe(document.documentElement,{attributes:true,attributeFilter:['style','data-theme']});
/* un tocco fuori dal pannello lo chiude, senza raggiungere i pulsanti nascosti sotto */
document.addEventListener('click',e=>{if(document.body.classList.contains('pa-aperto')&&e.target.id==='scrim'){e.stopPropagation();chiudiPannelli()}},true);
/* copia del testo selezionato: senza i numeri dei versetti, come in Bibbia */
document.addEventListener('copy',e=>{const s=getSelection(),a=box&&box.querySelector('article');
 if(!a||!s||s.isCollapsed||!a.contains(s.anchorNode)||!a.contains(s.focusNode))return;
 const f=s.getRangeAt(0).cloneContents();f.querySelectorAll('sup').forEach(x=>x.remove());f.querySelectorAll('div,h2,h3,p').forEach(x=>x.append('\n'));
 const t=f.textContent.split('\n').map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean).join('\n');
 if(t){e.clipboardData.setData('text/plain',t);e.preventDefault()}});
/* per ogni libro: capitolo, primo versetto in vista e quanto se n'è letto */
let lettura=null,pausa=0;
const punti=()=>store.padripos||(store.padripos={});
function punto(id){const u=ultimo();return punti()[id]||(u&&u.id===id?{i:u.i}:null)}
function annota(){clearTimeout(pausa);if(!lettura||!box||box.style.display==='none')return;
 const{id,i,n,p}=lettura,max=box.scrollHeight-box.clientHeight,letto=max>4?Math.min(1,Math.max(0,box.scrollTop/(max-4))):1;
 const bar=box.querySelector('.pa-bar'),sotto=bar?bar.getBoundingClientRect().bottom:64;
 const el=box.scrollTop>8&&[...p.children].find(x=>x.getBoundingClientRect().bottom>sotto+8);
 punti()[id]={i,p:(i+letto)/n,...(el?{v:+el.dataset.k.split(':')[2],o:Math.round(el.getClientRects()[0].top)}:{})};
 ricorda({id,i});save()}
addEventListener('pagehide',annota);document.addEventListener('visibilitychange',()=>{if(document.hidden)annota()});
/* tablet e computer: pannello a sinistra come «Libri / Salvati» della Bibbia, con gli stessi stili */
function chiudiLato(subito){if(!box)return;
 if(subito){box.querySelectorAll('.pa-lato,.pa-latovelo').forEach(x=>x.remove());return}
 const p=box.querySelector('.pa-lato:not([data-via])');
 if(p)uscita(box.querySelector('.pa-latovelo:not([data-via])'),p,'translateX(calc(-100% - 24px))',500,'cubic-bezier(.32,.72,0,1)')}
function lato(scheda,qui,cap){
 const gia=box.querySelector('.pa-lato:not([data-via])');if(gia){const stessa=gia.dataset.scheda===scheda;chiudiLato(!stessa);if(stessa)return}
 chiudiLato(true);
 const velo=$('div','pa-latovelo'),p=$('div','pa-lato'),testa=$('div','navhead'),seg=$('div','seg'),lista=$('div','pa-latolista');
 velo.onclick=()=>chiudiLato();p.setAttribute('role','dialog');p.setAttribute('aria-label','Libri dei Padri apostolici');
 p.style.top=Math.round(q('#bar').getBoundingClientRect().bottom+12)+'px';
 seg.setAttribute('role','tablist');testa.append(seg);p.append(testa,lista);
 let aperto=qui,scelto=null;
 const libri=()=>{lista.textContent='';G.forEach(([nome,,ids])=>{const ul=$('ul','books');
  ids.filter(id=>indice&&indice[id]).forEach(id=>{const n=indice[id].capitoli,li=$('li','book'+(id===qui?' on':'')),b=btn('','',()=>{const prima=b.getBoundingClientRect().top;aperto=aperto===id&&!scelto?null:id;scelto=null;libri();
     const dopo=lista.querySelector(`[data-id="${id}"]>button`);if(dopo)lista.scrollTop+=dopo.getBoundingClientRect().top-prima});
   li.dataset.id=id;b.append($('span',null,titolo(id)[0]),$('span','cnt',n+(n===1?' cap.':' capp.')));li.append(b);if(aperto===id)li.append(numeri(id,n));ul.append(li)});
  if(ul.children.length)lista.append($('div','grouplabel',nome),ul)})};
 /* capitoli del libro aperto; toccandone uno si sceglie il versetto, come in Bibbia */
 const numeri=(id,n)=>{const w=$('div','chipswrap'),g=$('div','chips');
  if(scelto){w.append(...sceltaVersetto(id,scelto.k,scelto.o,()=>{scelto=null;libri()}));return w}
  for(let k=0;k<n;k++){const o=letti[id];g.append(btn(id===qui&&k===cap?'on':'',(o&&o.capitoli[k].n)??k+1,async()=>{
    try{const o=letti[id]||(letti[id]=await json(`opere/${id}.json`));scelto={k,o};libri()}catch(e){leggi(id,k)}},`${titolo(id)[0]} capitolo ${k+1}`))}
  w.append(g);return w};
 const salvati=()=>{lista.textContent='';const ids=G.flatMap(x=>x[2]);
  const voci=Object.entries(segni()).map(([k,s])=>{const[id,i,n]=k.split(':');return{id,i:+i,n:+n,s}}).filter(v=>ids.includes(v.id)).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id)||a.i-b.i||a.n-b.n);
  if(!voci.length){const e=$('div','empty');e.append($('b',null,'Nessun versetto salvato'),$('br'),'Tocca un versetto per aggiungere un segnalibro o per evidenziarlo.');lista.append(e);return}
  const w=$('div','pa-salvati');voci.forEach(v=>{const b=btn('saved-item','',()=>leggi(v.id,v.i,v.n)),r=$('div','r');
   if(v.s.hl){const d=$('span','dot');d.style.background=HLC[v.s.hl];r.append(d)}
   r.append(v.s.r);if(v.s.bm)r.append($('span','pill','Segnalibro'));b.append(r,$('div','t',v.s.t));w.append(b)});lista.append(w)};
 const mostra=s=>{scheda=p.dataset.scheda=s;[...seg.children].forEach(b=>b.setAttribute('aria-selected',b.dataset.v===s));s==='libri'?libri():salvati()};
 [['libri','Libri'],['salvati','Salvati']].forEach(([v,t])=>{const b=btn('',t,()=>mostra(v));b.dataset.v=v;b.setAttribute('role','tab');seg.append(b)});
 box.append(velo,p);mostra(scheda);
 const on=lista.querySelector('.book.on');if(on&&scheda==='libri')centra(on)}
addEventListener('keydown',e=>{if(e.key==='Escape')chiudiLato()});
/* tablet e computer: resta la barra dell'app; i comandi dei Padri stanno a sinistra, al posto del riferimento biblico */
const sinistra=()=>q('#pl');
function svuota(){const x=q('#pa-sin');if(x)x.remove()}
function inAlto(bar){const pl=sinistra();if(!pl){box.append(bar,$('div','pa-sotto'));return}
 const sin=$('div'),fila=bar.querySelector('.pa-fila');sin.id='pa-sin';
 fila.querySelectorAll('[data-pop],[aria-label="Libreria"]').forEach(x=>x.remove());
 fila.querySelectorAll('button,.pa-nav').forEach(x=>x.removeAttribute('style'));
 const nav=fila.querySelector('.pa-nav');if(nav){fila.classList.add('pa-isola');nav.after($('i','pa-sep'))}
 sin.append(fila);pl.prepend(sin);box.append($('div','pa-sopra'),$('div','pa-sotto'))}
/* toccando una voce della barra (Home, Bibbia, Cerca, Note…) si esce dalla libreria */
const barraApp=q('#bar');
if(barraApp)barraApp.addEventListener('click',e=>{const b=e.target.closest('button');
 if(!sinistra()||!document.body.classList.contains('pa-aperto')||!b||b.closest('#pa-sin')||['padribtn','pmore','setbtn','offtop'].includes(b.id))return;chiudi()},true);
const tutto=document.getElementById('offall'),base=document.getElementById('offbtn');
if(base){const b=btn('btn rowbtn','Padri apostolici (circa 1 MB)',()=>scarica(b));b.id='offpadri';base.after(b);
 b.style.setProperty('--mi',getComputedStyle(base).getPropertyValue('--mi'));
 if(tutto)tutto.addEventListener('click',()=>scarica(b))}
const ver=document.getElementById('verbtn');
if(ver){const b=btn('ibtn pillb','',apri,'Padri apostolici');b.id='padribtn';
 b.innerHTML=ICONA+'<span class="pa-nome">Libreria</span>';const cerca=document.getElementById('searchbtn');
 if(cerca&&cerca.parentElement.id==='pcap')cerca.after(b);else ver.after(b);
 const o=$('style');o.textContent='#bar #padribtn{order:1;flex:none;min-width:40px;justify-content:center}@media(min-width:761px){#bar #padribtn{order:0}#pcap #padribtn{width:40px}}';document.head.append(o)}
})();
