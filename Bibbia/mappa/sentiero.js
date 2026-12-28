/* Sentiero del monte degli Ulivi (RICOSTRUZIONE ILLUSTRATIVA, non un tracciato rilevato) e piante basse.
   creaSentiero fissa il sentiero nel mondo; distanzaSentiero e' la stessa formula di sentiero() in 360.html. */
'use strict';
let SENTIERO_ORA = [1e7, 1e7, 1, 0];
function creaSentiero(u, v, u0, v0, M) {
  const a = 290 * Math.PI / 180;                       // scende verso ovest-nord-ovest, verso il Cedron
  return SENTIERO_ORA = [(u - u0) * M, (v - v0) * M, Math.sin(a), -Math.cos(a)];
}
function distanzaSentiero(x, z) {
  const [ax, az, dx, dz] = SENTIERO_ORA, qx = x - ax, qz = z - az, s = qx * dx + qz * dz;
  if (s < -150 || s > 190) return 1e3;
  return Math.abs(-qx * dz + qz * dx - 2.6 * Math.sin(s / 13) - 1.1 * Math.sin(s / 5.3 + 1.7));
}

/* cespi: cuscini spinosi (tipo Sarcopoterium), ciuffi di erba secca alta e fiori, fissi nel mondo attorno a chi cammina */
function creaCespi(gl, prog) {
  const p = prog(`
out vec3 w; out float h; out float caso; out float tipo;
void main(){
  float id=float(gl_InstanceID), lato=70.;
  vec2 r=vec2(nz(vec2(mod(id,239.),floor(id/239.)+150.)), nz(vec2(floor(id/239.)+210.,mod(id,239.))));
  vec2 p=eye.xz+mod(r*lato-eye.xz,lato)-lato*.5;
  float t=length(p-eye.xz), sd=abs(sentiero(p));
  gl_Position=vec4(2.,2.,2.,1.); w=vec3(0.); h=0.; caso=nz(vec2(mod(id,233.),177.)); tipo=0.;
  if(t>34. || sd<.95 || (dot(p-eye.xz,F.xz)<-3. && F.y>-.6)) return;
  vec4 d=dati(p); if(d.y>.08) return;
  float gruppo=fb(p/6.5+91.);
  if(sd>2.4 && gruppo<.5) return;                          // a macchie, e fitti lungo i bordi del sentiero
  tipo=caso<.42?0.:(caso<.86?1.:2.);
  int v=gl_VertexID, k=v%3, f=v/3;                         // 70 steli a triangolo
  float a=float(f)*2.39996+caso*6.28, e=nz(vec2(float(f),mod(id,97.)+3.)), e2=nz(vec2(mod(id,89.)+7.,float(f)));
  float misura=(.55+.9*nz(vec2(mod(id,227.),199.)))*(1.-smoothstep(26.,34.,t));
  vec2 dir=vec2(cos(a),sin(a)), fianco=vec2(-dir.y,dir.x);
  float alt, apre, base, largo;
  if(tipo<.5){ alt=.30*sqrt(1.-e*e*.85); apre=.38*e; base=.06*e; largo=.012; }
  else if(tipo<1.5){ alt=.38+.45*e2; apre=.06+.24*e; base=.09*e; largo=.0065; }
  else { if(f>=24) return; alt=.2+.3*e2; apre=.05+.2*e; base=.1*e; largo=.006; }
  float cima=k==2?1.:0.; h=cima;
  float vento=sin(ora*1.7+p.x*.35+p.y*.27)*(tipo<.5?.008:.05);
  vec2 xz=p+dir*(base+apre*cima)*misura+fianco*(k==0?-largo:(k==1?largo:0.))*(1.+t*.09)+vec2(.8,.35)*vento*cima;
  float y=alt*cima*misura;
  if(tipo>1.5 && f%3==0){ vec2 c0=p+dir*(base+apre)*misura; float s=.028*(1.+t*.02); h=2.;      // corolle
    xz=c0+(k==0?vec2(-s,0.):(k==1?vec2(s,0.):vec2(0.,s))); y=alt*misura+(k==2?.012:0.); }
  w=vec3(xz.x, alto(p,d)-.02+y, xz.y);
  gl_Position=proietta(w);
}`, `
in vec3 w; in float h; in float caso; in float tipo; out vec4 o;
void main(){
  vec3 c = tipo<.5 ? mix(vec3(.075,.065,.030),vec3(.22,.24,.07),h*h) : (tipo<1.5 ? mix(vec3(.17,.12,.04),vec3(.72,.55,.23),h) : mix(vec3(.04,.08,.015),vec3(.13,.19,.04),h));
  if(h>1.5) c = caso<.91 ? vec3(.75,.55,.02) : (caso<.96 ? vec3(.62,.03,.01) : vec3(.55,.42,.62));
  float a=min(h,1.), contro=pow(max(dot(normalize(w-eye),sole),0.),3.), vis=visibile(w+vec3(0.,.05,0.));
  c*=(.30+a*.8)*(vec3(.55,.66,.95)+vec3(2.3,1.55,.7)*(.34+contro*.6)*vis);
  o=vec4(grado(aria(c,w)),1.);
}`);
  const vuoto = gl.createVertexArray();
  return { programma: p, disegna(telefono) { gl.useProgram(p); gl.bindVertexArray(vuoto); gl.drawArraysInstanced(gl.TRIANGLES, 0, 210, telefono ? 1400 : 3200); gl.bindVertexArray(null); } };
}
