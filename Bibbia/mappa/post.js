/* Resa "da fotografia": la scena si disegna in alta gamma, poi bagliore, raggi del sole, leggera sfocatura
   dei primissimi piani e correzione del colore. Se il dispositivo non lo permette, si disegna come prima. */
'use strict';
function creaPost(gl) {
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  const shader = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
  const VS = `#version 300 es
  out vec2 q; void main(){ q=vec2(gl_VertexID==1?2.:0., gl_VertexID==2?2.:0.); gl_Position=vec4(q*2.-1.,0.,1.); }`;
  const prog = fs => { const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; in vec2 q; out vec4 o;\n' + fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; return { p, u: n => n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n)) }; };
  /* riduce: media di 4 campioni; al primo passo tiene solo cio' che brilla */
  const giu = prog(`uniform sampler2D A; uniform vec2 px; uniform float soglia;
  void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec3 x=texture(A,q+(vec2(i&1,i>>1)*2.-1.)*px).rgb; if(!any(isnan(x))) c+=min(x,vec3(6.)); } c*=.25;
    if(soglia>0.){ float l=max(c.r,max(c.g,c.b)); c*=max(l-soglia,0.)/max(l,1e-3); }
    o=vec4(min(c,vec3(8.)),1.); }`);
  const su = prog(`uniform sampler2D A; uniform vec2 px;
  void main(){ vec3 c=vec3(0.); for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) c+=texture(A,q+vec2(i,j)*px).rgb*(i==0?2.:1.)*(j==0?2.:1.); o=vec4(c/16.,1.); }`);
  /* raggi: la luce del cielo vicino al sole, trascinata verso lo spettatore; alberi e colline la interrompono */
  const raggi = prog(`uniform sampler2D A, Z; uniform vec2 S; uniform float asp;
  void main(){ vec2 d=(S-q)/40.; vec2 p=q+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.55); vec3 c=vec3(0.); float peso=1.;
    for(int i=0;i<40;i++){ vec2 r=(p-S)*vec2(asp,1.); float cielo=step(.999999,texture(Z,p).r);
      c+=min(texture(A,p).rgb,vec3(3.))*cielo*exp(-dot(r,r)*14.)*peso; p+=d; peso*=.965; }
    o=vec4(c/18.,1.); }`);
  const fine = prog(`uniform sampler2D A, B, C, R, Z; uniform vec2 S, px; uniform float ora, davanti, asp;
  float dist(vec2 p){ float z=texture(Z,p).r*2.-1.; return .8/(1.0000089-z); }
  void main(){
    vec3 c=texture(A,q).rgb;
    float d=dist(q), sfoca=max(1.-smoothstep(1.1,4.5,d), .35*smoothstep(900.,5000.,d)*step(d,60000.));
    if(sfoca>.01){ vec3 s=c; float n=1.; for(int i=0;i<12;i++){ float a=float(i)*2.39996, r=sqrt(float(i)+1.)*1.7*sfoca; s+=texture(A,q+vec2(cos(a),sin(a))*r*px*2.).rgb; n+=1.; } c=s/n; }
    c+=texture(B,q).rgb*.42+texture(C,q).rgb*.1;
    c+=texture(R,q).rgb*vec3(1.,.66,.32)*.55*davanti;
    vec2 v=(q-S)*vec2(asp,1.);                                                     // velo di luce nell'obiettivo
    c+=vec3(1.,.55,.2)*davanti*exp(-length(v)*3.6)*.09;
    vec2 g=(q-mix(S,vec2(.5),1.55))*vec2(asp,1.);
    c+=vec3(.9,.45,.15)*davanti*smoothstep(.055,.045,length(g))*.035*step(0.,S.x)*step(S.x,1.);
    c*=1.04; c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.); c=pow(c,vec3(1.04));
    float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,1.06);
    c*=mix(vec3(.86,.96,1.10),vec3(1.06,1.,.90),smoothstep(.05,.6,l));              // ombre fresche, luci dorate
    c*=1.-.34*smoothstep(.35,1.05,length((q-.5)*vec2(1.15,1.)));
    c+=(fract(sin(dot(gl_FragCoord.xy+ora,vec2(12.9898,78.233)))*43758.55)-.5)*.014;
    o=vec4(c,1.); }`);
  const vuoto = gl.createVertexArray(), MS = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
  let W = 0, H = 0, ms, piena, z, livelli, rag, buttare = [];
  const tex = (w, h, formato, filtro) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, formato, w, h);
    for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, filtro], [gl.TEXTURE_MAG_FILTER, filtro], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
    buttare.push(() => gl.deleteTexture(t)); return t; };
  const quadro = (attacchi) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    for (const [a, x, rb] of attacchi) rb ? gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, x) : gl.framebufferTexture2D(gl.FRAMEBUFFER, a, gl.TEXTURE_2D, x, 0);
    buttare.push(() => gl.deleteFramebuffer(f)); return f; };
  const buffer = (formato) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, MS, formato, W, H); buttare.push(() => gl.deleteRenderbuffer(r)); return r; };
  const livello = (w, h) => { const t = tex(w, h, gl.RGBA16F, gl.LINEAR); return { w, h, t, f: quadro([[gl.COLOR_ATTACHMENT0, t]]) }; };
  function misura(w, h) {
    if (w === W && h === H) return;
    buttare.forEach(f => f()); buttare = []; W = w; H = h;
    gl.activeTexture(gl.TEXTURE7);
    ms = quadro([[gl.COLOR_ATTACHMENT0, buffer(gl.RGBA16F), true], [gl.DEPTH_ATTACHMENT, buffer(gl.DEPTH_COMPONENT24), true]]);
    const colore = tex(W, H, gl.RGBA16F, gl.LINEAR); z = tex(W, H, gl.DEPTH_COMPONENT24, gl.NEAREST);
    piena = { w: W, h: H, t: colore, f: quadro([[gl.COLOR_ATTACHMENT0, colore], [gl.DEPTH_ATTACHMENT, z]]) };
    livelli = [1, 2, 3, 4, 5].map(i => livello(Math.max(2, W >> i), Math.max(2, H >> i)));
    rag = livello(Math.max(2, W >> 2), Math.max(2, H >> 2));
  }
  const su_ = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
  const passa = (dest, p) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dest ? dest.f : null); gl.viewport(0, 0, dest ? dest.w : W, dest ? dest.h : H); gl.useProgram(p.p); };
  return {
    inizia(w, h) { misura(w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); },
    /* sole: posizione sullo schermo (0-1) e quanto e' davanti (0-1) */
    finisci(S, davanti, ora) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, piena.f);
      gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      const salvate = [0, 1, 2, 3, 4].map(u => { gl.activeTexture(gl.TEXTURE0 + u); return gl.getParameter(gl.TEXTURE_BINDING_2D); });
      gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(vuoto);
      let da;
      da = piena;
      livelli.forEach((l, i) => { passa(l, giu); su_(0, da.t); gl.uniform1i(giu.u('A'), 0); gl.uniform2f(giu.u('px'), .5 / da.w, .5 / da.h); gl.uniform1f(giu.u('soglia'), i ? 0 : .92); gl.drawArrays(gl.TRIANGLES, 0, 3); da = l; });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = livelli.length - 1; i > 0; i--) { passa(livelli[i - 1], su); su_(0, livelli[i].t); gl.uniform1i(su.u('A'), 0); gl.uniform2f(su.u('px'), 1 / livelli[i].w, 1 / livelli[i].h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      gl.disable(gl.BLEND);
      passa(rag, raggi); su_(0, piena.t); su_(1, z); gl.uniform1i(raggi.u('A'), 0); gl.uniform1i(raggi.u('Z'), 1); gl.uniform2fv(raggi.u('S'), S); gl.uniform1f(raggi.u('asp'), W / H);
      if (davanti > 0) gl.drawArrays(gl.TRIANGLES, 0, 3);
      passa(null, fine); su_(0, piena.t); su_(1, livelli[0].t); su_(2, livelli[2].t); su_(3, rag.t); su_(4, z);
      ['A', 'B', 'C', 'R', 'Z'].forEach((n, i) => gl.uniform1i(fine.u(n), i));
      gl.uniform2fv(fine.u('S'), S); gl.uniform2f(fine.u('px'), 1 / W, 1 / H); gl.uniform1f(fine.u('ora'), ora); gl.uniform1f(fine.u('davanti'), davanti); gl.uniform1f(fine.u('asp'), W / H);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      salvate.forEach((t, u) => su_(u, t)); gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST);
    }
  };
}
