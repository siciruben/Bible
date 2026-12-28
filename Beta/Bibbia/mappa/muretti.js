/* Muretti a secco dei terrazzamenti, solo negli uliveti (tipo 'o' in vita.js).
   RICOSTRUZIONE ILLUSTRATIVA: seguono le curve di livello del rilievo di oggi, non sono resti rilevati. */
'use strict';
function creaMuretti({ gl, prog, suolo, acqua, geo, zona, telefono }) {
  const RAGGIO = telefono ? 42 : 70, C = 1.5, DISLIVELLO = 2.6;
  /* una pietra: icosfera spezzata da piani di frattura; due dettagli, vicino e lontano */
  const t = 1.618, P = [[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]];
  const F = [0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];
  const unita = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
  function sfera(volte) {
    let T = []; for (let i = 0; i < F.length; i += 3) T.push([P[F[i]], P[F[i + 1]], P[F[i + 2]]].map(unita));
    for (let v = 0; v < volte; v++) T = T.flatMap(([a, b, c]) => { const m = (x, y) => unita(x.map((q, i) => q + y[i])), ab = m(a, b), bc = m(b, c), ca = m(c, a);
      return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]; });
    return new Float32Array(T.flat(2));
  }
  const p = prog(`
layout(location=0) in vec3 a; layout(location=1) in vec4 I; layout(location=2) in vec3 J;   // I: posizione, direzione  J: lunghezza, altezza, caso
uniform float ombrando;
out vec3 w; out vec3 liscia; out float caso; out float giu; out vec2 disco;
float r1(float k){ return fract(sin(J.z*517.3+k*91.7)*43758.5453); }
void main(){
  disco=vec2(0.); caso=J.z; giu=a.y; liscia=a;
  float c=cos(I.w), s=sin(I.w);
  if(ombrando>.5){
    if(gl_VertexID>=36){ gl_Position=vec4(2.,2.,2.,1.); return; }
    float a0=float(gl_VertexID/3)*.5235988, a1=a0+.5235988; int kk=gl_VertexID%3;
    disco=kk==0?vec2(0.):(kk==1?vec2(cos(a0),sin(a0)):vec2(cos(a1),sin(a1)));
    vec2 q=disco*vec2(J.x*1.05,J.x*.9+.12); vec2 xz=I.xz+vec2(q.x*c-q.y*s, q.x*s+q.y*c);
    w=vec3(xz.x, alto(xz,dati(xz))+.02, xz.y); gl_Position=proietta(w); return;
  }
  vec3 m=sign(a)*pow(abs(a),vec3(.62));                                   // blocco squadrato
  m*=1.+(nz(a.xy*2.3+a.z*3.1+J.z*97.)-.5)*.55+(nz(a.zy*6.1+a.x*4.+J.z*31.)-.5)*.2;
  for(int j=0;j<5;j++){ float k=float(j)*3.; vec3 nt=normalize(vec3(r1(k)-.5,r1(k+1.)-.5,r1(k+2.)-.5));
    float fuori=dot(m,nt)-(.62+.32*r1(k+40.)); if(fuori>0.) m-=nt*fuori; }
  vec3 q=m*vec3(J.x*1.05,J.y*1.25,J.x*.85)*.95;
  w=I.xyz+vec3(q.x*c-q.z*s, q.y, q.x*s+q.z*c);
  gl_Position=proietta(w);
}`, `
in vec3 w; in vec3 liscia; in float caso; in float giu; in vec2 disco; uniform float raggio, ombrando; out vec4 o;
void main(){
  float via=smoothstep(raggio-14.,raggio-3.,length(w.xz-eye.xz));
  if(ombrando>.5){ o=vec4(.022,.02,.016,.72*(1.-smoothstep(.3,1.,length(disco)))*(1.-via)); return; }
  if(nz(gl_FragCoord.xy*.73)<via) discard;
  vec3 cr=cross(dFdx(w),dFdy(w)); vec3 n=dot(cr,cr)>1e-14?normalize(cr):vec3(0.,1.,0.); if(dot(n,eye-w)<0.) n=-n;
  vec3 c=pietra(w,n,.25+caso*.7,length(fwidth(w))*.7,1.);
  float sotto=smoothstep(-.8,.35,giu);
  c=mix(c*vec3(.55,.45,.32),c,.35+.65*sotto);                      // terra alla base
  c*=(vec3(.52,.56,.72)*(.6+.4*n.y))*(.55+.45*sotto)+vec3(2.9,1.85,.9)*max((dot(n,sole)+.2)/1.2,0.)*visibile(w);
  o=vec4(grado(aria(c,w)),1.);
}`);
  const livelli = [sfera(2), sfera(1)].map(forma => {
    const vao = gl.createVertexArray(), istanze = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, forma, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, istanze);
    for (const [l, n, off] of [[1, 4, 0], [2, 3, 16]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 28, off); gl.vertexAttribDivisor(l, 1); }
    gl.bindVertexArray(null);
    return { vao, istanze, vertici: forma.length / 3, quante: 0 };
  });
  const DETTAGLIO = telefono ? 11 : 20;
  let tutte = [], dove = null;
  function dividi(ex, ez) {
    const a = [[], []];
    for (let i = 0; i < tutte.length; i += 7) { const g = a[Math.hypot(tutte[i] - ex, tutte[i + 2] - ez) < DETTAGLIO ? 0 : 1]; for (let k = 0; k < 7; k++) g.push(tutte[i + k]); }
    livelli.forEach((l, i) => { l.quante = a[i].length / 7; gl.bindBuffer(gl.ARRAY_BUFFER, l.istanze); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a[i]), gl.DYNAMIC_DRAW); });
    dove = [ex, ez];
  }

  const caso = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  let chiave = '';
  /* curve di livello col metodo dei quadrati, su una griglia fissa nel mondo: le pietre non si spostano camminando.
     Ogni blocco di 24 m si calcola una volta sola, pochi per fotogramma, per non fare scatti. */
  const LATO = 16 * C, N = 17, blocchi = new Map();
  const liscio = (x, z) => (suolo(x + 2, z) + suolo(x - 2, z) + suolo(x, z + 2) + suolo(x, z - 2)) / 4;
  function blocco(bi, bj) {
    const out = [], i0 = bi * 16, j0 = bj * 16, h = new Float32Array(N * N);
    for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) h[b * N + a] = liscio((i0 + a) * C, (j0 + b) * C);
    for (let b = 0; b < N - 1; b++) for (let a = 0; a < N - 1; a++) {
      const i = i0 + a, j = j0 + b, x = i * C, z = j * C;
      const q = [h[b * N + a], h[b * N + a + 1], h[(b + 1) * N + a + 1], h[(b + 1) * N + a]];
      const min = Math.min(...q), max = Math.max(...q), liv = Math.ceil(min / DISLIVELLO) * DISLIVELLO;
      if (liv > max) continue;
      const pendio = (max - min) / C;
      if (pendio < .05 || pendio > .6) continue;                  // in piano o su roccia ripida niente terrazze
      if (zona(...geo(x, z)).o < .3 || acqua(x, z) > .1) continue;
      const V = [[x, z], [x + C, z], [x + C, z + C], [x, z + C]], tagli = [];
      for (let e = 0; e < 4; e++) { const A = q[e], B = q[(e + 1) % 4];
        if ((A < liv) !== (B < liv)) { const k = (liv - A) / (B - A), s = V[e], f = V[(e + 1) % 4]; tagli.push([s[0] + (f[0] - s[0]) * k, s[1] + (f[1] - s[1]) * k]); } }
      for (let s = 0; s + 1 < tagli.length; s += 2) {
        const [A, B] = [tagli[s], tagli[s + 1]], dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), dir = Math.atan2(dz, dx);
        const n = Math.max(1, Math.round(L / .3));
        for (let k = 0; k < n; k++) {
          const u = (k + .5) / n, px = A[0] + dx * u, pz = A[1] + dz * u;
          const si = Math.round(px * 7), sj = Math.round(pz * 7);
          const crollo = caso(Math.floor(px / 3.5), Math.floor(pz / 3.5), 5);     // tratti caduti
          const file = crollo < .08 ? 0 : crollo < .22 ? 2 : crollo < .55 ? 3 : 4;
          if (distanzaSentiero(px, pz) < 1.35) continue;              // il sentiero passa nel muretto
          const y = suolo(px, pz);
          for (let f = 0; f < file; f++) {
            const r = caso(si, sj, f), r2 = caso(si, sj, f + 9), alto = .16 + r2 * r2 * .14 - f * .01, sfalsa = (f % 2) * .16;
            out.push(px + Math.cos(dir) * sfalsa + (r - .5) * .08, y + .05 + f * .18 + (r2 - .5) * .05, pz + Math.sin(dir) * sfalsa + (r2 - .5) * .08, dir + (r - .5) * .45,
              .2 + r * r * .42, alto, caso(si, sj, f + 17));
          }
          if (crollo < .3 && caso(si, sj, 31) < .5) {       // pietre rotolate a valle
            const r = caso(si, sj, 32), sx = px + (r - .5) * 1.6, sz = pz + (caso(si, sj, 33) - .5) * 1.6;
            out.push(sx, suolo(sx, sz) + .03, sz, r * 6.28, .2 + r * .2, .14, caso(si, sj, 34));
          }
        }
      }
    }
    return out;
  }
  function aggiorna(ex, ez) {
    const serve = [], k = [];
    for (let bi = Math.floor((ex - RAGGIO) / LATO); bi <= (ex + RAGGIO) / LATO; bi++) for (let bj = Math.floor((ez - RAGGIO) / LATO); bj <= (ez + RAGGIO) / LATO; bj++) {
      const d = Math.hypot((bi + .5) * LATO - ex, (bj + .5) * LATO - ez);
      if (d < RAGGIO + LATO * .7) serve.push([d, bi, bj]);
    }
    serve.sort((a, b) => a[0] - b[0]);                      // prima i vicini
    let nuovi = blocchi.size ? 2 : 1e9;
    for (const [, bi, bj] of serve) { const n = bi + '_' + bj;
      if (!blocchi.has(n)) { if (nuovi <= 0) continue; nuovi--; blocchi.set(n, blocco(bi, bj)); }
      k.push(n); }
    const nuova = k.slice().sort().join();
    if (nuova === chiave) return;
    chiave = nuova;
    tutte = k.flatMap(n => blocchi.get(n)); dove = null;
    if (blocchi.size > 400) for (const n of blocchi.keys()) { if (blocchi.size <= 300) break; if (!k.includes(n)) blocchi.delete(n); }
  }
  return {
    programma: p,
    disegna(pos) {
      aggiorna(pos[0], pos[1]);
      if (!tutte.length) return;
      if (!dove || Math.hypot(pos[0] - dove[0], pos[1] - dove[1]) > 2.5) dividi(pos[0], pos[1]);
      gl.useProgram(p); gl.uniform1f(gl.getUniformLocation(p, 'raggio'), RAGGIO);
      const om = gl.getUniformLocation(p, 'ombrando');
      gl.uniform1f(om, 1); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      for (const l of livelli) { if (!l.quante) continue; gl.bindVertexArray(l.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, l.quante); }
      gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(om, 0);
      for (const l of livelli) { if (!l.quante) continue; gl.bindVertexArray(l.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, l.vertici, l.quante); }
      gl.bindVertexArray(null);
    }
  };
}
