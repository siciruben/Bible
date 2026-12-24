/* Sfumatura sotto la barra in alto, come nella colonna destra della Home: il contenuto che scorre
   si dissolve invece di essere tagliato. Per tornare indietro: togliere <script src=sfuma.js> dalle due pagine. */
(()=>{
const H=36;
const storia=location.pathname.includes('/storia/');
const css=document.createElement('style');
css.textContent=`
.sfuma-m{-webkit-mask-image:linear-gradient(transparent,#000 var(--sf));mask-image:linear-gradient(transparent,#000 var(--sf))}
#sfuma{position:fixed;z-index:8;height:${H}px;pointer-events:none;opacity:0;background:linear-gradient(var(--bg),transparent)}
html.sfuma-on header{border-bottom-color:transparent}
@media print{#sfuma{display:none}}`;
document.head.append(css);
const velo=document.createElement('div');velo.id='sfuma';velo.setAttribute('aria-hidden','true');document.body.append(velo);

const scorre=e=>/auto|scroll/.test(getComputedStyle(e).overflowY);
function aggiorna(){
 const barra=document.querySelector(storia?'header':'#bar');
 const aree=storia?[document.querySelector('main')]:['reader','home'].map(id=>document.getElementById(id));
 let sotto=null,n=0;
 for(const a of aree){
  if(!a||!a.offsetWidth)continue;
  const solo=scorre(a),y=Math.min(Math.max(solo?a.scrollTop:scrollY,0),H);
  /* la Home sta sopra la pagina di lettura: una maschera la lascerebbe trasparire, serve il velo */
  if(solo&&a.id!=='home'){a.classList.toggle('sfuma-m',y>0);a.style.setProperty('--sf',y+'px')}
  else if(a.id==='home'?document.body.classList.contains('home-on'):!solo){sotto=a;n=y}
 }
 velo.style.opacity=n/H;
 document.documentElement.classList.toggle('sfuma-on',n>0);
 if(n&&barra){const r=sotto.getBoundingClientRect();
  velo.style.zIndex=sotto.id==='home'?26:8;
  velo.style.top=Math.max(r.top,barra.getBoundingClientRect().bottom)+'px';velo.style.left=r.left+'px';velo.style.width=sotto.clientWidth+'px'}
}
let attesa=0;
const poi=()=>{if(!attesa)attesa=requestAnimationFrame(()=>{attesa=0;aggiorna()})};
addEventListener('scroll',poi,{capture:true,passive:true});
addEventListener('resize',poi);addEventListener('pageshow',poi);
new MutationObserver(poi).observe(document.body,{attributes:true,attributeFilter:['class','data-view']});
poi();
})();
