// The moss jar. Isopods live on the path and the low moss.
function buildJar(renderer) {
  const K = Kit, T = K.T, r = K.rng(11), scene = new T.Scene(), V3 = (x, y, z) => new T.Vector3(x, y, z), { smooth, fbm, noise } = K;
  // ---------- the room it stands in
  const wood = (x, w, h, base, dark) => { x.fillStyle = base; x.fillRect(0, 0, w, h); const q = K.rng(5); for (let i = 0; i < 900; i++) { x.globalAlpha = 0.05 + q() * 0.09; x.strokeStyle = q() < 0.7 ? dark : '#fff1d6'; x.lineWidth = 0.6 + q() * 3; const y = q() * h, a = q() * 14; x.beginPath(); for (let u = 0; u <= w; u += 32) x.lineTo(u, y + a * Math.sin(u / w * 6.283 * (1 + Math.floor(q() * 0)) + i) + fbm(u / w * 3, i, 0) * 8); x.stroke(); } x.globalAlpha = 1; };
  const room = K.environment(renderer, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6d5a44'); g.addColorStop(0.35, '#3a3428'); g.addColorStop(0.52, '#2a2a20'); g.addColorStop(0.53, '#b98a52'); g.addColorStop(1, '#8a6236'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const q = K.rng(3);
    for (const [a, b, c] of [[0.02, 0.07, '#c49a63'], [0.2, 0.09, '#a87c48'], [0.42, 0.05, '#d1a974'], [0.55, 0.12, '#8c6a42'], [0.78, 0.06, '#c69a62'], [0.9, 0.05, '#7d6041']]) { x.fillStyle = c; x.fillRect(a * w, h * 0.2, b * w, h * 0.31); }
    x.fillStyle = '#c9a06a'; x.fillRect(0, h * 0.485, w, h * 0.022);
    K.blobs(x, w, h, q, 260, ['#24451a', '#3d6b22', '#17300f', '#5c8f2f', '#10200c', '#7fae45'], 0.24, 0.49, 18, 74, 0.75);
    K.blobs(x, w, h, q, 60, ['#30343a', '#1d2126', '#4e4a44'], 0.3, 0.5, 24, 90, 0.7);
    K.soften(x, 14); K.blobs(x, w, h, q, 46, ['#f4f8e8', '#dff0c8', '#ffe9c2', '#cfe6f2'], 0.1, 0.46, 4, 15, 0.7); K.soften(x, 5);
  }, [[-7, 13, 7, 9, 2.2, 17, 16.5, 15], [6, 14, 3, 9, 1.6, 12, 12, 11.5], [-15, 5, 5, 3.2, 8, 5.5, 6, 6.6], [14, 5, 9, 1.6, 8, 5, 5, 5], [2, 13, -9, 8, 1.4, 9, 8.6, 7.8]], 0.9);
  scene.environment = room.env; const ENV = 0.42;
  // the shop behind: shelves, other jars, ferns, all out of focus
  const bc = document.createElement('canvas'); bc.width = 2048; bc.height = 384; {
    const x = bc.getContext('2d'), q = K.rng(19), pick = a => a[Math.floor(q() * a.length)], base = 700; x.scale(0.5, 0.5);
    const g = x.createLinearGradient(0, 0, 0, 768); g.addColorStop(0, '#6a675a'); g.addColorStop(0.45, '#4a4d3a'); g.addColorStop(1, '#5a4a35'); x.fillStyle = g; x.fillRect(0, 0, 4096, 768);
    const frond = (px, py, l, a, c) => { x.strokeStyle = c; x.lineCap = 'round'; for (let t = 0.1; t < 1; t += 0.05) { const X = px + Math.cos(a) * l * t, Y = py + Math.sin(a) * l * t + l * 0.35 * t * t, w = l * 0.28 * Math.sin(t * 3); x.lineWidth = 5; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a + s * 1.2) * w, Y + Math.sin(a + s * 1.2) * w); x.stroke(); } } };
    const jar = (px, w, h, by) => { const c = pick(['#26401a', '#365a20', '#1d3215']); x.fillStyle = 'rgba(196,216,204,.16)'; x.beginPath(); x.roundRect(px, by - h, w, h, w * 0.16); x.fill(); x.fillStyle = '#17120c'; x.fillRect(px + 6, by - h * 0.3, w - 12, h * 0.27); x.fillStyle = '#8d8268'; x.fillRect(px + 6, by - h * 0.13, w - 12, h * 0.1); for (let i = 0; i < 60; i++) { x.fillStyle = pick([c, '#4c6330', '#647d40', '#26341c']); x.beginPath(); x.arc(px + 14 + q() * (w - 28), by - h * (0.3 + q() * 0.36), 6 + q() * 13, 0, 6.3); x.fill(); } x.fillStyle = 'rgba(240,250,245,.75)'; x.fillRect(px + w * 0.1, by - h * 0.9, 5, h * 0.7); x.fillStyle = 'rgba(220,235,228,.35)'; x.fillRect(px + w * 0.82, by - h * 0.85, 9, h * 0.6); x.fillStyle = 'rgba(225,235,230,.6)'; x.beginPath(); x.roundRect(px + w * 0.12, by - h * 1.06, w * 0.76, h * 0.09, 6); x.fill(); };
    for (let s = 0; s < 4096; s += 512) {
      for (let i = 0; i < 26; i++) frond(s + q() * 512, 120 + q() * 420, 70 + q() * 130, -2.6 + q() * 2.2, pick(['#3a5230', '#56733c', '#2b3f25', '#70894a', '#8a9d5e']));
      if ((s / 512) % 2 === 0) { x.fillStyle = '#a87a45'; x.fillRect(s + 40, 470, 430, 26); x.fillStyle = '#8a6135'; x.fillRect(s + 60, 496, 30, 210); x.fillRect(s + 420, 496, 30, 210); x.fillStyle = '#4a321b'; x.fillRect(s + 90, 496, 330, 200); jar(s + 90, 130, 210, 472); jar(s + 270, 160, 250, 472); jar(s + 130, 200, 170, 704); }
      else { jar(s + 30, 210, 330, 706); jar(s + 290, 150, 220, 706); x.fillStyle = '#c4985e'; x.fillRect(s + 250, 120, 34, 590); x.fillStyle = '#2b2622'; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(s + 330 + q() * 150, 60 + i * 45, 26 + q() * 30, 50, q() - 0.5, 0, 6.3); x.fill(); } }
      for (let i = 0; i < 9; i++) { x.fillStyle = pick(['#fff6de', '#e8f4ff', '#ffe5b4']); x.globalAlpha = 0.75; x.beginPath(); x.arc(s + q() * 512, 60 + q() * 420, 2 + q() * 6, 0, 6.3); x.fill(); x.globalAlpha = 1; }
    }
  }
  K.soften(bc.getContext('2d'), 3.5);
  const bt = new T.CanvasTexture(bc); bt.colorSpace = T.SRGBColorSpace; bt.wrapS = T.RepeatWrapping;
  const back = new T.Mesh(new T.CylinderGeometry(6.4, 6.4, 7.5, 64, 1, true), new T.MeshBasicMaterial({ map: bt, side: T.BackSide })); back.material.color.setScalar(0.72); back.position.y = 3.55; back.rotation.y = 0.35; scene.add(back);
  const wc = document.createElement('canvas'); wc.width = wc.height = 1024; wood(wc.getContext('2d'), 1024, 1024, '#b48c62', '#6e4a2a');
  const wt = new T.CanvasTexture(wc); wt.colorSpace = T.SRGBColorSpace; wt.wrapS = wt.wrapT = T.RepeatWrapping; wt.repeat.set(3, 3); wt.anisotropy = 8;
  const table = new T.Mesh(new T.PlaneGeometry(26, 14), new T.MeshStandardMaterial({ map: wt, roughness: 0.42 })); table.rotation.x = -Math.PI / 2; table.position.set(0, 0, 0.5); table.receiveShadow = true; scene.add(table);

  // ---------- light: a bright shop strip above and in front, a cooler kick from behind
  const sun = new T.DirectionalLight('#fff3df', 5.4); sun.position.set(-1.3, 6.6, 2.7); sun.target.position.set(0, 1, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -1.9, right: 1.9, top: 2.1, bottom: -2.1, near: 2, far: 11 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.012; scene.add(sun, sun.target);
  const rim = new T.DirectionalLight('#dcecff', 1.5); rim.position.set(3, 4, -3.5); scene.add(rim);

  // ---------- land
  const R = 0.955, xc = z => 0.06 * Math.sin(z * 3.2 + 0.4) - 0.05 - 0.05 * smooth(0.3, 1, z), pw = z => 0.05 + 0.3 * smooth(0.12, 0.95, z);
  const raw = (x, z) => {
    const d = Math.abs(x - xc(z)) - pw(z), L = x < xc(z), n = noise(x * 2.3 + 4, 1.7, z * 2.3);
    const H = L ? 0.2 + 1.62 * smooth(0.52, -0.05, z + 0.1 * n) : 0.2 + 0.5 * smooth(0.75, 0.3, z) * smooth(0.05, 0.6, d) + 1.0 * smooth(0.3, -0.35, z + 0.12 * n);
    const side = smooth(-0.02, 0.36, d), wall = 1.5 * smooth(-0.28, -0.72, z), floor = 0.34 + 0.32 * smooth(0.5, -0.4, z);
    const lump = 0.075 * fbm(x * 4.2, 3, z * 4.2, 3) + 0.06 * Math.abs(noise(x * 6.5, 9, z * 6.5));
    return floor + Math.max(side * H * (1 + 0.16 * n), wall * (1 + 0.1 * n)) + lump * smooth(-0.05, 0.12, d) * 1.6;
  };
  const GN = 220, grid = new Float32Array((GN + 1) ** 2); for (let j = 0; j <= GN; j++) for (let i = 0; i <= GN; i++) grid[j * (GN + 1) + i] = raw(i / GN * 2 - 1, j / GN * 2 - 1);
  const h = (x, z) => { const u = K.clamp((x + 1) * GN / 2, 0, GN - 0.001), v = K.clamp((z + 1) * GN / 2, 0, GN - 0.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * (GN + 1) + i; return K.lerp(K.lerp(grid[o], grid[o + 1], a), K.lerp(grid[o + GN + 1], grid[o + GN + 2], a), b); };
  const ao = (x, y, z) => { let s = 0; for (let k = 0; k < 8; k++) for (const q of [0.08, 0.2, 0.42]) { const a = k * 0.785, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; if (px * px + pz * pz < 0.95) s += Math.min(1, Math.max(0, (h(px, pz) - y) / q) * 0.55); } return Math.max(0.16, 1 - s / 24 * 1.5); };
  const disc = (x, z) => { x *= 1; const a = x * Math.sqrt(1 - z * z / 2), b = z * Math.sqrt(1 - x * x / 2); return [a * R, b * R]; };
  const onPath = (x, z) => smooth(0.05, -0.02, Math.abs(x - xc(z)) - pw(z) + noise(x * 9, 2, z * 9) * 0.05) * smooth(-0.32, -0.05, z);
  const gg = K.ground(h, disc, 230, 1, (x, z) => new T.Color('#1c1a0f').multiplyScalar(0.8 * ao(x, h(x, z), z)));
  const earth = K.soilMat(), soil = new T.Mesh(gg, earth); soil.receiveShadow = soil.castShadow = true; scene.add(soil);
  // soil pressed against the glass
  { const m = new K.Mesher(), N = 200, M = 26; for (let i = 0; i <= N; i++) { const a = i / N * 6.2832, x = Math.sin(a) * R, z = Math.cos(a) * R, top = h(x, z) + 0.004; for (let j = 0; j <= M; j++) { const t = j / M, y = 0.07 + (top - 0.07) * t, rr = y < 0.2 ? 0.86 + 0.095 * Math.sqrt(1 - ((0.2 - y) / 0.13) ** 2 * 0.98) : R, k = V3(Math.sin(a), 0, Math.cos(a)); const c = new T.Color('#0c0a07').lerp(new T.Color('#7a5a3a'), smooth(0.27, 0.15, y + noise(a * 9, 0, 0) * 0.05)); m.v(V3(Math.sin(a) * rr, y, Math.cos(a) * rr), k, c); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; m.t(a, b, a + 1); m.t(b, b + 1, a + 1); } const w = new T.Mesh(m.geo(), earth); w.receiveShadow = true; scene.add(w); }

  // ---------- stone
  const slate = K.rockMat('#23232a', '#5c5450', '#54331c', '', 0.55), rust = K.rockMat('#5a3a20', '#9a7048', '#2a1c14', '', 0.25), lava = K.rockMat('#4a2119', '#7c3b2a', '#1d0f0c', '', 0.2);
  const rocks = [];
  const rock = (seed, mat, x, y, z, sx, sy, sz, ry, rz = 0, o = {}) => { const m = new T.Mesh(K.rockGeo(seed, { sx, sy, sz, ...o }), mat); m.position.set(x, y, z); m.rotation.set(0, ry, rz); m.castShadow = m.receiveShadow = true; m.updateMatrixWorld(); scene.add(m); rocks.push(m); return m; };
  rock(3, slate, -0.42, 1.36, 0.12, 0.2, 0.62, 0.22, 0.4, 0.06, { n: 68, strat: 0.45, amp: 0.3, grain: 0.09 });
  rock(8, slate, -0.13, 1.46, -0.16, 0.16, 0.66, 0.2, -0.3, -0.1, { n: 68, strat: 0.4, amp: 0.3, grain: 0.09 });
  rock(5, slate, -0.23, 0.92, 0.18, 0.13, 0.27, 0.13, 1, 0.1, { strat: 0.5, amp: 0.24, grain: 0.08 });
  rock(21, slate, -0.6, 0.72, 0.5, 0.18, 0.25, 0.15, 0.5, -0.12, { amp: 0.22, grain: 0.07 });
  rock(14, rust, 0.24, 0.95, 0.2, 0.18, 0.28, 0.15, 0.3, -0.1, { n: 64, strat: 0.5, amp: 0.3, grain: 0.1 });
  rock(31, lava, 0.62, h(0.62, 0.52) + 0.03, 0.52, 0.12, 0.075, 0.09, 0.8, 0, { amp: 0.2, grain: 0.12 });
  rock(33, lava, 0.47, h(0.47, 0.6) + 0.01, 0.6, 0.045, 0.03, 0.04, 0.2, 0, { n: 24, amp: 0.2, grain: 0.12 });
  rock(41, slate, 0.8, 1.55, -0.22, 0.13, 0.3, 0.16, 0.2, 0.1, { strat: 0.6, amp: 0.24, grain: 0.08 });

  // ---------- moss
  const mm = K.mossMat(), I = new T.Matrix4(), pal = { deep: K.col(0.275, 0.62, 0.085), mid: K.col(0.265, 0.72, 0.125), lime: K.col(0.232, 0.8, 0.205), olive: K.col(0.19, 0.55, 0.11), rust: K.col(0.07, 0.65, 0.16) };
  const tone = (p, bias = 0) => { const n = fbm(p.x * 2.2 + 3, p.y * 1.8, p.z * 2.2, 3) * 1.6 + bias, c = pal.deep.clone(); if (n < 0) c.lerp(pal.olive, Math.min(1, -n * 1.3)); else c.lerp(pal.mid, Math.min(1, n * 3)).lerp(pal.lime, K.clamp((n - 0.28) * 2.6, 0, 1)); if (noise(p.x * 5 + 20, p.y * 5, p.z * 5) > 0.42) c.lerp(pal.rust, 0.5); return c; };
  const keep = p => p.x * p.x + p.z * p.z < 0.845;
  const cushion = K.tuftGeo(7, 1, { spread: 0.62, w: 0.115 }), star = K.tuftGeo(11, 2, { spread: 0.85, w: 0.062, levels: 3 });
  const pts = K.scatter(gg, I, 28000, r, p => keep(p) ? 1 - onPath(p.x, p.z) : 0);
  const cut = pts.map(q => fbm(q[0].x * 2.6 + 11, q[0].y * 2.2, q[0].z * 2.6 + 5, 3) + (q[0].x > 0.1 ? 0.13 : -0.02));
  const mossA = K.moss(cushion, mm, pts.filter((_, i) => cut[i] <= 0.06), r, (p, n) => { const c = tone(p, -0.08).multiplyScalar(ao(p.x, p.y, p.z)); return { s: 0.0355, c, up: 0.25 }; });
  const mossB = K.moss(star, mm, pts.filter((_, i) => cut[i] > 0.06), r, (p, n) => { const c = tone(p, 0.22).multiplyScalar(ao(p.x, p.y, p.z)); return { s: 0.058, c, up: 0.5 }; });
  scene.add(mossA, mossB); const mosses = [mossA, mossB];
  for (const m of rocks.slice(0, 5).concat(rocks[7])) { const q = K.scatter(m.geometry, m.matrixWorld, 1900, r, (p, n) => keep(p) && p.y > h(p.x, p.z) - 0.03 ? smooth(0.02, 0.35, fbm(p.x * 5, p.y * 3.4, p.z * 5, 3) + n.y * 0.42 - 0.08) : 0); const x = K.moss(cushion, mm, q, r, p => ({ s: 0.028, c: tone(p, -0.05).multiplyScalar(0.85), up: 0.15 })); scene.add(x); mosses.push(x); }

  // ---------- path
  const pg = K.scatter(gg, I, 5200, r, p => keep(p) || p.z > 0.6 ? onPath(p.x, p.z) : 0).filter(q => q[0].x ** 2 + q[0].z ** 2 < 0.87);
  scene.add(K.pebbles(pg, r, 0.0125, ['#b9b1a0', '#a3977f', '#c9c4b8', '#8d8069', '#69655c', '#1f1e1d'], '', 0.2));
  const stray = K.scatter(gg, I, 260, r, p => keep(p) && p.z > 0.1 ? smooth(0.2, 0.02, Math.abs(p.x - xc(p.z)) - pw(p.z)) * 0.5 : 0); scene.add(K.pebbles(stray, r, 0.011, ['#d9d2c2', '#cbbfa8', '#8f8a80'], '', 0));

  // ---------- plants, placed after the photo
  const lm = K.leafMat('', { sss: 0.2, coat: 0, rough: 0.5 }), m1 = new K.Mesher(), at = (x, z, dy = -0.01) => V3(x, h(x, z) + dy, z), lime = K.col(0.245, 0.62, 0.21), fresh = K.col(0.275, 0.56, 0.165), dk = K.col(0.29, 0.5, 0.17);
  for (const [x, z, s, c] of [[-0.67, 0.34, 0.36, lime], [-0.5, 0.52, 0.31, fresh], [-0.36, 0.44, 0.34, fresh], [-0.73, 0.14, 0.34, fresh], [0.42, 0.12, 0.42, lime], [0.54, 0.32, 0.3, lime], [0.12, -0.12, 0.34, fresh], [0.02, -0.3, 0.42, dk], [0.27, -0.3, 0.3, lime], [-0.12, 0.02, 0.24, lime], [0.7, 0.2, 0.24, fresh], [0.3, 0.42, 0.17, lime], [-0.28, 0.62, 0.15, lime], [0.66, 0.4, 0.17, fresh], [-0.05, -0.55, 0.34, dk], [-0.3, -0.5, 0.26, lime]]) K.sprig(m1, at(x, z), s * 1.22, r, c.clone().offsetHSL((r() - 0.5) * 0.02, 0, (r() - 0.5) * 0.05), 0.25);
  const vein = K.col(0.25, 0.4, 0.5);
  for (const [x, z, s, n] of [[-0.42, 0.66, 0.16, 6], [0.13, 0.46, 0.11, 5], [0.52, 0.5, 0.095, 5], [-0.11, 0.24, 0.13, 6], [0.4, 0.68, 0.075, 5], [-0.62, 0.62, 0.07, 4]]) K.rosette(m1, at(x, z, 0.045), s, r, K.col(0.29 + r() * 0.03, 0.55, 0.13), vein, n);
  for (let i = 0; i < 5; i++) K.fern(m1, at(-0.62 + r() * 0.1, 0.02), 0.26 + r() * 0.1, r() * 6.3, r, dk, 1.2);
  for (let i = 0; i < 6; i++) K.fern(m1, at(0.55 + r() * 0.05, -0.12), 0.26 + r() * 0.12, r() * 6.3, r, fresh, 1.2);
  scene.add(K.plantMesh(m1, lm));

  // ---------- two hand-painted model-railway travellers
  const paint = (c, o = 0.5) => new T.MeshStandardMaterial({ color: c, roughness: o });
  const man = (x, z, s, ry, coat, legs, bag) => {
    const g = new T.Group(), add = (geo, m, px, py, pz, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const q = new T.Mesh(geo, m); q.position.set(px, py, pz); q.rotation.set(rx, 0, rz); q.scale.set(sx, sy, sz); q.castShadow = q.receiveShadow = true; g.add(q); }, C = (a, b) => new T.CapsuleGeometry(a, b, 6, 14), cm = paint(coat), lg = paint(legs), sk = paint('#c98f6c'), hr = paint('#1c130e');
    for (const q of [-1, 1]) { add(C(0.055, 0.34), lg, q * 0.06, 0.24, q * 0.03, q * 0.09); add(C(0.05, 0.07), hr, q * 0.06, 0.035, q * 0.03 + 0.04, 1.57); add(C(0.042, 0.3), cm, q * 0.16, 0.66, 0.02, q * -0.14, q * 0.13); add(new T.SphereGeometry(0.036, 10, 8), sk, q * 0.185, 0.47, 0.05 - q * 0.02); }
    add(C(0.125, 0.24), cm, 0, 0.68, 0, 0, 0, 1, 1, 0.72); add(new T.CylinderGeometry(0.135, 0.15, 0.16, 18), cm, 0, 0.5, 0, 0, 0, 1, 1, 0.72); add(new T.CylinderGeometry(0.04, 0.05, 0.08, 10), sk, 0, 0.87, 0);
    add(new T.SphereGeometry(0.083, 18, 14), sk, 0, 0.965, 0.008, 0, 0, 0.9, 1.1, 1); add(new T.SphereGeometry(0.088, 18, 14, 0, 6.3, 0, 1.75), hr, 0, 0.985, -0.014, -0.35, 0, 0.95, 1.08, 1);
    if (bag) { add(new T.BoxGeometry(0.07, 0.2, 0.27), paint('#33251d', 0.4), 0.27, 0.3, 0.06); add(new T.TorusGeometry(0.04, 0.01, 6, 14), hr, 0.27, 0.42, 0.06, 0, 0); }
    g.scale.setScalar(s); g.position.set(x, h(x, z) + 0.024, z); g.rotation.y = ry; scene.add(g);
  };
  man(0.13, 0.56, 0.225, -2.6, '#8c3218', '#2c2a28'); man(0.225, 0.6, 0.215, -2.9, '#3c4c5c', '#272b33', true);

  // ---------- the jar itself
  const prof = [[0.001, 0], [0.5, 0], [0.8, 0.005], [0.93, 0.06], [0.99, 0.17], [1, 0.34], [1, 1.2], [1, 2.12], [0.985, 2.3], [0.93, 2.46], [0.84, 2.58], [0.775, 2.65], [0.76, 2.7], [0.8, 2.735], [0.805, 2.765], [0.765, 2.8], [0.76, 2.84], [0.8, 2.875], [0.805, 2.905], [0.765, 2.94], [0.76, 2.99], [0.795, 3.03], [0.8, 3.08], [0.775, 3.12], [0.735, 3.1], [0.725, 3.04]].map(p => new T.Vector2(...p));
  const fine = new T.SplineCurve(prof).getPoints(260), lathe = new T.LatheGeometry(fine, 160), inner = new T.LatheGeometry(fine.slice(12, 200).map(p => new T.Vector2(p.x * 0.968, p.y + 0.015)), 120);
  const gb = glassMaterial(room.cube, { back: true, y0: 2.1 }), gf = glassMaterial(room.cube, { y0: 2.1 }), glass = new T.Scene(), g1 = new T.Mesh(lathe, gb), g2 = new T.Mesh(inner, glassMaterial(room.cube, { back: true, y0: 9 })), g3 = new T.Mesh(lathe, gf);
  g1.renderOrder = 1; g2.renderOrder = 2; g3.renderOrder = 3; glass.add(g1, g2, g3); const glassMats = [gb, g2.material, gf];

  // ---------- isopods
  const slope = (x, z) => Math.hypot(h(x + 0.02, z) - h(x - 0.02, z), h(x, z + 0.02) - h(x, z - 0.02)) / 0.04;
  const walk = (x, z) => x * x + z * z < 0.72 && slope(x, z) < 1.25 && h(x, z) < 0.95;
  const place = q => { for (let i = 0; i < 200; i++) { const x = q() * 1.7 - 0.85, z = q() * 1.2 - 0.3; if (walk(x, z)) return [x, h(x, z), z]; } return [0, h(0, 0.5), 0.5]; };
  const colony = makeColony({ n: 14, max: 34, food: 26, rate: 1.7, speed: 0.045, sight: 0.2, bite: 0.03, space: 0.036, turn: 2.4, jitter: 2.2, meal: 8, burn: 0.42, life: 95, place,
    genes: { size: [0.55, 2.1, 1, 0.12, 0.09], speed: [0.4, 2.4, 1, 0.12, 0.1], sight: [0.5, 2.2, 1, 0.1, 0.09], warm: [0, 1, 0.12, 0.1, 0.11], light: [0, 1, 0.3, 0.1, 0.1], spot: [0, 1, 0.12, 0.1, 0.12] },
    fix(c, dt, norm) { let [x, , z] = c.p; if (!walk(x, z)) { x = c.ok ? c.ok[0] : 0; z = c.ok ? c.ok[1] : 0.5; const a = Math.random() * 6.28; c.d = [Math.cos(a), 0, Math.sin(a)]; } else c.ok = [x, z]; c.p = [x, h(x, z), z]; c.d = norm([c.d[0], 0, c.d[2]]); } });
  const pod = isopodMesh(K, 48), look = new Creatures(K, pod, 48); scene.add(pod);
  const crumb = new T.InstancedMesh((() => { const m = new K.Mesher(); m.leaf(V3(-0.5, 0, 0), V3(1, 0.1, 0).normalize(), V3(0, 1, 0), 1, 0.3, K.col(0.07, 0.55, 0.2), 0.3, 4, 8, 0.5); return m.geo(); })(), K.leafMat('', { sway: 0, sss: 0.4, coat: 0 }), 70); crumb.castShadow = true; crumb.frustumCulled = false; scene.add(crumb);
  const slateC = new T.Color('#1d2026'), orange = new T.Color('#c4480c'), cream = new T.Color('#d8c7a0'), brown = new T.Color('#5c3419');
  const M = new T.Matrix4(), X = V3(0, 0, 0), Y = V3(0, 0, 0), Z = V3(0, 0, 0), P = V3(0, 0, 0), hid = new T.Matrix4().makeScale(0, 0, 0);
  function sync() {
    colony.list.slice(0, 48).forEach((c, i) => {
      const [x, , z] = c.p, e = 0.012, s = 0.036 * c.g.size * (0.4 + 0.6 * Math.min(1, c.age / 14)) * (c.dying ? 1 - c.dying * 0.6 : 1);
      Y.set(h(x - e, z) - h(x + e, z), 2 * e, h(x, z - e) - h(x, z + e)).normalize(); X.set(...c.d).addScaledVector(Y, -Y.dot(X.set(...c.d))).normalize(); Z.crossVectors(X, Y); P.set(x, h(x, z) + (onPath(x, z) > 0.5 ? 0.024 : 0.026), z);
      if (c.dying) { Y.negate(); Z.negate(); }
      M.makeBasis(X, Y, Z).scale(V3(s, s, s)).setPosition(P); pod.setMatrixAt(i, M);
      const a = slateC.clone().lerp(brown, smooth(0.32, 0.5, c.g.light)).lerp(orange, smooth(0.25, 0.75, c.g.warm)).lerp(cream, smooth(0.5, 1, c.g.light) * 0.8); look.set(i, a, c.g.light > 0.6 ? brown : cream, c.g.spot, c.seed * 40, c.ph, 0);
    });
    pod.count = Math.min(48, colony.list.length); look.flush();
    const f = colony.food; crumb.count = Math.min(70, f.length); for (let i = 0; i < crumb.count; i++) { const q = f[i], s = 0.045; M.makeRotationY(q.r * 6.3).scale(V3(s, s, s)).setPosition(q.p[0], q.p[1] + 0.018, q.p[2]); crumb.setMatrixAt(i, M); } crumb.instanceMatrix.needsUpdate = true;
  }
  scene.traverse(q => { if (q.material && 'envMapIntensity' in q.material) q.material.envMapIntensity = ENV; });
  sync();
  let mist = 0.08;
  return {
    id: 'jar', shadowEvery: 4000, calm: () => mist < 0.09, scene, glass, glassMats, colony, sync, sun, mosses,
    view: { clear: true, fov: 27, target: [0, 1.4, 0], dist: 7.7, az: 0, pol: 1.44, azR: 1.15, polR: [0.95, 1.53], near: 3.2, far: 9 }, focusBias: 0.55, macro: 0.48,
    grade: { exposure: 0.86, tint: [1.01, 1, 0.98], bloom: 0.1, thresh: 2.2, aperture: 1.1, blur: 0.012, vignette: 0.32, sat: 1.12 },
    tick(dt, t) { mist = Math.max(0.08, mist - dt * 0.025); for (const m of glassMats) { m.uniforms.mist.value = m === g2.material ? 0 : mist; } K.U.uWet.value = 0.3 + mist * 0.5; K.U.uSun.value.copy(sun.position).normalize(); },
    drop(ray) { const q = ray.intersectObject(soil)[0]; if (!q) return false; for (let i = 0; i < 5; i++) { const x = q.point.x + (Math.random() - 0.5) * 0.14, z = q.point.z + (Math.random() - 0.5) * 0.14; if (walk(x, z)) colony.addFood([x, h(x, z), z]); } return true; },
    name: 'isopod', hint: 'Tap the ground to drop leaves.',
    describe: c => `${c.g.warm > 0.55 ? 'Orange' : c.g.light > 0.62 ? 'Cream' : c.g.light > 0.42 ? 'Brown' : 'Slate'} isopod${c.g.spot > 0.45 ? ' with spots' : ''}`,
    traits: { size: ['bigger', 'smaller'], speed: ['quicker', 'slower'], sight: ['sharper-nosed', 'duller-nosed'], warm: ['more orange', 'less orange'], light: ['paler', 'darker'], spot: ['spottier', 'plainer'] },
    buttons: () => [{ label: 'Mist the glass', act: () => { mist = 1; } }]
  };
}

// Per-creature colours and pattern, shared by every animal in the project.
class Creatures {
  constructor(K, mesh, n) { this.m = mesh; const g = mesh.geometry, A = (k, s) => { const a = new K.T.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(K.T.DynamicDrawUsage); g.setAttribute(k, a); return a; }; this.a = A('iA', 3); this.b = A('iB', 3); this.p = A('iP', 4); }
  set(i, a, b, pat, seed, ph, x) { this.a.setXYZ(i, a.r, a.g, a.b); this.b.setXYZ(i, b.r, b.g, b.b); this.p.setXYZW(i, pat, seed, ph, x); }
  flush() { this.a.needsUpdate = this.b.needsUpdate = this.p.needsUpdate = this.m.instanceMatrix.needsUpdate = true; }
}
function isopodMesh(K, max) { // faces +x, about 2 units long, overlapping armour plates
  const T = K.T, m = new K.Mesher(), one = new T.Color(1, 1, 1), NX = 132, NR = 22;
  const env = t => Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t * 0.93 + 0.035))), 0.5), rows = [];
  for (let i = 0; i <= NX; i++) {
    const t = i / NX, x = 1 - 2 * t, s = t * 12.5, f = s % 1, plate = t < 0.07 ? 0 : 0.055 * Math.pow(f, 1.5) - 0.012, w = env(t) * (0.5 + plate), hh = env(t) * (0.3 + plate * 0.8), row = [];
    for (let j = 0; j <= NR; j++) { const a = Math.PI * (j / NR * 1.16 - 0.08), y = Math.sin(a) * hh, z = Math.cos(a) * w * (1 + 0.1 * Math.pow(Math.abs(Math.cos(a)), 6)); row.push(m.v(new T.Vector3(x - 0.05 * Math.abs(Math.cos(a)) ** 3, y + 0.1, z), new T.Vector3(0, Math.sin(a), Math.cos(a) * 0.6), one, 0)); }
    if (i) for (let j = 0; j < NR; j++) { const p = rows[i - 1]; m.t(p[j], p[j + 1], row[j]); m.t(p[j + 1], row[j + 1], row[j]); } rows.push(row);
  }
  for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { const x = 0.58 - k * 0.19, sp = 0.4 + 0.1 * Math.sin(k / 6 * 3.14), fw = (3 - k) * 0.05; m.tube([new T.Vector3(x, 0.1, s * 0.25), new T.Vector3(x + fw, 0.12, s * (sp + 0.08)), new T.Vector3(x + fw * 1.6, -0.02, s * (sp + 0.2)), new T.Vector3(x + fw * 2, -0.1, s * (sp + 0.24))], 0.032, 0.012, one, 5, 2 + k * 0.1 + (s > 0 ? 1 : 0)); }
  for (const s of [-1, 1]) { m.tube([new T.Vector3(0.9, 0.14, s * 0.12), new T.Vector3(1.1, 0.24, s * 0.26), new T.Vector3(1.32, 0.12, s * 0.4), new T.Vector3(1.5, 0.05, s * 0.44)], 0.03, 0.01, one, 6, 1); m.tube([new T.Vector3(-0.92, 0.08, s * 0.08), new T.Vector3(-1.14, 0.06, s * 0.15)], 0.045, 0.012, one, 6, 1); }
  const g = m.geo(); g.computeVertexNormals();
  const mat = K.patch(new T.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.3 }), {
    vp: 'attribute float aT;attribute vec3 iA,iB;attribute vec4 iP;varying vec3 vA,vB;varying vec4 vP;varying float vT;',
    vs: 'vA=iA;vB=iB;vP=iP;vT=aT;if(aT>=2.){float o=step(3.,aT);float k=(aT-2.-o)*10.;transformed.x+=sin(iP.z*2.2+k*1.1+o*3.14)*.09*smoothstep(.3,.6,abs(position.z));}if(aT==1.)transformed.y+=sin(iP.z+position.z*4.)*.05*smoothstep(.95,1.4,position.x);',
    fp: 'varying vec3 vA,vB;varying vec4 vP;varying float vT;',
    col: `float bd=fract((1.-vOp.x)*.5*12.5);float sp=vn(vec3(vOp.x*5.+vP.y,vOp.y*3.,abs(vOp.z)*6.));vec3 kc=mix(vA,vB,smoothstep(.74-vP.x*.5,.8-vP.x*.5,sp)*step(.05,vP.x));
      kc*=.7+.5*vn(vOp*22.+vP.y);if(vT<.5){kc*=mix(1.12,.5,smoothstep(.8,1.,bd));kc=mix(kc,kc*1.5+.05,smoothstep(.34,.52,abs(vOp.z)));}else kc=mix(kc,vec3(.42,.34,.27),.55);diffuseColor.rgb=kc;`,
    nor: 'normal=bumpN(-vViewPosition,normal,vn(vOp*46.)*.0009,1.);'
  });
  const x = new T.InstancedMesh(g, mat, max); x.castShadow = x.receiveShadow = true; x.frustumCulled = false; return x;
}
