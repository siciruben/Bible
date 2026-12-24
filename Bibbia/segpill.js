/* Selettori a più opzioni: pillola colorata che scorre sulla voce scelta */
(()=>{
const SEL='.seg:not(.vstack),.mseg,.tabs[role="tablist"]';
const ON=':scope>[aria-selected="true"],:scope>[aria-pressed="true"],:scope>.on';
const css=document.createElement('style');
/* senza :is(), che i browser dei tablet piu' vecchi non capiscono */
const BASE=['.seg:not(.vstack)','.mseg','.tabs[role="tablist"]'];
const S=t=>BASE.map(x=>t.split('&').join(x+':not(#_)')).join(',');
css.textContent=`
${S('&')}{position:relative;gap:2px!important;padding:4px!important;border:0!important;border-radius:999px!important;background:var(--card)!important;box-shadow:0 0 0 1px rgba(128,128,128,.13) inset,0 2px 10px rgba(0,0,0,.06)!important}
${S('&>button')}{position:relative;z-index:1;border:0!important;border-radius:999px!important;background:transparent!important;box-shadow:none!important;color:var(--ink2)!important;transition:color .25s}
${S('&>button[aria-selected="true"],&>button[aria-pressed="true"],&>button.on')}{color:var(--accent)!important;font-weight:700!important}
${S('&::before')}{content:"";position:absolute;left:0;top:0;width:var(--pw,0px);height:var(--ph,0px);transform:translate(var(--px,0px),var(--py,0px));border-radius:999px;background:var(--accent);opacity:.17;pointer-events:none}
${S('&.sp-move::before')}{transition:transform .38s cubic-bezier(.3,.8,.25,1),width .38s cubic-bezier(.3,.8,.25,1)}
.mseg:not(#_){display:flex}.mseg:not(#_)>button{flex:1}
@media (prefers-reduced-motion:reduce){${S('&.sp-move::before')},${S('&>button')}{transition:none}}`;
document.head.append(css);
/* ultima posizione: serve quando il selettore viene ridisegnato da capo */
const last=new Map(),seen=new WeakSet();
const key=el=>el.id||[...el.children].map(c=>c.textContent).join('|');
const put=(el,p)=>['--px','--py','--pw','--ph'].forEach((n,i)=>el.style.setProperty(n,p[i]+'px'));
function place(el){
  const b=el.querySelector(ON);
  if(!b){put(el,[0,0,0,0]);return;}
  if(!b.offsetWidth)return;
  const p=[b.offsetLeft,b.offsetTop,b.offsetWidth,b.offsetHeight],k=key(el);
  if(!seen.has(el)){
    seen.add(el);ro.observe(el);[...el.children].forEach(c=>ro.observe(c));
    put(el,last.get(k)||p);void el.offsetWidth;
    el.classList.add('sp-move');
  }
  put(el,p);last.set(k,p);
}
let raf=0;
const run=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;document.querySelectorAll(SEL).forEach(place);});};
const ro=new ResizeObserver(run);
new MutationObserver(run).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','aria-selected','aria-pressed','hidden']});
run();
})();

/* Passare tra le sezioni: se la pagina e' gia' nella cronologia si torna a quella (resta in memoria, senza ricaricare) */
(()=>{
const via=u=>new URL(u,location.href).pathname.replace(/index\.html$/,'');
const chiave=p=>'bibbia:voce:'+p;
const segna=()=>{try{if(window.navigation)sessionStorage.setItem(chiave(via(location.href)),navigation.currentEntry.key)}catch(e){}};
addEventListener('pageshow',segna);addEventListener('pagehide',segna);
window.vaiA=u=>{
  try{const n=window.navigation,t=new URL(u,location.href);
    if(n&&!t.hash){const qui=n.currentEntry.index,p=via(t.href),ultima=sessionStorage.getItem(chiave(p));
      const l=n.entries().filter(e=>e.index!==qui&&e.url&&via(e.url)===p).sort((a,b)=>Math.abs(a.index-qui)-Math.abs(b.index-qui));
      const e=l.find(x=>x.key===ultima)||l[0];
      if(e){segna();n.traverseTo(e.key);return}}
  }catch(e){}
  location.href=u};
})();

/* Telefono: cambiando pagina la pillola della barra in basso parte dalla voce di prima e va su quella attuale */
(()=>{
const barra=()=>matchMedia('(max-width:760px)').matches&&(document.getElementById('mbar')||document.getElementById('tabbar'));
const nome=b=>b.dataset.go||b.id.slice(3);
addEventListener('pagehide',()=>{const n=barra(),b=n&&n.querySelector('button.on');if(b)try{sessionStorage.setItem('bibbia:tab',nome(b))}catch(e){}});
addEventListener('pageshow',()=>{
  let v=null;try{v=sessionStorage.getItem('bibbia:tab');sessionStorage.removeItem('bibbia:tab')}catch(e){}
  const n=barra();if(!n||!v)return;
  const tutti=[...n.querySelectorAll('button')],da=tutti.find(b=>nome(b)===v),ora=n.querySelector('button.on');
  if(!da||da===ora)return;
  tutti.forEach(b=>b.classList.toggle('on',b===da));
  const R=document.documentElement;
  const via=()=>{if(R.classList.contains('arrivo')||R.classList.contains('riprendo'))return requestAnimationFrame(via);
    setTimeout(()=>{da.classList.remove('on');if(n.id==='mbar')ora&&ora.classList.add('on');else updateTabs()},60)};
  requestAnimationFrame(via);
});
})();
