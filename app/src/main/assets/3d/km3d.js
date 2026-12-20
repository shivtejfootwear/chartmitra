// KM3D v2: WebGL2 renderer for Khel Mela.
// Sun shadows (shadow map), procedural materials (asphalt, tiles, facades, car paint, skin, glass), sky reflections, fog, neon glow.
(function () {
  'use strict';
  const M = {};
  // ---------- math ----------
  function persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2), nf = 1 / (n - f); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]; }
  function ortho(l, r, b, t, n, f) { return [2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]; }
  function lookAt(e, c, u) { const z = norm(sub(e, c)), x = norm(cross(u, z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; }
  function mul(a, b) { const o = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  M.norm = norm;
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  M.hex = hex;
  const colOf = (c) => typeof c === 'string' ? hex(c) : c;
  function rot(v, r) {
    let [x, y, z] = v;
    if (r[0]) { const c = Math.cos(r[0]), s = Math.sin(r[0]); [y, z] = [y * c - z * s, y * s + z * c]; }
    if (r[2]) { const c = Math.cos(r[2]), s = Math.sin(r[2]); [x, y] = [x * c - y * s, x * s + y * c]; }
    if (r[1]) { const c = Math.cos(r[1]), s = Math.sin(r[1]); [x, z] = [x * c + z * s, -x * s + z * c]; }
    return [x, y, z];
  }
  // material codes (4th vertex value): 0 plain, 0.01-1 emissive, 2 water, 3 facade, 4 asphalt, 5 tiles, 6 sand, 7 grass, 8 car paint, 9 skin, 10 glass, 11 hair, 12 cloth
  M.MAT = { WATER: 2, FACADE: 3, ROAD: 4, TILE: 5, SAND: 6, GRASS: 7, PAINT: 8, SKIN: 9, GLASS: 10, HAIR: 11, CLOTH: 12, BARK: 13, LEAF: 14, FLORAL: 15, DENIM: 16, CHROME: 17, TERRAIN: 18, FALL: 19 };

  // ---------- mesh builder ----------
  M.Mesh = function () { this.d = []; };
  const MP = M.Mesh.prototype;
  MP.tri = function (a, b, c, n, col, mat, smooth) { const d = this.d; [a, b, c].forEach((p, i) => { const nn = smooth ? smooth[i] : n; d.push(p[0], p[1], p[2], nn[0], nn[1], nn[2], col[0], col[1], col[2], mat); }); };
  MP.quad = function (a, b, c, e, col, mat) { const n = norm(cross(sub(b, a), sub(c, a))); this.tri(a, b, c, n, col, mat); this.tri(a, c, e, n, col, mat); };
  MP.box = function (x, y, z, w, h, dd, color, mat, r, topColor) {
    const col = colOf(color); mat = mat || 0; r = r || [0, 0, 0];
    const hw = w / 2, hd = dd / 2, P = (px, py, pz) => { const q = rot([px, py, pz], r); return [q[0] + x, q[1] + y, q[2] + z]; };
    const v = [P(-hw, 0, -hd), P(hw, 0, -hd), P(hw, h, -hd), P(-hw, h, -hd), P(-hw, 0, hd), P(hw, 0, hd), P(hw, h, hd), P(-hw, h, hd)];
    const top = topColor ? colOf(topColor) : col;
    this.quad(v[4], v[5], v[6], v[7], col, mat); this.quad(v[1], v[0], v[3], v[2], col, mat);
    this.quad(v[0], v[4], v[7], v[3], col, mat); this.quad(v[5], v[1], v[2], v[6], col, mat);
    this.quad(v[7], v[6], v[2], v[3], top, mat); this.quad(v[0], v[1], v[5], v[4], col, mat);
    return this;
  };
  MP.plane = function (x0, z0, x1, z1, y, color, mat) { this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], colOf(color), mat || 0); return this; };
  MP.cyl = function (x, y, z, r0, r1, h, n, color, mat, r) {
    const col = colOf(color); r = r || [0, 0, 0]; mat = mat || 0;
    const P = (px, py, pz) => { const q = rot([px, py, pz], r); return [q[0] + x, q[1] + y, q[2] + z]; }, N = (px, pz) => rot([px, 0, pz], r);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      const p1 = P(ca * r0, 0, sa * r0), p2 = P(ca * r1, h, sa * r1), p3 = P(cb * r1, h, sb * r1), p4 = P(cb * r0, 0, sb * r0);
      const na = N(ca, sa), nb = N(cb, sb);
      this.tri(p1, p2, p3, null, col, mat, [na, na, nb]); this.tri(p1, p3, p4, null, col, mat, [na, nb, nb]);
      this.tri(P(0, h, 0), p3, p2, rot([0, 1, 0], r), col, mat);
    }
    return this;
  };
  // smooth ellipsoid: rx, ry, rz radii
  MP.ell = function (x, y, z, rx, ry, rz, color, mat, res, r) {
    const col = colOf(color), N = (res || 8) * 2, S = res || 8; r = r || [0, 0, 0];
    const pt = (i, j) => { const th = i / N * Math.PI * 2, ph = j / S * Math.PI, nx = Math.cos(th) * Math.sin(ph), ny = Math.cos(ph), nz = Math.sin(th) * Math.sin(ph); const p = rot([nx * rx, ny * ry, nz * rz], r); const n = rot(norm([nx / rx, ny / ry, nz / rz]), r); return [[p[0] + x, p[1] + y, p[2] + z], n]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1); this.tri(a[0], c[0], b[0], null, col, mat || 0, [a[1], c[1], b[1]]); this.tri(a[0], d[0], c[0], null, col, mat || 0, [a[1], d[1], c[1]]); }
    return this;
  };
  MP.ball = function (x, y, z, rad, color, mat, sy, res) { return this.ell(x, y, z, rad, rad * (sy || 1), rad, color, mat, res || 6); };

  // ---------- shaders ----------
  const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; layout(location=3) in float m;
  uniform mat4 vp, model, lvp; out vec3 vN; out vec3 vC; out vec3 vW; out float vM; out vec4 vL; out vec3 vO;
  void main(){ vec4 w=model*vec4(p,1.); vO=p; vN=mat3(model)*n; vC=c; vW=w.xyz; vM=m; vL=lvp*w; gl_Position=vp*w; }`;
  const DVS = `#version 300 es
  layout(location=0) in vec3 p; uniform mat4 lvp, model; void main(){ gl_Position=lvp*model*vec4(p,1.); }`;
  const DFS = `#version 300 es
  precision mediump float; out vec4 o; void main(){ o=vec4(1.); }`;
  const SKYFN = `
  uniform vec3 top, mid, low, horizon, sunDir, sunCol;
  uniform sampler2D skyA, skyB; uniform float skyMix, skyOn, skyBri;
  vec3 sky(vec3 d){ float y=d.y; vec3 c = y>.25? mix(mid,top,smoothstep(.25,.75,y)) : y>.04? mix(low,mid,smoothstep(.04,.25,y)) : mix(horizon,low,smoothstep(-.02,.04,y));
    if(skyOn>.001){ vec2 q=vec2(atan(d.z,d.x)*.1591549+.5, acos(clamp(y,0.,1.))*.2865789);
      vec3 ph=mix(texture(skyA,q).rgb, texture(skyB,q).rgb, skyMix)*skyBri;
      c=mix(c, mix(c,ph,.85), skyOn*smoothstep(.015,.26,y)); }
    float sd=max(dot(d,sunDir),0.); return c+sunCol*(pow(sd,600.)*4.+pow(sd,24.)*.4+pow(sd,4.)*.12); }
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*nz(p);p*=2.03;a*=.5;}return s;}`;
  const FS = `#version 300 es
  precision highp float; precision highp sampler2DShadow;
  in vec3 vN; in vec3 vC; in vec3 vW; in float vM; in vec4 vL; in vec3 vO; out vec4 o;
  uniform vec3 skyCol, gndCol, fogCol, camPos; uniform float fogD, time, useShadow, night, wet; uniform sampler2DShadow sm; uniform float smTexel;
  uniform highp sampler2DArray gcol, gnrm; uniform float useGT;
  vec3 gc(float L, vec2 uv){ return texture(gcol, vec3(uv, L)).rgb; }
  vec3 gnm(float L, vec2 uv){ return texture(gnrm, vec3(uv, L)).rgb*2.-1.; }
  float lum(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
  ${SKYFN}
  float shadow(){ if(useShadow<.5) return 1.; vec3 q=vL.xyz/vL.w*.5+.5; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.) return 1.;
    float s=0.; float b=.0012; for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) s+=texture(sm,vec3(q.xy+vec2(i,j)*smTexel,q.z-b)); return s/9.; }
  void main(){
    vec3 nn=normalize(vN); vec3 v=normalize(camPos-vW); float dist=length(camPos-vW);
    vec3 base=vC; float spec=0., gloss=8., refl=0.; float emi=0.;
    int mt=int(vM+.5);
    if(vM>0.005 && vM<1.5){ emi=vM; mt=0; }
    if(mt==4){ // asphalt
      float g=fbm(vW.xz*1.7)*.5+h(floor(vW.xz*22.))*.25; base*=.78+g*.45; float pd=max(smoothstep(.56,.66,fbm(vW.xz*.09+3.1)),wet*(.35+.65*smoothstep(.4,.6,fbm(vW.xz*.11+7.)))); base*=1.-smoothstep(.55,.7,fbm(vW.xz*.12))*.25; base*=1.-pd*.35; spec=.35+pd*1.2; gloss=40.+pd*120.; refl=.18+pd*.55;
    } else if(mt==5){ // sidewalk tiles (ambientCG square concrete pavers)
      vec2 t=fract(vW.xz/1.2); float l=step(.04,t.x)*step(.04,t.y); base*=mix(.72,1.,l)*(.92+.12*h(floor(vW.xz/1.2))); spec=.15; gloss=20.;
      if(useGT>.5){ vec2 q=vW.xz*.42; base=mix(base, base*gc(5.,q)*2.15, .8); if(nn.y>.5){ vec3 nm=gnm(5.,q); nn=normalize(nn+vec3(nm.x,0.,nm.y)*.5); } }
    } else if(mt==6){ base*=.88+.24*fbm(vW.xz*3.); // sand_03
      if(useGT>.5){ vec2 q=vW.xz*.33; base=mix(base, base*gc(3.,q)*2.05, .8); if(nn.y>.5){ vec3 nm=gnm(3.,q); nn=normalize(nn+vec3(nm.x,0.,nm.y)*.45); } } }
    else if(mt==7){ base*=.75+.45*fbm(vW.xz*2.5); // grass keeps its colour, forest-floor grain on top
      if(useGT>.5){ vec2 q=vW.xz*.4; base*=.5+1.25*lum(gc(0.,q)); if(nn.y>.5){ vec3 nm=gnm(0.,q); nn=normalize(nn+vec3(nm.x,0.,nm.y)*.55); } } }
    else if(mt==8){ spec=1.2; gloss=90.; refl=.45; }
    else if(mt==10){ spec=1.5; gloss=120.; refl=.7; base*=.5; }
    else if(mt==11){ spec=.35; gloss=30.; base*=.9+.2*nz(vW.xy*60.); }
    else if(mt==12){ base*=.92+.12*nz(vO.xy*40.+vO.z*20.); }
    else if(mt==13){ base*=.75+.35*nz(vec2(vW.y*9.,atan(vN.z,vN.x)*2.))+.1*step(.85,fract(vW.y*3.1)); }
    else if(mt==14){ float l=nz(vW.xz*7.+vW.y*5.); base*=.62+.6*l; base=mix(base,base*vec3(1.15,1.2,.8),smoothstep(.6,.9,l)); spec=.25; gloss=16.; }
    else if(mt==15){ vec2 q=vO.xy*30.+vO.z*21.; float fl=smoothstep(.62,.72,nz(q)); float lf=smoothstep(.55,.62,nz(q*.6+9.)); base=mix(base,vec3(1.,.95,.8),fl*.85); base=mix(base,base*.55,lf*(1.-fl)*.8); }
    else if(mt==16){ base*=.85+.25*nz(vec2(vO.x*80.,vO.y*12.)+vO.z*40.); base=mix(base,base*1.3,smoothstep(.5,.8,nz(vO.xy*6.+vO.z*3.))*.5); }
    else if(mt==17){ spec=2.; gloss=160.; refl=.85; }
    else if(mt==18){ float sl=1.-nn.y, n1=fbm(vW.xz*.05), n2=fbm(vW.xz*.55), n3=nz(vW.xz*5.);
      vec3 gr=mix(vec3(.27,.46,.18),vec3(.42,.58,.24),n1)*(.78+.4*n2); gr=mix(gr,vec3(.55,.53,.3)*(.85+.3*n2),smoothstep(.62,.85,n1)*.45); gr*=.9+.18*n3;
      vec3 rk=mix(vec3(.4,.37,.34),vec3(.6,.56,.5),fbm(vec2(vW.x+vW.z,vW.y*1.6)*.3))*(.8+.3*n3); rk*=.92+.12*step(.5,fract(vW.y*.45+fbm(vW.xz*.15)*2.));
      vec3 dirt=vec3(.45,.36,.26)*(.85+.3*n2); float rkm=smoothstep(.26,.44,sl+(n2-.5)*.16), dm=smoothstep(.16,.26,sl)*(1.-rkm)*.6;
      float sn=smoothstep(110.,140.,vW.y+n1*30.)*(1.-smoothstep(.5,.75,sl));
      vec3 sno=vec3(.95,.97,1.)*(.92+.08*n2);
      if(useGT>.5){ vec2 q=vW.xz*.11, q2=vW.xz*.042;
        gr*=.5+1.3*lum(gc(0.,q));                       // Poly Haven forest ground grain
        dirt=mix(dirt, gc(1.,q)*1.25, .8);              // Poly Haven dirt floor
        rk=mix(rk, gc(2.,q2)*1.45, .85);                // Poly Haven rock ground
        sno=mix(sno, gc(4.,q2)*1.55, .7);               // ambientCG Snow015
        vec3 nm=mix(gnm(0.,q), gnm(2.,q2), rkm); nn=normalize(nn+vec3(nm.x,0.,nm.y)*(.5-.3*sn)); }
      base=mix(mix(mix(gr,dirt,dm),rk,rkm),sno,sn)*mix(vec3(1.),base*1.5,.2); spec=.05+sn*.35; gloss=8.+sn*50.; }
    else if(mt==19){ float s=fract(vW.y*.8+time*2.4+nz(vec2((vW.x+vW.z)*2.,0.))*.7); float f=nz(vec2((vW.x+vW.z)*7.,vW.y*2.+time*7.)); base=mix(vec3(.5,.72,.88),vec3(1.),smoothstep(.35,1.,f*.7+s*.5)); emi=.22; spec=.8; gloss=50.; }
    else if(mt==3){ // facade: frames, sills, windows
      vec2 q = abs(nn.x)>.5 ? vec2(vW.z,vW.y) : vec2(vW.x,vW.y); vec2 cell=vec2(2.6,3.2); vec2 f=fract(q/cell); vec2 id=floor(q/cell);
      bool side = abs(nn.y)<.5;
      if(useGT>.5 && side){ float pick=step(.5,h(floor(vW.xz/37.)+.3)); vec2 fq=q*vec2(.115,.1);
        base*=mix(gc(6.,fq), gc(7.,fq), pick)*2.0; }   // ambientCG Facade021A / Facade025B panels
      if(side && vW.y>3.3){
        float sill=step(.16,f.y)*step(f.y,.21); float frame=step(.13,f.x)*step(f.x,.87)*step(.2,f.y)*step(f.y,.8);
        float win=step(.17,f.x)*step(f.x,.83)*step(.24,f.y)*step(f.y,.76);
        base*= 1.-frame*.25; base=mix(base,vec3(.95),sill*.8);
        if(win>.5){ float lit=step(mix(.93,.55,night),h(id+floor(vW.xz/37.)*1.7)); vec3 r=reflect(-v,nn);
          vec3 glass=mix(vec3(.05,.06,.16),sky(r)*.75,.55)+sunCol*pow(max(dot(r,sunDir),0.),40.)*.9;
          vec3 room=mix(vec3(1.,.78,.5),vec3(1.,.9,.7),f.y)*1.15*(.7+.3*h(id*3.1));
          o=vec4(mix(glass,room,lit),1.); base=mix(glass,room,lit); emi=lit*.0; spec=0.; mt=99; }
      }
    }
    float sh=shadow();
    float diff=max(dot(nn,sunDir),0.)*sh;
    if(mt==9) diff=clamp((dot(nn,sunDir)+.35)/1.35,0.,1.)*mix(.55,1.,sh);
    vec3 hemi=mix(gndCol,skyCol,nn.y*.5+.5);
    float ao = mix(.62,1.,smoothstep(0.,2.2,vW.y)) * (abs(nn.y)<.5 ? 1. : 1.);
    vec3 col = mt==99 ? base : base*(hemi*.82*ao+sunCol*diff*1.08);
    if(spec>0.){ vec3 hv=normalize(sunDir+v); col+=sunCol*pow(max(dot(nn,hv),0.),gloss)*spec*sh; }
    if(refl>0.){ float fr=pow(1.-max(dot(nn,v),0.),4.); col=mix(col,sky(reflect(-v,nn)),clamp(refl*(.3+fr),0.,1.)); }
    if(mt==2){ // water
      vec2 q=vW.xz*.35+vec2(time*.3,time*.1); vec3 wn=normalize(vec3((nz(q)-.5)*.35,1.,(nz(q+7.)-.5)*.35));
      vec3 r=reflect(-v,wn); float fr=pow(1.-max(dot(wn,v),0.),4.);
      col=mix(vec3(.03,.06,.2),sky(r)*.85,.22+fr*.6)+sunCol*pow(max(dot(r,sunDir),0.),70.)*2.2*sh; col+=vec3(.6,.7,1.)*smoothstep(.93,1.,nz(q*3.))*.1;
    }
    col+=base*emi*2.4;
    float rim=pow(1.-max(dot(nn,v),0.),3.); if(mt==9||mt==12||mt==11) col+=sunCol*rim*.18;
    float f=1.-exp(-dist*fogD); col=mix(col,fogCol,clamp(f,0.,1.));
    o=vec4(col,1.);
  }`;
  const QV = `#version 300 es
  layout(location=0) in vec2 p; out vec2 uv; void main(){ uv=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
  const SKY = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o; uniform vec3 fw, rt, up; uniform float tanF, asp, time;
  ${SKYFN}
  void main(){ vec2 s=uv*2.-1.; vec3 d=normalize(fw+s.x*asp*tanF*rt+s.y*tanF*up); vec3 c=sky(d); float y=d.y; float sd=max(dot(d,sunDir),0.);
    if(y>0.){ vec2 cp=d.xz/(y+.08)*1.6+vec2(time*.02,0.); float cl=smoothstep(.55,.85,fbm(cp*vec2(.6,2.2)));
      vec3 cc=mix(mix(low,vec3(1.),.5)*.97,sunCol*1.15,pow(sd,3.)); cc*=.82+.25*fbm(cp*1.7); c=mix(c,cc,cl*.75*smoothstep(0.,.18,y)*(1.-smoothstep(.45,.8,y))); }
    o=vec4(c,1.); }`;
  const BRIGHT = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o; uniform sampler2D t; void main(){ vec3 c=texture(t,uv).rgb; float l=max(max(c.r,c.g),c.b); o=vec4(c*smoothstep(.8,1.,l),1.); }`;
  const BLUR = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o; uniform sampler2D t; uniform vec2 dir;
  void main(){ vec3 s=texture(t,uv).rgb*.227; s+=texture(t,uv+dir*1.38).rgb*.316; s+=texture(t,uv-dir*1.38).rgb*.316; s+=texture(t,uv+dir*3.23).rgb*.07; s+=texture(t,uv-dir*3.23).rgb*.07; o=vec4(s,1.); }`;
  const COMP = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o; uniform sampler2D a, b; uniform float bloom, asp, sunOn; uniform vec2 sunUV; uniform vec3 sunCol;
  void main(){ vec3 c=texture(a,uv).rgb+texture(b,uv).rgb*bloom;
    if(sunOn>0.){ float vis=clamp(dot(texture(b,sunUV).rgb,vec3(.33))*1.4-.15,0.,1.)*sunOn; vec2 d=(uv-sunUV)*vec2(asp,1.); float dl=length(d);
      c+=sunCol*vis*(exp(-dl*7.)*.45+exp(-abs(d.y)*90.)*exp(-abs(d.x)*2.5)*.18);
      vec2 ax=vec2(.5)-sunUV; for(int k=0;k<4;k++){ float f=float(k)*.55+.45; vec2 g=sunUV+ax*2.*f; float r=.025+.03*float(k); float q=length((uv-g)*vec2(asp,1.));
        c+=mix(vec3(.35,.6,1.),vec3(1.,.5,.8),float(k)/3.)*vis*.07*smoothstep(r,r*.55,q); } }
    c=c*1.12/(1.+c*.36); c=pow(c,vec3(1.03));
    float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,1.18);
    c=mix(c,c*vec3(.93,1.,1.07),1.-smoothstep(.0,.45,l)); c=mix(c,c*vec3(1.06,1.,.92),smoothstep(.45,1.,l));
    float vg=smoothstep(1.25,.35,length(uv-.5)*1.4); c*=mix(.7,1.,vg); o=vec4(c,1.); }`;

  function prog(gl, vs, fs) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach((s) => { const sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  }
  function fbo(gl, w, h, depth) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    if (depth) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); }
    return { f, t, w, h };
  }
  function shadowFbo(gl, size) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, size, size, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    return { f, t, size };
  }

  // ---------- renderer ----------
  M.Renderer = function (canvas, opt) {
    opt = opt || {};
    const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: !!opt.keep });
    if (!gl) throw new Error('WebGL2 not available');
    this.gl = gl; this.canvas = canvas; this.ss = opt.ss || 1; this.maxDpr = opt.maxDpr || 2;
    this.main = prog(gl, VS, FS); this.depth = prog(gl, DVS, DFS); this.sky = prog(gl, QV, SKY); this.bright = prog(gl, QV, BRIGHT); this.blur = prog(gl, QV, BLUR); this.comp = prog(gl, QV, COMP);
    this.qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.meshes = [];
    this.shadowSize = opt.shadowSize === 0 ? 0 : (opt.shadowSize || 2048); this.shadowRange = opt.shadowRange || 70;
    if (this.shadowSize) this.sm = shadowFbo(gl, this.shadowSize);
    this.env = {
      sunDir: norm([0.8, 0.22, -0.55]), sunCol: hex('#FFB884'), skyCol: hex('#7A5BC9'), gndCol: hex('#5A2A40'),
      fogCol: hex('#C2608E'), fogD: 0.0055, horizon: hex('#FF9A7A'), top: hex('#1C0B45'), mid: hex('#7A2A8C'), low: hex('#E8607E'), bloom: 0.7
    };
    this.resize();
  };
  const RP = M.Renderer.prototype;
  RP.resize = function () {
    const c = this.canvas, dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);
    c.width = Math.max(2, Math.round(c.clientWidth * dpr)); c.height = Math.max(2, Math.round(c.clientHeight * dpr));
    const gl = this.gl, W = Math.round(c.width * this.ss), H = Math.round(c.height * this.ss);
    this.sceneF = fbo(gl, W, H, true); this.b1 = fbo(gl, Math.max(2, W >> 2), Math.max(2, H >> 2)); this.b2 = fbo(gl, Math.max(2, W >> 2), Math.max(2, H >> 2));
  };
  RP.add = function (mesh, box, dynamic) {
    const gl = this.gl, data = new Float32Array(mesh.d), vao = gl.createVertexArray(), b = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 1, 36]].forEach((a) => { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 40, a[2]); });
    gl.bindVertexArray(null); const m = { vao, n: data.length / 10, box, noShadow: mesh.noShadow }; if (!dynamic) this.meshes.push(m); return m;
  };
  RP.quad = function () { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.qb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  RP.render = function (cam, time, dyn) {
    const gl = this.gl, e = this.env, S = this.sceneF, asp = S.w / S.h, fov = cam.fov || 0.9;
    const view = lookAt(cam.eye, cam.at, [0, 1, 0]), vp = mul(persp(fov, asp, 0.1, 700), view);
    const fw = norm(sub(cam.at, cam.eye)), rt = norm(cross(fw, [0, 1, 0])), up = cross(rt, fw), far = cam.far || 1e9;
    const visible = (m) => {
      if (!m.box) return true; const cx = (m.box[0] + m.box[2]) / 2, cz = (m.box[1] + m.box[3]) / 2, rad = Math.hypot(m.box[2] - m.box[0], m.box[3] - m.box[1]) / 2;
      const dx = cx - cam.eye[0], dz = cz - cam.eye[2], dist = Math.hypot(dx, dz);
      if (dist - rad > (m.box[4] || far)) return false; if (dist > rad && (dx * fw[0] + dz * fw[2]) / dist < -0.35 && dist - rad > 8) return false; return true;
    };
    // --- shadow pass, centred in front of the camera
    let lvp = null;
    if (this.sm && !this.noShadows) {
      const R = this.shadowRange, c = cam.shadowAt || [cam.eye[0] + fw[0] * R * 0.55, 0, cam.eye[2] + fw[2] * R * 0.55];
      const tex = (R * 2) / this.shadowSize, sx = Math.round(c[0] / tex) * tex, sz = Math.round(c[2] / tex) * tex;
      const L = e.sunDir, eye = [sx + L[0] * 150, L[1] * 150, sz + L[2] * 150];
      lvp = mul(ortho(-R, R, -R, R, 1, 400), lookAt(eye, [sx, 0, sz], [0, 1, 0]));
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.sm.f); gl.viewport(0, 0, this.sm.size, this.sm.size);
      gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(this.depth.p);
      gl.uniformMatrix4fv(this.depth.u.lvp, false, lvp); gl.uniformMatrix4fv(this.depth.u.model, false, IDENT);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
      const near = (m) => { if (!m.box) return true; const cx = (m.box[0] + m.box[2]) / 2, cz = (m.box[1] + m.box[3]) / 2, rad = Math.hypot(m.box[2] - m.box[0], m.box[3] - m.box[1]) / 2; return Math.hypot(cx - sx, cz - sz) < R * 1.6 + rad; };
      this.meshes.forEach((m) => { if (m.noShadow || !near(m)) return; gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); });
      if (dyn) dyn.forEach((d) => { if (d.noShadow) return; gl.uniformMatrix4fv(this.depth.u.model, false, d.M); gl.bindVertexArray(d.m.vao); gl.drawArrays(gl.TRIANGLES, 0, d.m.n); });
      if (this.onShadow) this.onShadow(gl, lvp);
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    // --- sky
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.f); gl.viewport(0, 0, S.w, S.h); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null);
    const sk = this.sky; gl.useProgram(sk.p);
    gl.uniform3fv(sk.u.fw, fw); gl.uniform3fv(sk.u.rt, rt); gl.uniform3fv(sk.u.up, up);
    gl.uniform1f(sk.u.tanF, Math.tan(fov / 2)); gl.uniform1f(sk.u.asp, asp); gl.uniform1f(sk.u.time, time || 0);
    ['top', 'mid', 'low', 'horizon', 'sunDir', 'sunCol'].forEach((k) => gl.uniform3fv(sk.u[k], e[k]));
    this.bindSky(sk, e, 0); this.quad();
    // --- scene
    gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.CULL_FACE);
    const mp = this.main; gl.useProgram(mp.p); gl.uniformMatrix4fv(mp.u.vp, false, vp); gl.uniformMatrix4fv(mp.u.model, false, IDENT);
    gl.uniformMatrix4fv(mp.u.lvp, false, lvp || IDENT); gl.uniform1f(mp.u.useShadow, lvp ? 1 : 0);
    if (this.sm) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.sm.t); gl.uniform1i(mp.u.sm, 2); gl.uniform1f(mp.u.smTexel, 1 / this.sm.size); gl.activeTexture(gl.TEXTURE0); }
    ['sunDir', 'sunCol', 'skyCol', 'gndCol', 'fogCol', 'horizon', 'top', 'mid', 'low'].forEach((k) => { if (mp.u[k]) gl.uniform3fv(mp.u[k], e[k]); });
    gl.uniform3fv(mp.u.camPos, cam.eye); gl.uniform1f(mp.u.fogD, e.fogD * (cam.fogK || 1)); if (mp.u.night) gl.uniform1f(mp.u.night, e.night == null ? 0.5 : e.night); if (mp.u.wet) gl.uniform1f(mp.u.wet, e.wet || 0); gl.uniform1f(mp.u.time, time || 0);
    this.bindSky(mp, e, 3); this.bindGround(mp, 5);
    this.meshes.forEach((m) => { if (!visible(m)) return; gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); });
    if (dyn) dyn.forEach((d) => { gl.uniformMatrix4fv(mp.u.model, false, d.M); gl.bindVertexArray(d.m.vao); gl.drawArrays(gl.TRIANGLES, 0, d.m.n); });
    gl.uniformMatrix4fv(mp.u.model, false, IDENT); gl.bindVertexArray(null); if (this.onScene) this.onScene({ vp, e, cam, lvp, sm: this.sm }); gl.disable(gl.DEPTH_TEST);
    // --- glow
    const B1 = this.b1, B2 = this.b2;
    gl.bindFramebuffer(gl.FRAMEBUFFER, B1.f); gl.viewport(0, 0, B1.w, B1.h); gl.useProgram(this.bright.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.t); gl.uniform1i(this.bright.u.t, 0); this.quad();
    for (let i = 0; i < 3; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, B2.f); gl.useProgram(this.blur.p); gl.bindTexture(gl.TEXTURE_2D, B1.t); gl.uniform2f(this.blur.u.dir, (1 + i) / B1.w, 0); this.quad();
      gl.bindFramebuffer(gl.FRAMEBUFFER, B1.f); gl.bindTexture(gl.TEXTURE_2D, B2.t); gl.uniform2f(this.blur.u.dir, 0, (1 + i) / B1.h); this.quad();
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.useProgram(this.comp.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.t); gl.uniform1i(this.comp.u.a, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B1.t); gl.uniform1i(this.comp.u.b, 1); gl.uniform1f(this.comp.u.bloom, e.bloom);
    { const P = [cam.eye[0] + e.sunDir[0] * 500, cam.eye[1] + e.sunDir[1] * 500, cam.eye[2] + e.sunDir[2] * 500], m = vp; const cx = m[0] * P[0] + m[4] * P[1] + m[8] * P[2] + m[12], cy = m[1] * P[0] + m[5] * P[1] + m[9] * P[2] + m[13], cw = m[3] * P[0] + m[7] * P[1] + m[11] * P[2] + m[15];
      const on = cw > 0 && (e.night || 0) < 0.5 ? 1 : 0, ux = cx / cw * 0.5 + 0.5, uy = cy / cw * 0.5 + 0.5, inside = on && ux > -0.1 && ux < 1.1 && uy > -0.1 && uy < 1.1;
      gl.uniform1f(this.comp.u.sunOn, inside ? 1 - (e.night || 0) * 2 : 0); gl.uniform2f(this.comp.u.sunUV, Math.min(0.995, Math.max(0.005, ux)), Math.min(0.995, Math.max(0.005, uy))); gl.uniform1f(this.comp.u.asp, asp); gl.uniform3fv(this.comp.u.sunCol, e.sunCol); }
    this.quad();
    gl.activeTexture(gl.TEXTURE0);
  };
  // time of day: t in hours (0-24). Day, sunset and night looks blended.
  const PRESETS = {
    day: { sunCol: '#FFF1D8', skyCol: '#8FB8F0', gndCol: '#7A6A60', fogCol: '#CFE0F2', horizon: '#F4E8DA', top: '#2F6FD0', mid: '#6FA8EC', low: '#C8E2FF', fogD: 0.0027, bloom: 0.45 },
    dusk: { sunCol: '#FFB27A', skyCol: '#7A5BC9', gndCol: '#5A2A40', fogCol: '#C2608E', horizon: '#FF9A7A', top: '#1C0B45', mid: '#7A2A8C', low: '#E8607E', fogD: 0.0055, bloom: 0.75 },
    night: { sunCol: '#7C8AD8', skyCol: '#41418C', gndCol: '#2A1E42', fogCol: '#3A245A', horizon: '#53417F', top: '#0A0A28', mid: '#1A1550', low: '#3A2878', fogD: 0.0048, bloom: 1.2 }
  };
  const mixHex = (a, b, t) => { const A = hex(a), B = hex(b); return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]; };
  // ---------- real photo skies + PBR ground/facade material array ----------
  RP.loadGround = function (A) {
    const gl = this.gl; if (!A || this.G) return; const G = this.G = { sky: {}, skyReady: false, gReady: false };
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const mkArr = (w, n) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
      gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, w, w, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      return t;
    };
    G.col = mkArr(A.w, A.n); G.nrm = mkArr(A.nw, A.n);
    let left = A.n * 2;
    const fill = (t, w, i, url) => { const im = new Image(); const done = () => { if (--left === 0) { [G.col, G.nrm].forEach((x) => { gl.bindTexture(gl.TEXTURE_2D_ARRAY, x); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }); G.gReady = true; } };
      im.onload = () => { try { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, w, w, 1, gl.RGBA, gl.UNSIGNED_BYTE, im); } catch (err) { console.error('ground layer ' + i, err); } done(); };
      im.onerror = done; im.src = url; };
    A.col.forEach((u, i) => fill(G.col, A.w, i, u)); A.nrm.forEach((u, i) => fill(G.nrm, A.nw, i, u));
    let sleft = Object.keys(A.sky || {}).length;
    Object.keys(A.sky || {}).forEach((k) => {
      const t = gl.createTexture(); G.sky[k] = t; const im = new Image();
      const fin = () => { if (--sleft <= 0) G.skyReady = true; };
      im.onload = () => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); fin(); };
      im.onerror = fin; im.src = A.sky[k];
    });
  };
  RP.dummies = function () {
    const gl = this.gl; if (this._dmy) return this._dmy; const px = new Uint8Array([128, 128, 255, 255]);
    const a = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, a); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, 1, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const b = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, b); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return (this._dmy = { arr: a, tex: b });
  };
  RP.bindSky = function (p, e, u0) {
    const gl = this.gl, G = this.G, D = this.dummies(); if (!p.u.skyA) return;
    const on = G && G.skyReady && !e.skyOff, A = on ? (G.sky[e.skyA] || G.sky.day) : D.tex, B = on ? (G.sky[e.skyB] || G.sky.day) : D.tex;
    gl.activeTexture(gl.TEXTURE0 + u0); gl.bindTexture(gl.TEXTURE_2D, A); gl.uniform1i(p.u.skyA, u0);
    gl.activeTexture(gl.TEXTURE0 + u0 + 1); gl.bindTexture(gl.TEXTURE_2D, B); gl.uniform1i(p.u.skyB, u0 + 1);
    if (p.u.skyMix) gl.uniform1f(p.u.skyMix, on ? (e.skyMix || 0) : 0);
    if (p.u.skyOn) gl.uniform1f(p.u.skyOn, on ? (e.skyAmt == null ? 1 : e.skyAmt) : 0);
    if (p.u.skyBri) gl.uniform1f(p.u.skyBri, e.skyBri == null ? 1 : e.skyBri);
    gl.activeTexture(gl.TEXTURE0);
  };
  RP.bindGround = function (p, u0) {
    const gl = this.gl, G = this.G, D = this.dummies(); if (!p.u.gcol) return;
    const on = G && G.gReady;
    gl.activeTexture(gl.TEXTURE0 + u0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, on ? G.col : D.arr); gl.uniform1i(p.u.gcol, u0);
    gl.activeTexture(gl.TEXTURE0 + u0 + 1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, on ? G.nrm : D.arr); gl.uniform1i(p.u.gnrm, u0 + 1);
    if (p.u.useGT) gl.uniform1f(p.u.useGT, on && !this.noGT ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0);
  };
  RP.setTime = function (h) {
    const e = this.env; let a, b, t;
    if (h >= 6 && h < 16.5) { a = 'day'; b = 'day'; t = 0; } else if (h >= 16.5 && h < 19) { a = 'day'; b = 'dusk'; t = (h - 16.5) / 2.5; } else if (h >= 19 && h < 21) { a = 'dusk'; b = 'night'; t = (h - 19) / 2; } else if (h >= 21 || h < 4.5) { a = 'night'; b = 'night'; t = 0; } else { a = 'night'; b = 'day'; t = (h - 4.5) / 1.5; }
    const A = PRESETS[a], B = PRESETS[b];
    ['sunCol', 'skyCol', 'gndCol', 'fogCol', 'horizon', 'top', 'mid', 'low'].forEach((k) => { e[k] = mixHex(A[k], B[k], t); });
    e.fogD = A.fogD + (B.fogD - A.fogD) * t; e.bloom = A.bloom + (B.bloom - A.bloom) * t;
    const ang = (h - 6) / 13 * Math.PI, el = Math.max(0.12, Math.sin(Math.min(Math.PI, Math.max(0, ang))) * 0.85);
    e.sunDir = norm([0.55 + Math.cos(ang) * 0.4, h > 19.5 || h < 5 ? 0.6 : el, -0.55]);
    e.night = (a === 'night' ? 1 - (b === 'day' ? t : 0) : 0) + (b === 'night' && a !== 'night' ? t : 0);
    const PH = { day: 'day', dusk: 'eve', night: 'night' };
    e.skyA = PH[a]; e.skyB = PH[b]; e.skyMix = t; e.skyBri = a === 'night' ? 1.35 : 1;
  };
  const IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  M.mat = {
    ident: () => IDENT.slice(), mul,
    T: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
    S: (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
    Ry: (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
    Rx: (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
    Rz: (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  };
  window.KM3D = M;
})();
