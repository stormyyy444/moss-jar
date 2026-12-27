// Evolution core, no graphics. Creatures with genes look for food, pay for their bodies, breed with small changes.
function makeColony(o) {
  const rnd = o.rnd || Math.random, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), gauss = () => rnd() + rnd() + rnd() + rnd() - 2;
  const G = o.genes; // name: [min, max, start, spread, mutation]
  const C = { list: [], food: [], first: null, t: 0, births: 0, spawn: 0 };
  let nid = 1;
  const born = (g, p, gen, e) => ({ id: nid++, g, p: [...p], d: norm([gauss(), gauss() * 0.3, gauss()]), v: 0, e, gen, age: 0, life: 0.8 * (o.life || 80) * (0.75 + rnd() * 0.5), ph: rnd() * 6.28, seed: rnd(), kids: 0, eat: 0, dying: 0, love: 0 });
  function norm(d) { const l = Math.hypot(...d) || 1; return d.map(v => v / l); }
  const mutate = (a, b) => { const g = {}; for (const k in G) g[k] = clamp((b && rnd() < 0.35 ? b : a)[k] + gauss() * G[k][4] * 1.4, G[k][0], G[k][1]); return g; };
  const founder = () => { const g = {}; for (const k in G) g[k] = clamp(G[k][2] + gauss() * G[k][3], G[k][0], G[k][1]); return g; };
  function means() { const m = {}, l = C.list.filter(c => !c.dying && !c.hunter); for (const k in G) m[k] = l.length ? l.reduce((s, c) => s + c.g[k], 0) / l.length : G[k][2]; return m; }
  function reset() { C.list = []; C.food = []; C.t = 0; C.births = 0; for (let i = 0; i < o.n; i++) { const c = born(founder(), o.place(rnd), 0, 14 + rnd() * 8); c.age = 8 + rnd() * 20; C.list.push(c); } for (let i = 0; i < o.food * 0.6; i++) addFood(o.place(rnd)); C.first = means(); }
  const addFood = (p, t = 0) => { if (C.food.length < o.food * 2.5) C.food.push({ p: [...p], t, y0: p[1], r: rnd() }); };
  function step(dt) {
    C.t += dt; C.spawn += dt * o.rate; while (C.spawn > 1) { C.spawn--; if (C.food.length < o.food) addFood(o.place(rnd)); }
    const live = C.list, kids = [];
    for (const f of C.food) { f.t += dt; if (o.sink) o.sink(f, dt); }
    for (const c of live) {
      if (c.dying) { c.dying += dt; continue; }
      const g = c.g, see = (o.sight || 1) * (g.sight || 1); let best = see * see, hit = null, want = null;
      if (c.hunter) { c.full = Math.max(0, (c.full || 0) - dt); if (!c.full) for (const q of live) { if (q.hunter || q.dying) continue; const k = dist2(c.p, q.p) * (q.g.shine ? 1.6 - q.g.shine : 1); if (k < best * 9) { if (!hit || k < hit.k) hit = { k, q }; } } if (hit) { want = dir(c.p, hit.q.p); if (dist2(c.p, hit.q.p) < o.bite * o.bite * 6) { hit.q.dying = 0.9; c.full = 5; c.eat = 1; } } }
      else {
        for (const f of C.food) { const k = dist2(c.p, f.p); if (k < best) { best = k; hit = f; } }
        if (hit) { want = dir(c.p, hit.p); const reach = o.bite * (0.7 + 0.5 * g.size); if (best < reach * reach) { hit.gone = true; c.e += o.meal || 9; c.eat = 1; } }
        if (o.flock && !hit) want = flock(c, live);
        for (const q of live) if (q.hunter) { const k = dist2(c.p, q.p); if (k < o.fear * o.fear) { want = dir(q.p, c.p); c.scare = 1; } }
      }
      c.scare = Math.max(0, (c.scare || 0) - dt); c.eat = Math.max(0, c.eat - dt * 1.5); c.love = Math.max(0, c.love - dt);
      const jit = o.jitter ?? 1.2, turn = (o.turn || 3) * dt; if (!want) want = c.d;
      c.d = norm(c.d.map((v, i) => v + (want[i] - v) * Math.min(1, turn) + gauss() * jit * dt * (i === 1 ? 0.35 : 1)));
      const sp = o.speed * (c.hunter ? 1.5 : g.speed) * (c.scare ? 1.8 : hit ? 1 : 0.55); c.v += (sp - c.v) * Math.min(1, dt * 3);
      for (let i = 0; i < 3; i++) c.p[i] += c.d[i] * c.v * dt;
      if (o.space) for (const q of live) if (q !== c && !q.dying) { const w = o.space * (g.size + q.g.size), k = dist2(c.p, q.p); if (k < w * w && k > 1e-9) { const l = Math.sqrt(k), m = (w - l) / l * Math.min(1, dt * 4); for (let i = 0; i < 3; i++) c.p[i] += (c.p[i] - q.p[i]) * m; } }
      o.fix(c, dt, norm); c.age += dt; c.ph += dt * (2 + 9 * c.v / o.speed);
      if (c.hunter) { if (c.age > 75) c.dying = 0.01; continue; }
      c.e -= dt * (o.burn || 0.5) * (0.35 + 0.3 * g.size * g.size + 0.3 * g.speed * g.speed + (o.cost ? o.cost(g) : 0));
      if (c.e > 15 + 9 * g.size && c.age > (o.adult || 5) && live.length + kids.length < o.max) {
        const mate = o.mate ? o.mate(c, live, rnd) : null; if (o.mate && !mate) continue;
        c.e *= 0.5; c.kids++; c.love = 1.5; C.births++; kids.push(born(mutate(g, mate && mate.g), c.p, c.gen + 1, c.e)); if (mate) mate.kids++;
      }
      if (c.e <= 0 || c.age > c.life) c.dying = 0.01;
    }
    C.food = C.food.filter(f => !f.gone && f.t < 60);
    C.list = live.filter(c => c.dying < 1).concat(kids);
    const n = C.list.filter(c => !c.hunter && !c.dying); if (n.length < 4) { const s = n[0]; for (let i = 0; i < 2; i++) C.list.push(born(s ? mutate(s.g) : founder(), o.place(rnd), s ? s.gen : 0, 16)); }
  }
  const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2, dir = (a, b) => norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  function flock(c, l) {
    let n = 0; const a = [0, 0, 0], m = [0, 0, 0], s = [0, 0, 0];
    for (const q of l) { if (q === c || q.dying || q.hunter) continue; const k = dist2(c.p, q.p); if (k > 2.2) continue; n++; for (let i = 0; i < 3; i++) { a[i] += q.d[i]; m[i] += q.p[i]; if (k < 0.12) s[i] += (c.p[i] - q.p[i]) / (k + 0.01) * 0.05; } }
    return n ? norm([0, 1, 2].map(i => c.d[i] * 1.2 + a[i] / n * 1.1 + (m[i] / n - c.p[i]) * 0.55 + s[i])) : null;
  }
  const gen = () => { const l = C.list.filter(c => !c.hunter); return l.length ? l.reduce((s, c) => s + c.gen, 0) / l.length : 0; };
  function hunter() { if (C.list.some(c => c.hunter && !c.dying)) return; const g = founder(); g.size = G.size[1]; const c = born(g, o.place(rnd), 0, 99); c.hunter = true; C.list.push(c); }
  function favour(c) { c.e += 14; c.love = 1.5; c.life += 15; }
  reset();
  return Object.assign(C, { step, reset, means, gen, addFood, hunter, favour });
}
if (typeof module !== 'undefined') module.exports = makeColony;
