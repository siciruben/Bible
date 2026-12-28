/* Animali: corpi lisci costruiti al volo, con ossa (collo, testa, zampe, coda, orecchie) e vita propria.
   Pecora awassi (testa bruna, coda grassa), capra nera di montagna, asino, gazzella di montagna.
   Coordinate in metri: y in alto, +z verso il muso. */
'use strict';
const FAUNA = (() => {
  /* ossa: 0 tronco, 1 collo, 2 testa, 3-6 cosce (ant. sx, ant. dx, post. sx, post. dx), 7-10 stinchi, 11 coda, 12-13 orecchie */
  const SPECIE = {
    pecora: { h: .66, lung: .36, largo: .19, alto: .21, collo: [[0, .67, .25], [0, .88, .45]], muso: [0, .76, .68], testa: .085, rc: .11, zampa: .036, x: .12, za: .23, zp: -.25,
      orecchio: { l: .15, w: .04, giu: .85 }, coda: [[0, .72, -.37], [0, .44, -.45], .085], lana: .022, passo: .55 },
    capra: { h: .64, lung: .33, largo: .15, alto: .18, collo: [[0, .72, .25], [0, .98, .42]], muso: [0, .91, .62], testa: .075, rc: .08, zampa: .03, x: .095, za: .22, zp: -.24,
      orecchio: { l: .2, w: .042, giu: 1.35 }, coda: [[0, .74, -.33], [0, .86, -.42], .03], corna: .2, lana: .006, passo: .6 },
    asino: { h: .84, lung: .5, largo: .22, alto: .25, collo: [[0, .95, .4], [0, 1.28, .66]], muso: [0, 1.04, .92], testa: .115, rc: .13, zampa: .048, x: .13, za: .34, zp: -.36,
      orecchio: { l: .26, w: .05, giu: -1.15 }, coda: [[0, 1.0, -.52], [0, .5, -.62], .03], lana: .004, passo: .8 },
    gazzella: { h: .62, lung: .29, largo: .105, alto: .15, collo: [[0, .66, .2], [0, 1.0, .36]], muso: [0, .93, .55], testa: .058, rc: .055, zampa: .019, x: .065, za: .2, zp: -.22,
      orecchio: { l: .12, w: .027, giu: -.75 }, coda: [[0, .71, -.29], [0, .58, -.36], .022], corna: .27, lana: 0, passo: .75 }
  };
  const somma = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], diff = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], per = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const uno = a => per(a, 1 / (Math.hypot(...a) || 1)), vett = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const r3 = (x, y, z) => Math.sin(x * 97.1 + Math.sin(y * 71.7) * 2) * Math.sin(y * 89.3 + Math.sin(z * 83.9) * 2) * Math.sin(z * 93.7 + Math.sin(x * 79.3) * 2);

  function scheletro(S) {
    const [c0, c1] = S.collo, piv = [[0, S.h, 0], c0, c1];
    const zampe = [[S.x, S.za, 1], [-S.x, S.za, 1], [S.x * 1.05, S.zp, 0], [-S.x * 1.05, S.zp, 0]].map(([x, z, ant]) => ({
      a: [x, S.h - S.alto * .25, z], g: [x, S.h * (ant ? .47 : .50), z + (ant ? .012 : -.075)], p: [x, .028, z + (ant ? .0 : -.035)], ant }));
    for (const z of zampe) piv.push(z.a); for (const z of zampe) piv.push(z.g);
    const nuca = c1, radice = [1, -1].map(s => somma(nuca, [s * S.testa * .75, S.testa * .55, .02]));
    piv.push(S.coda[0], ...radice);
    return { piv, zampe };
  }

  /* maglia liscia da una funzione di distanza ("surface nets") */
  function maglia(dist, min, max, c) {
    const n = [0, 1, 2].map(i => Math.ceil((max[i] - min[i]) / c) + 1), [nx, ny, nz] = n, d = new Float32Array(nx * ny * nz);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) d[(k * ny + j) * nx + i] = dist([min[0] + i * c, min[1] + j * c, min[2] + k * c]);
    const id = new Int32Array(nx * ny * nz).fill(-1), punti = [], passo = [1, nx, nx * ny];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const o = (k * ny + j) * nx + i; let s = [0, 0, 0], m = 0;
      for (let a = 0; a < 3; a++) for (let e = 0; e < 4; e++) {
        const u = (a + 1) % 3, w = (a + 2) % 3, da = o + (e & 1) * passo[u] + (e >> 1) * passo[w], A = d[da], B = d[da + passo[a]];
        if (A < 0 !== B < 0) { const p = [i, j, k]; p[u] += e & 1; p[w] += e >> 1; p[a] += A / (A - B); s = somma(s, p); m++; }
      }
      if (m) { id[o] = punti.length; punti.push([0, 1, 2].map(q => min[q] + s[q] / m * c)); }
    }
    const tri = [];
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const o = (k * ny + j) * nx + i;
      for (let a = 0; a < 3; a++) {
        if (d[o] < 0 === d[o + passo[a]] < 0) continue;
        const u = passo[(a + 1) % 3], w = passo[(a + 2) % 3], q = [id[o - u - w], id[o - w], id[o], id[o - u]];
        if (q.some(x => x < 0)) continue;
        tri.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      }
    }
    return { punti, tri };
  }

  function costruisci(nome, cella) {
    const S = SPECIE[nome], { piv, zampe } = scheletro(S), [c0, c1] = S.collo, parti = [];
    const capsula = (a, b, ra, rb, osso, k = .045, lato = 1) => parti.push({ osso, k, f: p => {
      const ab = diff(b, a), ap = diff(p, a), t = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2)));
      return Math.hypot((ap[0] - ab[0] * t) * lato, ap[1] - ab[1] * t, ap[2] - ab[2] * t) - (ra + (rb - ra) * t); } });
    const uovo = (c, r, osso, k = .06) => parti.push({ osso, k, f: p => { const q = [(p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]], l = Math.hypot(...q), l2 = Math.hypot(q[0] / r[0], q[1] / r[1], q[2] / r[2]); return l * (l - 1) / (l2 || 1); } });
    const h = S.h, L = S.lung;
    uovo([0, h + .01, -.01], [S.largo, S.alto, L], 0);
    uovo([0, h + .005, L * .52], [S.largo * .88, S.alto * 1.03, L * .52], 0);            // petto
    uovo([0, h + S.alto * .18, -L * .55], [S.largo * .92, S.alto * .86, L * .5], 0);     // groppa
    capsula(c0, c1, S.rc * 1.3, S.rc * .78, 1, .08, 1.25);
    const muso = S.muso, meta = somma(c1, per(diff(muso, c1), .45));
    uovo(somma(c1, per(diff(muso, c1), .12)), [S.testa, S.testa * 1.02, S.testa * 1.15], 2, .045);
    capsula(somma(c1, per(diff(muso, c1), .25)), muso, S.testa * .82, S.testa * (nome === 'asino' ? .56 : .46), 2, .035, 1.15);
    if (nome === 'pecora') capsula(somma(c1, [0, .02, .03]), meta, S.testa * .7, S.testa * .55, 2, .03);   // profilo montonino
    zampe.forEach((z, i) => {
      capsula(somma(z.a, [0, .04, 0]), z.g, S.zampa * (z.ant ? 2 : 2.7), S.zampa * 1.05, 3 + i, .055, 1.25);
      capsula(z.g, z.p, S.zampa * 1.02, S.zampa * .72, 7 + i, .018);
      capsula(z.p, somma(z.p, [0, -.004, .018]), S.zampa * .95, S.zampa * 1.02, 7 + i, .008);
    });
    capsula(S.coda[0], S.coda[1], S.coda[2] * (nome === 'pecora' ? 1.15 : .8), S.coda[2] * (nome === 'asino' ? .6 : nome === 'pecora' ? .72 : .5), 11, .03, nome === 'pecora' ? .75 : 1);
    if (nome === 'asino') capsula(S.coda[1], somma(S.coda[1], [0, -.14, -.02]), .048, .012, 11, .02);   // fiocco
    if (nome === 'asino') capsula(somma(c0, [0, .14, -.02]), somma(c1, [0, .1, -.04]), .04, .03, 1, .02, 1.6);   // criniera
    const dist = p => { let d = 9; for (const q of parti) { const e = q.f(p), k = q.k, t = Math.max(0, Math.min(1, .5 + .5 * (d - e) / k)); d = d + (e - d) * t - k * t * (1 - t); }
      if (S.lana > .01 && p[1] > S.h * .62) { const testa = Math.hypot(p[0] - c1[0], p[1] - c1[1], p[2] - muso[2] + .05); if (testa > .2) d -= S.lana * (r3(p[0] * .35, p[1] * .35, p[2] * .35) * .8 + .35); }
      return d; };
    const alto = c1[1] + S.testa + .1;
    const { punti, tri } = maglia(dist, [-S.largo - .1, -.05, -L - .3], [S.largo + .1, alto, muso[2] + .12], cella);
    const O = [];
    const scrivi = (p, n, col, ba, bb, w, pelo) => O.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2], ba, bb, Math.min(.5, w) + Math.round(pelo * 20));
    const vertici = punti.map(p => {
      const e = .006, n = uno([0, 1, 2].map(i => { const a = [...p], b = [...p]; a[i] += e; b[i] -= e; return dist(a) - dist(b); }));
      let m1 = [9, 0], m2 = [9, 0];       // le due ossa piu' vicine: pelle senza strappi alle giunture
      for (const q of parti) { const d = q.f(p); if (d < m1[0]) { if (q.osso !== m1[1]) m2 = m1; m1 = [d, q.osso]; } else if (d < m2[0] && q.osso !== m1[1]) m2 = [d, q.osso]; }
      const w = .5 * Math.max(0, 1 - (m2[0] - m1[0]) / .05);
      return { p, n, ...colore(nome, S, p, m1[1], zampe), a: m1[1], b: m2[0] < 9 ? m2[1] : m1[1], w };
    });
    for (let i = 0; i < tri.length; i += 3) {
      let t = [vertici[tri[i]], vertici[tri[i + 1]], vertici[tri[i + 2]]];
      const n = vett(diff(t[1].p, t[0].p), diff(t[2].p, t[0].p));
      if (n[0] * t[0].n[0] + n[1] * t[0].n[1] + n[2] * t[0].n[2] < 0) t = [t[0], t[2], t[1]];
      for (const v of t) scrivi(v.p, v.n, v.col, v.a, v.b, v.w, v.pelo);
    }
    /* orecchie, corna, occhi, narici: pezzi netti aggiunti a parte */
    const tubo = (punti, raggi, col, osso, lati, appiatti = [1, 0, 0], sottile = 1) => {
      const anelli = punti.map((q, j) => { const asse = uno(diff(punti[Math.min(j + 1, punti.length - 1)], punti[Math.max(0, j - 1)]));
        const l = uno(vett(asse, appiatti)), m = vett(asse, l);
        return Array.from({ length: lati }, (_, i) => { const a = i / lati * 6.28318, d = somma(per(l, Math.cos(a)), per(m, Math.sin(a) * sottile)); return { p: somma(q, per(d, raggi[j])), n: uno(somma(per(l, Math.cos(a) * sottile), per(m, Math.sin(a)))) }; }); });
      for (let j = 0; j < anelli.length - 1; j++) for (let i = 0; i < lati; i++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) {
        const v = anelli[j + b][(i + a) % lati]; scrivi(v.p, v.n, col, osso, osso, 0, 0); }
    };
    const testaCol = colore(nome, S, somma(c1, [S.testa, 0, .03]), 2, zampe).col;
    const O_ = S.orecchio;
    [1, -1].forEach((s, i) => {
      const r = piv[12 + i], dir = uno([s * Math.cos(O_.giu), -Math.sin(O_.giu), -.15]);
      if (O_.giu < 0) dir[0] *= .75;
      const d = uno(dir), P = [0, .25, .55, .8, 1].map(t => somma(somma(r, per(d, O_.l * t)), [0, 0, .012 * Math.sin(t * 3)]));
      tubo(P, [.6, 1, .95, .65, .04].map(k => k * O_.w), per(testaCol, .92), 12 + i, 10, uno([0, .2, 1]), .28);
    });
    if (S.corna) for (const s of [1, -1]) {
      let p = somma(c1, [s * S.testa * .42, S.testa * .82, .03]), P = [p];
      for (let j = 1; j <= 6; j++) { const t = j / 6, d = nome === 'capra' ? uno([s * .25, .9 - t * 1.3, -.35 - t * .5]) : uno([s * (.12 + .18 * Math.sin(t * 3.1)), .95, -.5 + t * .95]); p = somma(p, per(d, S.corna / 6)); P.push(p); }
      const base = nome === 'capra' ? .026 : .017;
      tubo(P, P.map((_, j) => base * (1 - j / 7) * (j % 2 ? .88 : 1)), [.11, .085, .06], 2, 7);
    }
    const sfera = (c, r, col, osso) => tubo([-1, -.7, 0, .7, 1].map(t => somma(c, [0, t * r, 0])), [.02, .72, 1, .72, .02].map(k => k * r), col, osso, 8, [0, 0, 1]);
    const lungoMuso = diff(muso, c1);
    for (const s of [1, -1]) {
      let p = somma(somma(c1, per(lungoMuso, .3)), [0, S.testa * .3, 0]);       // occhio: appoggiato sulla pelle
      let x = 0; while (x < .25 && dist([s * x, p[1], p[2]]) < 0) x += .002;
      sfera([s * (x - .004), p[1], p[2]], S.testa * .15, [.012, .008, .005], 2);
      sfera([s * (x + S.testa * .1 - .004), p[1] + S.testa * .07, p[2] + .004], S.testa * .035, [1.6, 1.6, 1.6], 2);
      sfera(somma(muso, [s * S.testa * .2, S.testa * .06, S.testa * (nome === 'asino' ? .5 : .42)]), S.testa * .09, [.02, .014, .012], 2);
    }
    return new Float32Array(O);
  }

  function colore(nome, S, p, osso, zampe) {
    const [x, y, z] = p, n = r3(x * .09, y * .09, z * .09), fine = r3(x * .5, y * .5, z * .5), h = S.h;
    const misto = (a, b, t) => { const k = Math.max(0, Math.min(1, t)); return [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k); };
    const sotto = (soglia, sfuma = .03) => (soglia - y) / sfuma + .5;
    const muso = Math.hypot(x, y - S.muso[1], z - S.muso[2]), testa = osso === 2;
    let col, pelo = 0;
    if (nome === 'pecora') {
      if (testa) col = misto([.20, .09, .04], [.10, .05, .03], 1 - muso / .12);
      else if (osso >= 7 && osso < 11 || (osso >= 3 && osso < 7 && y < h * .55)) col = [.30, .18, .10];
      else { col = misto([.70, .62, .46], [.50, .42, .30], sotto(h - .06, .2) + n * .5); pelo = 1; if (osso === 1 && y > .84) col = misto(col, [.22, .11, .05], (y - .84) / .05); }
    } else if (nome === 'capra') {
      col = misto([.030, .024, .022], [.075, .052, .040], n * 1.6 + fine * .6);
      if (testa && muso < .07) col = [.17, .12, .09];
      if (osso >= 7 && y < .2) col = misto(col, [.13, .085, .05], .7); pelo = .5;
    } else if (nome === 'asino') {
      col = misto([.27, .21, .16], [.33, .26, .19], n);
      const ventre = sotto(h - .1, .07); if (osso < 3) col = misto(col, [.62, .56, .46], ventre);
      if (testa && muso < .12) col = misto(col, [.66, .60, .50], (.12 - muso) / .03);
      if (testa && muso < .035) col = [.13, .09, .08];
      if (osso === 0 && Math.abs(x) < .025 && y > h + .1) col = [.085, .058, .045];                       // riga sul dorso
      if (osso === 0 && Math.abs(z - .25) < .03 && y > h + .02) col = misto(col, [.095, .065, .05], .9);   // croce sulle spalle
      if ((osso === 1 && y > 1.2) || (osso === 11 && y < .52) || (osso >= 7 && y < .09)) col = [.07, .048, .038];
      pelo = .35;
    } else {
      col = misto([.46, .25, .10], [.54, .31, .13], n);
      if (osso < 3 && y < h - .055) col = [.78, .72, .60];
      else if (osso === 0 && y < h - .01) col = [.10, .05, .025];                                          // banda scura sul fianco
      if (osso === 0 && z < -.21 && y < h + .09) col = [.84, .80, .70];                                    // specchio bianco
      if (testa) { const g = y - S.muso[1]; if (muso < .12 && g > .012) col = [.30, .15, .07]; if (muso < .045) col = [.55, .42, .30]; }
      if (osso >= 7) col = [.52, .34, .18];
      if (osso === 11) col = [.05, .03, .02];
      pelo = .2;
    }
    if (osso >= 7 && y < .055) col = [.045, .032, .024];                                                    // zoccoli
    return { col, pelo };
  }

  /* quanto deve ruotare il collo perche' il muso arrivi all'erba */
  function chinato(S) {
    const [c0, c1] = S.collo, ruota = (p, c, a) => { const y = p[1] - c[1], z = p[2] - c[2]; return [p[0], c[1] + y * Math.cos(a) - z * Math.sin(a), c[2] + y * Math.sin(a) + z * Math.cos(a)]; };
    const allunga = a => { const t = Math.max(0, Math.min(1, (a - .4) / 1.4)); return .5 * t * t * (3 - 2 * t); };     // come nello shader
    let meglio = [9, 0, 0];
    for (let a = .5; a < 2.7; a += .02) for (let b = -.9; b <= .3; b += .05) {
      const k = allunga(a), m = ruota(ruota(S.muso, c1, b).map((q, i) => q + (c1[i] - c0[i]) * k), c0, a), e = Math.abs(m[1] - .085) + Math.abs(b) * .02 + a * .004;
      if (m[2] > c0[2] - .05 && e < meglio[0]) meglio = [e, a, b];
    }
    return [meglio[1], meglio[2]];
  }

  return { SPECIE, scheletro, costruisci, chinato };
})();

/* ---- comportamento: branchi che brucano, camminano, si guardano attorno, si sdraiano, scappano ---- */
function creaBranchi({ suolo, acqua, caso }) {
  const branchi = new Map(), G = 150;
  const dolce = (v, meta, k) => v + (meta - v) * Math.min(1, k);
  const giro = (da, a) => Math.atan2(Math.sin(a - da), Math.cos(a - da));
  function nasce(i, j, arido) {
    const cx = (i + .25 + caso(i, j, 12) * .5) * G, cz = (j + .25 + caso(i, j, 13) * .5) * G, tipo = caso(i, j, 14);
    if (caso(i, j, 11) > .68 || acqua(cx, cz) > .25) return { cx, cz, capi: [] };
    const selvatici = arido > .6 ? tipo < .7 : tipo < .16, quanti = Math.floor(selvatici ? 3 + caso(i, j, 15) * 5 : 11 + caso(i, j, 15) * 15), capi = [];
    for (let k = 0; k < quanti; k++) {
      const r = n => caso(i * 31 + k, j * 17 - k, n);
      let specie = selvatici ? 'gazzella' : r(16) < .28 ? 'capra' : 'pecora';
      if (!selvatici && k === 0 && caso(i, j, 20) < .65) specie = 'asino';
      const piccolo = specie !== 'asino' && r(17) < .2, a = r(18) * 6.28, d = Math.sqrt(r(19)) * (selvatici ? 20 : 12), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (acqua(x, z) > .25) continue;
      capi.push({ specie, x, z, dir: r(21) * 6.28, piccolo, taglia: (piccolo ? .55 : .9) + r(22) * .2, tinta: .82 + r(23) * .3, seme: r(24) * 100, stato: 'bruca', fino: r(25) * 8,
        collo: 0, testa: 0, volto: 0, fase: r(26), passo: 0, giu: 0, v: 0, salto: 0, mx: x, mz: z, orecchie: 0, coda: 0 });
    }
    return { cx, cz, capi, selvatici };
  }
  function scegli(c, b, t) {
    const x = Math.random();
    if (x < .46) { c.stato = 'bruca'; c.fino = t + 4 + Math.random() * 10; }
    else if (x < .72) { c.stato = 'cammina'; const a = Math.random() * 6.28, d = Math.random() * (b.selvatici ? 20 : 12); c.mx = b.cx + Math.cos(a) * d; c.mz = b.cz + Math.sin(a) * d; c.fino = t + 14; }
    else if (x < .9 || b.selvatici) { c.stato = 'guarda'; c.fino = t + 2.5 + Math.random() * 5; c.meta = (Math.random() - .5) * 1.7; }
    else if (c.piccolo) { c.stato = 'gioca'; c.fino = t + 2 + Math.random() * 3; }
    else { c.stato = 'riposa'; c.fino = t + 14 + Math.random() * 30; }
  }
  return function aggiorna(ex, ez, arido, dt, t) {
    for (let i = Math.floor((ex - 380) / G); i <= (ex + 380) / G; i++) for (let j = Math.floor((ez - 380) / G); j <= (ez + 380) / G; j++) {
      const k = i + '_' + j; if (!branchi.has(k)) branchi.set(k, nasce(i, j, arido));
    }
    const tutti = [];
    for (const [k, b] of branchi) {
      const lontano = Math.hypot(b.cx - ex, b.cz - ez);
      if (lontano > 700) { branchi.delete(k); continue; }
      if (lontano > 420) continue;
      if (!b.selvatici && Math.random() < dt * .03) { const a = Math.random() * 6.28; b.cx += Math.cos(a) * 4; b.cz += Math.sin(a) * 4; }   // il gregge si sposta piano
      for (const c of b.capi) {
        const S = FAUNA.SPECIE[c.specie], da = Math.hypot(c.x - ex, c.z - ez), paura = c.specie === 'gazzella' ? 28 : c.specie === 'asino' ? 2.5 : 4.5;
        if (da < paura && c.stato !== 'scappa') { c.stato = 'scappa'; c.fino = t + (b.selvatici ? 5 + Math.random() * 3 : 2); }
        if (t > c.fino) scegli(c, b, t);
        let v = 0, collo = 0, testa = 0, volto = 0, giu = 0, salto = 0;
        const [aErba, bErba] = c.erba || (c.erba = FAUNA.chinato(S));
        if (c.stato === 'bruca') {
          const mastica = Math.sin(t * 7 + c.seme);
          collo = aErba + .035 * Math.sin(t * 1.3 + c.seme); testa = bErba + .07 * mastica * (Math.sin(t * .9 + c.seme) > -.3 ? 1 : .2); volto = .22 * Math.sin(t * .45 + c.seme);
          if (Math.sin(t * .33 + c.seme * 3) > .9) v = S.passo * .35;                        // un passo avanti senza alzare la testa
        } else if (c.stato === 'cammina') {
          const dx = c.mx - c.x, dz = c.mz - c.z;
          if (Math.hypot(dx, dz) < .8) c.fino = t; else { c.dir += giro(c.dir, Math.atan2(dx, dz)) * Math.min(1, dt * 1.8); v = S.passo; }
          collo = .12 + .05 * Math.sin(c.fase * 12.566); testa = -.04;
        } else if (c.stato === 'guarda') {
          volto = da < 14 ? Math.max(-1.1, Math.min(1.1, giro(c.dir, Math.atan2(ex - c.x, ez - c.z)))) : c.meta * (.7 + .3 * Math.sin(t * .8 + c.seme));
          collo = -.1; testa = .05 + .04 * Math.sin(t * 6 + c.seme) * (c.specie === 'gazzella' ? 0 : 1);
        } else if (c.stato === 'riposa') {
          giu = 1; collo = .12; testa = .06 * Math.sin(t * 5.5 + c.seme); volto = .35 * Math.sin(t * .2 + c.seme);
        } else if (c.stato === 'gioca') {
          v = 1.3; c.dir += dt * 2.2 * Math.sin(t * 1.7 + c.seme); salto = Math.abs(Math.sin(t * 6 + c.seme)) * .22; collo = -.15;
        } else {
          c.dir += giro(c.dir, Math.atan2(c.x - ex, c.z - ez)) * Math.min(1, dt * 5);
          v = c.specie === 'gazzella' ? 7.5 : c.specie === 'asino' ? 1.6 : 2.3; collo = .25;
          if (c.specie === 'gazzella') salto = Math.max(0, Math.sin(t * 8 + c.seme)) * .28;
          b.cx += (c.x - b.cx) * dt * .12; b.cz += (c.z - b.cz) * dt * .12;
        }
        if (c.giu > .15) v = 0;                                                             // prima si alza
        c.v = dolce(c.v, v, dt * 5);
        if (c.v > .02) {
          const nx = c.x + Math.sin(c.dir) * c.v * dt, nz = c.z + Math.cos(c.dir) * c.v * dt;
          if (acqua(nx + Math.sin(c.dir), nz + Math.cos(c.dir)) > .25) { c.dir += 2.4; c.fino = t; } else { c.x = nx; c.z = nz; }
          c.fase = (c.fase + c.v * dt / (S.h * c.taglia * (c.v > 3 ? 2.6 : 1.15))) % 1;
        }
        c.passo = dolce(c.passo, Math.min(1, c.v / (S.passo * .7)), dt * 6);
        c.collo = dolce(c.collo, collo, dt * 2.6); c.testa = dolce(c.testa, testa, dt * 9); c.volto = dolce(c.volto, volto, dt * 3);
        c.giu = dolce(c.giu, giu, dt * 1.6); c.salto = dolce(c.salto, salto, dt * 14);
        c.orecchie = Math.max(0, Math.sin(t * 1.9 + c.seme * 7) - .93) * 9 * Math.sin(t * 23);       // scatti d'orecchie
        c.coda = Math.sin(t * (c.stato === 'riposa' ? 1 : 3.5) + c.seme) * (Math.sin(t * .7 + c.seme * 2) > .2 ? .5 : .08);
        c.d = da; tutti.push(c);
      }
    }
    return tutti;
  };
}
