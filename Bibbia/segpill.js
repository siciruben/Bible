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
/* Telefono e tablet: si apre sempre la pagina, perche' su iPhone tornare indietro nella cronologia a volte non faceva nulla.
   PC (mouse o trackpad): se la pagina e' nella cronologia si va a quella voce, avanti o indietro, e resta com'era in memoria.
   Se il salto non parte, dopo poco si apre la pagina normalmente. */
const pc=matchMedia('(min-width:761px) and (hover:hover) and (pointer:fine)');
window.vaiA=u=>{
  try{
    const n=window.navigation,p=via(u);
    /* un collegamento a un punto preciso (#...) va aperto davvero */
    if(pc.matches&&n&&n.currentEntry&&p!==via(location.href)&&!new URL(u,location.href).hash){
      const k=sessionStorage.getItem(chiave(p)),e=n.entries().find(x=>x.key===k);
      if(e&&via(e.url)===p){
        const riserva=setTimeout(()=>{location.href=u},800),fatto=()=>clearTimeout(riserva);
        /* beforeunload arriva appena il salto parte, anche se poi la rete e' lenta */
        addEventListener('beforeunload',fatto,{once:true});addEventListener('pagehide',fatto,{once:true});
        history.go(e.index-n.currentEntry.index);return;
      }
    }
  }catch(e){}
  location.href=u;
};
})();
