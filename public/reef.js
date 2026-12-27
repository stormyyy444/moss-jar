// The planted aquarium. A shoal of tetra-like fish; colour wins mates, but catches a hunter's eye.
function buildReef(renderer) {
  const K = Kit, T = K.T, r = K.rng(23), scene = new T.Scene(), V3 = (x, y, z) => new T.Vector3(x, y, z), { smooth, fbm, noise } = K, fx = 'caus', deep = new T.Color('#0b3a3c');
  const room = K.environment(renderer, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d8fff4'); g.addColorStop(0.3, '#5fb3a6'); g.addColorStop(0.55, '#12484a'); g.addColorStop(1, '#0a2420'); x.fillStyle = g; x.fillRect(0, 0, w, h); K.blobs(x, w, h, K.rng(4), 80, ['#f2fff8', '#a6e6d4'], 0.02, 0.22, 20, 90, 0.5); }, [[0, 14, 2, 14, 5, 9, 10, 9.6], [-13, 5, 6, 3, 6, 1.6, 2.4, 2.3]], 0.9);
  scene.environment = room.env; scene.fog = new T.FogExp2(deep, 0.085);
  const sky = new T.Mesh(new T.SphereGeometry(16, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float y=p.y/16.;vec3 c=mix(vec3(.006,.05,.052),vec3(.05,.27,.25),smoothstep(-.12,.24,y));c=mix(c,vec3(.55,.95,.85),smoothstep(.2,.62,y));c*=1.-.35*smoothstep(3.,12.,abs(p.x));gl_FragColor=vec4(c,1.);}' })); scene.add(sky);
  const sun = new T.DirectionalLight('#f4fff4', 5.2); sun.position.set(-1.6, 7, 2.4); sun.target.position.set(0, 0.4, -0.6); sun.castShadow = true; sun.shadow.mapSize.set(2560, 2560); Object.assign(sun.shadow.camera, { left: -4.2, right: 4.2, top: 3.6, bottom: -3.6, near: 1, far: 13 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; scene.add(sun, sun.target);
  const kick = new T.DirectionalLight('#8fe0d0', 0.8); kick.position.set(4, 3, -4); scene.add(kick);

  // ---------- land: white sand running back between two planted banks
  const xc = z => 0.35 * Math.sin(z * 0.9 + 0.5), pw = z => 0.28 + 0.75 * smooth(-1.4, 1.9, z);
  const h = (x, z) => { const d = Math.abs(x - xc(z)) - pw(z), b = smooth(0, 1.5, d); return 0.1 + 0.16 * smooth(1.5, -2.2, z) + b * (0.25 + 0.75 * smooth(1.6, -1.6, z)) * (1 + 0.3 * noise(x * 0.9, 1, z * 0.9)) + 0.05 * fbm(x * 1.6, 2, z * 1.6, 3) + 0.012 * noise(x * 6, 0, z * 11) * (1 - b); };
  const sand = (x, z) => smooth(0.14, -0.06, Math.abs(x - xc(z)) - pw(z) + noise(x * 3, 5, z * 3) * 0.16);
  const gg = K.ground(h, (x, z) => [x, z - 0.4], 200, 4.6, (x, z) => new T.Color('#2a2415').lerp(new T.Color('#cdbf9e'), sand(x, z)));
  const bed = new T.Mesh(gg, K.patch(new T.MeshStandardMaterial({ roughness: 0.95, vertexColors: true }), { fp: 'float sH;', col: 'float g1=vn(vWp*170.),g2=fb(vWp*9.);diffuseColor.rgb*=.62+.55*g1*g2*1.5;sH=g1*.004+fb(vWp*vec3(4.,1.,13.))*.03;', nor: 'normal=bumpN(-vViewPosition,normal,sH,1.);' }, fx)); bed.receiveShadow = true; scene.add(bed);
  const slate = K.rockMat('#1f2326', '#6a6860', '#3a3324', fx, 0.7), rocks = [];
  const rock = (seed, x, z, dy, sx, sy, sz, ry, rz, o = {}) => { const m = new T.Mesh(K.rockGeo(seed, { n: 60, sx, sy, sz, amp: 0.26, grain: 0.07, strat: 0.6, ...o }), slate); m.position.set(x, h(x, z) + dy, z); m.rotation.set(0.1, ry, rz); m.castShadow = m.receiveShadow = true; m.updateMatrixWorld(); scene.add(m); rocks.push(m); };
  rock(3, -1.25, -0.75, 0.42, 0.42, 0.95, 0.42, 0.4, 0.22); rock(8, -0.78, -0.35, 0.18, 0.3, 0.5, 0.28, -0.5, -0.24); rock(5, -1.85, -0.1, 0.1, 0.4, 0.42, 0.34, 1, 0.1); rock(21, 1.35, -0.7, 0.2, 0.5, 0.62, 0.42, 0.7, -0.28); rock(14, 1.9, -0.1, 0.06, 0.34, 0.32, 0.3, 0.2, 0.2); rock(27, 0.92, -0.05, 0.04, 0.2, 0.22, 0.18, 0.3, 0.1); rock(35, -0.62, 0.35, 0.02, 0.14, 0.13, 0.13, 0.8, 0);

  // ---------- plants
  const I = new T.Matrix4(), mm = K.mossMat(fx), mosses = [], occ = p => 1; void occ;
  const green = (p, a = 0) => K.col(0.245 + 0.03 * noise(p.x * 1.3, p.y, p.z * 1.3) + a, 0.72, 0.13 + 0.07 * smooth(-0.3, 0.4, noise(p.x * 2, 4, p.z * 2)));
  const carpet = K.scatter(gg, I, 19000, r, p => p.z < 1.9 && p.z > -3 ? 1 - sand(p.x, p.z) : 0); const grass = K.tuftGeo(7, 3, { spread: 0.5, w: 0.07, tall: 1 });
  mosses.push(K.moss(grass, mm, carpet, r, p => ({ s: 0.085, c: green(p), up: 0.7 })));
  const soft = K.tuftGeo(8, 1, { spread: 0.7, w: 0.09 }); for (const m of rocks.slice(0, 5)) mosses.push(K.moss(soft, mm, K.scatter(m.geometry, m.matrixWorld, 1700, r, (p, n) => smooth(0.12, 0.5, fbm(p.x * 2.4, p.y * 2, p.z * 2.4, 3) + n.y * 0.5 - 0.05)), r, p => ({ s: 0.05, c: green(p, 0.02).multiplyScalar(0.8), up: 0.2 })));
  mosses.forEach(m => scene.add(m));
  // ribbon grass at the back, bending in the current
  { const g = new K.Mesher(), one = new T.Color(1, 1, 1), N = 11; for (let i = 0; i <= N; i++) { const t = i / N, w = 0.02 * Math.pow(1 - t, 0.4) + 0.002; for (const s of [-1, 0, 1]) g.v(V3(s * w, t, s === 0 ? -0.004 : 0), V3(s * 0.5, 0.25, 1).normalize(), one, t); if (i) { const a = (i - 1) * 3, b = i * 3; for (const k of [0, 1]) { g.t(a + k, a + k + 1, b + k); g.t(a + k + 1, b + k + 1, b + k); } } }
    const mat = K.patch(new T.MeshStandardMaterial({ roughness: 0.45, side: T.DoubleSide }), { vp: 'attribute float aT;varying float vT;', fp: 'varying float vT;', vs: 'vT=aT;vec3 ip=instanceMatrix[3].xyz;float bl=aT*aT;transformed.x+=bl*(uWind*(.16*sin(uT*.7+ip.x*1.3+aT*2.2)+.05*sin(uT*1.7+ip.z*4.))+.2*sin(ip.z*9.+ip.x*7.));transformed.z+=bl*(.1*uWind*cos(uT*.6+ip.x*2.+aT*2.)+.12*cos(ip.x*11.));', col: 'diffuseColor.rgb*=mix(.28,1.2,vT);diffuseColor.rgb*=.85+.3*step(.5,fract(vOp.x*160.));', emi: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.9,1.1,.6)*.35*vT;' }, fx);
    const n = 850, m = new T.InstancedMesh(g.geo(), mat, n), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(); let i = 0; while (i < n) { const x = (r() - 0.5) * 7.4, z = -1.5 - r() * 1.5; if (Math.abs(x - xc(z)) < 0.45 + noise(x, 3, z) * 0.4) continue; const s = 1.1 + r() * 1.5 + smooth(1, 3.4, Math.abs(x)) * 0.5; M.compose(V3(x, h(x, z) - 0.03, z), q.setFromEuler(e.set((r() - 0.5) * 0.2, (r() - 0.5) * 1.8, (r() - 0.5) * 0.2)), V3(1, s, 1)); m.setMatrixAt(i, M); m.setColorAt(i, K.col(0.23 + r() * 0.05, 0.6, 0.1 + r() * 0.1)); i++; } m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
  const stems = new K.Mesher(), red = [K.col(0.0, 0.62, 0.2), K.col(0.98, 0.55, 0.22), K.col(0.03, 0.62, 0.22)], gr = [K.col(0.24, 0.65, 0.2), K.col(0.27, 0.6, 0.16)];
  for (const [cx, cz, n, H, pal] of [[-2.3, -1.15, 15, 1.05, red], [2.35, -1.2, 16, 1.0, red], [-1.6, -1.45, 11, 1.15, gr], [1.55, -1.5, 12, 1.1, gr], [2.7, -0.4, 9, 0.6, gr], [-2.75, -0.25, 10, 0.62, gr], [0.98, -1.15, 6, 0.55, red]]) for (let i = 0; i < n; i++) { const x = cx + (r() - 0.5) * 0.9, z = cz + (r() - 0.5) * 0.5; K.stemPlant(stems, V3(x, h(x, z) - 0.02, z), H * (0.7 + r() * 0.5), r, pal[Math.floor(r() * pal.length)].clone().offsetHSL(0, 0, (r() - 0.5) * 0.05)); }
  for (const [x, z, s] of [[-0.62, 0.62, 0.2], [1.12, 0.42, 0.22], [-1.45, 0.35, 0.24], [0.72, 0.18, 0.15], [1.75, 0.5, 0.2]]) K.rosette(stems, V3(x, h(x, z) + 0.05, z), s, r, K.col(0.25, 0.5, 0.1), K.col(0.22, 0.4, 0.26), 8);
  scene.add(K.plantMesh(stems, K.leafMat(fx, { sway: 0.05, sss: 0.4, coat: 0.1 })));
  const pb = K.scatter(gg, I, 700, r, p => { const s = sand(p.x, p.z); return p.z > -1.2 && p.z < 1.8 ? s * (1 - s) * 4 * 0.8 + s * 0.03 : 0; }); scene.add(K.pebbles(pb, r, 0.022, ['#8a8272', '#55524a', '#a89a80', '#3a3834'], fx, 0.35));

  // ---------- light in the water
  const shaft = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uT: K.U.uT, k: { value: 0 } }, vertexShader: 'varying vec2 v;varying vec3 w;void main(){v=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: 'varying vec2 v;varying vec3 w;uniform float uT;void main(){float s=0.;for(int i=0;i<4;i++){float f=float(i);s+=pow(.5+.5*sin(v.x*(17.+f*13.)+f*2.+uT*(.12+f*.07)*(mod(f,2.)*2.-1.)),5.);}s*=.25*smoothstep(0.,.85,v.y)*smoothstep(0.,.18,v.x)*smoothstep(1.,.82,v.x);gl_FragColor=vec4(vec3(.62,1.,.9)*s*.1,1.);}' });
  for (const z of [-1.9, -0.9, 0.2]) { const p = new T.Mesh(new T.PlaneGeometry(9, 5), shaft); p.position.set(0.5, 2.3, z); p.rotation.z = -0.22; scene.add(p); }
  { const g = new T.BufferGeometry(), a = []; for (let i = 0; i < 260; i++) a.push((r() - 0.5) * 7, r() * 3.2, (r() - 0.6) * 5); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); scene.add(new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: K.U.uT }, vertexShader: 'uniform float uT;varying float a;void main(){vec3 p=position;p.x+=sin(uT*.13+p.y*3.)*.2;p.y=mod(p.y-uT*.02,3.2);vec4 m=viewMatrix*vec4(p,1.);a=.25+.25*sin(uT+p.x*9.);gl_PointSize=clamp(14./-m.z,1.,5.);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.7,.95,.85)*a*smoothstep(.5,.1,d),1.);}' }))); }

  // ---------- fish
  const B = { x: 2.7, y0: 0.42, y1: 2.35, z0: -1.35, z1: 1.35 };
  const place = q => [(q() - 0.5) * 4.6, 0.8 + q() * 1.4, -1.1 + q() * 2.1];
  const colony = makeColony({ n: 26, max: 46, food: 30, rate: 3, speed: 0.42, sight: 0.75, bite: 0.12, turn: 2.6, jitter: 1.1, meal: 8, burn: 0.5, life: 90, flock: true, fear: 0.9, place,
    genes: { size: [0.6, 1.8, 1, 0.1, 0.08], speed: [0.5, 2.2, 1, 0.1, 0.1], sight: [0.5, 2, 1, 0.1, 0.09], shine: [0, 1, 0.45, 0.1, 0.1], hue: [0.02, 0.62, 0.5, 0.03, 0.045], red: [0, 1, 0.6, 0.12, 0.1] },
    mate(c, l) { let b = null, s = -1; for (const q of l) { if (q === c || q.hunter || q.dying || q.age < 5) continue; const d = Math.hypot(q.p[0] - c.p[0], q.p[1] - c.p[1], q.p[2] - c.p[2]); if (d < 2.4) { const v = q.g.shine + Math.random() * 0.5; if (v > s) { s = v; b = q; } } } return b && Math.random() < 0.4 + 0.6 * c.g.shine ? b : null; },
    sink(f, dt) { const y = h(f.p[0], f.p[2]) + 0.27; f.p[1] = Math.max(y, f.p[1] - dt * 0.1); },
    fix(c, dt, norm) { const p = c.p, d = c.d, lo = Math.max(B.y0, h(p[0], p[2]) + 0.2), push = (i, a, b, m) => { if (p[i] < a + m) d[i] += (a + m - p[i]) / m * dt * 5; if (p[i] > b - m) d[i] -= (p[i] - b + m) / m * dt * 5; p[i] = K.clamp(p[i], a, b); }; push(0, -B.x, B.x, 0.7); push(1, lo, B.y1, 0.3); push(2, B.z0, B.z1, 0.5); for (const k of rocks) { const e = k.position, s = 0.52, dx = p[0] - e.x, dz = p[2] - e.z, q = Math.hypot(dx, dz) || 1; if (q < s && p[1] < e.y + 0.75) { d[0] += dx / q * dt * 8; d[2] += dz / q * dt * 8; } } d[1] *= 1 - dt * 1.5; c.d = norm(d); } });
  const MAX = 52, fish = fishMesh(K, MAX, fx), look = new Creatures(K, fish, MAX); scene.add(fish);
  const flake = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: '#a2622c', roughness: 0.8 }), 80); flake.frustumCulled = false; scene.add(flake);
  const M = new T.Matrix4(), X = V3(1, 0, 0), Y = V3(0, 1, 0), Z = V3(0, 0, 1);
  function sync() {
    colony.list.slice(0, MAX).forEach((c, i) => {
      const s = 0.15 * c.g.size * (0.45 + 0.55 * Math.min(1, c.age / 12)) * (c.hunter ? 2.3 : 1); X.set(...c.d); X.y *= 0.6; X.normalize(); Y.set(0, 1, 0); if (c.dying) { Y.set(0.5, -1, 0.3); } Z.crossVectors(X, Y).normalize(); Y.crossVectors(Z, X);
      M.makeBasis(X, Y, Z).scale(V3(s, s * (c.hunter ? 1.05 : 1), s)).setPosition(...c.p); fish.setMatrixAt(i, M);
      const k = 0.25 + c.g.shine * 0.9; look.set(i, c.hunter ? new T.Color('#4d4a30') : K.col(c.g.hue, 0.95, 0.5).multiplyScalar(k), c.hunter ? new T.Color('#5b5638') : new T.Color('#b9b8a4').lerp(new T.Color('#c4160c'), K.clamp(c.g.red * 1.25, 0, 1)).multiplyScalar(0.35 + 0.65 * c.g.shine), c.hunter ? 2 : c.g.shine, c.seed * 40, c.ph, 0);
    });
    fish.count = Math.min(MAX, colony.list.length); look.flush();
    const f = colony.food; flake.count = Math.min(80, f.length); for (let i = 0; i < flake.count; i++) { const q = f[i], s = 0.011 + q.r * 0.008; M.makeRotationY(q.r * 6).scale(V3(s, s * 0.4, s)).setPosition(...q.p); flake.setMatrixAt(i, M); } flake.instanceMatrix.needsUpdate = true;
  }
  scene.traverse(q => { if (q.material && 'envMapIntensity' in q.material) q.material.envMapIntensity = 0.32; }); fish.material.envMapIntensity = 1.1; sync();
  return {
    id: 'reef', scene, glass: null, glassMats: [], colony, sync, sun, mosses,
    view: { fov: 36, target: [0, 1.22, -0.4], dist: 5.1, az: 0, pol: 1.47, azR: 0.55, polR: [1.2, 1.56], near: 3, far: 6, fit: 0.72 }, focusBias: 0.2, macro: 1.05, macroPol: 1.5,
    grade: { exposure: 0.92, tint: [0.99, 1, 0.99], bloom: 0.22, thresh: 1, aperture: 0.7, blur: 0.012, vignette: 0.42, sat: 1.24 },
    tick() { K.U.uWet.value = 0.25; K.U.uSun.value.copy(sun.position).normalize(); },
    drop(ray) { const p = ray.ray.at(ray.ray.origin.length() - 0.2, V3(0, 0, 0)); p.y = K.clamp(p.y, 0.5, 2.6); for (let i = 0; i < 8; i++) colony.addFood([K.clamp(p.x + (Math.random() - 0.5) * 0.4, -2.6, 2.6), p.y + Math.random() * 0.15, K.clamp(p.z + (Math.random() - 0.5) * 0.4, -1.2, 1.2)]); return true; },
    name: 'fish', hint: 'Tap the water to feed them.',
    describe: c => { const u = c.g.hue, n = u < 0.08 ? 'Copper' : u < 0.2 ? 'Gold' : u < 0.42 ? 'Green' : u < 0.54 ? 'Turquoise' : 'Blue'; return `${n} tetra, ${c.g.shine > 0.66 ? 'very bright' : c.g.shine < 0.3 ? 'dull' : 'glinting'}`; },
    traits: { size: ['bigger', 'smaller'], speed: ['faster', 'slower'], sight: ['sharper-eyed', 'weaker-eyed'], shine: ['brighter', 'duller'], red: ['redder', 'more silver'] },
    buttons: () => [{ label: 'Let in a hunter', act: () => colony.hunter() }]
  };
}
function fishMesh(K, max, fx) { // faces +x, two units long
  const T = K.T, m = new K.Mesher(), one = new T.Color(1, 1, 1), NX = 40, NR = 28, s = K.smooth;
  const top = t => 0.31 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.04 + t * 0.86)), 0.72) * (1 - 0.32 * t) + 0.012, bot = t => 0.33 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.03 + t * 0.88)), 0.8) * (1 - 0.3 * t) + 0.012, wid = t => 0.17 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.05 + t * 0.9)), 0.62) * (1 - 0.45 * t) + 0.006, rows = [], L = t => 1 - 1.62 * t;
  for (let i = 0; i <= NX; i++) { const t = Math.pow(i / NX, 1.25), row = []; for (let j = 0; j <= NR; j++) { const a = j / NR * 6.2832, c = Math.cos(a), q = Math.sin(a); row.push(m.v(new T.Vector3(L(t), c > 0 ? c * top(t) : c * bot(t), q * wid(t) * (1 - 0.18 * c * c)), new T.Vector3(0.1, c, q * 1.6).normalize(), one, 0)); } if (i) for (let j = 0; j < NR; j++) { const p = rows[i - 1]; m.t(p[j], row[j], p[j + 1]); m.t(p[j + 1], row[j], row[j + 1]); } rows.push(row); }
  const nb = m.x.length, tmp = m.geo(); tmp.computeVertexNormals(); const nn = tmp.attributes.normal; for (let i = 0; i < nb; i++) { m.n[i * 3] = nn.getX(i); m.n[i * 3 + 1] = nn.getY(i); m.n[i * 3 + 2] = nn.getZ(i); }
  // fins: root line to edge line, thin and see-through
  const fin = (root, edge, z = () => 0, N = 12, R = 5) => { const st = []; for (let i = 0; i <= N; i++) { const t = i / N, a = root(t), b = edge(t), row = []; for (let j = 0; j <= R; j++) { const u = j / R; row.push(m.v(new T.Vector3(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, z(t, u)), new T.Vector3(0, 0.3, 1).normalize(), one, 1 + u * 0.99)); } if (i) for (let j = 0; j < R; j++) { const p = st[i - 1]; m.t(p[j], row[j], p[j + 1]); m.t(p[j + 1], row[j], row[j + 1]); } st.push(row); } };
  fin(t => [-0.58, -0.05 + 0.1 * t], t => { const q = t * 2 - 1; return [-0.98 - 0.16 * Math.abs(q) ** 0.8 * 1.2 + 0.0, q * 0.33]; }, (t, u) => 0, 18, 7);
  fin(t => [0.2 - 0.28 * t, top((0.8 + 0.28 * t) / 1.62) - 0.02], t => [0.06 - 0.36 * t, 0.62 - 0.26 * t - 0.12 * s(0.2, 0, t)], () => 0);
  fin(t => [-0.02 - 0.46 * t, -bot((1.02 + 0.46 * t) / 1.62) + 0.02], t => [-0.16 - 0.5 * t, -0.56 + 0.34 * Math.pow(t, 0.7)], () => 0);
  for (const g of [-1, 1]) { fin(t => [0.42 - 0.03 * t, -0.08 - 0.07 * t], t => [0.12 + 0.05 * t, -0.1 - 0.2 * t], (t, u) => g * (0.15 + 0.16 * u), 8, 4); fin(t => [0.22 - 0.08 * t, -0.27], t => [0.02 - 0.1 * t, -0.46 + 0.06 * t], (t, u) => g * (0.05 + 0.07 * u), 6, 4); }
  const mat = K.patch(new T.MeshPhysicalMaterial({ roughness: 0.32, metalness: 0.15, clearcoat: 0.6, clearcoatRoughness: 0.2, side: T.DoubleSide, alphaToCoverage: true }), {
    vp: 'attribute float aT;attribute vec3 iA,iB;attribute vec4 iP;varying vec3 vA,vB;varying vec4 vP;varying float vT;',
    vs: 'vA=iA;vB=iB;vP=iP;vT=aT;float bk=clamp((1.-position.x)*.5,0.,1.2);transformed.z+=sin(iP.z*1.15-bk*3.4)*.2*bk*bk;if(aT>=1.&&position.x>-.1&&abs(position.z)>.1)transformed.z+=sign(position.z)*sin(iP.z*1.7)*.06*(aT-1.);',
    fp: 'varying vec3 vA,vB;varying vec4 vP;varying float vT;float eyeM,strp;',
    col: `vec3 o=vOp;strp=0.;eyeM=0.;float hunt=step(1.5,vP.x);
      if(vT<.5){vec2 sc=vec2(o.x*21.,o.y*24.);sc.x+=.5*mod(floor(sc.y),2.);vec2 f=fract(sc)-.5;float scale=smoothstep(.55,.2,length(f+vec2(.12,0.)));
        vec3 back=mix(vec3(.05,.065,.045),vec3(.13,.12,.06),vn(o*9.+vP.y)),belly=vec3(.62,.63,.58),c=mix(belly,back,smoothstep(-.06,.2,o.y));
        float low=smoothstep(.06,-.02,o.y)*smoothstep(-.34,-.12,o.y)*smoothstep(.5,-.1,o.x);c=mix(c,vB,low*(1.-hunt));strp=smoothstep(.055,.025,abs(o.y-.075-.03*o.x))*smoothstep(-.6,-.4,o.x)*smoothstep(.9,.74,o.x)*(1.-hunt);c=mix(c,vA,strp);
        if(hunt>.5)c=mix(c,vec3(.03,.035,.02),smoothstep(.1,.35,sin(o.x*17.+vn(o*6.)*3.)*.5+.2)*.8);
        c*=.72+.42*scale*smoothstep(.62,.5,o.x);float gill=smoothstep(.02,0.,abs(length(vec2(o.x-.72,o.y))-.27))*step(o.x,.6);c*=1.-gill*.45;
        float e=length(vec2(o.x-.79,o.y-.055));if(e<.082){eyeM=1.;c=e<.045?vec3(.004):mix(vec3(.75,.72,.6),vec3(.12,.1,.08),smoothstep(.05,.08,e));}float mo=smoothstep(.012,.0,abs(o.y+.03+.25*(1.-o.x)*.2))*step(.93,o.x);c*=1.-mo*.7;diffuseColor.rgb=c;}
      else{float u=vT-1.,ray=.5+.5*sin(atan(o.y,o.x+(o.x<-.5?.42:.6))*(o.x<-.5?95.:70.));diffuseColor.rgb=mix(mix(vec3(.5,.52,.46),vB,.65),vec3(.8),u*.2)*(.3+.3*ray);diffuseColor.a=mix(.8,.14,u)*(.55+.55*ray);}`,
    rough: 'if(eyeM>.5)roughnessFactor=.05;if(vT>=1.)roughnessFactor=.7;', nor: 'if(vT>=1.)normal=normalize((viewMatrix*vec4(0.,.9,0.,0.)).xyz+vec3(0.,0.,.7));',
    emi: 'totalEmissiveRadiance+=vA*strp*(.25+.6*pow(1.-abs(dot(normalize(vViewPosition),normal)),1.5))*step(vP.x,1.5);if(vT>=1.)totalEmissiveRadiance+=diffuseColor.rgb*.08;'
  }, fx);
  const x = new T.InstancedMesh(m.geo(), mat, max); x.castShadow = true; x.receiveShadow = true; x.frustumCulled = false; return x;
}
