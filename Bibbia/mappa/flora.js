/* Ulivi e palme da dattero costruiti al volo, con la forma delle piante vere.
   Vertici come in vita/modelli.bin: posizione, normale, colore, (u, v, strato). Altezza 1.
   strato: >=0 foglia con immagine; -1.8 tronco di palma; -3 corteccia d'ulivo; -1 tinta unita. */
'use strict';
const FLORA = (() => {
  const caso = seme => () => { seme = (seme + 0x6D2B79F5) | 0; let t = Math.imul(seme ^ seme >>> 15, 1 | seme); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const su = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], per = (a, k) => [a[0] * k, a[1] * k, a[2] * k], giu = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const vett = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], uno = a => per(a, 1 / (Math.hypot(...a) || 1));
  const v = (O, p, n, c, u, w, s) => O.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], u, w, s);

  /* tubo lungo una spezzata curva; forma(t, angolo) moltiplica il raggio (scanalature, nodi, radici) */
  function tubo(O, P, r0, r1, lati, anelli, strato, col, forma = () => 1, u0 = 0, lungo = 1) {
    const punto = t => { const s = t * (P.length - 1), i = Math.min(P.length - 2, Math.floor(s)), k = s - i;
      const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
      return [0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * k + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * k * k + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * k * k * k)); };
    const griglia = [];
    let lato = null;
    for (let j = 0; j <= anelli; j++) {
      const t = j / anelli, q = punto(t), asse = uno(giu(punto(Math.min(1, t + .02)), punto(Math.max(0, t - .02))));
      lato = uno(lato ? giu(lato, per(asse, lato[0] * asse[0] + lato[1] * asse[1] + lato[2] * asse[2])) : vett(asse, [0, 0, 1]));
      const altro = vett(asse, lato), r = r0 + (r1 - r0) * t, riga = [];
      for (let i = 0; i <= lati; i++) { const a = (i % lati) / lati * 6.28318, k = r * forma(t, a);
        riga.push(su(q, su(per(lato, Math.cos(a) * k), per(altro, Math.sin(a) * k)))); }
      griglia.push(riga);
    }
    const norm = griglia.map((riga, j) => riga.map((_, i) => uno(vett(giu(riga[(i + 1) % lati], riga[(i + lati - 1) % lati]), giu(griglia[Math.min(anelli, j + 1)][i], griglia[Math.max(0, j - 1)][i])))));
    for (let j = 0; j < anelli; j++) for (let i = 0; i < lati; i++)
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]])
        v(O, griglia[j + b][i + a], norm[j + b][i + a], col, u0 + (i + a) / lati, (j + b) / anelli * lungo, strato);
    return punto;
  }

  /* ulivo: tronco corto, grosso, contorto e scanalato, spesso diviso; chioma larga e rada, argentata */
  function ulivo(seme, lieve) {
    const R = caso(seme), O = [], corteccia = [.23, .20, .155];
    const fusti = seme % 3 === 0 ? 1 : seme % 3 === 1 ? 2 : 3, a0 = R() * 6.28, punte = [];
    const nodi = Array.from({ length: 7 }, () => [R() * .85, R() * 6.28, .25 + R() * .45]);
    const forma = giro => (t, a) => {
      let k = 1 + .24 * Math.sin(3 * a + giro * t + seme) + .15 * Math.sin(5 * a - giro * 1.7 * t) + .06 * Math.sin(11 * a + giro * 2.3 * t);
      for (const [nt, na, f] of nodi) k += f * Math.exp(-((t - nt) ** 2) / .006 - (1 - Math.cos(a - na)) / .18);
      return k + .85 * Math.exp(-t * 11) * (1 + .7 * Math.sin(4 * a + seme));                      // radici affioranti
    };
    for (let f = 0; f < fusti; f++) {
      const a = a0 + f * 6.28 / fusti + (R() - .5), apri = fusti === 1 ? .05 : .1 + R() * .08, alto = .30 + R() * .12;
      const base = fusti === 1 ? [0, -.03, 0] : [Math.cos(a) * .045, -.03, Math.sin(a) * .045];
      const gomito = [Math.cos(a) * apri * .25 + (R() - .5) * .1, alto * .45, Math.sin(a) * apri * .25 + (R() - .5) * .1];
      const cima = [Math.cos(a) * apri + (R() - .5) * .08, alto, Math.sin(a) * apri + (R() - .5) * .08];
      const raggio = (fusti === 1 ? .105 : fusti === 2 ? .078 : .062) * (.85 + R() * .35);
      tubo(O, [base, gomito, cima], raggio, raggio * .62, lieve > 1 ? 6 : lieve ? 9 : 22, lieve > 1 ? 3 : lieve ? 6 : 22, -3, corteccia, forma((R() < .5 ? -1 : 1) * (4 + R() * 5)));
      const rami = fusti === 1 ? 4 : fusti === 2 ? 3 : 2;
      for (let r = 0; r < rami; r++) {
        const b = a + (r - (rami - 1) / 2) * (fusti === 1 ? 1.65 : 1.1) + (R() - .5) * .7, lungo = .2 + R() * .2;
        const fine = [cima[0] + Math.cos(b) * lungo, alto + .16 + R() * .26, cima[2] + Math.sin(b) * lungo];
        const mezzo = [(cima[0] + fine[0]) / 2 + (R() - .5) * .12, alto + (fine[1] - alto) * (.35 + R() * .4), (cima[2] + fine[2]) / 2 + (R() - .5) * .12];
        const P = [su(cima, [0, -.035, 0]), mezzo, fine];
        tubo(O, P, raggio * .55, .012, lieve > 1 ? 3 : lieve ? 5 : 9, lieve > 1 ? 2 : lieve ? 3 : 8, -3, corteccia, (t, g) => 1 + .18 * Math.sin(3 * g + t * 7));
        punte.push(fine, mezzo);
        for (let q = 0; q < 2; q++) {
          const c = R() * 6.28, punta = su(mezzo, [Math.cos(c) * .2, .06 + R() * .2, Math.sin(c) * .2]);
          if (!lieve) tubo(O, [mezzo, su(per(su(mezzo, punta), .5), [0, .03, 0]), punta], .016, .005, 5, 3, -3, corteccia);
          punte.push(punta);
        }
      }
    }
    /* chioma: ciuffi di rametti attorno alle punte, con vuoti fra l'uno e l'altro */
    const centro = [0, .6, 0];
    for (const q of punte.slice()) for (let k = 0; k < 2; k++) {
      const g = [q[0] + (R() - .5) * .28, q[1] + (R() - .35) * .2, q[2] + (R() - .5) * .28];
      if (Math.hypot(g[0], g[2]) < .66) punte.push(g);
    }
    for (const q of punte) {
      const fuori = uno(giu(q, centro));
      for (let k = 0; k < (lieve > 1 ? 2 : lieve ? 6 : 28); k++) {
        const d = uno([R() - .5, R() - .5, R() - .5]), raggio = Math.cbrt(R()) * .115;
        const c = su(q, [d[0] * raggio * 1.15, d[1] * raggio * .75, d[2] * raggio * 1.15]);
        const verso = uno(su(su(fuori, [0, .35, 0]), per([R() - .5, R() - .5, R() - .5], 2.6)));
        const lato = uno(vett(verso, uno([R() - .5, R() - .5, R() - .5])));
        const lun = (lieve > 1 ? .24 : lieve ? .15 : .075) * (.8 + R() * .4), lar = lun * .42;
        const n = uno(su(su(per(fuori, .9), [0, .45, 0]), per(d, .6)));
        const ombra = .7 + .45 * Math.min(1, Math.max(0, (c[1] - .42) * 1.6 + Math.hypot(c[0], c[2]) * .7));
        const col = [ombra * .62, ombra * .66, ombra * (.6 + R() * .1)];
        const p = [su(c, per(lato, -lar)), su(c, per(lato, lar)), su(su(c, per(verso, lun)), per(lato, -lar)), su(su(c, per(verso, lun)), per(lato, lar))];
        for (const i of [0, 1, 2, 2, 1, 3]) v(O, p[i], n, col, i & 1, i >> 1, 4);
      }
    }
    return new Float32Array(O);
  }

  /* palma da dattero: fusto diritto con le cicatrici delle foglie, corona di fronde pennate, grappoli */
  function palma(seme) {
    const R = caso(seme), O = [], curva = (R() - .5) * .09, cima = [curva, .74, (R() - .5) * .06];
    tubo(O, [[0, -.02, 0], [curva * .3, .25, 0], [curva * .7, .5, cima[2] * .5], cima], .033, .029, 14, 40, -1.8, [.30, .22, .14],
      (t, a) => 1 + .5 * Math.exp(-t * 30) + .09 * ((t * 38 + Math.sin(a * 4) * .3) % 1) + .5 * Math.exp(-((t - .97) ** 2) / .002));
    for (let f = 0; f < 34; f++) {
      const eta = f / 33, a = f * 2.39996 + R() * .4, secca = f > 30;
      const alzo = secca ? -.5 - R() * .5 : 1.35 - eta * 1.5 + (R() - .5) * .25, lun = .27 + R() * .07;
      const col = secca ? [.34, .25, .12] : [.10 + eta * .05, .19 + eta * .02, .06];
      const fuori = [Math.cos(a), 0, Math.sin(a)], lato = [-Math.sin(a), 0, Math.cos(a)];
      let p = su(cima, [fuori[0] * .02, .01 + (1 - eta) * .035, fuori[2] * .02]), incl = alzo;
      const passi = 20, asse = [p];
      for (let i = 0; i < passi; i++) { incl -= (secca ? .05 : .045 + eta * .055); const d = su(per(fuori, Math.cos(incl)), [0, Math.sin(incl), 0]); p = su(p, per(d, lun / passi)); asse.push(p); }
      tubo(O, [asse[0], asse[7], asse[13], asse[20]], .0055, .001, 5, 9, -1, [col[0] * 1.6, col[1] * 1.2, col[2]]);
      for (let i = 2; i <= passi; i++) for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
        const q = k ? per(su(asse[i], asse[i - 1]), .5) : asse[i], avanti = uno(giu(asse[i], asse[i - 1]));
        const dir = uno(su(su(per(lato, s), per(avanti, .85)), [0, (secca ? -.6 : .28) - R() * .35, 0]));
        const l = .085 * Math.sin(Math.min(1, i / passi * .85 + .12) * 3.14159) + .012, largo = per(avanti, .0062);
        const fine = su(su(q, per(dir, l)), [0, -l * .14, 0]), n = uno(vett(dir, avanti)); if (n[1] < 0) n.forEach((x, j) => n[j] = -x);
        const t = .85 + R() * .3, c = per(col, t);
        for (const x of [giu(q, largo), su(q, largo), fine]) v(O, x, n, c, 0, 0, -1);
      }
    }
    for (let g = 0; g < 5; g++) {                       // grappoli di datteri sotto la corona
      const a = g * 1.26 + R(), fine = su(cima, [Math.cos(a) * .085, -.055 - R() * .02, Math.sin(a) * .085]);
      tubo(O, [cima, su(cima, [Math.cos(a) * .06, .01, Math.sin(a) * .06]), fine], .004, .002, 4, 5, -1, [.62, .36, .05]);
      for (let k = 0; k < 60; k++) {
        const c = su(fine, [(R() - .5) * .038, (R() - .6) * .06, (R() - .5) * .038]), col = R() < .5 ? [.45, .19, .03] : [.62, .33, .04], r = .0045;
        const P = [[r, 0, 0], [0, 0, r], [-r, 0, 0], [0, 0, -r]].map(d => su(c, d));
        for (let i = 0; i < 4; i++) for (const y of [r * 1.6, -r * 1.6]) { const q = [P[i], P[(i + 1) % 4], su(c, [0, y, 0])]; for (const x of q) v(O, x, uno(giu(x, c)), col, 0, 0, -1); }
      }
    }
    return new Float32Array(O);
  }

  /* rametto d'ulivo: foglie strette opposte, verde cupo sopra e argento sotto, qualche oliva */
  function rametto() {
    const R = caso(77), cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.lineCap = 'round';
    const ramo = (x0, y0, x1, y1, grosso, coppie) => {
      g.strokeStyle = 'rgb(112,104,80)'; g.lineWidth = grosso; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      const dir = Math.atan2(y1 - y0, x1 - x0);
      for (let i = 0; i <= coppie; i++) for (const s of [-1, 1]) {
        const t = (i + .5 + R() * .3) / (coppie + 1), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, a = i === coppie ? dir + s * .2 : dir + s * (.55 + R() * .5), l = 34 + R() * 16, w = 5 + R() * 2.2;
        const tono = R(), col = tono < .38 ? [158, 172, 146] : tono < .72 ? [108, 128, 80] : [80, 102, 58];
        g.save(); g.translate(x, y); g.rotate(a);
        g.fillStyle = `rgb(${col})`; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .45, -w * 1.5, l, 0); g.quadraticCurveTo(l * .45, w * 1.5, 0, 0); g.fill();
        g.strokeStyle = 'rgba(205,210,170,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(2, 0); g.lineTo(l * .9, 0); g.stroke();
        g.restore();
      }
    };
    ramo(128, 256, 128, 30, 4, 8);
    for (const [y, s, l] of [[220, -1, 92], [190, 1, 96], [140, -1, 84], [112, 1, 74]]) ramo(128, y, 128 + s * l * .62, y - l * .75, 2.5, 4);
    for (let i = 0; i < 6; i++) { const x = 98 + R() * 60, y = 70 + R() * 150; g.fillStyle = R() < .6 ? 'rgb(38,30,42)' : 'rgb(118,128,50)';
      g.beginPath(); g.ellipse(x, y, 4.2, 6, R() - .5, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x - 2, y - 3, 2, 2); }
    const im = g.getImageData(0, 0, 256, 256);
    for (let i = 0; i < im.data.length; i += 4) if (im.data[i + 3] < 40) { im.data[i] = 112; im.data[i + 1] = 130; im.data[i + 2] = 90; }   // niente orli scuri da lontano
    return im;
  }

  function crea() {
    const M = {};
    for (let i = 0; i < 4; i++) { M['olivo' + i] = ulivo(11 + i, 0); M['ulivol' + i] = ulivo(11 + i, 1); M['ulivof' + i] = ulivo(11 + i, 2); }
    for (let i = 0; i < 2; i++) M['palma' + i] = palma(5 + i);
    return M;
  }
  return { crea, rametto };
})();
