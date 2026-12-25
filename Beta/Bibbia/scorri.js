/* Scorrimento unico per tutta l'app: quando la pagina deve spostarsi da sola ci arriva scorrendo, mai di scatto.
   scorri(elemento, destinazione): la destinazione e' un numero o una funzione, letta quando il contenuto e' pronto.
   Un tocco, la rotella o un tasto lo fermano. Con "riduci movimento" attivo si va subito al punto. */
(()=>{
const calma=matchMedia('(prefers-reduced-motion:reduce)'),FERMA=['touchstart','wheel','pointerdown','keydown'];
let ferma=null;
window.scorri=(el,dest)=>{
  if(ferma)ferma();
  const R=document.documentElement,inizio=performance.now();
  let id=0,finito=false;
  const stile=el.style.scrollBehavior;
  const chiudi=()=>{if(finito)return;finito=true;cancelAnimationFrame(id);el.style.scrollBehavior=stile;window.scorrendo=false;ferma=null;
    FERMA.forEach(t=>removeEventListener(t,chiudi,true));};
  ferma=chiudi;window.scorrendo=true;
  FERMA.forEach(t=>addEventListener(t,chiudi,{capture:true,passive:true}));
  /* il movimento e' fatto qui: lo scorrimento morbido del CSS va spento per non sommarsi */
  el.style.scrollBehavior='auto';
  const meta=()=>Math.max(0,typeof dest==='function'?dest():dest);
  const parti=()=>{
    const da=el.scrollTop,t0=performance.now();
    const a=Math.min(meta(),el.scrollHeight-el.clientHeight),d=a-da;
    if(calma.matches||Math.abs(d)<2){el.scrollTop=a;return chiudi();}
    const durata=Math.min(850,320+Math.abs(d)*.18);
    const passo=ora=>{const k=Math.min(1,Math.max(0,(ora-t0)/durata)),e=k<.5?4*k*k*k:1-Math.pow(2-2*k,3)/2;
      el.scrollTop=da+d*e;
      if(k<1)id=requestAnimationFrame(passo);else chiudi();};
    id=requestAnimationFrame(passo);
  };
  /* si parte quando la pagina si vede ed e' abbastanza lunga: il contenuto arriva a pezzi */
  const aspetta=()=>{
    const nascosta=R.classList.contains('arrivo')||R.classList.contains('riprendo')||!el.clientHeight;
    if((nascosta||el.scrollHeight-el.clientHeight<meta()-2)&&performance.now()-inizio<1800){id=requestAnimationFrame(aspetta);return;}
    parti();
  };
  id=requestAnimationFrame(()=>{id=requestAnimationFrame(aspetta);});
};
})();
