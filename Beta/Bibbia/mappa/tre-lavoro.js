/* Prepara un riquadro della vista 3D: quote, pendenze, ombre, riva e forma del terreno.
   Gira in secondo piano (Worker); se non si puo', la pagina la usa direttamente. Colori e luce stanno in 3d.html. */
'use strict';
(() => {
const N = 64, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const mu = lo => (lo + 180) / 360, mv = la => { const s = Math.sin(la * Math.PI / 180); return .5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };
const M = 40075 * Math.cos(33 * Math.PI / 180);
/* Mar Morto: toglie le punte d'acqua sottili che entrano nella terra (difetti del contorno): bocca stretta, giro lungo */
function senzaPunte(r) {
  const lon = (r.b[0] + r.b[2]) * 180 - 180;
  if (lon < 35.3 || lon > 35.7 || r.b[1] > mv(31) || r.b[3] < mv(31.85)) return r;
  let P = []; for (let i = 0; i < r.p.length; i += 2) P.push([r.p[i], r.p[i + 1]]);
  const area = Q => Q.reduce((s, a, i) => { const b = Q[(i + 1) % Q.length]; return s + (a[0] - Q[0][0]) * (b[1] - Q[0][1]) - (b[0] - Q[0][0]) * (a[1] - Q[0][1]); }, 0);
  const km = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) * M, verso = Math.sign(area(P));
  for (let i = 0; i < P.length; i++) {
    let giro = 0, fino = 0;
    for (let j = i + 1; j < P.length && giro < 20; j++) { giro += km(P[j - 1], P[j]); const bocca = km(P[i], P[j]);
      if (j > i + 1 && bocca < .9 && giro > 1.5 && giro > 4 * bocca && Math.sign(area(P.slice(i, j + 1))) === verso) fino = j; }
    if (fino) P.splice(i + 1, fino - i - 1);
  }
  return { p: Float64Array.from(P.flat()), b: r.b };
}
const canvas = () => { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(256, 256); const c = document.createElement('canvas'); c.width = c.height = 256; return c; };
let dati = null, wg = null, wc = null;
function prepara() {
  return dati || (dati = fetch('data/base.json').then(r => r.json()).then(base => {
    const unpack = a => { const p = new Float64Array(a.length); let x = 0, y = 0; const b = [9, 9, -9, -9];
      for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; const u = mu(x / base.q), v = mv(y / base.q); p[i] = u; p[i + 1] = v;
        b[0] = Math.min(b[0], u); b[1] = Math.min(b[1], v); b[2] = Math.max(b[2], u); b[3] = Math.max(b[3], v); }
      return { p, b }; };
    const flat = o => typeof o[0] === 'number' ? [o] : o.flatMap(flat);
    wg = canvas().getContext('2d', { willReadFrequently: true });
    const [o, s, e, n] = base.bbox, g = .25;      // fuori da qui le coste dei dati non ci sono
    return { dentro: [mu(o + g), mv(n - g), mu(e - g), mv(s + g)], land: base.land.map(l => flat(l).map(unpack)), lakes: base.lakes.map(l => flat(l).map(unpack).map(senzaPunte).filter(r => { const lon = (r.b[0] + r.b[2]) * 180 - 180, v = (r.b[1] + r.b[3]) / 2;
      return !(lon > 43 && lon < 44.2 && v > mv(33.4) && v < mv(32.2)); })),      /* niente invasi moderni: lago Razzaza, presso Babilonia */ rivers: base.rivers.map(r => ({ s: r.s, ...unpack(r.p) })) };
  }).catch(e => { dati = null; throw e; }));
}
/* media su un quadrato di lato 2r+1, per capire dove il terreno e' valle o cresta */
function media(h, r) {
  const a = new Float32Array(65536), b = new Float32Array(65536);
  // oltre il bordo il pendio prosegue (riflessione rovesciata): cosi' non si vedono righe tra riquadri
  const v = (da, o, p, i) => i < 0 ? 2 * da[o] - da[o - i * p] : i > 255 ? 2 * da[o + 255 * p] - da[o + (510 - i) * p] : da[o + i * p];
  for (const [da, a2, passo, riga] of [[h, a, 1, 256], [a, b, 256, 1]]) for (let j = 0; j < 256; j++) {
    const o = j * riga; let s = 0;
    for (let i = -r; i <= r; i++) s += v(da, o, passo, i);
    for (let i = 0; i < 256; i++) { a2[o + i * passo] = s / (2 * r + 1); s += v(da, o, passo, i + r + 1) - v(da, o, passo, i - r); }
  }
  return b;
}
async function costruisci(t, img, sole) {
  const D = await prepara();
  const n = 2 ** t.z, size = 1 / n, tu = t.x * size, tv = t.y * size;
  wg.globalCompositeOperation = 'source-over'; wg.clearRect(0, 0, 256, 256);
  const h = new Float32Array(65536);            // senza immagine: riquadro piano, per mostrare subito coste e laghi
  if (img) {
    wg.drawImage(img, 0, 0);
    const d = wg.getImageData(0, 0, 256, 256).data;
    for (let i = 0; i < 65536; i++) h[i] = d[4 * i] * 256 + d[4 * i + 1] + d[4 * i + 2] / 256 - 32768;
  }
  // maschera: rosso = terra, verde = fiumi, blu = vicinanza alla riva, trasparenza = ombra portata
  const lod = t.z <= 6 ? 0 : t.z <= 8 ? 1 : 2, X = u => (u - tu) / size * 256, Y = v => (v - tv) / size * 256;
  const hit = b => !(b[2] < tu - size * .1 || b[0] > tu + size * 1.1 || b[3] < tv - size * .1 || b[1] > tv + size * 1.1);
  const path = (list, closed) => { const q = new Path2D(); for (const r of list) { if (!hit(r.b)) continue; const a = r.p, m = a.length;
    if (!closed) { q.moveTo(X(a[0]), Y(a[1])); for (let i = 2; i < m - 2; i += 2) q.quadraticCurveTo(X(a[i]), Y(a[i + 1]), (X(a[i]) + X(a[i + 2])) / 2, (Y(a[i + 1]) + Y(a[i + 3])) / 2); q.lineTo(X(a[m - 2]), Y(a[m - 1])); continue; }
    const P = i => [a[(i + m) % m], a[(i + 1 + m) % m]];
    for (let i = 0; i < m; i += 2) { const p = P(i), verso = o => { const k = Math.min(.5, .0015 / (Math.hypot(o[0] - p[0], o[1] - p[1]) || 1)); return [X(p[0] + (o[0] - p[0]) * k), Y(p[1] + (o[1] - p[1]) * k)]; };
      const s = verso(P(i - 2)), e = verso(P(i + 2)); if (i) q.lineTo(...s); else q.moveTo(...s); q.quadraticCurveTo(X(p[0]), Y(p[1]), ...e); }
    q.closePath(); } return q; };
  const land = path(D.land[lod], true), lakes = path(D.lakes[lod], true);
  wg.fillStyle = '#000'; wg.fillRect(0, 0, 256, 256);
  wg.fillStyle = '#f00'; wg.fill(land, 'evenodd'); wg.fillStyle = '#000'; wg.fill(lakes, 'evenodd');
  wg.globalCompositeOperation = 'lighter'; wg.lineJoin = 'round'; wg.lineCap = 'round';
  for (const w of [22, 16, 11, 7, 4]) { wg.strokeStyle = 'rgb(0,0,46)'; wg.lineWidth = w; wg.stroke(land); wg.stroke(lakes); }
  const fiumi = path(D.rivers.filter(r => r.s <= t.z - 1), false), kmpx = size * 40075 * Math.cos(33 * Math.PI / 180) / 256;
  wg.strokeStyle = 'rgb(0,12,0)'; for (const km of [1.3, .85, .45]) { wg.lineWidth = km / kmpx; wg.stroke(fiumi); }
  wg.strokeStyle = '#0f0'; wg.lineWidth = Math.max(1.3, .09 / kmpx); wg.stroke(fiumi);
  const mask = new Uint8Array(wg.getImageData(0, 0, 256, 256).data);
  // la linea di costa a risoluzione doppia, a parte: confini netti senza appesantire il resto
  if (!wc) { const c = canvas(); c.width = c.height = 512; wc = c.getContext('2d', { willReadFrequently: true }); }
  wc.setTransform(1, 0, 0, 1, 0, 0); wc.fillStyle = '#000'; wc.fillRect(0, 0, 512, 512); wc.setTransform(2, 0, 0, 2, 0, 0);
  wc.fillStyle = '#fff'; wc.fill(land, 'evenodd'); wc.fillStyle = '#000'; wc.fill(lakes, 'evenodd');
  const rgba = wc.getImageData(0, 0, 512, 512).data, costa = new Uint8Array(512 * 512);
  for (let i = 0; i < costa.length; i++) costa[i] = rgba[4 * i];
  // oltre l'area dei dati terra e mare si decidono dalle quote: cosi' a nord dell'Europa non compare un mare inventato
  const I = D.dentro;
  for (let j = 0; j < 256; j++) { const v = tv + (j + .5) / 256 * size;
    for (let i = 0; i < 256; i++) { const u = tu + (i + .5) / 256 * size;
      if (u >= I[0] && u <= I[2] && v >= I[1] && v <= I[3]) continue;
      const k = j * 256 + i; mask[4 * k] = !img || h[k] > 0 ? 255 : 0; if (mask[4 * k]) mask[4 * k + 2] = 0;
    } }
  const fondo = new Uint8Array(65536).fill(150);   // profondita' dell'acqua (0 = riva)
  for (let i = 0; i < 65536; i++) if (img && mask[4 * i] < 128 && h[i] <= 30) fondo[i] = Math.sqrt(clamp(-h[i] / 1500, 0, 1)) * 255;
  for (let i = 0; i < 65536; i++) if (mask[4 * i] < 128) {          // il mare e' piatto; i laghi tengono la loro quota
    const u = tu + (i % 256 + .5) / 256 * size, v = tv + ((i >> 8) + .5) / 256 * size;
    if (!D.lakes[lod].some(r => u >= r.b[0] && u <= r.b[2] && v >= r.b[1] && v <= r.b[3])) h[i] = 0;
  }
  if (img) { const q0 = h.slice();
    for (let k = 0; k < 65536; k++) if (mask[4 * k + 1] > 60 && mask[4 * k] > 127) { const x = k % 256, y = k >> 8; let low = q0[k];
      for (let j = Math.max(0, y - 4); j <= Math.min(255, y + 4); j++) for (let i = Math.max(0, x - 4); i <= Math.min(255, x + 4); i++) if (q0[j * 256 + i] < low) low = q0[j * 256 + i];
      h[k] = low; } }
  // pendenze (senza esagerazione), valli e creste, ombre portate
  const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (tv + size / 2))));
  const cell = size * 40075016 * Math.cos(lat) / 256;
  const vicino = media(h, 3), largo = media(h, 14), data = new Uint8Array(65536 * 4);
  const at = (i, j) => h[clamp(j, 0, 255) * 256 + clamp(i, 0, 255)];
  const oltre = (i, j) => { const a = clamp(i, 0, 255), b = clamp(j, 0, 255); return a === i && b === j ? h[b * 256 + a] : 2 * h[b * 256 + a] - at(2 * a - i, 2 * b - j); };
  const az = sole.direzione * Math.PI / 180, sx = Math.sin(az), sy = -Math.cos(az), salita = cell * Math.tan(sole.altezza * Math.PI / 180) / 2.2;
  const pend = g => 128 + Math.sign(g) * Math.sqrt(Math.min(Math.abs(g) / 2, 1)) * 127;
  const passi = [1, 2, 4, 6, 9, 13, 18, 25, 34, 45];
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
    const k = j * 256 + i, o = 4 * k, q = h[k];
    const il = i ? i - 1 : 0, ir = i < 255 ? i + 1 : 255, jt = j ? j - 1 : 0, jb = j < 255 ? j + 1 : 255;
    data[o] = pend((h[j * 256 + ir] - h[j * 256 + il]) / ((ir - il) * cell));
    data[o + 1] = pend((h[jb * 256 + i] - h[jt * 256 + i]) / ((jb - jt) * cell));
    data[o + 2] = clamp(128 + (q - vicino[k]) / cell * 260, 0, 255);
    data[o + 3] = clamp(128 + (q - largo[k]) / cell * 70, 0, 255);
    if (mask[o] < 128) data[o + 3] = fondo[k];
    let ombra = 0;
    for (let s = 0; s < passi.length; s++) { const p = passi[s], e = oltre(Math.round(i + sx * p), Math.round(j + sy * p)) - q - p * salita; if (e > ombra) ombra = e; }
    mask[o + 3] = clamp(ombra / (cell * 1.3), 0, 1) * 255;
  }
  // geometria: x e z in km dall'angolo del riquadro, y quota in km; vicino all'acqua scende al suo livello (niente dentellature)
  const R = 256 / N, vy = (i, j) => { let low = Infinity;
    for (let b = -R; b <= R; b += 2) for (let a = -R; a <= R; a += 2) { const k = clamp(j + b, 0, 255) * 256 + clamp(i + a, 0, 255); if ((mask[4 * k] < 128 || mask[4 * k + 1] > 60) && h[k] < low) low = h[k]; }
    return Math.min(low, at(i, j)); };
  const W = N + 1, count = W * W + 6 * W, pos = new Float32Array(count * 3), uv = new Float32Array(count * 2);
  let hi = 0;
  for (let j = 0; j < W; j++) {
    const v = tv + j / N * size, k = .001 * Math.cos(33 * Math.PI / 180) / Math.cos(Math.atan(Math.sinh(Math.PI * (1 - 2 * v))));
    for (let i = 0; i < W; i++) {
      const y = vy(Math.round(i * 255 / N), Math.round(j * 255 / N)) * k, p = j * W + i;
      pos[p * 3] = i / N * size * M; pos[p * 3 + 1] = y; pos[p * 3 + 2] = j / N * size * M;
      uv[p * 2] = (i / N * 255 + .5) / 256; uv[p * 2 + 1] = (j / N * 255 + .5) / 256; if (y > hi) hi = y;
    }
  }
  [i => i, i => N * W + i, i => i * W, i => i * W + N, i => N / 2 * W + i, i => i * W + N / 2].forEach((e, s) => { for (let i = 0; i < W; i++) {
    const a = e(i), c = W * W + s * W + i; pos.set([pos[a * 3], pos[a * 3 + 1] - size * M * .03, pos[a * 3 + 2]], c * 3); uv.set([uv[a * 2], uv[a * 2 + 1]], c * 2); } });
  return { h: Int16Array.from(h), data, mask, pos, uv, hi, costa };
}
/* quote: prima l'archivio sul telefono, poi la rete. Si tengono al massimo ARCHIVIO riquadri. */
const ARCHIVIO = 700;
let nuovi = 0;
async function sfoltisci(c) {
  const k = await c.keys(), via = k.filter(r => !/terrarium\/[0-5]\//.test(r.url));
  await Promise.all(via.slice(0, Math.max(0, k.length - ARCHIVIO)).map(r => c.delete(r)));
}
const scarica = async (t, signal) => {
  const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${t.z}/${t.x}/${t.y}.png`;
  let c = null, r = null;
  try { c = await caches.open('bibbia-tre-v1'); r = await (await caches.open('bibbia-israele-v1')).match(url) || await c.match(url); } catch (e) {}
  if (!r) {
    r = await fetch(url, { mode: 'cors', signal });
    if (!r.ok) throw new Error('quote ' + r.status);
    if (c) c.put(url, r.clone()).then(() => { if (++nuovi % 60 === 0) return sfoltisci(c); }).catch(() => {});
  }
  const blob = await r.blob();
  if (typeof createImageBitmap === 'function') return createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const img = new Image(); img.src = URL.createObjectURL(blob); await img.decode(); URL.revokeObjectURL(img.src); return img;
};
const fermi = new Map();
self.annulla = k => { const c = fermi.get(k); if (c) c.abort(); };
/* copertura reale del suolo (ESA WorldCover 2021): colore naturale e, in trasparenza, quanto e' alberato (0 = nessun dato) */
const CLASSI = [[0,100,0, 50,68,34, 255], [255,187,34, 108,104,62, 120], [255,255,76, 156,138,82, 36], [240,150,255, 134,132,66, 60],
  [250,0,0, 158,146,130, 40], [180,180,180, 186,160,118, 20], [240,240,240, 238,242,248, 16], [0,150,160, 74,96,60, 70], [0,207,117, 48,78,42, 230], [250,230,160, 142,138,96, 24]];
async function suolo(t, signal) {
  if (t.z < 7 || t.z > 14) return null;
  try {
    const stop = new AbortController(), via = () => stop.abort(); signal && signal.addEventListener('abort', via); const tempo = setTimeout(via, 7000);
    const r = await fetch(`https://mapproxy.terrascope.be/mapproxy/wmts/esa-worldcover-map-10m-2021-v2_map/webmercator/${String(t.z).padStart(2, '0')}/${t.x}/${t.y}.png`, { mode: 'cors', signal: stop.signal });
    clearTimeout(tempo); if (!r.ok) return null;
    const img = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const c = canvas(), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 256, 256);
    const d = g.getImageData(0, 0, 256, 256).data, out = new Uint8Array(d.length);
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue;
      const k = CLASSI.find(k => Math.abs(d[i] - k[0]) + Math.abs(d[i + 1] - k[1]) + Math.abs(d[i + 2] - k[2]) < 24);
      if (k) { out[i] = k[3]; out[i + 1] = k[4]; out[i + 2] = k[5]; out[i + 3] = k[6]; } }
    return out;
  } catch (e) { return null; }
}
self.riquadro = async (t, sole, k, piano) => {
  const c = new AbortController(); fermi.set(k, c);
  try {
    const img = piano ? null : await scarica(t, c.signal);
    if (c.signal.aborted) throw new DOMException('annullato', 'AbortError');
    const uso = suolo(t); const out = await costruisci(t, img, sole); out.uso = await uso; if (img && img.close) img.close(); return out;
  } finally { fermi.delete(k); }
};
if (typeof document === 'undefined') onmessage = async e => {
  const { k, t, sole, piano, annulla } = e.data;
  if (annulla) return self.annulla(annulla);
  try { const o = await self.riquadro(t, sole, k, piano); postMessage({ k, o }, [o.h.buffer, o.data.buffer, o.mask.buffer, o.pos.buffer, o.uv.buffer, o.costa.buffer, ...(o.uso ? [o.uso.buffer] : [])]); }
  catch (err) { postMessage({ k, errore: String(err && err.message || err), annullato: err && err.name === 'AbortError' }); }
};
})();
