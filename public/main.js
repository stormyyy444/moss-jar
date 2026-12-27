// Camera, controls, time and words.
{
  const T = THREE, $ = i => document.getElementById(i), stage = $('stage'), clamp = Kit.clamp;
  const build = { jar: buildJar, reef: window.buildReef, night: window.buildNight }, wait = { jar: 'Growing the moss', reef: 'Filling the tank', night: 'Waiting for dark' }, made = {};
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let pipe, cur, W = 1, H = 1, mp = 0.9, ready = false, running = false, wind = 0, paused = still, fast = false, followed = null, last = 0, clock = 0, tick = 0, lastCalm = true, slow = 0, good = 0, shadowT = 0, focus = 7, pad = 0; // pad: height of the words, kept clear of the jar on narrow screens
  const cam = new T.PerspectiveCamera(30, 1, 0.05, 60), look = new T.Vector3(), goal = new T.Vector3(), o = { az: 0, pol: 1.4, d: 7, taz: 0, tpol: 1.4, td: 7, drift: 0 };
  function begin() { if (pipe) return; try { pipe = makePipeline(stage); } catch (e) { $('say').textContent = 'This page needs WebGL 2, which this browser has turned off.'; throw e; } }

  function size() { const r = stage.getBoundingClientRect(); W = innerWidth; H = innerHeight; if (!W || !H) return; pipe.size(W, H, Math.min(devicePixelRatio || 1, 1.25, Math.sqrt(mp * 1e6 / (W * H)))); cam.aspect = W / H; pad = cur.view.clear && W <= 820 ? document.querySelector('footer').offsetHeight : 0; cam.setViewOffset(W, H, 0, pad * 0.45, W, H); }
  const wide = () => Math.max(1, 0.86 / cam.aspect * (cur.view.fit ?? 1), 1 / (1 - pad / H * 0.95)); // step back on narrow screens
  function home() { const v = cur.view; o.taz = o.az = v.az; o.tpol = o.pol = v.pol; o.td = o.d = v.dist * wide(); look.set(...v.target); followed = null; }
  function show(id) {
    if (!build[id]) id = 'jar'; ready = false; const go = async () => {
      begin(); const w = cur = made[id] ||= build[id](pipe.r); cam.fov = cur.view.fov; followed = null; tools(); words(); size(); home();
      if (!w.compiled) { await pipe.prepare(w, cam); w.compiled = true; if (cur !== w) return; }
      if (!running) { running = true; requestAnimationFrame(frame); }
      ready = true; shadowT = -1e9; $('wait').classList.add('off'); $('foot').inert = false;
    };
    document.querySelectorAll('nav a').forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    if (made[id]) go(); else { $('say').textContent = wait[id]; $('wait').classList.remove('off'); cur = null; setTimeout(go, 120); }
  }
  function camera(dt) {
    const v = cur.view, k = 1 - Math.exp(-dt * 5), f = followed && cur.colony.list.includes(followed) ? followed : null; if (followed && !f) { followed = null; tools(); }
    if (f) { goal.set(...f.p); goal.y += 0.01; } else goal.set(...v.target);
    look.lerp(goal, f ? 1 - Math.exp(-dt * 4) : k); if (!still && !paused && !f && !cur.calm) o.drift += dt * 0.12;
    const azT = clamp(o.taz, v.az - v.azR, v.az + v.azR), dT = f ? cur.macro * (0.8 + 0.4 * (f.g.size || 1)) * Math.max(1, 0.8 / cam.aspect) * (o.zoomF || 1) : o.td; o.taz = azT; o.az += (azT + (f ? 0 : Math.sin(o.drift) * 0.05) - o.az) * k; o.tpol = clamp(o.tpol, ...v.polR); o.pol += ((f ? Math.min(o.tpol, cur.macroPol || 1.12) : o.tpol) - o.pol) * k; o.d += (dT - o.d) * k;
    const s = Math.sin(o.pol); cam.position.set(look.x + Math.sin(o.az) * s * o.d, look.y + Math.cos(o.pol) * o.d, look.z + Math.cos(o.az) * s * o.d); if (cur.keepCam) cur.keepCam(cam.position, look); cam.lookAt(look);
    const want = f ? cam.position.distanceTo(look) : cam.position.distanceTo(look) - (cur.focusBias || 0); focus += (want - focus) * Math.min(1, k * 1.5);
  }
  function words() {
    const c = cur.colony, m = c.means(), G = Math.floor(c.gen()), n = c.list.filter(x => !x.dying && !x.hunter).length;
    if (followed) { const f = followed, a = Math.round(f.age); $('line').textContent = f.hunter ? 'The hunter' : cur.describe(f); $('sub').textContent = f.hunter ? 'It takes the slow and the easy to see.' : `Generation ${f.gen}, ${a} seconds old, ${f.kids} ${f.kids === 1 ? 'baby' : 'babies'}.`; return; }
    const ch = Object.keys(cur.traits).map(k => { const s = k === 'size' || k === 'speed' || k === 'sight' ? (m[k] / c.first[k] - 1) / 0.1 : (m[k] - c.first[k]) / 0.09; return [k, s]; }).filter(x => Math.abs(x[1]) > 1).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 2).map(([k, s]) => cur.traits[k][s > 0 ? 0 : 1]);
    $('line').textContent = ch.length ? `They’re getting ${ch.join(' and ')}.` : 'The first families are settling in.'; $('sub').textContent = `Generation ${G}, ${n} ${n === 1 || cur.name === 'fish' ? cur.name : cur.plural || cur.name + 's'}. ${cur.hint}`;
  }
  function tools() {
    $('tools').replaceChildren(...cur.buttons().map((b, i) => { const e = document.createElement('button'); e.id = 'tool' + i; e.textContent = b.label; if ('on' in b) e.setAttribute('aria-pressed', !!b.on); e.onclick = () => { b.act(); if (paused) pause(false); tools(); $('tool' + i).focus(); }; return e; }));
    $('follow').textContent = followed ? 'Step back' : 'Follow one';
  }
  const pause = v => { paused = v; $('pause').textContent = v ? 'Play' : 'Pause'; };
  function follow(c) { followed = c; o.zoomF = 1; if (!c) { o.tpol = cur.view.pol; } tools(); words(); }

  function frame(t) {
    requestAnimationFrame(frame); if (!ready || document.hidden) return;
    // 30 frames a second while something moves on screen, 10 when you are in another window, 5 when the jar just stands there
    const focused = document.hasFocus(), calm = cur.calm && cur.calm() && !followed && !ptr.size && Math.abs(o.taz - o.az) + Math.abs(o.tpol - o.pol) + Math.abs(o.td - o.d) * 0.2 + look.distanceTo(goal) < 0.004;
    if (t - last < (calm ? 195 : focused ? 28 : 95)) return;
    const el = Math.min(0.25, (t - last) / 1000 || 0); last = t;
    const dt = paused ? 0 : el; clock += dt; Kit.U.uT.value = clock; wind += ((still || (cur.calm && !followed) ? 0 : 1) - wind) * Math.min(1, el * 1.5); Kit.U.uWind.value = wind;
    if (!paused) { tick += el * (fast ? 10 : 1); let n = 0; while (tick > 1 / 30 && n++ < 80) { cur.colony.step(1 / 30); tick -= 1 / 30; } if (n > 79) tick = 0; cur.sync(clock); cur.tick(dt, clock); }
    camera(el); if (t - shadowT > (followed ? 300 : cur.shadowEvery || 240) && (!paused || shadowT < 0)) { shadowT = t; pipe.r.shadowMap.needsUpdate = true; }
    pipe.render(cur, cam, focus, clock);
    const wasCalm = lastCalm; lastCalm = calm;
    // keep it fluid: lower resolution, then thin the moss, only if this computer needs it
    if (el > 0.045 && !calm && !wasCalm) slow++; else slow = Math.max(0, slow - 0.5);
    if (!focused) slow = 0; if (slow > 12) { slow = 0; if (mp > 0.45) { mp *= 0.75; size(); } else if ((cur.thin || 1) > 0.5) { cur.thin = (cur.thin || 1) - 0.2; for (const m of cur.mosses) m.count = Math.floor(m.userData.full * cur.thin); } }
  }

  // ---------- pointer: drag to orbit, wheel or pinch to zoom, tap to feed or follow
  const ptr = new Map(), ray = new T.Raycaster(), ndc = new T.Vector2(); let moved = 0, pinch = 0;
  const zoom = k => { if (followed) o.zoomF = clamp((o.zoomF || 1) * k, 0.6, 2.6); else o.td = clamp(o.td * k, cur.view.near * wide(), cur.view.far * wide()); };
  stage.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); stage.setPointerCapture(e.pointerId); if (ptr.size === 1) moved = 0; });
  stage.addEventListener('pointermove', e => {
    const p = ptr.get(e.pointerId); if (!p || !cur) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; moved = 99; return; }
    moved += Math.abs(dx) + Math.abs(dy); if (moved > 6) { o.taz -= dx * 0.005; o.tpol -= dy * 0.004; }
  });
  const up = e => { const had = ptr.delete(e.pointerId); pinch = 0; if (had && e.type === 'pointerup' && moved <= 6 && cur) tap(e.clientX, e.clientY); };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', e => { e.preventDefault(); if (cur) zoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });
  function tap(x, y) {
    let best = null, bd = 26; const v = new T.Vector3(); for (const c of cur.colony.list) { if (c.dying) continue; v.set(...c.p).project(cam); const d = Math.hypot((v.x + 1) / 2 * W - x, (1 - v.y) / 2 * H - y); if (v.z < 1 && d < bd) { bd = d; best = c; } }
    if (best && best !== followed) return follow(best); ndc.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(ndc, cam); cur.drop(ray.ray ? ray : ray); if (paused) cur.sync(clock);
  }
  stage.addEventListener('keydown', e => { if (!cur) return; const k = { ArrowLeft: () => o.taz -= 0.12, ArrowRight: () => o.taz += 0.12, ArrowUp: () => o.tpol -= 0.08, ArrowDown: () => o.tpol += 0.08, '+': () => zoom(0.9), '=': () => zoom(0.9), '-': () => zoom(1.1), Enter: () => tap(W / 2, H * 0.62), Escape: () => follow(null) }[e.key]; if (k) { e.preventDefault(); k(); } });
  $('follow').onclick = () => { if (!cur) return; if (followed) return follow(null); const l = cur.colony.list.filter(c => !c.dying && !c.hunter && c.age > 8); l.sort((a, b) => new T.Vector3(...a.p).distanceTo(cam.position) - new T.Vector3(...b.p).distanceTo(cam.position)); follow(l[Math.floor(Math.random() * Math.min(5, l.length))] || cur.colony.list[0]); };
  $('fast').onclick = e => { fast = !fast; e.currentTarget.setAttribute('aria-pressed', fast); if (fast) pause(false); };
  $('pause').onclick = () => pause(!paused);
  addEventListener('resize', () => { if (cur) { size(); o.td = cur.view.dist * wide(); } }); addEventListener('hashchange', () => pipe && show(location.hash.slice(1)));
  setInterval(() => { if (cur && !document.hidden) words(); }, 600); pause(paused);
  const start = $('start'), first = () => show(location.hash.slice(1) || 'jar');
  if (start) start.onclick = () => { start.hidden = true; $('wait').classList.add('busy'); first(); }; else first();
}
