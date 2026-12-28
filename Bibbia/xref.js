/* riferimenti dentro i commenti: si toccano e si apre una finestra con il passo (o con la nota di MacArthur richiamata) */
(function(){
"use strict";
const NOMI={GEN:'Gen|Genesis|Genesi|Gn',EXO:'Exodus|Exod|Ex|Esodo|Es',LEV:'Leviticus|Levitico|Lev|Lv',NUM:'Numbers|Numeri|Num|Nm',DEU:'Deuteronomy|Deuteronomio|Deut|Dt',
JOS:'Joshua|Josh|Giosuè|Gios',JDG:'Judges|Judg|Giudici|Giud|Gdc',RUT:'Ruth|Rut','1SA':'1 Samuele|1 Samuel|1 Sam','2SA':'2 Samuele|2 Samuel|2 Sam','1KI':'1 Kings|1 Re','2KI':'2 Kings|2 Re',
'1CH':'1 Chronicles|1 Chron|1 Cronache|1 Cron|1 Cr','2CH':'2 Chronicles|2 Chron|2 Cronache|2 Cron|2 Cr',EZR:'Ezra|Esdra|Esd',NEH:'Nehemiah|Neemia|Neh|Ne',EST:'Esther|Ester|Esth|Est',
JOB:'Job|Giobbe|Gb',PSA:'Psalms|Psalm|Pss|Ps|Salmi|Salmo|Sal',PRO:'Proverbs|Proverbi|Prov|Pr',ECC:'Ecclesiastes|Ecclesiaste|Eccles|Eccl|Qo',SNG:'Song of Solomon|Song|Cantico dei Cantici|Cantico|Ct',
ISA:'Isaiah|Isaia|Isa|Is',JER:'Jeremiah|Geremia|Jer|Ger',LAM:'Lamentations|Lamentazioni|Lam',EZK:'Ezekiel|Ezechiele|Ezech|Ezek|Ez',DAN:'Daniel|Daniele|Dan|Dn',HOS:'Hosea|Osea|Hos|Os',
JOL:'Joel|Gioele|Gl',AMO:'Amos|Am',OBA:'Obadiah|Obad|Abdia|Abd',JON:'Jonah|Giona|Gio',MIC:'Micah|Michea|Mic|Mi',NAM:'Nahum|Naum|Nah|Na',HAB:'Habakkuk|Abacuc|Hab|Ab',ZEP:'Zephaniah|Sofonia|Zeph|Sof',
HAG:'Haggai|Aggeo|Hag|Ag',ZEC:'Zechariah|Zaccaria|Zech|Zac|Zc',MAL:'Malachi|Malachia|Mal|Ml',MAT:'Matthew|Matteo|Matt|Mt',MRK:'Mark|Marco|Mc',LUK:'Luke|Luca|Lc',JHN:'John|Giovanni|Gv',ACT:'Acts|Atti|At',
ROM:'Romans|Romani|Rom|Rm','1CO':'1 Corinthians|1 Corinzi|1 Cor','2CO':'2 Corinthians|2 Corinzi|2 Cor',GAL:'Galatians|Galati|Gal',EPH:'Ephesians|Efesini|Eph|Ef',PHP:'Philippians|Filippesi|Phil|Fil',
COL:'Colossians|Colossesi|Col','1TH':'1 Thessalonians|1 Tessalonicesi|1 Thess|1 Tess|1 Ts','2TH':'2 Thessalonians|2 Tessalonicesi|2 Thess|2 Tess|2 Ts','1TI':'1 Timothy|1 Timoteo|1 Tim|1 Tm','2TI':'2 Timothy|2 Timoteo|2 Tim|2 Tm',
TIT:'Titus|Tito|Tt',PHM:'Philemon|Filemone|Philem|Fm',HEB:'Hebrews|Ebrei|Heb|Eb',JAS:'James|Giacomo|Giac|Gc','1PE':'1 Peter|1 Pietro|1 Pet|1 Pt','2PE':'2 Peter|2 Pietro|2 Pet|2 Pt',
'1JN':'1 John|1 Giovanni|1 Gv','2JN':'2 John|2 Giovanni|2 Gv','3JN':'3 John|3 Giovanni|3 Gv',JUD:'Jude|Giuda|Gd',REV:'Revelation|Apocalisse|Apoc|Rev|Ap'};
const SIGLA={};for(const id in NOMI)NOMI[id].split('|').forEach(n=>SIGLA[n]=id);
const LIBRI=Object.keys(SIGLA).sort((a,b)=>b.length-a.length).join('|');
const INIZIO=new RegExp(`(?<![\\p{L}\\d])(?:(?<libro>${LIBRI})\\.? ?(?=\\d)|(?<segno>vv?\\.|chs?\\.|chap\\.|cap\\.|capp\\.|verses?|chapters?|versett[oi]|capitol[oi]) ?(?=\\d))|(?<![\\p{L}\\d.:])(?=\\d+:\\d)`,'gu');
const NUMERO=/^(\d+)(?::(\d+))?[a-c]?(?:\s?[–—-]\s?(\d+)(?::(\d+))?[a-c]?)?(?:ff?\.)?(?![\d\p{L}])/u;
const UNITO=/^(\s*[,;]\s*|\s+(?:and|e|ed)\s+)/;
const ALTRO_LIBRO=new RegExp(`^(?:${LIBRI})\\.? ?\\d`);
const RIMANDO=/(?:notes? (?:on|at|for)|not[ae] (?:su|a|al|alla|in|sul|sulla|di|per))\s*$/i;
const indice=id=>B.findIndex(b=>b.id===id);

/* un gruppo di numeri diventa {bi,c,v,c2,v2}; v nullo = capitolo intero */
function passo(bi,m,tipo,cap){
 const n=B[bi].v.length,a=+m[1],b=m[2]!=null?+m[2]:null,z=m[3]!=null?+m[3]:null,y=m[4]!=null?+m[4]:null;let r;
 if(b!=null)r={c:a,v:b,c2:y!=null?z:a,v2:y!=null?y:(z!=null?z:b)};
 else if(tipo==='versetto'||(n===1&&tipo!=='capitolo'))r={c:cap||1,v:a,c2:cap||1,v2:z!=null?z:a};
 else r={c:a,v:null,c2:z!=null?z:a,v2:null};
 if(r.c<1||r.c>n||r.c2<r.c||r.c2>n||(r.v!=null&&(r.v<1||r.v>B[bi].v[r.c-1])))return null;
 return{bi,...r}}

function trova(testo,bi,cap){
 const esiti=[];let prima=null;INIZIO.lastIndex=0;let m;
 while((m=INIZIO.exec(testo))){
  /* una corrispondenza vuota va superata, altrimenti si ripete all'infinito */
  if(!m[0])INIZIO.lastIndex++;
  const {libro,segno}=m.groups;let i=m.index+m[0].length,x=NUMERO.exec(testo.slice(i));
  if(!x)continue;
  /* subito dopo un altro riferimento («Rom. 3:2; 9:4») vale lo stesso libro */
  const attaccato=prima&&/^[\s,;(]*(?:(?:cf\.|and|e|ed|also|anche|vedi|see)[\s,;(]*)*$/i.test(testo.slice(prima.fine,m.index));
  let tipo=segno?(/^(?:v|verse|versett)/i.test(segno)?'versetto':'capitolo'):null,lib,c0=cap;
  if(libro){lib=indice(SIGLA[libro]);
   /* senza due punti, le sigle corte («At 12») sono troppo ambigue */
   if(x[2]==null&&libro.length<3){continue}c0=1}
  else{lib=attaccato?prima.bi:bi;if(attaccato)c0=prima.c}
  if(lib<0)continue;
  let p=passo(lib,x,tipo,c0);if(!p)continue;
  const nota=RIMANDO.test(testo.slice(0,m.index))||!!(attaccato&&prima.nota);
  let fine=i+x[0].length;esiti.push({...p,da:m.index,fine,nota});
  /* elenchi: «1 Tim. 4:6, 11, 13; 5:17» */
  for(;;){const u=UNITO.exec(testo.slice(fine));if(!u)break;const j=fine+u[0].length,resto=testo.slice(j);
   if(ALTRO_LIBRO.test(resto))break;const y=NUMERO.exec(resto);if(!y)break;
   const virgola=u[1].trim()===',';
   if(y[2]==null&&!(tipo||(virgola&&p.v!=null)))break;
   const q=passo(lib,y,tipo||(y[2]==null?'versetto':null),p.c2);if(!q)break;
   p=q;fine=j+y[0].length;esiti.push({...q,da:j,fine,nota})}
  prima={bi:lib,c:p.c2,fine,nota};INIZIO.lastIndex=fine;
 }
 return esiti}

window.xref=function(testo,bi,cap){
 const f=document.createDocumentFragment();let q=0;
 for(const r of trova(testo,bi,cap)){
  f.append(testo.slice(q,r.da));
  const s=h('span',{class:'xr-link',role:'button',tabindex:'0',text:testo.slice(r.da,r.fine)});
  const apri_=e=>{e.preventDefault();e.stopPropagation();apri(r,s)};
  s.addEventListener('click',apri_);s.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')apri_(e)});
  f.append(s);q=r.fine}
 f.append(testo.slice(q));return f};

/* ---------- finestra ---------- */
let velo=null,corpo,titoloEl,indietro,vai,pila=[],origine=null,giro=0;
const nome=r=>{let s=B[r.bi].n+' '+r.c;if(r.v!=null)s+=':'+r.v+(r.c2!==r.c?'–'+r.c2+':'+r.v2:r.v2>r.v?'–'+r.v2:'');else if(r.c2>r.c)s+='–'+r.c2;return s};
function crea(){
 const x=h('button',{type:'button',class:'xr-x','aria-label':'Chiudi',on:{click:chiudi}});x.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
 indietro=h('button',{type:'button',class:'vpback',text:'‹ Indietro',on:{click:()=>{pila.pop();mostra()}}});
 titoloEl=h('h3',{});corpo=h('div',{class:'xr-corpo'});
 vai=h('button',{type:'button',class:'vpgo',text:'Vai al passo',on:{click:()=>{const r=pila[pila.length-1];chiudi();go(r.bi,r.c,r.v,{open:true})}}});
 const box=h('div',{class:'xr-box',role:'dialog','aria-modal':'true',tabindex:'-1'},h('div',{class:'xr-testa'},indietro,titoloEl,x),corpo,h('div',{class:'xr-piede'},vai));
 velo=h('div',{class:'xr-velo'},box);
 velo.addEventListener('click',e=>{e.stopPropagation();if(e.target===velo)chiudi()});
 ['pointerdown','touchstart','touchmove','touchend'].forEach(t=>velo.addEventListener(t,e=>e.stopPropagation(),{passive:true}))}
function apri(r,da){
 if(velo&&velo.isConnected&&!velo.dataset.via){pila.push(r);mostra();return}
 crea();origine=da;pila=[r];document.body.append(velo);mostra();velo.firstChild.focus({preventScroll:true})}
function chiudi(){
 if(!velo||velo.dataset.via)return;const v=velo,box=v.firstChild;v.dataset.via='1';v.style.pointerEvents='none';
 const fine=()=>v.remove();if(origine&&origine.isConnected)origine.focus({preventScroll:true});
 if(!box.animate||matchMedia('(prefers-reduced-motion:reduce)').matches)return fine();
 const tel=matchMedia('(max-width:760px)').matches,moto={duration:260,easing:'ease',fill:'forwards'};
 v.animate([{backgroundColor:'transparent'}],moto);box.animate([tel?{transform:'translateY(100%)'}:{transform:'translateY(14px)',opacity:0}],moto).onfinish=fine}
addEventListener('keydown',e=>{if(e.key==='Escape'&&velo&&velo.isConnected&&!velo.dataset.via){e.stopImmediatePropagation();chiudi()}},true);

function cardPasso(r,d){
 const q=h('div',{class:'verse-quote'});let quanti=0;
 const da=r.v==null?1:r.v;
 for(let c=r.c;c<=r.c2&&quanti<40;c++){const vv=d.c[c-1]||[],a=c===r.c?da:1,z=c===r.c2&&r.v2!=null?Math.min(r.v2,vv.length):vv.length;
  for(let v=a;v<=z&&quanti<40;v++,quanti++){if(!vv[v-1])continue;q.append(h('sup',{class:'vn',text:(r.c2>r.c?c+':':'')+v}),' ');richInto(q,vv[v-1]);q.append(' ')}}
 if(!q.childNodes.length)q.textContent='Versetto non presente in questa versione.';
 else if(quanti>=40)q.append('…');
 return h('div',{class:'card verse-card'},h('h4',{text:VERSIONS[curVi()].name}),q)}

function cardNota(e,r,token){
 const body=h('div',{class:'verse-quote ctext'}),ex=comExcerpt(e.t);let tutto=false;
 const piu=ex.more?h('button',{type:'button',class:'btn cmore'}):null;
 const scrivi=async()=>{const src=ex.more&&tutto?e.t:ex.x,voluto=tutto;if(piu)piu.textContent=tutto?'Riduci':'Leggi tutto';
  if(!comOn()){body.replaceChildren(xref(src,r.bi,r.c));return}
  body.textContent='Traduzione…';
  try{const t=await comTr(src);if(token===giro&&voluto===tutto)body.replaceChildren(xref(t,r.bi,r.c))}
  catch(err){if(token===giro)body.replaceChildren(xref(src,r.bi,r.c))}};
 if(piu)piu.onclick=()=>{tutto=!tutto;scrivi()};scrivi();
 return h('div',{class:'card'},h('h4',{text:'John MacArthur'+(e.b>e.a?' · vv. '+e.a+'–'+e.b:' · v. '+e.a)}),body,piu,e.x?tavole(e.x,r.bi,r.c):null)}

/* ---------- tabelle e mappe di MacArthur ---------- */
const BASE_IMG='macarthur/img/';
async function foto(nome){
 const url=new URL(COM_BASE+BASE_IMG+nome,location.href).href,c=await comCassa();
 let r=c&&await c.match(url);
 if(!r){r=await trFetch(url,null,60000);if(!r.ok)throw new Error('immagine');if(c)await c.put(url,r.clone()).catch(()=>{})}
 return URL.createObjectURL(await r.blob())}
/* con «Traduci» attivo si traduce ogni casella per conto suo, così la tabella resta intatta */
const tradotti=new Map();
async function traduci(testi){
 await trPool(testi.filter(t=>/\p{L}{3}/u.test(t)&&!tradotti.has(t)),async t=>{try{
  const pezzi=[];for(const riga of t.split('\n'))pezzi.push(await trOne(riga,'en'));tradotti.set(t,pezzi.join('\n'))}catch(e){}},4)}
/* una tabella che nel libro continua sulla pagina dopo arriva in due pezzi: si ricuce se le colonne sono le stesse
   e il secondo pezzo non ha intestazione, oppure ripete quella del primo */
function unisci(parti){
 const col=t=>t[0].reduce((n,d)=>n+(d.cs||1),0),testa=g=>g.every(d=>d.h),uguale=(a,b)=>a.map(d=>d.v.trim()).join('|')===b.map(d=>d.v.trim()).join('|');
 const out=[];
 for(const q of parti){const p=out[out.length-1];
  if(q.t&&q.t.length&&p&&p.t&&p.t.length&&col(p.t)===col(q.t)){
   const ripete=testa(q.t[0])&&uguale(p.t[0],q.t[0]);
   if(ripete||!testa(q.t[0])){const righe=q.t.slice(ripete?1:0),prima=p.t[p.t.length-1],dopo=righe[0];
    /* il salto pagina può tagliare anche una riga: una casella riprende in minuscolo, o sopra è rimasta solo la prima */
    const tagliata=!ripete&&!testa(prima)&&dopo&&dopo.length>1&&dopo.length===prima.length&&(dopo.some(d=>/^\p{Ll}/u.test(d.v))||
     (/^\d+\./.test(prima[0].v)&&prima.slice(1).every(d=>!d.v)&&/^\p{Lu}/u.test(dopo[0].v)&&dopo.slice(1).some(d=>d.v)));
    out[out.length-1]={t:tagliata?p.t.slice(0,-1).concat([prima.map((d,i)=>({...d,v:[d.v,dopo[i].v===d.v?'':dopo[i].v].filter(Boolean).join(' ')}))],righe.slice(1)):p.t.concat(righe)};continue}}
  out.push(q)}
 return out}
function tavola(r,token){
 const x=r.tavola,box=h('div',{class:'xr-tavola'});
 const testi=x.p.flatMap(q=>q.p!=null?[q.p]:q.t?q.t.flat().map(d=>d.v):[]);
 const disegna=attesa=>{const tr=comOn(),manca=t=>attesa&&/\p{L}{3}/u.test(t)&&!tradotti.has(t),
  /* in attesa della traduzione il testo resta invisibile sotto lo skeleton: colonne e righe hanno già la loro forma */
  v=t=>manca(t)?h('span',{class:'xr-sk','aria-hidden':'true',text:t}):xref(tr&&tradotti.get(t)||t,r.bi,r.c);
  box.replaceChildren(...unisci(x.p).map(q=>{
   if(q.p!=null)return h('p',{class:'ctext'},v(q.p));
   if(q.t){const tb=h('tbody');q.t.forEach(riga=>{const rg=h('tr');riga.forEach(d=>{const td=h(d.h?'th':'td',{},v(d.v));if(d.cs)td.colSpan=d.cs;if(d.rs)td.rowSpan=d.rs;rg.append(td)});tb.append(rg)});
    const larga=Math.max(...q.t.map(g=>g.length));
    return h('div',{class:'xr-scorri'},h('table',{style:larga>2?'min-width:'+Math.min(larga*120,720)+'px':''},tb))}
   const img=h('img',{alt:x.t,width:q.w,height:q.h}),cornice=h('button',{type:'button',class:'xr-foto attesa','aria-label':'Ingrandisci o riduci: '+x.t},img);
   /* finché l'immagine non c'è, un riquadro skeleton con le sue stesse proporzioni */
   const velo_=h('span',{class:'skeleton','aria-hidden':'true'});cornice.append(velo_);if(q.w&&q.h)cornice.style.aspectRatio=q.w+'/'+q.h;
   cornice.addEventListener('click',()=>cornice.classList.toggle('grande'));
   foto(q.i).then(u=>{img.onload=()=>{URL.revokeObjectURL(u);cornice.classList.remove('attesa');cornice.style.aspectRatio='';velo_.remove()};img.src=u}).catch(()=>{if(token===giro)cornice.replaceWith(h('div',{class:'hint',text:'Immagine non disponibile. Controlla la connessione.'}))});
   return cornice}));
  if(tr&&x.p.some(q=>q.i))box.append(h('div',{class:'hint',text:'Le scritte dentro le immagini restano in inglese. Tocca l’immagine per ingrandirla.'}));
  else if(x.p.some(q=>q.i))box.append(h('div',{class:'hint',text:'Tocca l’immagine per ingrandirla.'}))};
 const daTradurre=comOn()&&testi.some(t=>/\p{L}{3}/u.test(t)&&!tradotti.has(t));
 disegna(daTradurre);
 if(comOn())traduci(testi).then(()=>{if(token===giro&&daTradurre)disegna()});
 return box}
function tavole(lista,bi,c){
 return h('div',{class:'xr-tavole'},...lista.map(x=>{
  const b=h('button',{type:'button',class:'btn',text:x.k+': '+x.t});
  b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();apri({tavola:x,bi,c},b)});return b}))}
window.xrefTavole=tavole;

async function mostra(){
 const r=pila[pila.length-1],token=++giro,id=B[r.bi].id;
 indietro.hidden=pila.length<2;titoloEl.textContent=r.tavola?r.tavola.t:(r.nota?'Nota su ':'')+nome(r);
 vai.parentNode.hidden=!!r.tavola;velo.firstChild.classList.toggle('largo',!!r.tavola);
 if(r.tavola){corpo.replaceChildren(tavola(r,token));corpo.scrollTop=0;return}
 corpo.replaceChildren(makeSkeletonCard('text'));corpo.scrollTop=0;
 let pezzi=[];
 try{
  /* della nota bastano titolo e versetto richiamato, se è uno solo */
  if(!r.nota||(r.v!=null&&r.c2===r.c))pezzi.push(cardPasso(r,await getVer(curVi(),id)));
  if(r.nota){
   const a=r.v==null?1:r.v,z=r.v2==null?999:r.v2;
   let note=(await comChapter('macarthur',id,r.c)).filter(e=>e.a<=z&&e.b>=a);
   /* prima le note sul versetto; le panoramiche lunghe solo se non c'è altro */
   if(r.v!=null){const strette=note.filter(e=>e.b-e.a<=12);if(strette.length)note=strette;note.sort((x,y)=>(x.b-x.a)-(y.b-y.a))}
   if(token!==giro)return;
   pezzi.push(...note.slice(0,15).map(e=>cardNota(e,r,token)));
   if(!note.length)pezzi.push(h('div',{class:'card'},h('div',{class:'hint',text:'Nessuna nota di MacArthur su questo passo.'})))}
 }catch(e){pezzi=[h('div',{class:'card'},h('div',{class:'hint',text:'Impossibile caricare il passo. Controlla la connessione.'}))]}
 if(token===giro)corpo.replaceChildren(...pezzi)}

const css=document.createElement('style');css.textContent=`
.xr-link{color:var(--accent);cursor:pointer;text-decoration:underline;text-decoration-color:var(--sel);text-decoration-thickness:2px;text-underline-offset:3px;-webkit-tap-highlight-color:var(--accent-soft);border-radius:3px}
.xr-velo{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.38);animation:xr-fondo .25s ease}
.xr-box{outline:0;display:flex;flex-direction:column;width:min(520px,calc(100vw - 32px));max-height:80%;background:var(--bg);border-radius:22px;box-shadow:var(--shadow);overflow:hidden;font-family:var(--ui);color:var(--ink);animation:xr-entra .25s ease}
.xr-testa{display:flex;align-items:center;gap:10px;padding:14px 14px 10px 18px}.xr-testa h3{flex:1;margin:0;font-size:19px;min-width:0}.xr-testa .vpback{border:0;color:inherit;font-family:inherit;cursor:pointer}.xr-testa [hidden]{display:none}
.xr-x{flex:none;display:grid;place-items:center;width:44px;height:44px;border:0;border-radius:999px;background:var(--bg2);color:var(--ink2);cursor:pointer}
.xr-x svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}
.xr-corpo{overflow-y:auto;overscroll-behavior:contain;padding:0 14px 4px;min-height:0}.xr-corpo .card{margin:0 0 10px}
.xr-piede{display:flex;justify-content:flex-end;padding:8px 16px calc(14px + env(safe-area-inset-bottom))}
.xr-piede .vpgo{border:0;font-family:inherit;font-size:14px;padding:10px 16px;cursor:pointer}
@media(max-width:760px){.xr-velo{align-items:flex-end}.xr-box{width:100%;max-height:78%;border-radius:26px 26px 0 0;animation-name:xr-sale}}
@media(min-width:761px){.xr-piede{padding-bottom:14px}.xr-box.largo{width:min(820px,calc(100vw - 32px))}}
.xr-piede[hidden]{display:none}.xr-tavola{padding-bottom:calc(14px + env(safe-area-inset-bottom))}.xr-tavola p{margin:0 4px 12px;white-space:pre-line}
.xr-tavole{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.xr-tavole .btn{max-width:100%;text-align:left;white-space:normal}
.xr-scorri{overflow-x:auto;margin-bottom:12px;border:1px solid var(--sel);border-radius:14px;background:var(--bg2)}
.xr-tavola table{width:100%;border-collapse:collapse;font-size:14px;line-height:1.4}
.xr-tavola th,.xr-tavola td{padding:9px 10px;text-align:left;vertical-align:top;white-space:pre-line;border-bottom:1px solid var(--sel)}
.xr-tavola th{background:var(--accent-soft);font-weight:700}.xr-tavola tr:last-child td{border-bottom:0}
.xr-foto{display:block;width:100%;padding:0;margin:0 0 10px;border:0;border-radius:14px;overflow:auto;background:#fff;cursor:zoom-in}
.xr-foto img{display:block;width:100%;height:auto}.xr-foto.attesa{position:relative;overflow:hidden}.xr-foto.attesa img{opacity:0}.xr-foto>.skeleton{position:absolute;inset:0;border-radius:0;background:#e9e7e2}
.xr-sk{color:transparent;user-select:none;border-radius:5px;-webkit-box-decoration-break:clone;box-decoration-break:clone;background:linear-gradient(90deg,transparent 35%,var(--glass),transparent 65%) 0 0/300% 100%,linear-gradient(var(--gfill),var(--gfill));animation:xr-luce 1.25s linear infinite}
@keyframes xr-luce{from{background-position:100% 0,0 0}to{background-position:0 0,0 0}}
@media(prefers-reduced-motion:reduce){.xr-sk{animation:none}}
@keyframes xr-fondo{from{background:transparent}}@keyframes xr-entra{from{opacity:0;transform:translateY(14px)}}@keyframes xr-sale{from{transform:translateY(100%)}}
@media(prefers-reduced-motion:reduce){.xr-velo,.xr-box{animation:none}}`;
document.head.append(css);
window.xrefTrova=trova;
})();
