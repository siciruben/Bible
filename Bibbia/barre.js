/* Barre in alto riordinate (tablet e computer, da 761px). Per tornare indietro: togliere <script src=barre.js> dalle due pagine. */
(()=>{
if(innerWidth<761)return;
const storia=location.pathname.includes('/storia/');
const $=s=>document.querySelector(s);
const css=document.createElement('style');document.head.append(css);
/* vero se la pagina subito precedente nella cronologia e' quella della Bibbia */
function daBibbia(){try{const home=new URL('../',location.href).pathname,n=window.navigation;
 let u='';if(n&&n.currentEntry){const e=n.entries()[n.currentEntry.index-1];u=e&&e.url}else if(history.length>1)u=document.referrer;
 const p=u&&new URL(u).pathname;return p===home||p===home+'index.html'}catch(e){return false}}
const sw=document.createElement('nav');sw.id='psw';
const up=storia?'../':'';
sw.className='mseg';
const cur=()=>storia?2:(document.body.classList.contains('home-on')?0:1);
/* uscendo dalla libreria dei Padri la bolla entra dal lato destro dell'isola (quello della sua icona) e scorre
   sulla voce scelta; fuori dall'isola non si vede. Si segna qui, prima che il tocco chiuda la libreria */
let lib=false;
const calma=matchMedia('(prefers-reduced-motion:reduce)');
document.addEventListener('click',e=>{lib=false;
 if(!e.target.closest||calma.matches)return;
 if(document.body.classList.contains('pa-aperto'))lib=!!e.target.closest('#psw>button');
 else if(e.target.closest('#padribtn'))esci()},true);
const posto=(b,x,w)=>({transform:`translate(${x}px,${b.offsetTop}px)`,width:w+'px',height:b.offsetHeight+'px'});
const moto={duration:420,easing:'cubic-bezier(.3,.8,.25,1)',pseudoElement:'::before'};
let uscita=null;
/* al contrario: aprendo la libreria la bolla scorre dalla voce attiva verso destra, fino a uscire dall'isola.
   La classe «esce» la tiene visibile finche' si muove (poi la libreria la nasconde) */
function esci(){const b=sw.querySelector(':scope>.on');if(!b||!b.offsetWidth||!sw.animate)return;
 ferma();sw.classList.add('esce');
 const a=uscita=sw.animate([posto(b,b.offsetLeft,b.offsetWidth),posto(b,sw.clientWidth,b.offsetWidth)],{...moto,fill:'forwards'});
 a.onfinish=()=>{if(uscita===a)ferma()}}
function ferma(){sw.classList.remove('esce');if(uscita)uscita.cancel();uscita=null}
function vola(i){const b=sw.children[i];if(!b||!b.offsetWidth||!sw.animate)return null;
 ferma();
 /* la pillola e' gia' al suo posto finale: si muove solo l'animazione */
 sw.classList.remove('sp-move');
 [['--px',b.offsetLeft],['--py',b.offsetTop],['--pw',b.offsetWidth],['--ph',b.offsetHeight]].forEach(([n,p])=>sw.style.setProperty(n,p+'px'));
 void sw.offsetWidth;sw.classList.add('sp-move');
 return sw.animate([posto(b,sw.clientWidth,b.offsetWidth),posto(b,b.offsetLeft,b.offsetWidth)],{...moto,fill:'backwards'})}
[['Home',up+'index.html'],['Bibbia',up+'index.html'],['Storia',up+'storia/index.html'],['Mappa',up+'mappa/index.html']].forEach(([t,h],i)=>{
 const x=document.createElement('button');x.type='button';x.textContent=t;
 x.onclick=()=>{
  const daLib=lib;lib=false;let attesa=0;
  if(daLib){
   /* Home e Bibbia sono in questa pagina, la Mappa non ha la barra: la bolla vola qui.
      La Storia ha la stessa barra: vola appena si apre */
   if(i===2&&!storia){try{sessionStorage.setItem('bibbia:pill-lib','1')}catch(e){}}
   else{da=i;mark();const a=vola(i);
    if(i<2&&a)a.onfinish=a.oncancel=()=>{da=null;mark()};
    if(i===3&&a)attesa=420}
  }
  /* stesso pulsante della sezione aperta: si ricomincia da capo */
  if(i===cur()){
   if(storia){window.daCapoStoria=true;try{sessionStorage.removeItem('storia:dove')}catch(e){}location.replace(location.pathname)}
   else if(i===0){showHome()}
   else go(S.bi,S.c,null,{quiet:true}).then(()=>{scrEl().scrollTop=0});
   return}
  /* nella pagina della Bibbia, Home e lettura si scambiano senza ricaricare */
  if(!storia&&i<2){if(i===0){salvaPunto();showHome()}else go(S.bi,S.c,S.v,{noHash:true,quiet:true}).then(riprendiPunto);return}
  if(storia&&i<2)try{i?sessionStorage.setItem('bibbia:lettura','1'):sessionStorage.removeItem('bibbia:lettura')}catch(e){}
  /* la pillola scorre sulla pagina nuova: le si lascia scritto da dove partire */
  if(i<3)try{sessionStorage.setItem('bibbia:pill',cur())}catch(e){}
  /* arrivati dalla Bibbia: la pagina e' ancora in memoria, si torna li' invece di ricaricarla */
  if(storia&&i===0)try{sessionStorage.setItem('bibbia:home','1')}catch(e){}
  /* come sul telefono: la pagina della Bibbia e' ancora in memoria, si torna li' senza ricaricarla */
  if(storia&&i<2&&daBibbia()){history.back();return}
  setTimeout(()=>vaiA(h),attesa)};
 sw.append(x)});
let da=null;
const mark=()=>[...sw.children].forEach((y,i)=>{const on=i===(da??cur());y.classList.toggle('on',on);on?y.setAttribute('aria-current','page'):y.removeAttribute('aria-current')});
/* arrivo da un'altra pagina: la pillola parte dalla voce di prima e scorre su quella attuale */
const arriva=()=>{let v=null,l=null;try{v=sessionStorage.getItem('bibbia:pill');sessionStorage.removeItem('bibbia:pill');
  if(storia){l=sessionStorage.getItem('bibbia:pill-lib');sessionStorage.removeItem('bibbia:pill-lib')}}catch(e){}
 da=null;
 if(l){mark();requestAnimationFrame(()=>requestAnimationFrame(()=>vola(cur())));return}
 if(v===null){mark();return}
 da=+v;mark();
 const b=sw.children[da];sw.classList.remove('sp-move');
 if(b&&b.offsetWidth){[['--px',b.offsetLeft],['--py',b.offsetTop],['--pw',b.offsetWidth],['--ph',b.offsetHeight]].forEach(([n,p])=>sw.style.setProperty(n,p+'px'));void sw.offsetWidth}
 requestAnimationFrame(()=>requestAnimationFrame(()=>{sw.classList.add('sp-move');da=null;mark()}))};
addEventListener('pageshow',arriva);
if(!storia)new MutationObserver(mark).observe(document.body,{attributes:true,attributeFilter:['class']});
let c=`body.pa-aperto #psw#psw.esce::before{opacity:.17!important}
#psw{overflow:hidden;box-sizing:border-box;height:40px;pointer-events:auto;width:max-content;max-width:none!important}
#psw#psw>button{width:clamp(68px,9vw,82px);flex:none;height:32px;min-height:0;padding:0;font:600 13.5px var(--ui);cursor:pointer}`;
const isle='0 0 0 1px rgba(0,0,0,.04),0 6px 22px rgba(0,0,0,.07)';
if(!storia){
 const bar=$('#bar'),L=document.createElement('div'),R=document.createElement('div'),cap=document.createElement('div');
 L.id='pl';R.id='pr';cap.id='pcap';
 const np=$('#navpill');np.append($('#verbtn'));$('#homebtn').style.display='none';L.append(np);
 ['searchbtn','trbtn','inkbtn','notesbtn','plansbtn'].forEach(id=>{const e=document.getElementById(id);if(e)cap.append(e)});
 const more=document.createElement('button');more.id='pmore';more.type='button';more.setAttribute('aria-label','Altri strumenti');
 more.innerHTML='<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';
 const menu=document.createElement('div');menu.id='pmenu';menu.hidden=true;
 [['Scarica per uso offline','offtop'],['Aspetto e impostazioni','setbtn']].forEach(([t,id])=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=e=>{e.stopPropagation();menu.hidden=true;document.getElementById(id).click()};menu.append(b)});
 more.onclick=e=>{e.stopPropagation();menu.hidden=!menu.hidden};addEventListener('click',()=>menu.hidden=true);
 R.append(cap,more);bar.append(L,sw,R);document.body.append(menu);
 /* il menu Versione si apre sotto il suo pulsante, non al bordo destro */
 const vp=$('#vpop'),vb=$('#verbtn');
 const vpos=()=>{if(!vp.classList.contains('on'))return;
  vp.style.left=vp.style.right=vp.style.top=vp.style.width='';
  if(innerWidth<761)return;
  vp.style.right='auto';
  /* se l'isola Libri e' visibile, il menu la copre con gli stessi bordi */
  const n=$('#nav'),q=n&&n.getBoundingClientRect();
  if(q&&q.width&&q.height&&q.left>=0&&q.left<40&&q.top<120&&getComputedStyle(n).visibility!=='hidden'){
   vp.style.left=q.left+'px';vp.style.top=q.top+'px';vp.style.width=q.width+'px';return}
  const r=vb.getBoundingClientRect(),w=vp.offsetWidth;
  vp.style.left=Math.max(12,Math.min(r.left+r.width/2-w/2,innerWidth-w-12))+'px'};
 new MutationObserver(vpos).observe(vp,{attributes:true,attributeFilter:['class']});addEventListener('resize',vpos);
 c+=`
 #bar#bar{display:grid!important;grid-template-columns:1fr auto 1fr;align-items:center;column-gap:8px}
 #bar#bar>:not(#pl):not(#psw):not(#pr):not(#prog){display:none!important}
 #pl,#pr{display:flex;gap:8px;align-items:center;min-width:0}#pl{justify-self:start}#pr{justify-self:end}
 body.home-on #pl{visibility:hidden}
 body.home-on #bar#bar #inkbtn{display:none!important}
 body.home-on #prog{display:none!important}
 #bar#bar #navpill{visibility:inherit;flex:none!important;width:max-content!important;max-width:none!important;padding-right:0!important}
 @media(max-width:999px){#bar#bar #navpill #title{display:none!important}#bar#bar #navpill #titleab{display:inline!important}}
 #bar#bar #navpill #verbtn{display:inline-flex!important;box-shadow:none!important;background:transparent!important;border-left:1px solid var(--line);border-radius:0!important;height:22px!important;min-height:22px!important;width:auto!important;flex:none!important;min-width:0!important;padding:0 16px!important;margin-left:4px}
 #bar#bar #navpill #prev,#bar#bar #navpill #next{display:none!important}
 #bar#bar #navpill{height:40px!important;padding:0!important;gap:0!important}
 #bar#bar #navpill #titlebtn{height:40px!important;padding:0 16px!important;margin:0!important}
 #bar#bar #navpill #title,#bar#bar #navpill #titleab,#bar#bar #navpill #verbtn,#bar#bar #navpill #verbtn .vabbr{font:600 13.5px var(--ui)!important}
 #bar#bar #navpill #verbtn{color:var(--ink2)!important;margin:0!important}
 #pcap{display:flex;height:40px;padding:0 4px;gap:2px;border-radius:999px;background:var(--card);box-shadow:${isle}}
 #bar#bar #pcap>button{display:grid!important;place-items:center;width:40px!important;min-width:40px!important;height:40px!important;padding:0!important;gap:0!important;box-shadow:none!important;background:transparent!important;font-size:0!important}
 #bar#bar #pcap>button span{display:none!important}
 #bar#bar #pcap>button[hidden],body.home-on #bar#bar #pcap>#trbtn{display:none!important}
 #bar#bar #pcap>#trbtn[aria-pressed="true"]{color:var(--accent)!important;background:var(--accent-soft)!important}
 @media(max-width:760px){#bar#bar #pcap>#trbtn{display:none!important}}
 #bar#bar #pcap>button svg{width:20px!important;height:20px!important}
 #bar#bar #pcap>button.on,#bar#bar #pcap>button.act{color:var(--accent)!important}
 #pmore{display:grid;place-items:center;width:40px;height:40px;border:0;border-radius:999px;background:var(--card);box-shadow:${isle};color:var(--ink2)}
 #pmore svg{width:21px;height:21px;fill:currentColor}
 #pmenu{position:fixed;z-index:200;right:14px;top:66px;width:260px;padding:8px;border-radius:18px;background:var(--card);box-shadow:0 8px 26px rgba(0,0,0,.14)}
 #pmenu[hidden]{display:none}
 #pmenu button{display:block;width:100%;height:44px;padding:0 12px;text-align:left;border:0;background:none;font:500 14.5px var(--ui);color:var(--ink)}`;
}else{
 const h=$('header');
 h.append(sw);
 c+=`
 header .back,#tools .mapp{display:none!important}
 html.al header,header{grid-template-columns:1fr auto 1fr!important}
 #psw{grid-area:1/2;margin:0}
 html.al header .srch,header .srch{position:relative!important;left:auto!important;top:auto!important;grid-area:1/3!important;justify-self:end;width:100%!important;max-width:280px!important}
 /* le quattro sezioni: una riga di pillole sopra l'isola sinistra, con il nome solo su quella aperta */
 html body:has(#psw) #tools#tools{position:fixed;left:var(--gap);top:var(--side-top);width:var(--sw);height:40px;z-index:30;display:block!important}
 html #tools #seg#seg.tabs.tabs{position:static!important;display:flex!important;width:100%!important;height:40px!important;margin:0!important;transform:none!important}
 html #tools #seg#seg button{display:flex!important;justify-content:center!important;align-items:center;gap:7px;flex:1 1 0!important;min-width:0!important;width:auto!important;height:32px!important;padding:0!important}
 html #tools #seg#seg button.on{flex:0 0 auto!important;padding:0 14px!important}
 html #tools #seg#seg button .tl{display:none!important}
 html #tools #seg#seg button.on .tl{display:block!important;max-width:none!important;opacity:1!important;margin:0!important}
 #tools #trb:not([hidden]){position:fixed;right:12px;bottom:16px}
 html body:has(#psw) #side#side#side{top:calc(var(--side-top) + 60px);max-height:calc(100dvh - var(--side-top) - 60px - var(--gap));padding:8px}`;
}
css.textContent=c;
arriva();
})();
