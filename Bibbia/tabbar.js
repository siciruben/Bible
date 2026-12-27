/* Barra in basso sul telefono: la bolla sta sempre sotto la voce aperta, e scorre dalla voce di prima a quella nuova.
   Per tornare indietro: togliere <script src=tabbar.js> dalle due pagine (e dall'elenco in sw.js). */
(()=>{
/* nella scheda ospitata dalla Home la barra non serve */
if(window.soloScheda)return;
/* nemmeno nella ricerca nascosta dentro Storia: consumerebbe il segno che serve alla bolla della pagina vera */
if(location.hash==='#cerca'&&window.parent!==window)return;
const bar=document.querySelector('#tabbar,#mbar');
if(!bar)return;
const tel=matchMedia('(max-width:760px)'),tasti=[...bar.querySelectorAll(':scope>button')];
const ALTO=52,BORDO=6;
const B='#'+bar.id+'#'+bar.id+'.tbx';
const css=document.createElement('style');
css.textContent=`@media (max-width:760px){
#${bar.id}#${bar.id},#${bar.id}#${bar.id} button{touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
${B}{display:flex;align-items:center;gap:0;box-sizing:border-box;width:calc(100vw - 28px);max-width:370px;height:64px;padding:0 ${BORDO}px}
#tbb{display:none}
${B}>#tbb{display:block;position:absolute;left:0;top:50%;height:${ALTO}px;margin-top:-${ALTO/2}px;width:var(--tw,0px);transform:translate3d(var(--tx,0px),0,0);border-radius:999px;background:color-mix(in srgb,var(--accent) 12%,var(--bg));pointer-events:none}
${B} button,${B} button.on{position:relative;z-index:1;display:flex;flex:1 1 0;flex-direction:column;align-items:center;justify-content:center;gap:3px;box-sizing:border-box;width:auto;min-width:0;height:${ALTO}px;padding:0;background:transparent}
${B} button .tl,${B} button.on .tl{display:block;flex:none;max-width:none;margin:0;opacity:1;overflow:visible;font:600 11px/13px var(--ui);white-space:nowrap}
${B},${B}>#tbb,${B} button,${B} button .tl{transition:none!important}
${B}.tbw button.on{color:var(--ink2)!important}
${B}.tbw button.tbd{color:var(--accent)!important}
}`;
document.head.append(css);
const bolla=document.createElement('span');bolla.id='tbb';bolla.setAttribute('aria-hidden','true');bar.prepend(bolla);

/* Il tasto agisce appena il dito tocca, non quando si alza, anche mentre la pagina sta ancora scorrendo */
/* lo scorrimento in corso si ferma: altrimenti il tocco serviva solo a fermarlo, o il cambio arrivava a scatto */
const ferma=()=>[document.getElementById('home'),document.getElementById('reader'),document.getElementById('scorre'),R].forEach(el=>{
 if(!el||el.scrollHeight<=el.clientHeight)return;
 const prima=el.style.overflowY;if(prima==='hidden')return;
 el.style.overflowY='hidden';void el.offsetHeight;requestAnimationFrame(()=>{el.style.overflowY=prima});
});
/* Cerca fa eccezione: iPhone apre la tastiera solo quando il dito si alza */
const cercare=b=>b.id==='tb-search'||b.dataset.go==='search';
let dito=null,taci=0;
bar.addEventListener('touchstart',e=>{
 const b=e.target.closest('button');if(!b||!tel.matches||e.touches.length>1)return;
 ferma();
 if(cercare(b)){dito={b,x:e.touches[0].clientX,y:e.touches[0].clientY};return}
 dito=null;b.click();
},{passive:true});
bar.addEventListener('touchend',e=>{
 const b=e.target.closest('button');if(!b||!tel.matches)return;
 if(e.cancelable)e.preventDefault();
 taci=performance.now()+400;
 const t=e.changedTouches[0];
 if(dito&&dito.b===b&&Math.hypot(t.clientX-dito.x,t.clientY-dito.y)<24)b.click();
 dito=null;
});
/* il clic che il telefono manda dopo il tocco non deve ripetere l'azione, ne' toccare la tendina appena salita */
addEventListener('click',e=>{if(e.isTrusted&&performance.now()<taci){e.preventDefault();e.stopImmediatePropagation()}},true);

const attiva=()=>tasti.findIndex(b=>b.classList.contains('on'));
const R=document.documentElement,calma=matchMedia('(prefers-reduced-motion:reduce)');
const KEY='bibbia:tab';
let ultima=null;
const coperta=()=>R.classList.contains('arrivo')||R.classList.contains('riprendo');
/* solo disegno: icone e schermata sono gia' al loro posto, si muove soltanto la bolla */
function scivola(da,i){
 if(calma.matches||!bolla.animate)return;
 const x=k=>'translate3d('+tasti[k].offsetLeft+'px,0,0)';
 const moto=bolla.animate([{transform:x(da)},{transform:x(i)}],{duration:380,easing:'cubic-bezier(.3,.8,.25,1)',fill:'backwards'});
 /* si parte solo dopo che la schermata e' stata disegnata: altrimenti il movimento si perde nel caricamento */
 moto.pause();
 /* finche' la bolla e' ferma, il colore resta sulla voce di partenza: cambiano insieme */
 const prima=tasti[da];bar.classList.add('tbw');prima.classList.add('tbd');
 requestAnimationFrame(()=>requestAnimationFrame(()=>{moto.play();bar.classList.remove('tbw');prima.classList.remove('tbd')}));
}
function disponi(){
 if(!tel.matches){bar.classList.remove('tbx');return}
 bar.classList.add('tbx');
 const i=attiva();if(i<0)return;
 const t=tasti[i];
 if(!t.offsetWidth)return;
 bar.style.setProperty('--tx',t.offsetLeft+'px');
 bar.style.setProperty('--tw',t.offsetWidth+'px');
 if(coperta())return;
 if(ultima!==null&&ultima!==i)scivola(ultima,i);
 ultima=i;
}
/* arrivo da un'altra pagina: la bolla parte dalla voce di prima, appena la schermata si vede */
function arriva(){
 if(coperta())return;
 let da=null;try{da=sessionStorage.getItem(KEY);sessionStorage.removeItem(KEY)}catch(e){}
 if(da!==null)ultima=+da;
 disponi();
}
new MutationObserver(arriva).observe(R,{attributes:true,attributeFilter:['class']});
addEventListener('pagehide',()=>{const i=attiva();if(tel.matches&&i>=0)try{sessionStorage.setItem(KEY,i)}catch(e){}});
addEventListener('pagereveal',arriva);addEventListener('pageshow',arriva);
const oss=new MutationObserver(disponi);
tasti.forEach(b=>oss.observe(b,{attributes:true,attributeFilter:['class']}));
addEventListener('resize',disponi);tel.addEventListener('change',disponi);
if(document.fonts)document.fonts.ready.then(disponi);
arriva();
})();
