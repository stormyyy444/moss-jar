// Shared building kit: noise, materials, rocks, moss, plants, pebbles.
const Kit = (() => {
  const T = THREE;
  // ---------- random + noise
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const P = new Uint8Array(512); { const r = rng(7), a = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } for (let i = 0; i < 512; i++) P[i] = a[i & 255]; }
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10), lerp = (a, b, t) => a + (b - a) * t;
  const gr = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return (h & 1 ? -u : u) + (h & 2 ? -v : v); };
  function noise(x, y, z) {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z;
    const xi = X & 255, yi = Y & 255, zi = Z & 255, u = fade(x), v = fade(y), w = fade(z);
    const A = P[xi] + yi, AA = P[A] + zi, AB = P[A + 1] + zi, B = P[xi + 1] + yi, BA = P[B] + zi, BB = P[B + 1] + zi;
    return lerp(lerp(lerp(gr(P[AA], x, y, z), gr(P[BA], x - 1, y, z), u), lerp(gr(P[AB], x, y - 1, z), gr(P[BB], x - 1, y - 1, z), u), v),
      lerp(lerp(gr(P[AA + 1], x, y, z - 1), gr(P[BA + 1], x - 1, y, z - 1), u), lerp(gr(P[AB + 1], x, y - 1, z - 1), gr(P[BB + 1], x - 1, y - 1, z - 1), u), v), w);
  }
  const fbm = (x, y, z, o = 4) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * noise(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5; } return s; };
  const ridge = (x, y, z, o = 4) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * (1 - Math.abs(noise(x, y, z)) * 2); x *= 2.1; y *= 2.1; z *= 2.1; a *= 0.5; } return s; };
  const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- shared uniforms: time, wind, caustics, firefly lights
  const NF = 14;
  const U = { uT: { value: 0 }, uWind: { value: 1 }, uSun: { value: new T.Vector3(0.4, 1, 0.5) }, uF: { value: Array.from({ length: NF }, () => new T.Vector4(0, -99, 0, 0)) }, uFc: { value: Array.from({ length: NF }, () => new T.Vector3()) }, uWet: { value: 0.35 } };
  const GLSL = `
  uniform float uT,uWind,uWet; uniform vec3 uSun;
  vec4 h4(vec4 x,vec4 y,float z){vec4 d=x*(z+31.32)+y*(y+31.32)+z*(x+31.32);return fract((x+y+d+d)*(z+d));}
  float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec3 a=fract(i*.1031),b=fract((i+1.)*.1031);
    vec4 x=vec4(a.x,b.x,a.x,b.x),y=vec4(a.y,a.y,b.y,b.y),h=mix(h4(x,y,a.z),h4(x,y,b.z),f.z);vec2 g=mix(h.xy,h.zw,f.y);return mix(g.x,g.y,f.x);}
  float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.07+7.3;a*=.5;}return s;}
  vec3 bumpN(vec3 p,vec3 N,float h,float k){vec3 dx=dFdx(p),dy=dFdy(p);float hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(dy,N),r2=cross(N,dx);float d=dot(dx,r1);return normalize(abs(d)*N-k*sign(d)*(hx*r1+hy*r2));}
  float caus(vec2 uv,float t){vec2 p=mod(uv*6.283,6.283)-250.,i=p;float c=1.,n=.005;for(int k=0;k<4;k++){float q=t*(1.-3.5/float(k+1));i=p+vec2(cos(q-i.x)+sin(q+i.y),sin(q-i.y)+cos(q+i.x));c+=1./length(vec2(p.x/(sin(i.x+q)/n),p.y/(cos(i.y+q)/n)));}c/=4.;c=1.17-pow(c,1.4);return pow(abs(c),8.);}
  `;
  const keys = new Map(); // materials with the same code share one compiled program
  // Splice extra GLSL into a standard material. fx: 'caus' adds water light, 'glow' adds firefly light.
  function patch(mat, o = {}, fx = '') {
    const src = JSON.stringify([fx, o, String(o.post || '')], (k, v) => k === 'uniforms' ? Object.keys(v) : v); if (!keys.has(src)) keys.set(src, 'p' + keys.size); const key = keys.get(src);
    mat.customProgramCacheKey = () => key;
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, o.uniforms || {});
      const glow = fx === 'glow';
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vWp,vOp,vWn; ${glow ? `varying vec3 vGl; uniform vec4 uF[${NF}]; uniform vec3 uFc[${NF}];` : ''}\n${GLSL.replace(/vec3 bumpN[\s\S]*?\n/, '')}\n${o.vp || ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvOp=position;\n${o.vs || ''}`)
        .replace('#include <project_vertex>', `#include <project_vertex>
          {vec4 w4=vec4(transformed,1.);vec3 n3=objectNormal;
          #ifdef USE_INSTANCING
          w4=instanceMatrix*w4;n3=mat3(instanceMatrix)*n3;
          #endif
          vWp=(modelMatrix*w4).xyz;vWn=normalize(mat3(modelMatrix)*n3);
          ${glow ? `vGl=vec3(0.);for(int i=0;i<${NF};i++){vec3 L=uF[i].xyz-vWp;float d2=dot(L,L);vGl+=uFc[i]*uF[i].w*(.35+.65*max(0.,dot(vWn,L)/sqrt(d2+1e-4)))/(1.+d2*26.);}` : ''}}`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vWp,vOp,vWn; ${glow ? 'varying vec3 vGl;' : ''}\n${GLSL}\n${o.fp || ''}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${o.col || ''}`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${o.rough || ''}`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.nor || ''}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${o.emi || ''}
          ${fx === 'caus' ? 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.8,1.,.95)*caus(vWp.xz*.33+vWp.y*.12,uT*.55+4.)*(.25+.75*max(0.,vWn.y))*3.*smoothstep(-.4,3.,vWp.y+1.4);' : ''}
          ${glow ? 'totalEmissiveRadiance+=diffuseColor.rgb*vGl;' : ''}`);
      if (o.post) o.post(s);
    };
    return mat;
  }

  // ---------- mesh helper: collects triangles with colour
  class Mesher {
    constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.x = []; }
    v(p, n, c, x = 0) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(c.r, c.g, c.b); this.x.push(x); return this.x.length - 1; }
    t(a, b, c) { this.i.push(a, b, c); }
    tube(pts, r0, r1, col, seg = 6, x = 0) {
      let prev = null; const N = pts.length;
      for (let k = 0; k < N; k++) {
        const d = new T.Vector3().subVectors(pts[Math.min(N - 1, k + 1)], pts[Math.max(0, k - 1)]).normalize();
        const a = new T.Vector3(0.31, 0.2, 0.93).cross(d).normalize(), b = d.clone().cross(a), r = lerp(r0, r1, k / (N - 1)), ring = [];
        for (let j = 0; j < seg; j++) { const q = j / seg * 6.2832, n = a.clone().multiplyScalar(Math.cos(q)).addScaledVector(b, Math.sin(q)); ring.push(this.v(pts[k].clone().addScaledVector(n, r), n, col, x)); }
        if (prev) for (let j = 0; j < seg; j++) { const j2 = (j + 1) % seg; this.t(prev[j], ring[j], prev[j2]); this.t(prev[j2], ring[j], ring[j2]); }
        prev = ring;
      }
    }
    // A leaf that starts at o, points along d, faces u. Curls down by droop.
    leaf(o, d, u, len, wid, col, droop = 0.4, nx = 3, ny = 6, fold = 0.25, shape = 1) {
      const s = d.clone().cross(u).normalize(), rows = [];
      for (let j = 0; j <= ny; j++) {
        const t = j / ny, w = wid * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(0.999, t * 0.96 + 0.03), 0.72)), shape), row = [];
        const c = o.clone().addScaledVector(d, len * t).addScaledVector(u, -droop * len * t * t);
        for (let i = 0; i <= nx; i++) {
          const q = i / nx * 2 - 1, p = c.clone().addScaledVector(s, q * w).addScaledVector(u, Math.abs(q) * w * fold);
          const n = u.clone().addScaledVector(d, droop * t * 1.6).addScaledVector(s, -q * fold * 1.6).normalize();
          const k = 0.72 + 0.28 * Math.abs(q) + 0.18 * t; row.push(this.v(p, n, { r: col.r * k, g: col.g * k, b: col.b * k }, 0.3 + t * 0.7));
        }
        if (j) for (let i = 0; i < nx; i++) { const a = rows[j - 1]; this.t(a[i], a[i + 1], row[i]); this.t(a[i + 1], row[i + 1], row[i]); }
        rows.push(row);
      }
    }
    geo() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('aT', new T.Float32BufferAttribute(this.x, 1)); g.setIndex(this.i); return g;
    }
  }
  const col = (h, s, l) => new T.Color().setHSL(h, s, l);

  // ---------- rocks: a block split by random planes, then weathered
  function cubeSphere(n) {
    const pos = [], idx = [], map = new Map();
    const id = (x, y, z) => { const k = x + ',' + y + ',' + z; if (map.has(k)) return map.get(k); const v = new T.Vector3(x / n * 2 - 1, y / n * 2 - 1, z / n * 2 - 1); v.set(Math.tan(v.x * 0.785), Math.tan(v.y * 0.785), Math.tan(v.z * 0.785)).normalize(); pos.push(v.x, v.y, v.z); map.set(k, pos.length / 3 - 1); return pos.length / 3 - 1; };
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      const q = (f, fl) => { const A = f(a, b), B = f(a + 1, b), C = f(a + 1, b + 1), D = f(a, b + 1); fl ? idx.push(A, C, B, A, D, C) : idx.push(A, B, C, A, C, D); };
      q((i, j) => id(i, j, n), 0); q((i, j) => id(i, j, 0), 1); q((i, j) => id(n, i, j), 0); q((i, j) => id(0, i, j), 1); q((i, j) => id(i, n, j), 1); q((i, j) => id(i, 0, j), 0);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
  }
  function rockGeo(seed, o = {}) {
    const { n = 56, planes = 16, sx = 1, sy = 1, sz = 1, amp = 0.16, grain = 0.05, strat = 1 } = o, r = rng(seed), g = cubeSphere(n), p = g.attributes.position, pl = [];
    for (let i = 0; i < planes; i++) { const v = new T.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(); pl.push([v, 0.62 + r() * 0.36]); }
    const v = new T.Vector3(), c = [], s = seed * 13.7;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); let d = 1.12;
      for (const [q, k] of pl) { const e = v.dot(q); if (e > 0.05) d = Math.min(d, k / e); }
      const x = v.x * d, y = v.y * d, z = v.z * d;
      const big = ridge(x * 1.7 + s, y * 1.1 * strat, z * 1.7, 4) - 0.55, fine = ridge(x * 7 + s, y * 3.2, z * 7 + s, 3) - 0.45;
      d *= 1 + amp * big + grain * fine; v.multiplyScalar(d); p.setXYZ(i, v.x * sx, v.y * sy, v.z * sz);
      const cav = smooth(-0.35, 0.3, big + fine * 0.5); c.push(cav, cav, cav);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
  }
  function rockMat(a, b, stain, fx, lichen = 0.5) {
    return patch(new T.MeshStandardMaterial({ roughness: 0.8, vertexColors: true }), {
      uniforms: { cA: { value: new T.Color(a) }, cB: { value: new T.Color(b) }, cS: { value: new T.Color(stain) }, uLi: { value: lichen } },
      fp: 'uniform vec3 cA,cB,cS;uniform float uLi;float rkH;',
      col: `float cv=vColor.r;vec3 q=vWp*vec3(9.,3.6,9.);float f1=fb(q),f2=fb(vWp*31.),f3=fb(vWp*3.1+3.);
        diffuseColor.rgb=mix(cA,cB,smoothstep(.28,.72,f1*.65+f2*.35))*mix(.22,1.12,cv);
        diffuseColor.rgb=mix(diffuseColor.rgb,cS*(.5+f2),smoothstep(.52,.7,f3)*.75);
        float vein=smoothstep(.035,0.,abs(fb(vWp*vec3(5.,2.4,5.)+9.)-.5));diffuseColor.rgb+=vein*.13*vec3(.9,.95,1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.12,.025),uLi*smoothstep(.25,.8,vWn.y)*smoothstep(.4,.62,f2));
        rkH=f1*.05+f2*.02+fb(vWp*90.)*.006;`,
      nor: 'normal=bumpN(-vViewPosition,normal,rkH,1.);', rough: 'roughnessFactor=mix(.92,.36,uWet*smoothstep(.45,.75,fb(vWp*6.+20.)));'
    }, fx);
  }

  // ---------- scatter: area-weighted points on a mesh
  function scatter(geo, matrix, count, r, ok) {
    const p = geo.attributes.position, nn = geo.attributes.normal, ix = geo.index.array, nt = ix.length / 3, cum = new Float32Array(nt), nm = new T.Matrix3().getNormalMatrix(matrix);
    const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(); let tot = 0;
    const g = (v, i) => v.fromBufferAttribute(p, i).applyMatrix4(matrix);
    for (let i = 0; i < nt; i++) { g(A, ix[i * 3]); g(B, ix[i * 3 + 1]); g(C, ix[i * 3 + 2]); tot += B.sub(A).cross(C.sub(A)).length(); cum[i] = tot; }
    const out = []; let guard = count * 6;
    while (out.length < count && guard-- > 0) {
      const t = r() * tot; let lo = 0, hi = nt - 1; while (lo < hi) { const m = lo + hi >> 1; cum[m] < t ? lo = m + 1 : hi = m; }
      let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v, a = ix[lo * 3], b = ix[lo * 3 + 1], c = ix[lo * 3 + 2];
      const pos = g(A, a).multiplyScalar(w).add(g(B, b).multiplyScalar(u)).add(g(C, c).multiplyScalar(v)).clone();
      const n = new T.Vector3(nn.getX(a) * w + nn.getX(b) * u + nn.getX(c) * v, nn.getY(a) * w + nn.getY(b) * u + nn.getY(c) * v, nn.getZ(a) * w + nn.getZ(b) * u + nn.getZ(c) * v).applyMatrix3(nm).normalize();
      const k = ok ? ok(pos, n) : 1; if (k && r() < k) out.push([pos, n]);
    }
    return out;
  }

  // ---------- moss: every tuft is a little rosette of real, curved leaves
  function tuftGeo(leaves, seed, o = {}) {
    const { tall = 1, spread = 0.7, w = 0.1, levels = 1 } = o, r = rng(seed), m = new Mesher(), one = new T.Color(1, 1, 1);
    for (let i = 0; i < leaves; i++) {
      const lv = Math.floor(i / leaves * levels), a = i * 2.399 + r() * 0.5, y0 = lv / levels * tall * 0.6, sp = spread * (0.6 + r() * 0.7), h = tall * (0.65 + r() * 0.45) - y0 * 0.6;
      const out = new T.Vector3(Math.cos(a), 0, Math.sin(a)), side = new T.Vector3(-out.z, 0, out.x), pt = t => out.clone().multiplyScalar(sp * t * t * 0.9 + 0.05 * t).add(new T.Vector3(0, y0 + h * (t - 0.28 * t * t), 0));
      const n = t => out.clone().multiplyScalar(0.55).add(new T.Vector3(0, 0.9, 0)).addScaledVector(side, 0).normalize();
      const row = [0, 0.5].map((t, k) => { const c = pt(t), ww = w * (k ? 1 : 0.75); return [m.v(c.clone().addScaledVector(side, -ww), n(t), one, (y0 + h * t) / tall), m.v(c.clone().addScaledVector(side, ww), n(t), one, (y0 + h * t) / tall)]; });
      const tip = m.v(pt(1), n(1), one, 1);
      m.t(row[0][0], row[0][1], row[1][0]); m.t(row[0][1], row[1][1], row[1][0]); m.t(row[1][0], row[1][1], tip);
    }
    return m.geo();
  }
  function mossMat(fx) {
    return patch(new T.MeshStandardMaterial({ roughness: 0.62, side: T.DoubleSide }), {
      vp: 'attribute float aT;varying float vT;',
      vs: `vT=aT;
        #ifdef USE_INSTANCING
        vec3 ip=instanceMatrix[3].xyz;transformed.xz+=uWind*aT*aT*.09*vec2(sin(uT*1.3+ip.x*5.+ip.z*3.),cos(uT*1.1+ip.z*6.));
        #endif`,
      fp: 'varying float vT;',
      col: 'float th=clamp(vT,0.,1.);diffuseColor.rgb*=mix(.1,1.2,pow(th,1.25));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.35,1.18,.7),th*th*.55);',
      nor: 'normal=normalize(vNormal);',
      emi: 'vec3 sd=normalize((viewMatrix*vec4(uSun,0.)).xyz);float bk=pow(clamp(dot(normalize(-vViewPosition),sd)*.5+.5,0.,1.),2.);totalEmissiveRadiance+=diffuseColor.rgb*bk*th*.12;'
    }, fx);
  }
  // pts: [pos, normal]. style(pos,n) -> {s: size, c: Color, up: how much it grows upward}
  function moss(geo, mat, pts, r, style) {
    const m = new T.InstancedMesh(geo, mat, pts.length), M = new T.Matrix4(), q = new T.Quaternion(), q2 = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), s = new T.Vector3();
    pts.forEach(([p, n], i) => {
      const k = style(p, n), d = n.clone().lerp(Y, k.up ?? 0.35).add(new T.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.5)).normalize();
      q.setFromUnitVectors(Y, d).multiply(q2.setFromAxisAngle(Y, r() * 6.283)); const z = k.s * (0.7 + r() * 0.6);
      M.compose(p.clone().addScaledVector(n, -0.004), q, s.set(z, z * (0.8 + r() * 0.5), z)); m.setMatrixAt(i, M); m.setColorAt(i, k.c);
    });
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.full = pts.length; return m;
  }

  // ---------- plants
  function leafMat(fx, o = {}) { // colour lives in the vertices; veins are drawn from uv-free noise so nothing repeats
    const base = { roughness: o.rough ?? 0.42, vertexColors: true, side: T.DoubleSide }, coat = o.coat ?? 0.25;
    return patch(coat ? new T.MeshPhysicalMaterial({ ...base, clearcoat: coat, clearcoatRoughness: 0.35 }) : new T.MeshStandardMaterial(base), {
      uniforms: { uSw: { value: o.sway ?? 0.008 }, uSs: { value: o.sss ?? 0.45 } },
      vp: 'attribute float aT;varying float vT;uniform float uSw;', fp: 'varying float vT;uniform float uSs;',
      vs: `vT=aT;vec3 wq=(modelMatrix*vec4(position,1.)).xyz;transformed.xz+=uWind*aT*uSw*vec2(sin(uT*1.4+wq.x*3.+wq.y*2.),cos(uT*1.1+wq.z*3.+wq.y));`,
      col: 'diffuseColor.rgb*=.78+.44*fb(vWp*40.);',
      nor: 'normal=bumpN(-vViewPosition,normal,fb(vWp*120.)*.0022,1.);',
      emi: `vec3 sd=normalize((viewMatrix*vec4(uSun,0.)).xyz);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.1,1.15,.6)*max(0.,dot(-normal,sd))*uSs;`
    }, fx);
  }
  // Clubmoss-like sprig: stem, side branches, hundreds of scale leaves.
  function sprig(m, o, h, r, c, lean = 0.2, dense = 1) {
    const tw = r() * 6.28, stem = [], L = new T.Vector3(Math.cos(tw) * lean, 1, Math.sin(tw) * lean).normalize();
    for (let i = 0; i <= 8; i++) { const t = i / 8; stem.push(o.clone().addScaledVector(L, h * t).add(new T.Vector3(Math.cos(tw) * lean * h * t * t, 0, Math.sin(tw) * lean * h * t * t))); }
    const sc = col(0.09, 0.4, 0.13); m.tube(stem, h * 0.018, h * 0.007, sc, 5, 0.4);
    const branches = Math.round((12 + r() * 5) * dense);
    for (let b = 0; b < branches; b++) {
      const t = 0.22 + 0.78 * b / branches, k = t * 8, i = Math.min(7, Math.floor(k)), p0 = stem[i].clone().lerp(stem[i + 1], k - i), a = b * 2.4 + r() * 0.6;
      const len = h * (0.48 * (1 - t * 0.6)) * (0.8 + r() * 0.4), d = new T.Vector3(Math.cos(a), 0.55 + t * 0.5, Math.sin(a)).normalize(), up = new T.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize(), s = d.clone().cross(up);
      const nl = Math.round(10 * dense) + 3;
      m.tube([p0, p0.clone().addScaledVector(d, len * 0.5), p0.clone().addScaledVector(d, len).addScaledVector(up, -len * 0.15)], h * 0.007, h * 0.003, sc, 4, 0.7);
      for (let j = 0; j < nl; j++) {
        const u = (j + 0.6) / nl, pc = p0.clone().addScaledVector(d, len * u).addScaledVector(up, -len * 0.15 * u * u), z = h * 0.047 * (1.15 - u * 0.65);
        for (const g of [-1, 1]) {
          const dd = s.clone().multiplyScalar(g).addScaledVector(d, 0.75).addScaledVector(up, 0.25 + r() * 0.3).normalize(), cc = c.clone().offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.06 + u * 0.05);
          m.leaf(pc, dd, up, z * 1.5, z * 0.3, cc, 0.25, 1, 3, 0.2);
        }
      }
    }
  }
  // Aquarium stem plant: opposite pairs of soft lance leaves up a stem, small and bright at the crown.
  function stemPlant(m, o, h, r, c) {
    const n = Math.round(h * 17), tw = r() * 6.28, b = new T.Vector3((r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3), at = t => o.clone().add(new T.Vector3(0, h * t, 0)).addScaledVector(b, h * t * t);
    m.tube([0, 0.25, 0.5, 0.75, 1].map(at), 0.011, 0.005, c.clone().multiplyScalar(0.6), 6, 0.5);
    for (let i = 1; i <= n; i++) for (let k = 0; k < 3; k++) {
      const t = i / n, a = tw + i * 1.05 + k * 2.094 + r() * 0.35, up0 = 0.15 + 1.5 * Math.pow(t, 5), d = new T.Vector3(Math.cos(a), up0, Math.sin(a)).normalize(), u = new T.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize(), L = (0.2 - 0.13 * Math.pow(t, 3)) * (0.75 + r() * 0.45) * Math.min(1, 0.6 + h * 0.4);
      m.leaf(at(t), d, u, L, L * 0.17, c.clone().offsetHSL((r() - 0.5) * 0.025, 0, (r() - 0.5) * 0.05 + 0.07 * t * t), 0.45, 2, 4, 0.25);
    }
  }
  // Broad rosette, like a baby fittonia: pale veins painted straight into dense leaf vertices.
  function rosette(m, o, size, r, c, vein, n = 6) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + r(), lift = 0.35 + (i / n) * 0.7, d = new T.Vector3(Math.cos(a), lift, Math.sin(a)).normalize(), u = new T.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize(), z = size * (1 - i / n * 0.45);
      const st = m.x.length, nx = 14, ny = 22; m.tube([o, o.clone().addScaledVector(d, z * 0.3)], size * 0.03, size * 0.02, c, 5, 0.3);
      const s2 = m.x.length; m.leaf(o.clone().addScaledVector(d, z * 0.25), d, u, z, z * 0.36, c, 0.45, nx, ny, 0.18, 0.8);
      for (let j = 0; j <= ny; j++) for (let k = 0; k <= nx; k++) {
        const q = k / nx * 2 - 1, t = j / ny, id = s2 + j * (nx + 1) + k, rib = Math.exp(-((q * 9) ** 2)), sv = Math.pow(Math.abs(Math.cos((t * 1.15 - Math.abs(q) * 0.32) * 20)), 14) * (1 - Math.abs(q)) * 0.9, w = clamp(rib + sv, 0, 1) * 0.75;
        for (let e = 0; e < 3; e++) { const b = [vein.r, vein.g, vein.b][e]; m.c[id * 3 + e] = lerp(m.c[id * 3 + e], b, w); }
      }
    }
  }
  function fern(m, o, len, a, r, c, rise = 1.1) {
    const d = new T.Vector3(Math.cos(a), 0, Math.sin(a)), pts = [], N = 26, s = new T.Vector3(-d.z, 0, d.x);
    for (let i = 0; i <= N; i++) { const t = i / N; pts.push(o.clone().addScaledVector(d, len * t * 0.85).add(new T.Vector3(0, len * (rise * t - 1.05 * t * t), 0))); }
    m.tube(pts, len * 0.011, len * 0.003, col(0.15, 0.4, 0.12), 5, 0.5);
    for (let i = 3; i < N; i++) {
      const t = i / N, w = len * 0.27 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.14)), 0.8), dir = pts[i + 1].clone().sub(pts[i]).normalize(), up = s.clone().cross(dir).multiplyScalar(-1).normalize(); if (up.y < 0) up.negate();
      for (const g of [-1, 1]) {
        const dd = s.clone().multiplyScalar(g).addScaledVector(dir, 0.35).normalize(), K = 9;
        for (let k = 1; k < K; k++) { const u = k / K, p = pts[i].clone().addScaledVector(dd, w * u).addScaledVector(up, -w * 0.22 * u * u), z = w * 0.17 * (1.1 - u * 0.85); for (const e of [-1, 1]) m.leaf(p, dir.clone().multiplyScalar(e).addScaledVector(dd, 0.7).normalize(), up, z * 1.35, z * 0.42, c.clone().offsetHSL((r() - 0.5) * 0.02, 0, (r() - 0.5) * 0.04), 0.2, 1, 2, 0.1); }
      }
    }
  }
  function plantMesh(m, mat) { const x = new T.Mesh(m.geo(), mat); x.castShadow = x.receiveShadow = true; return x; }

  // ---------- pebbles
  function pebbles(pts, r, size, palette, fx, sink = 0.3) {
    const g = cubeSphere(4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.3 * noise(p.getX(i) * 1.4 + 5, p.getY(i) * 1.4, p.getZ(i) * 1.4); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.72, p.getZ(i) * k * 0.86); } g.computeVertexNormals();
    const mat = patch(new T.MeshStandardMaterial({ roughness: 0.6 }), { col: 'diffuseColor.rgb*=.72+.5*fb(vWp*70.);', rough: 'roughnessFactor=mix(.75,.35,uWet);', nor: 'normal=bumpN(-vViewPosition,normal,fb(vWp*150.)*.002,1.);' }, fx);
    const m = new T.InstancedMesh(g, mat, pts.length), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3();
    pts.forEach(([o, n], i) => { const z = size * (0.55 + r() * r() * 1.5); M.compose(o.clone().addScaledVector(n, z * (0.5 - sink) + (i % 3) * size * 0.25), q.setFromEuler(e.set(r() * 6, r() * 6, r() * 6)), s.set(z, z, z)); m.setMatrixAt(i, M); m.setColorAt(i, new T.Color(palette[Math.floor(Math.pow(r(), 1.5) * palette.length)]).multiplyScalar(0.8 + r() * 0.35)); });
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
  }

  // ---------- ground from a height function
  function ground(h, inside, N, half, colorAt) {
    const pos = [], c = [], idx = [], id = new Int32Array((N + 1) ** 2).fill(-1);
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const [x, z] = inside((i / N * 2 - 1) * half, (j / N * 2 - 1) * half); id[j * (N + 1) + i] = pos.length / 3; pos.push(x, h(x, z), z); const k = colorAt(x, z); c.push(k.r, k.g, k.b); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, d = a + N + 1, e = d + 1; idx.push(a, d, b, b, d, e); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const soilMat = fx => patch(new T.MeshStandardMaterial({ roughness: 0.95, vertexColors: true }), { fp: 'float sH;', col: 'float a1=fb(vWp*60.),a2=fb(vWp*14.);diffuseColor.rgb*=.35+1.2*a1*a2*2.;sH=a1*.02+a2*.02;', nor: 'normal=bumpN(-vViewPosition,normal,sH,1.);' }, fx);

  // Turn a painted panorama plus bright panels into lighting and reflections.
  function environment(renderer, paint, lamps, gain = 1) {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; paint(c.getContext('2d'), 2048, 1024);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    const s = new T.Scene(), ball = new T.Mesh(new T.SphereGeometry(50, 48, 24), new T.MeshBasicMaterial({ map: tex, side: T.BackSide })); ball.material.color.setScalar(gain); s.add(ball);
    for (const [x, y, z, w, h, r, g, b] of lamps) { const q = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ side: T.DoubleSide })); q.material.color.setRGB(r, g, b); q.position.set(x, y, z); q.lookAt(0, 0, 0); s.add(q); }
    const pm = new T.PMREMGenerator(renderer), env = pm.fromScene(s, 0.01).texture;
    const rt = new T.WebGLCubeRenderTarget(512, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), cc = new T.CubeCamera(0.1, 100, rt); cc.update(renderer, s);
    return { env, cube: rt.texture, pano: tex };
  }
  // Soft out-of-focus painting for backgrounds.
  // Blur a finished painting once. Setting a blur before each stroke looks the same but stalls the whole browser.
  function soften(x, px) {
    const c = x.canvas, t = document.createElement('canvas'); t.width = c.width; t.height = c.height; t.getContext('2d').drawImage(c, 0, 0);
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.filter = `blur(${px}px)`; x.drawImage(t, 0, 0); x.restore();
  }
  function blobs(x, w, h, r, n, cols, y0, y1, s0, s1, a = 0.5) { for (let i = 0; i < n; i++) { const s = lerp(s0, s1, r()), px = r() * w, py = lerp(y0, y1, r()) * h, g = x.createRadialGradient(px, py, 0, px, py, s), c = cols[Math.floor(r() * cols.length)]; g.addColorStop(0, c); g.addColorStop(0.65, c); g.addColorStop(1, 'transparent'); x.globalAlpha = a * (0.5 + r() * 0.5); x.fillStyle = g; for (const o of [-w, 0, w]) { x.setTransform(1, 0, 0, 1, o, 0); x.fillRect(px - s, py - s, s * 2, s * 2); } x.setTransform(1, 0, 0, 1, 0, 0); } x.globalAlpha = 1; }

  return { T, rng, noise, fbm, ridge, smooth, clamp, lerp, U, NF, GLSL, patch, Mesher, col, cubeSphere, rockGeo, rockMat, scatter, tuftGeo, mossMat, moss, leafMat, sprig, stemPlant, rosette, fern, plantMesh, pebbles, ground, soilMat, environment, blobs, soften };
})();
