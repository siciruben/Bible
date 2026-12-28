/* Alberi, animali, uccelli e ombre della vista a piedi. Regole di posizionamento in popola(). Modelli in vita/ (vedi CREDITI.txt). */
'use strict';
/* Zone di vegetazione naturale (antica, senza i rimboschimenti moderni):
   [latitudine, longitudine, raggio km, densità 0-1, tipo]. q: querce, pini, terebinti; p: palme; c: canne; o: uliveti */
const ZONE = [
  [32.99, 35.41, 8, .95, 'q'], [32.73, 35.05, 9, .9, 'q'], [33.06, 35.25, 9, .75, 'q'], [33.19, 35.76, 8, .7, 'q'],
  [32.33, 35.75, 20, .75, 'q'], [32.15, 35.17, 14, .55, 'q'], [31.74, 35.05, 11, .55, 'q'], [32.69, 35.39, 3, .9, 'q'],
  [32.95, 35.85, 14, .4, 'q'], [32.47, 35.42, 6, .45, 'q'],
  [31.87, 35.45, 7, .8, 'p'], [31.46, 35.385, 3, .8, 'p'], [31.04, 35.48, 6, .6, 'p'], [32.50, 35.52, 7, .5, 'p'], [32.84, 35.58, 11, .3, 'p'],
  [33.09, 35.61, 5, .85, 'c'],
  // uliveti noti dalle Scritture o dall'archeologia: monte degli Ulivi e Getsemani, Betania, Betlemme, Ebron, Sichem, colline di Galilea
  [31.7783, 35.2450, 1.3, 1, 'o'], [31.7794, 35.2397, .35, 1, 'o'], [31.7715, 35.2570, .8, .85, 'o'], [31.705, 35.19, 2.5, .7, 'o'],
  [31.53, 35.09, 3, .6, 'o'], [32.21, 35.27, 4, .7, 'o'], [32.90, 35.30, 8, .55, 'o'], [32.70, 35.31, 3, .5, 'o']];
function zona(lat, lon) {
  let z = { q: 0, p: 0, c: 0, o: 0 };
  for (const [a, o, r, d, t] of ZONE) {
    const km = Math.hypot((lat - a) * 111, (lon - o) * 111 * Math.cos(a * Math.PI / 180));
    z[t] = Math.max(z[t], d * Math.min(1, Math.max(0, (1.3 - km / r) / .6)));
  }
  return z;
}
async function creaVita({ gl, prog, suolo, acqua, fb, geo }) {
  const [idx, bin, corteccia, ...foglie] = await Promise.all([
    fetch('vita/modelli.json').then(r => r.json()), fetch('vita/modelli.bin').then(r => r.arrayBuffer()),
    new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = 'vita/corteccia.jpg'; }),
    ...[0, 1, 2, 3].map(i => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = `vita/f${i}.png`; }))]);
  const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 9, gl.RGBA8, 256, 256, 5);
  foglie.forEach((im, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 256, 256, 1, gl.RGBA, gl.UNSIGNED_BYTE, im));
  gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 4, 256, 256, 1, gl.RGBA, gl.UNSIGNED_BYTE, FLORA.rametto());
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  const scorza = gl.createTexture(); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, scorza);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, corteccia); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const modelli = prog(`
layout(location=0) in vec3 a; layout(location=1) in vec3 an; layout(location=2) in vec3 ac; layout(location=3) in vec3 at;
layout(location=4) in vec4 I; layout(location=5) in vec3 J; uniform float ombrando;
out vec3 w; out vec3 nn; out vec3 col; out vec3 uvs;
void main(){
  float c=cos(J.x), s=sin(J.x); mat3 R=mat3(c,0.,s, 0.,1.,0., -s,0.,c);
  vec3 p=R*(a*vec3(J.y,1.,J.y)*I.w);
  if(at.z>=0.&&ombrando<.5) p.x+=sin(ora*1.4+I.x*.3+a.y*4.)*.012*p.y;
  w=I.xyz+p; nn=R*an; col=ac*J.z; uvs=at; gl_Position=ombrando>.5?luceP(w):proietta(w);
}`, `
precision highp sampler2DArray; uniform sampler2DArray Fg; uniform float limite, da, ombrando, legno; uniform sampler2D Co;
in vec3 w; in vec3 nn; in vec3 col; in vec3 uvs; out vec4 o;
void main(){
  if(ombrando<.5){ float t=length(w.xz-eye.xz), k=nz(gl_FragCoord.xy*.73);       // passaggio graduale fra un dettaglio e l'altro
    if(k < smoothstep(limite-8.,limite+8.,t) || k >= smoothstep(da-8.,da+8.,t)) discard; }
  vec3 c=col, n=normalize(nn); if(dot(n,eye-w)<0. && uvs.z<3.5) n=-n;
  if(uvs.z>=0.){ vec4 t=texture(Fg,vec3(uvs.x,1.-uvs.y,uvs.z),uvs.z>3.5?-.9:0.); if(t.a<(uvs.z>3.5?.3:.45)) discard; c*=t.rgb*(uvs.z>3.5?1.05:.95);
    float v=fb(w.xz*1.7+w.y*2.3); c*=mix(vec3(.62,.72,.7),vec3(.95,1.02,.82),v); }
  if(ombrando>.5){ o=vec4(1.); return; }
  else if(uvs.z<-2.5){           // corteccia d'ulivo: grigia, a solchi profondi che si avvitano, con licheni
    float giro=uvs.x*6.2831853; vec2 q=vec2(cos(giro),sin(giro))*5.+vec2(uvs.y*5.,uvs.y*2.5);
    float solco=1.-abs(fb(q*vec2(1.7,1.3))*2.-1.), fine=fb(vec2(uvs.x*190.,uvs.y*26.)), scaglie=fb(vec2(uvs.x*60.+uvs.y*20.,uvs.y*70.));
    c*=(.6+fine*.55+scaglie*.35)*(1.-.62*smoothstep(.72,.97,solco));
    c=mix(c,vec3(.36,.37,.28),smoothstep(.6,.8,fb(q*.8+19.))*.55);
    c=mix(c,vec3(.10,.12,.04),smoothstep(.12,.0,uvs.y)*.6);
  }
  else if(uvs.z<-1.5){           // corteccia di palma: basi delle foglie a rombi e fibre
    vec2 q=vec2(uvs.x*9.,uvs.y*30.); q.x+=mod(floor(q.y),2.)*.5; vec2 k=fract(q)-.5;
    float bordo=smoothstep(.55,.95,abs(k.x)+abs(k.y)*1.25);
    float fibre=fb(vec2(uvs.x*150.,uvs.y*45.));
    c*=(.65+fibre*.7)*(1.-.5*bordo)*(1.+.35*smoothstep(-.1,.4,k.y));
  }
  else if(legno>.5 && uvs.z<0.){        // corteccia fotografica, proiettata dai due lati del tronco
    vec2 k=abs(n.xz)+.001; k/=k.x+k.y;
    vec3 b=texture(Co,vec2(w.z,w.y*.6)/1.3).rgb*k.x+texture(Co,vec2(w.x,w.y*.6)/1.3).rgb*k.y;
    c=b*mix(vec3(.75),vec3(.9,.9,.82),step(.5,legno-1.));
  }
  else if(uvs.z<0.) c*=.8+fb(w.xz*9.+w.y*7.)*.45;
  float contro=uvs.z>=0.? pow(max(dot(normalize(w-eye),sole),0.),3.) : 0.;
  float vis=visibile(w+n*.15+sole*.25), foglia=step(-.5,uvs.z);
  vec3 base=c; c*=vec3(.38,.44,.60)*(.6+.4*n.y)+mix(vec3(2.9,1.80,.74),vec3(2.0,1.45,.75),foglia)*(max((dot(n,sole)+.25)/1.25,0.))*mix(.08,1.,vis);
  c+=base*vec3(1.7,1.35,.45)*contro*foglia*mix(.1,1.,vis)*smoothstep(.35,.75,fb(w.xz*4.3+w.y*6.1));            // foglie attraversate dal sole
  o=vec4(grado(aria(c,w)),1.);
}`);
  const sagome = prog(`
layout(location=4) in vec4 I; layout(location=5) in vec3 J;
out vec3 w; out vec2 uv; out float tipo; out float tinta; out float limite; out float vicino;
void main(){
  int v=gl_VertexID, k=v%6;
  uv=vec2(k==1||k==4||k==5?1.:-1., k==2||k==3||k==5?1.:0.);
  float a=float(v/6)*1.0471976+J.x;
  tipo=mod(J.y,10.); vicino=floor(J.y/10.); tinta=J.z; limite=J.x;
  float largo=I.w*(tipo<.5?.75:(tipo<1.5?.6:(tipo<2.5?.25:(tipo<3.5?.6:.42))));
  w=I.xyz+vec3(cos(a)*uv.x*largo, uv.y*I.w, sin(a)*uv.x*largo);
  gl_Position=proietta(w);
}`, `
in float vicino; in vec3 w; in vec2 uv; in float tipo; in float tinta; in float limite; out vec4 o;
void main(){
  float t=length(w.xz-eye.xz), caso=nz(gl_FragCoord.xy*.73);
  if(caso >= smoothstep(vicino-8.,vicino+8.,t) || caso < smoothstep(1150.,1400.,t)) discard;
  if(tipo>3.5){
    vec2 p=vec2(uv.x,(uv.y-.76)*1.7); float ang=atan(p.y,p.x), raggi=.55+.45*pow(abs(sin(ang*5.+limite*7.)),.5);
    bool fusto=abs(uv.x)<.07 && uv.y<.75;
    if(!fusto && length(p)>raggi*.95) discard;
    vec3 cp=fusto && length(p)>.2 ? vec3(.22,.16,.10) : vec3(.15,.23,.08)*(.6+fb(uv*19.));
    o=vec4(grado(aria(cp*(vec3(.62,.74,.9)+vec3(1.6,1.2,.7)*uv.y),w)),1.); return;
  }
  float cy=tipo<1.5?.62:(tipo<2.5?.55:.55);
  vec2 q=vec2(uv.x,(uv.y-cy)*(tipo>2.5?1.6:2.4));
  bool tronco=abs(uv.x)<.07 && uv.y<cy;
  float foglie=fb(uv*17.+limite*40.);
  if(!tronco && (length(q)+(fb(uv*5.+limite*9.)-.5)*.9>.85 || foglie<.34)) discard;
  vec3 c=(tipo>.5&&tipo<1.5?vec3(.17,.21,.13):vec3(.08,.13,.045))*tinta*(.6+foglie);
  if(tronco) c=vec3(.10,.07,.045);
  c*=vec3(.42,.48,.66)*(.5+uv.y*.6)+vec3(3.0,1.8,.68)*clamp(uv.y-.25,0.,1.)*.9;
  o=vec4(grado(aria(c,w)),1.);
}`);
  const ombre = prog(`
layout(location=4) in vec4 I; layout(location=5) in vec3 J; uniform float raggio; out vec2 q; out vec2 suo;
void main(){
  int v=gl_VertexID, c=v/6, k=v%6;
  q=(vec2(c%6,c/6)+vec2(k==1||k==4||k==5?1.:0., k==2||k==3||k==5?1.:0.))/3.-1.;
  vec2 dir=normalize(sole.xz), lato=vec2(-dir.y,dir.x);
  float r=I.w*raggio*J.y;
  vec2 p=I.xz + (dir*q.x+lato*q.y)*r; suo=p;
  gl_Position=proietta(vec3(p.x, alto(p,dati(p))+.06, p.y));
}`, `in vec2 q; in vec2 suo; out vec4 o; void main(){
  float n=nz(suo*5.);       // lettiera di foglie secche e terra sotto le chiome
  float r=length(q)+(n-.5)*.5, piede=1.-smoothstep(.08,.42,r);       // piu' scuro stretto attorno al tronco
  o=vec4(mix(mix(vec3(.05,.035,.02),vec3(.22,.14,.06),n),vec3(.015,.012,.01),piede),max(.62*(1.-smoothstep(.35,1.,r)),.86*piede)); }`);
  const uccelli = prog(`
out vec3 w;
void main(){
  float id=float(gl_InstanceID), fase=ora*.12+id*.37+nz(vec2(id,3.))*2.;
  vec2 centro=floor(eye.xz/600.)*600.+vec2(300.,250.);
  float r=45.+nz(vec2(id,9.))*60.;
  vec3 p=vec3(centro.x+cos(fase)*r, eye.y+35.+nz(vec2(id,21.))*30., centro.y+sin(fase)*r);
  int k=gl_VertexID%3; float ala=gl_VertexID<3?1.:-1.;
  vec3 avanti=vec3(-sin(fase),0.,cos(fase)), fianco=vec3(cos(fase),0.,sin(fase));
  if(k==0) p+=avanti*.3; else if(k==1) p-=avanti*.25; else p+=fianco*ala*.9+vec3(0.,sin(ora*6.+id*2.)*.35,0.)-avanti*.15;
  w=p; gl_Position=proietta(w);
}`, `in vec3 w; out vec4 o; void main(){ o=vec4(grado(aria(vec3(.05,.045,.04),w)),1.); }`);

  /* un disegno per modello: vertici fissi, istanze che cambiano */
  const nuovi = FLORA.crea(), pezzi = [new Float32Array(bin)], vecchi = new Set(['olivo', 'palma', 'pecora', 'asino', 'gazzella']);
  let primo = pezzi[0].length / 12;
  for (const n of vecchi) delete idx[n];
  for (const [n, a] of Object.entries(nuovi)) { idx[n] = [primo, a.length / 12]; primo += a.length / 12; pezzi.push(a); }
  const dati = new Float32Array(primo * 12), vbo = gl.createBuffer();
  pezzi.reduce((o, a) => (dati.set(a, o), o + a.length), 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, dati, gl.STATIC_DRAW);
  const istanze = () => { const b = gl.createBuffer(), vao = gl.createVertexArray(); gl.bindVertexArray(vao); return { b, vao, n: 0 }; };
  const collega = b => { gl.bindBuffer(gl.ARRAY_BUFFER, b); for (const [loc, n, off] of [[4, 4, 0], [5, 3, 16]]) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 28, off); gl.vertexAttribDivisor(loc, 1); } };
  const M = {};
  for (const nome in idx) {
    const m = M[nome] = istanze();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    for (let l = 0; l < 4; l++) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 48, l * 12); }
    collega(m.b); gl.bindVertexArray(null);
  }
  const lontani = istanze(); collega(lontani.b); gl.bindVertexArray(null);
  const riempi = (m, a) => { m.n = a.length / 7; gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.DYNAMIC_DRAW); };

  const caso = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647 - 18); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const VICINO = { quercia: 90, olivo: 260, pino: 110, cespuglio: 80, acacia: 140, palma: 260 }, TIPO = { quercia: 0, olivo: 1, pino: 2, palma: 4, acacia: 3, cespuglio: 3 };
  const famiglia = n => n.replace(/[0-9]+$/, '').replace(/ulivo[lf]/, 'olivo');
  /* da quale a quale distanza si vede ogni modello */
  const fascia = n => n.startsWith('olivo') ? [-100, 52] : n.startsWith('ulivol') ? [52, 150] : n.startsWith('ulivof') ? [150, 260] : [-100, VICINO[famiglia(n)] || 1e5];
  const VEG = 1400, P = 9, LATO = 16 * P, blocchi = new Map(), TRONCO = { olivo: .17, quercia: .05, pino: .035, acacia: .045, palma: .04 };
  let tronchi = [], mancano = 0;
  /* le piante si calcolano una volta per blocco di terreno e poi restano dove sono: niente comparse o sparizioni camminando */
  function blocco(bi, bj) {
    const piante = [];
    const metti = (nome, x, z, alt, largo, tinta, rot) => piante.push([nome, x, suolo(x, z) - .1, z, alt, rot, largo, tinta]);
    const [qlat, qlon] = geo((bi + .5) * LATO, (bj + .5) * LATO);
    const arido = Math.min(.92, Math.max(.12, (32.9 - qlat) / 2.2 + (qlon > 35.4 && qlat < 32.5 ? .2 : 0)));
    /* vegetazione: una possibile pianta ogni 9 metri */
    for (let i = bi * 16; i < bi * 16 + 16; i++) for (let j = bj * 16; j < bj * 16 + 16; j++) {
      const x = (i + caso(i, j, 1) * .8) * P, z = (j + caso(i, j, 2) * .8) * P;
      const r = caso(i, j, 3), s = caso(i, j, 4), rot = caso(i, j, 5) * 6.28;
      const bosco = fb(x / 140, z / 140) + (fb(x / 31, z / 31) - .5) * .35;
      const uliveto = arido < .6 && fb(x / 260 + 9, z / 260) > .64;
      let dens = Math.max(0, (bosco - .47) * 3) * (1 - arido * .85) + .025 * (1 - arido) + .012;
      const Z = zona(...geo(x, z));
      dens = Math.max(dens, Z.q * (.6 + Math.min(1, Math.max(0, (bosco - .3) * 2.5))));
      if (r > Math.max(dens, uliveto ? 1 : 0, .6, Z.p, Z.c, Z.o)) continue;
      if (acqua(x, z) > .25) continue;
      if (distanzaSentiero(x, z) < 2.6) continue;       // niente tronchi in mezzo al sentiero
      const riva = [[30, 0], [-30, 0], [0, 30], [0, -30]].some(([a, b]) => acqua(x + a, z + b) > .5);
      const y = suolo(x, z), pendio = Math.abs(suolo(x + 5, z) - y) + Math.abs(suolo(x, z + 5) - y);
      if (pendio > 7) continue;
      if (Z.o > .2 && !riva) {                 // uliveto: alberi vecchi ben distanziati, poco altro sotto
        if (pendio < 6 && caso(i, j, 8) < Z.o * .72) metti('olivo', x, z, 4 + s * 2.6, 1, .9 + caso(i, j, 9) * .2, rot);
        else if (r < .05) metti('cespuglio', x, z, .35 + s * .6, 1.4, 1, rot);
        continue;
      }
      if (Z.p > 0 && y < 120 && fb(x / 70 + 3, z / 70) > .5 && r < Z.p * .3) {   // palmeti delle oasi
        metti('palma', x, z, 5 + s * 8, 1, .85 + s * .3, rot);
      } else if (Z.c > 0 && y < 130 && r < Z.c) {                                   // paludi di Hula
        metti('cespuglio', x, z, 1 + s * 1.6, .7, 1.25, rot);
      } else if (riva && y < -450) {                                                // Mar Morto: rive quasi spoglie
        if (r < .03) metti('cespuglio', x, z, .4 + s * .8, 1.4, 1.3, rot);
      } else if (riva) {                // lungo l'acqua: canneti, oleandri, palme nelle valli calde
        if (r > (y < -150 ? .95 : .55)) continue;   // boscaglia fitta del Giordano
        if (y < 60 && fb(x / 55, z / 55) > .57 && r < .3) metti('palma', x + (s - .5) * 14, z + (r - .15) * 40, 5 + s * 7, 1, 1, rot); else metti('cespuglio', x, z, 1.2 + s * 2, 1.1, .8, rot);
      } else if (uliveto && pendio < 3.5) {   // uliveti: piante distanziate in file
        if (caso(i, j, 8) > .22) { if (r < .04) metti('cespuglio', x, z, .5 + s, 1.3, .9, rot); continue; }
        metti('olivo', x + (s - .5) * 3, z + (caso(i, j, 9) - .5) * 3, 3.8 + s * 2.2, 1, 1, rot);
      } else if (arido > .65 && Z.q < .2) {
        const wadi = (suolo(x + 25, z) + suolo(x - 25, z) + suolo(x, z + 25) + suolo(x, z - 25)) / 4 - y > 1.2;   // acacie nei letti dei torrenti
        if (r < (wadi ? .16 : .006)) metti('acacia', x, z, 3 + s * 2.5, 1.5, 1, rot); else if (r < .04) metti('cespuglio', x, z, .4 + s * .7, 1.5, 1.2, rot);
      } else {
        const nord = suolo(x, z - 8) < y ? 1.25 : .85;    // versanti a nord piu' umidi
        if (r > dens * nord) continue;
        if (s < .38) metti('cespuglio', x, z, .7 + caso(i, j, 6) * 1.5, 1.35, 1, rot);
        else if (y > 550 && s < .65) metti('pino', x, z, 7 + caso(i, j, 6) * 6, 1, 1, rot);
        else if (s < .85) metti('quercia', x, z, 4.5 + caso(i, j, 6) * 4.5, 1.1, 1, rot);
        else metti('olivo', x, z, 3.2 + caso(i, j, 6) * 2.4, 1, 1, rot);
      }
    }
    return piante;
  }
  function popola(ex, ez) {
    const vicini = Object.fromEntries(Object.keys(idx).map(n => [n, []])), far = [];
    tronchi = []; mancano = 0;
    let nuovi = blocchi.size ? 4 : 1e9;                       // i blocchi lontani si aggiungono pochi per volta
    for (let bi = Math.floor((ex - VEG) / LATO); bi <= (ex + VEG) / LATO; bi++) for (let bj = Math.floor((ez - VEG) / LATO); bj <= (ez + VEG) / LATO; bj++) {
      const lontano = Math.hypot((bi + .5) * LATO - ex, (bj + .5) * LATO - ez);
      if (lontano > VEG + LATO) continue;
      const k = bi + '_' + bj; let piante = blocchi.get(k);
      if (!piante) { if (lontano > 700 && nuovi <= 0) { mancano++; continue; } nuovi--; blocchi.set(k, piante = blocco(bi, bj)); }
      for (const [nome, x, y, z, alt, rot, largo, tinta] of piante) {
        const d = Math.hypot(x - ex, z - ez), R = VICINO[nome];
        if (d > VEG) continue;
        if (d < 30 && TRONCO[nome]) tronchi.push(x, z, alt * TRONCO[nome] + .3);
        if (d < R + 18) {
          const n = Math.floor(rot * 53) % 4;
          if (nome === 'olivo') { for (const p of ['olivo', 'ulivol', 'ulivof']) { const [a, b] = fascia(p + n); if (d > a - 18 && d < b + 18) vicini[p + n].push(x, y, z, alt, rot, largo, tinta); } }
          else vicini[nome === 'palma' ? 'palma' + n % 2 : nome].push(x, y, z, alt, rot, largo, tinta);
        }
        if (d > R - 18 && (nome !== 'cespuglio' || d < 620)) far.push(x, y, z, alt, rot, TIPO[nome] + 10 * R, tinta);
      }
    }
    if (blocchi.size > 1500) for (const k of blocchi.keys()) { const [i, j] = k.split('_'); if (Math.hypot(i * LATO - ex, j * LATO - ez) > 2600) blocchi.delete(k); }
    for (const n in M) riempi(M[n], vicini[n]);
    riempi(lontani, far);
  }
  let ultimo = null, chiave = null;
  /* animali: un programma a parte, con le ossa; due livelli di dettaglio per specie */
  const bestie = prog(`
layout(location=0) in vec3 a; layout(location=1) in vec3 an; layout(location=2) in vec3 ac; layout(location=3) in vec3 os;
layout(location=4) in vec4 I; layout(location=5) in vec4 J; layout(location=6) in vec4 K; layout(location=7) in vec4 E;
uniform vec3 piv[14]; uniform float ombrando, altezza;
out vec3 w; out vec3 nn; out vec3 col; out vec3 mod_; out float pelo;
void giraX(inout vec3 p, inout vec3 n, vec3 c, float g){ float s=sin(g), k=cos(g); mat3 R=mat3(1.,0.,0., 0.,k,s, 0.,-s,k); p=c+R*(p-c); n=R*n; }
void giraY(inout vec3 p, inout vec3 n, vec3 c, float g){ float s=sin(g), k=cos(g); mat3 R=mat3(k,0.,-s, 0.,1.,0., s,0.,k); p=c+R*(p-c); n=R*n; }
// J: direzione, collo, testa, sguardo   K: fase del passo, ampiezza, sdraiato, tinta   E: orecchie, coda, pendenza, corsa
void osso(int b, inout vec3 p, inout vec3 n){
  if(b==0) return;
  if(b==12||b==13){ float s=b==12?1.:-1.; vec3 c=piv[b]; float g=E.x*.35*s, sn=sin(g), k=cos(g); mat3 R=mat3(k,sn,0., -sn,k,0., 0.,0.,1.); p=c+R*(p-c); n=R*n; }
  if(b==2||b>=12){ giraX(p,n,piv[2],J.z); giraY(p,n,piv[2],J.w*.55); }
  if(b==1||b==2||b>=12){ vec3 asta=piv[2]-piv[1];        // brucando il collo si distende
    p+=asta*.5*smoothstep(.4,1.8,J.y)*(b==1?clamp(dot(p-piv[1],asta)/dot(asta,asta),0.,1.):1.);
    giraX(p,n,piv[1],J.y); giraY(p,n,piv[1],J.w*.45); return; }
  if(b==11){ giraY(p,n,piv[11],E.y); return; }
  int z=b>=7?b-7:b-3; bool ant=z<2;
  float sfaso=z==0?.25:(z==1?.75:(z==2?0.:.5)); if(E.w>.5) sfaso=ant?.5+float(z)*.06:float(z-2)*.06;   // al galoppo le coppie vanno insieme
  float f=(K.x+sfaso)*6.2831853;
  float anca=-sin(f)*.36*(1.+E.w*.8)*K.y, piega=max(cos(f),0.)*.85*(1.+E.w*.5)*K.y;
  anca=mix(anca, ant?-.75:-1.15, K.z); piega=mix(piega*(ant?1.:-.65), ant?2.55:1.9, K.z);
  if(b>=7) giraX(p,n,piv[b],piega);
  giraX(p,n,piv[3+z],anca);
}
void main(){
  int b0=int(os.x+.5), b1=int(os.y+.5);
  // os.z = peso del secondo osso (0-0.5) + 20 * quantita' di pelo
  float intero=floor(os.z+.25), peso=max(os.z-intero,0.); pelo=intero/20.;
  vec3 p=a, n=an; osso(b0,p,n);
  if(peso>.001 && b1!=b0){ vec3 q=a, m=an; osso(b1,q,m); p=mix(p,q,peso); n=normalize(mix(n,m,peso)); }
  p.y+=sin(ora*2.2+I.x)*.003*step(float(b0),.5);                       // respiro
  p.y-=K.z*(piv[0].y-altezza*.42);
  giraX(p,n,vec3(0.,0.,0.),E.z);
  float c=cos(J.x), s=sin(J.x); mat3 R=mat3(c,0.,-s, 0.,1.,0., s,0.,c);
  w=I.xyz+R*(p*I.w); nn=R*n; col=ac*(ac.r>1.?1.:K.w); mod_=a; gl_Position=ombrando>.5?luceP(w):proietta(w);
}`, `
uniform float ombrando;
in vec3 w; in vec3 nn; in vec3 col; in vec3 mod_; in float pelo; out vec4 o;
void main(){
  if(ombrando>.5){ o=vec4(1.); return; }
  vec3 n=normalize(nn), c=col; vec3 m=mod_;
  float ricci=fb(m.zy*62.+m.x*23.), ciocche=fb(m.xz*27.+m.y*19.), pelame=fb(vec2(m.z*26.+m.x*9., m.y*170.));
  if(pelo>.8){ c*=.62+ricci*.55+ciocche*.3;                                   // vello a ricci
    n=normalize(n+(vec3(fb(m.yz*55.),fb(m.zx*55.+7.),fb(m.xy*55.+13.))-.5)*1.1); }
  else c*=1.+(pelame-.5)*.55*min(1.,pelo*3.+.4)+(ciocche-.5)*.25;
  vec3 v=normalize(eye-w); float orlo=pow(1.-clamp(dot(n,v),0.,1.),3.);
  float vis=mix(.12,1.,visibile(w+n*.09+sole*.12));
  float diretta=max((dot(n,sole)+.3)/1.3,0.);
  float basso=.62+.38*smoothstep(0.,.55,m.y);                                   // ombra sotto il ventre
  c*=(vec3(.42,.46,.66)*(.6+.4*n.y)+vec3(2.9,1.75,.72)*diretta*vis)*basso;
  c+=vec3(1.,.78,.5)*orlo*pow(max(dot(-v,sole),0.),2.)*.55*(.25+pelo)*vis;      // pelo in controluce
  if(col.r>1.) c=vec3(.5);
  o=vec4(grado(aria(c,w)),1.);
}`);
  const branchi = creaBranchi({ suolo, acqua, caso: (i, j, k) => caso(i, j, k) });
  const B = {};
  for (const nome in FAUNA.SPECIE) {
    const scheletro = FAUNA.scheletro(FAUNA.SPECIE[nome]);
    B[nome] = { piv: new Float32Array(scheletro.piv.flat()), h: FAUNA.SPECIE[nome].h, liv: [.019, .045].map(cella => {
      const a = FAUNA.costruisci(nome, cella), v = gl.createBuffer(), b = gl.createBuffer(), vao = gl.createVertexArray();
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
      for (let l = 0; l < 4; l++) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 48, l * 12); }
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      for (let l = 0; l < 4; l++) { gl.enableVertexAttribArray(4 + l); gl.vertexAttribPointer(4 + l, 4, gl.FLOAT, false, 64, l * 16); gl.vertexAttribDivisor(4 + l, 1); }
      gl.bindVertexArray(null);
      return { vao, b, n: a.length / 12, quanti: 0 };
    }) };
  }
  const piedi = istanze(); collega(piedi.b); gl.bindVertexArray(null);
  let tempo = performance.now();
  function muovi(pos, arido) {
    const ora = performance.now(), dt = Math.min(.08, (ora - tempo) / 1000); tempo = ora;
    const tutti = branchi(pos[0], pos[1], arido, dt, ora / 1000), dati = {}, ombrette = [];
    for (const n in B) dati[n] = [[], []];
    for (const c of tutti) {
      const fx = Math.sin(c.dir), fz = Math.cos(c.dir), l = .4 * c.taglia;
      const y = suolo(c.x, c.z), pendenza = Math.atan((suolo(c.x + fx * l, c.z + fz * l) - suolo(c.x - fx * l, c.z - fz * l)) / (2 * l));
      dati[c.specie][c.d < 32 ? 0 : 1].push(c.x, y + c.salto - .012, c.z, c.taglia, c.dir, c.collo, c.testa, c.volto, c.fase, c.passo, c.giu, c.tinta,
        c.orecchie, c.coda, -Math.max(-.45, Math.min(.45, pendenza)), c.v > 1.8 ? 1 : 0);
      if (c.d < 120) ombrette.push(c.x, y, c.z, c.taglia * (c.specie === 'asino' ? 1.5 : 1), c.dir, 1, 1);
    }
    for (const n in B) B[n].liv.forEach((m, i) => { m.quanti = dati[n][i].length / 16; gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dati[n][i]), gl.STREAM_DRAW); });
    riempi(piedi, ombrette);
  }
  function disegnaBestie(ombrando) {
    gl.useProgram(bestie); gl.uniform1f(gl.getUniformLocation(bestie, 'ombrando'), ombrando);
    for (const n in B) { gl.uniform3fv(gl.getUniformLocation(bestie, 'piv[0]'), B[n].piv); gl.uniform1f(gl.getUniformLocation(bestie, 'altezza'), B[n].h);
      for (const m of B[n].liv) { if (!m.quanti) continue; gl.bindVertexArray(m.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, m.quanti); } }
    gl.bindVertexArray(null);
  }
  /* mappa delle ombre: profondità vista dal sole, 220 m attorno a chi cammina */
  const profonda = lato => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, lato, lato);
    for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
    return t; };
  const vuota = profonda(1), mappa = profonda(2048), fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, mappa, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return {
    programmi: [modelli, sagome, ombre, uccelli, bestie],
    /* non si attraversano i tronchi: chi cammina ci gira attorno */
    urta(pos) {
      for (let i = 0; i < tronchi.length; i += 3) { const dx = pos[0] - tronchi[i], dz = pos[1] - tronchi[i + 1], d = Math.hypot(dx, dz), r = tronchi[i + 2];
        if (d < r) { pos[0] = tronchi[i] + (d ? dx / d : 1) * r; pos[1] = tronchi[i + 1] + (d ? dz / d : 0) * r; } }
    },
    ombra(pos, arido, zona) {
      if (!ultimo || mancano || Math.hypot(pos[0] - ultimo[0], pos[1] - ultimo[1]) > 8) { popola(pos[0], pos[1]); ultimo = [...pos]; }
      muovi(pos, arido);
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, vuota);   // non leggere la mappa mentre si scrive
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, 2048, 2048); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(modelli); gl.uniform1i(gl.getUniformLocation(modelli, 'Fg'), 3); gl.uniform1i(gl.getUniformLocation(modelli, 'Co'), 6); gl.uniform1f(gl.getUniformLocation(modelli, 'ombrando'), 1);
      for (const [n, m] of Object.entries(M)) { if (!m.n || n.startsWith('ulivof')) continue; gl.bindVertexArray(m.vao); gl.drawArraysInstanced(gl.TRIANGLES, idx[n][0], idx[n][1], m.n); }
      gl.uniform1f(gl.getUniformLocation(modelli, 'ombrando'), 0);
      disegnaBestie(1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, mappa);
    },
    disegna(pos, arido, zona, vuoto) {
      const loc = (p, n) => gl.getUniformLocation(p, n);
      gl.useProgram(ombre); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      for (const [n, m] of Object.entries(M)) { if (!m.n) continue; gl.uniform1f(loc(ombre, 'raggio'), { palma: .3 }[famiglia(n)] || .65); gl.bindVertexArray(m.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 216, m.n); }
      if (piedi.n) { gl.uniform1f(loc(ombre, 'raggio'), .65); gl.bindVertexArray(piedi.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 216, piedi.n); }
      gl.disable(gl.BLEND); gl.depthMask(true);
      gl.useProgram(modelli); gl.uniform1i(loc(modelli, 'Fg'), 3); gl.uniform1i(loc(modelli, 'Co'), 6);
      for (const [n, m] of Object.entries(M)) { if (!m.n) continue; gl.uniform1f(loc(modelli, 'da'), fascia(n)[0]); gl.uniform1f(loc(modelli, 'limite'), fascia(n)[1]); gl.uniform1f(loc(modelli, 'legno'), ({ quercia: 1, pino: 1, acacia: 1, cespuglio: 1 })[n] || 0); gl.bindVertexArray(m.vao); gl.drawArraysInstanced(gl.TRIANGLES, idx[n][0], idx[n][1], m.n); }
      disegnaBestie(0);
      gl.useProgram(sagome); gl.bindVertexArray(lontani.vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 18, lontani.n);
      gl.useProgram(uccelli); gl.bindVertexArray(vuoto); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, 18);
    }
  };
}
