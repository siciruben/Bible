/* Mappa, 3D e A piedi nella stessa pagina. 3d.html e 360.html restano file a parte e si aprono in un riquadro sotto
   il pannello e i pulsanti della mappa: ricerca, filtri e itinerari valgono in tutte e tre le viste. */
'use strict';
window.creaViste = function (M) {
  const { S, byId } = M;
  const mu = lo => (lo + 180) / 360, mv = la => { const s = Math.sin(la * Math.PI / 180); return .5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };
  const lon = u => u * 360 - 180, lat = v => Math.atan(Math.sinh(Math.PI * (1 - 2 * v))) * 180 / Math.PI;
  const largo = () => matchMedia('(min-width:820px)').matches;
  const km = z => Math.max(8, Math.min(2200, 40075 * .84 * S.W / (256 * 2 ** z)));      // ingrandimento della mappa -> distanza in 3D
  const zeta = d => Math.log2(40075 * .84 * S.W / (256 * d));
  const centro = () => { const p = M.pad(); return { x: (S.W + p.l - p.r) / 2, y: (S.H + p.t - p.b) / 2 }; };      // parte libera dal pannello

  let vista = 'mappa', tre = null, piedi = null, partenza = null, pannelloPrima = false, attesa = 0;

  const barra = document.createElement('div');
  barra.id = 'vsw'; barra.setAttribute('role', 'group'); barra.setAttribute('aria-label', 'Vista');
  for (const [k, n] of [['mappa', 'Mappa'], ['tre', '3D'], ['piedi', 'A piedi']]) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.v = k; b.textContent = n; b.setAttribute('aria-pressed', k === vista);
    b.onclick = () => passa(k); barra.append(b);
  }
  document.getElementById('app').append(barra);

  const stile = document.createElement('style');
  stile.textContent = `.vframe{transition:opacity .35s ease}
#vsw button.carica{animation:vcarica .9s ease-in-out infinite alternate}
@keyframes vcarica{to{opacity:.55}}`;
  document.head.append(stile);


  const riquadro = (src, titolo) => { const f = document.createElement('iframe'); f.className = 'vframe'; f.title = titolo; f.src = src;
    document.getElementById('map').after(f); return f; };
  /* quando la vista nel riquadro e' pronta */
  const pronta = (f, nome, fai) => { clearInterval(attesa); attesa = setInterval(() => {
    if (!f.isConnected) return clearInterval(attesa);
    const w = f.contentWindow; if (w && w[nome]) { clearInterval(attesa); fai(w); } }, 100); };

  /* margini lasciati dal pannello e dalla barra in basso, per le scritte dentro il riquadro */
  function margini() {
    const f = vista === 'tre' ? tre : piedi, d = f && f.contentDocument; if (!d || !d.documentElement) return;
    const p = M.pad(), sinistra = largo() && !document.body.classList.contains('phidden') ? 420 : 12;
    const sotto = largo() ? 0 : document.getElementById('mbar').offsetHeight;
    d.documentElement.style.setProperty('--sx', sinistra + 'px');
    d.documentElement.style.setProperty('--giu', sotto + 'px');
  }

  /* il nome di un luogo in 3D: 0 nascosto, 1 come sulla mappa, 2 sempre visibile (scelto o di un itinerario) */
  const mostra = id => { const p = byId.get(id); if (!p) return 1;
    if (M.forced(p)) return 2;
    return M.placeVisible(p) && M.scelto(p) ? 1 : 0; };

  /* tocco su un nome in 3D: si apre la scheda del luogo, senza muovere la vista */
  const scegli = id => { const p = byId.get(id); if (p) M.selectPlace(p, { fly: false }); };

  function vai(u, v, z, ms) {
    const s = S.sel && S.sel.ll && S.sel.c !== 'r' && Math.abs(S.sel.x - u) < 1e-7 && Math.abs(S.sel.y - v) < 1e-7;
    if (vista === 'tre') {
      const w = tre && tre.contentWindow; if (!w || !w.__tre) return;
      w.__tre.vai(u, v, s ? 45 : km(z), centro(), ms);
      partenza = null;
    } else if (vista === 'piedi') apriPiedi(u, v);
  }

  function apriTre(u, v, d) {
    if (!tre) {
      tre = riquadro(`3d.html?dentro=45#${lon(u).toFixed(4)}_${lat(v).toFixed(4)}_${Math.round(d)}`, 'Mappa in 3D');
    } else tre.hidden = false;
    const f = tre;
    f.style.opacity = '0'; f.style.pointerEvents = 'none';          // sotto resta la mappa finche' il 3D non e' completo
    barra.querySelector('[data-v="tre"]').classList.add('carica');
    pronta(f, '__tre', w => {
      w.__tre.mostra = mostra; w.__tre.scegli = scegli; margini();
      const T3 = w.__tre, arrivo = T3.posa();                       // inclinazione e direzione a cui tornare
      partenza = null;
      /* finito quando tutto e' coperto e il dettaglio e' arrivato, o dopo un tempo massimo */
      const quando = (max, poi) => { const inizio = Date.now(); let coperto = 0; clearInterval(attesa);
        attesa = setInterval(() => {
          const n = w.__pronta3d, ora = Date.now();
          if (n && !coperto) coperto = ora;
          if (n !== 2 && !(coperto && ora - coperto > 2000) && ora - inizio < max) return;
          clearInterval(attesa); poi();
        }, 100); };
      T3.vai(u, v, d, centro(), 0);                                 // prima si scarica cio' che si vedra' alla fine
      quando(9000, () => {
        const alto = { u: S.u, v: S.v, d: T3.scala() * 40075 * .8387 / (256 * 2 ** S.z) };     // stessa inquadratura della mappa piana
        T3.posa({ pitch: 1.5, yaw: 0 }); T3.vai(alto.u, alto.v, alto.d, { x: S.W / 2, y: S.H / 2 }, 0);
        quando(4000, () => {
          f.style.opacity = ''; barra.querySelector('[data-v="tre"]').classList.remove('carica');
          attesa = setTimeout(() => {                                // finita la dissolvenza
            f.style.pointerEvents = ''; f.dataset.pronta = '1'; aspetto('tre'); w.focus();
            T3.inclina(u, v, d, centro(), arrivo, 1600);
          }, 380);
        });
      });
    });
  }
  /* classi e pulsanti della vista: per il 3D cambiano solo quando si vede davvero */
  function aspetto(k) {
    document.body.classList.toggle('vista', k !== 'mappa');
    document.body.classList.toggle('vista-tre', k === 'tre');
    document.body.classList.toggle('vista-piedi', k === 'piedi');
    bussola.hidden = k === 'mappa';          // la mappa piana ha sempre il nord in alto
    piega.hidden = k !== 'tre';
    if (k !== 'mappa') requestAnimationFrame(ago);
  }
  function apriPiedi(u, v) {
    const src = `360.html?dentro=37&n=${Date.now()}#${lon(u).toFixed(5)}_${lat(v).toFixed(5)}_45`;
    if (piedi) piedi.contentWindow.location.replace(src);
    else piedi = riquadro(src, 'A piedi nel paesaggio');
    partenza = { u, v };
    piedi.onload = () => { margini(); piedi.contentWindow.focus(); };
  }

  /* dove si sta guardando nella vista aperta */
  function qui() {
    if (vista === 'tre' && tre && tre.contentWindow.__tre) { const c = centro(), p = tre.contentWindow.__tre.sotto(c.x, c.y); return { u: p.u, v: p.v, d: tre.contentWindow.__tre.cam.dist }; }
    if (vista === 'piedi' && piedi) { const [a, b] = piedi.contentWindow.location.hash.slice(1).split('_').map(Number);
      if (isFinite(a) && isFinite(b) && partenza) { const u = mu(a), v = mv(b); if (Math.hypot(u - partenza.u, v - partenza.v) > 2e-6) return { u, v, d: 45 }; } return null; }
    const c = centro(), s = 256 * 2 ** S.z; return { u: S.u + (c.x - S.W / 2) / s, v: S.v + (c.y - S.H / 2) / s, d: km(S.z) };
  }

  /* pulsanti del 3D nella colonna di destra */
  const $id = i => document.getElementById(i), tre3 = () => tre && tre.contentWindow.__tre;
  const acceso = (b, on) => b.setAttribute('aria-pressed', on);
  let video = null;
  $id('cine').onclick = () => { const T = tre3(); if (!T) return;
    T.suCinema = on => acceso($id('cine'), on);
    T.cinema($id('cine').getAttribute('aria-pressed') !== 'true'); tre.contentWindow.focus(); };
  $id('nomi').onclick = () => { const T = tre3(); if (T) acceso($id('nomi'), T.nomi()); };
  const tasto = on => { const b = $id('rec'); b.classList.toggle('on', on); acceso(b, on); b.title = on ? 'Ferma e salva' : 'Registra video'; b.setAttribute('aria-label', b.title); };
  async function salva() {
    const v = video; video = null; tasto(false);
    const nome = `mappa-${new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')}.${v.est}`;
    const fine = v.ferma();
    let file = null;            // la finestra «Salva» va chiesta subito, mentre il tocco vale ancora
    if (window.showSaveFilePicker) try { file = await showSaveFilePicker({ suggestedName: nome, types: [{ description: 'Video', accept: { [v.tipo]: ['.' + v.est] } }] }); } catch (e) {}
    const blob = await fine;
    if (file) { const w = await file.createWritable(); await w.write(blob); await w.close(); return; }
    const f = new File([blob], nome, { type: v.tipo });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) try { await navigator.share({ files: [f] }); return; } catch (e) {}
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  $id('rec').onclick = () => {
    if (video) return salva();
    const T = tre3(); if (!T) return;
    try { video = T.registra(); tasto(true); tre.contentWindow.focus(); } catch (e) { alert('Questo browser non riesce a registrare il video.'); }
  };

  function passa(k) {
    if (k === vista) return;
    if (video) salva();
    const da = vista, dove = qui();
    /* in 3D: il nome scelto e' tra quelli sullo schermo? */
    const inVista = da === 'tre' && !!(S.sel && tre && tre.contentWindow.__tre && tre.contentWindow.__tre.aSchermo(S.sel.id));
    clearInterval(attesa);
    if (da === 'tre' && tre && tre.contentWindow.__tre) partenza = { ...dove, mossa: tre.contentWindow.__tre.mossa() };
    M.tool('');
    vista = 'mappa';                        // mentre si cambia, flyTo muove solo la mappa
    /* la mappa segue solo se nell'altra vista ci si e' spostati */
    if (dove && (da === 'piedi' || (da === 'tre' && partenza && partenza.mossa))) M.flyTo(dove.u, dove.v, zeta(dove.d), 0);
    if (da === 'piedi') { piedi.remove(); piedi = null; if (largo()) M.setPanel(pannelloPrima); }
    if (tre) { if (k === 'piedi') { tre.remove(); tre = null; } else tre.hidden = true; }
    const qua = dove || qui();
    vista = k;
    barra.querySelector('[data-v="tre"]').classList.remove('carica');
    aspetto(k === 'tre' ? 'mappa' : k);
    for (const b of barra.children) b.setAttribute('aria-pressed', b.dataset.v === k);
    document.getElementById('layers').hidden = true; document.getElementById('lbtn').setAttribute('aria-expanded', false); document.getElementById('lbtn').setAttribute('aria-pressed', false);
    if (k === 'tre') apriTre(qua.u, qua.v, qua.d);
    if (k === 'piedi') {
      pannelloPrima = document.body.classList.contains('phidden');
      if (largo()) M.setPanel(true); else M.setSheet('hidden');
      /* il luogo scelto, ma solo se lo si sta ancora guardando; altrimenti il centro della vista */
      const vicino = S.sel && S.sel.ll && S.sel.c !== 'r' && (inVista || Math.hypot(S.sel.x - qua.u, S.sel.y - qua.v) * 40075 * .84 < qua.d * .6);
      const s = vicino ? { u: S.sel.x, v: S.sel.y } : qua;
      apriPiedi(s.u, s.v);
    }
    if (k === 'mappa') M.draw();
  }

  /* bussola: l'ago rosso segna il nord; premendola ci si gira verso nord */
  const bussola = document.getElementById('bussola'), lancetta = document.getElementById('ago');
  const aperta = () => vista === 'tre' ? tre.contentWindow.__tre : vista === 'piedi' ? piedi.contentWindow.__piedi : null;
  let giro = 0;
  function ago() {
    cancelAnimationFrame(giro);
    if (vista === 'mappa') return;
    const a = aperta(); if (a && a.rotta) lancetta.setAttribute('transform', `rotate(${(-a.rotta() * 180 / Math.PI).toFixed(1)} 12 12)`);
    if (a && a.dallAlto) { const testo = a.dallAlto() ? '3D' : '2D';
      if (piega.textContent !== testo) { piega.textContent = testo; piega.title = testo === '3D' ? 'Inclina la vista' : 'Guarda dall’alto'; piega.setAttribute('aria-label', piega.title); } }
    giro = requestAnimationFrame(ago);
  }
  /* 2D / 3D: la scritta dice cosa si ottiene premendo (2D = dall'alto, 3D = inclinata), anche se si inclina con le dita */
  const piega = document.getElementById('piega');
  piega.onclick = () => { const a = aperta(); if (a && a.piega) a.piega(); };
  bussola.onclick = () => { const a = aperta(); if (a && a.nord) a.nord(); };

  /* W A S D e frecce valgono anche dopo aver usato il pannello o i pulsanti (non mentre si scrive) */
  for (const tipo of ['keydown', 'keyup']) addEventListener(tipo, e => {
    if (vista === 'mappa' || e.ctrlKey || e.metaKey || e.altKey || !/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)) return;
    if (tipo === 'keydown' && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const w = (vista === 'tre' ? tre : piedi).contentWindow;
    if (!e.code.startsWith('Shift')) { e.preventDefault(); e.stopPropagation(); }
    w.dispatchEvent(new w.KeyboardEvent(tipo, { code: e.code, key: e.key, shiftKey: e.shiftKey, bubbles: true, cancelable: true }));
  }, true);

  /* + e − nella vista 3D muovono la camera */
  for (const [id, f] of [['zin', .6], ['zout', 1.7]]) {
    const b = document.getElementById(id), mappa = b.onclick;
    b.onclick = e => { if (vista === 'tre') { const w = tre.contentWindow; if (w.__tre) w.__tre.zoom(f); } else mappa.call(b, e); };
  }
  addEventListener('resize', margini);
  new MutationObserver(() => setTimeout(() => { if (vista !== 'mappa') margini(); }, 380)).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-sheet'] });

  return { attiva: () => vista !== 'mappa', vai, passa, ridisegna: () => { const w = vista === 'tre' && tre && tre.contentWindow; if (w && w.__tre) w.__tre.draw(); } };
};
