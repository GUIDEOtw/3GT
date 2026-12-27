// Point-cloud scenes: the home hero (an event ground) and one scene for each use case. Everything is drawn
// as points, no lines. People light up yellow when they check in or need attention, and a sweep passes over
// the ground. Each canvas runs only while it is on screen; under reduced motion it shows one still frame.
{
  const figs = [...document.querySelectorAll('[data-scan]')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(document.documentElement);
  const tone = (n) => css.getPropertyValue(n).trim();
  // Six tones from pale floor to deep slate, then three accent steps for check-ins, lights and the sweep.
  const TONES = ['--point-0', '--point-1', '--point-2', '--point-3', '--point-4', '--point-5'].map(tone);
  const HOT = ['--point-hot-0', '--point-hot-1', '--point-hot-2'].map(tone);
  const NT = TONES.length;

  // Bodies as stacks of points: [dx, y, dz, tone]. Tone -1 is always lit (the guide's flag).
  const STAND = [];
  for (const y of [0.1, 0.38, 0.66]) for (const x of [-0.09, 0.09]) STAND.push([x, y, 0, 3]);
  for (const y of [0.9, 1.1, 1.3]) for (const x of [-0.18, 0, 0.18]) STAND.push([x, y, x ? 0.04 : 0, 4]);
  for (const [a, b, c] of [[0, 1.56, 0], [0.07, 1.64, 0.04], [-0.07, 1.64, -0.04]]) STAND.push([a, b, c, 5]);
  const SIT = [];
  for (const x of [-0.09, 0.09]) { SIT.push([x, 0.12, 0.12, 3]); SIT.push([x, 0.42, 0.08, 3]); SIT.push([x, 0.45, -0.16, 3]); }
  for (const y of [0.64, 0.84, 1.02]) for (const x of [-0.18, 0, 0.18]) SIT.push([x, y, -0.24, 4]);
  for (const [a, b, c] of [[0, 1.26, -0.24], [0.07, 1.34, -0.2], [-0.07, 1.34, -0.28]]) SIT.push([a, b, c, 5]);
  const FLAG = [];
  for (let y = 1.7; y <= 3.25; y += 0.12) FLAG.push([0.28, y, 0, 4]);
  for (let x = 0.34; x <= 1.05; x += 0.1) for (let y = 2.78; y <= 3.22; y += 0.1) FLAG.push([x, y, 0, -1]);

  // Builders shared by every scene. Static points are [x, y, z, tone, lit]; lit 1 to 3 picks an accent step.
  const kit = (seed) => {
    let s = seed;
    const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    const jit = (a) => (rnd() - 0.5) * a;
    const S = [];
    const pt = (x, y, z, t, lit = 0) => S.push([x, y, z, t, lit]);
    const ground = (x0, x1, z0, z1, step, keep, t = 0) => { for (let x = x0; x <= x1; x += step) for (let z = z0; z <= z1; z += step) if (rnd() < keep) pt(x + jit(step * 0.55), 0, z + jit(step * 0.55), t); };
    const box = (x0, y0, z0, w, h, d, step, t, top = true) => {
      for (let x = 0; x <= w; x += step) for (let y = 0; y <= h; y += step) { pt(x0 + x, y0 + y, z0, t); pt(x0 + x, y0 + y, z0 + d, t); }
      for (let z = 0; z <= d; z += step) for (let y = 0; y <= h; y += step) { pt(x0, y0 + y, z0 + z, t); pt(x0 + w, y0 + y, z0 + z, t); }
      if (top) for (let x = 0; x <= w; x += step) for (let z = 0; z <= d; z += step) pt(x0 + x, y0 + h, z0 + z, t);
    };
    const post = (x, z, h, t, y0 = 0) => { for (let y = 0; y <= h; y += 0.3) for (const [a, b] of [[0, 0], [0.4, 0], [0, 0.4], [0.4, 0.4]]) pt(x + a, y0 + y, z + b, t); };
    const bar = (x0, y0, z0, x1, y1, z1, step, t, lit = 0) => {
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0, z1 - z0) / step));
      for (let i = 0; i <= n; i++) { const q = i / n; pt(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, z0 + (z1 - z0) * q, t, lit); }
    };
    const ring = (cx, y, cz, r, step, t, lit = 0) => { const n = Math.max(8, Math.round((r * Math.PI * 2) / step)); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pt(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r, t, lit); } };
    // A market tent: open box with a pitched, striped roof.
    const tent = (x0, z0, w, d) => {
      box(x0, 0, z0, w, 2.2, d, 0.5, 2, false);
      for (let x = 0; x <= w; x += 0.35) for (let z = 0; z <= d; z += 0.35) pt(x0 + x, 2.2 + 0.9 * (1 - Math.abs(z - d / 2) / (d / 2)), z0 + z, Math.floor(x / 0.7) % 2 ? 3 : 2);
    };
    const tree = (x, z, h = 1.4, r = 1.3) => {
      post(x, z, h, 4);
      for (let i = 0; i < 80; i++) {
        const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, rr = r * (0.75 + 0.25 * rnd()), c = Math.sqrt(1 - u * u);
        pt(x + 0.2 + c * Math.cos(a) * rr, h + r * 0.9 + u * rr * 0.85, z + 0.2 + c * Math.sin(a) * rr, u > 0.15 ? 2 : 3);
      }
    };
    // An entrance arch across the way in: posts either side and a header bar.
    const arch = (x, z, half, h, alongX = true) => {
      if (alongX) { post(x - half, z, h, 4); post(x + half - 0.4, z, h, 4); for (let a = -half; a <= half; a += 0.25) for (let y = h - 0.8; y <= h + 0.2; y += 0.3) pt(x + a, y, z + 0.2, 5); }
      else { post(x, z - half, h, 4); post(x, z + half - 0.4, h, 4); for (let a = -half; a <= half; a += 0.25) for (let y = h - 0.8; y <= h + 0.2; y += 0.3) pt(x + 0.2, y, z + a, 5); }
    };
    return { rnd, jit, S, pt, ground, box, post, bar, ring, tent, tree, arch };
  };

  // A closed path with lookup by distance along it: [x, z, dirX, dirZ].
  const loop = (pts) => {
    const n = pts.length, acc = [0];
    for (let i = 1; i <= n; i++) { const a = pts[i - 1], b = pts[i % n]; acc.push(acc[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const total = acc[n];
    const at = (s) => {
      s = ((s % total) + total) % total;
      let lo = 0, hi = n;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (acc[m] <= s) lo = m; else hi = m; }
      const a = pts[lo], b = pts[(lo + 1) % n], seg = acc[lo + 1] - acc[lo] || 1, q = (s - acc[lo]) / seg;
      return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, (b[0] - a[0]) / seg, (b[1] - a[1]) / seg];
    };
    return { total, at };
  };
  const person = (x, z, rnd, more) => ({ x, z, y: 0, ph: rnd() * 6.28, hot: 0, pose: 'stand', walking: false, ...more });
  const toward = (p, tx, tz, v, dt) => {
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d < 0.25) return true;
    const m = Math.min(d, v * dt);
    p.x += (dx / d) * m; p.z += (dz / d) * m;
    return false;
  };
  // Walk a route of [x, z, linger] points; true once it is done.
  const follow = (p, dt) => {
    if (p.wait > 0) { p.wait -= dt; p.walking = false; return false; }
    const w = p.route[p.i];
    if (!w) return true;
    p.walking = true;
    if (toward(p, w[0], w[1], p.v, dt)) { p.i += 1; if (w[2]) { p.wait = w[2]; p.walking = false; } }
    return p.i >= p.route.length && !(p.wait > 0);
  };
  const go = (p, route, v) => { p.route = route; p.i = 0; p.wait = 0; if (v) p.v = v; };

  const SCENES = {
    // Home: an event ground with a main stage, two rows of stalls and a check-in gate.
    event(k, bump) {
      const { rnd, jit, pt, box, post } = k;
      for (let x = -30; x <= 30; x += 0.9) for (let z = -20; z <= 22; z += 0.9) if (rnd() > 0.35) pt(x + jit(0.5), 0, z + jit(0.5), 0);
      for (let z = -2; z <= 22; z += 0.35) for (let i = 0; i < 3; i++) pt(jit(3.2), 0, z + jit(0.3), 1);
      for (let x = -22; x <= 22; x += 0.35) for (let i = 0; i < 2; i++) pt(x + jit(0.3), 0, 6 + jit(2.6), 1);
      box(-10, 0, -19, 20, 1.4, 6, 0.55, 3);
      for (let x = -7; x <= 7; x += 0.45) for (let y = 3; y <= 9; y += 0.45) pt(x, y, -18.6, 2);
      post(-10.6, -18.6, 11, 4); post(10.2, -18.6, 11, 4); post(-10.6, -13.4, 11, 4); post(10.2, -13.4, 11, 4);
      for (let x = -10.6; x <= 10.6; x += 0.3) for (const z of [-18.6, -13.4]) { pt(x, 11, z, 4); pt(x, 11.4, z, 4); }
      box(-13.5, 0, -15, 1.8, 4, 1.8, 0.4, 4); box(11.7, 0, -15, 1.8, 4, 1.8, 0.4, 4);
      const STALLS = [];
      for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
        const x0 = side * (11 + i * 4.6) - (side < 0 ? 3.4 : 0), z0 = 6 + side * 3.2 - (side < 0 ? 3.2 : 0);
        box(x0, 0, z0, 3.4, 2.2, 3.2, 0.5, 2);
        for (let x = 0; x <= 3.4; x += 0.35) for (let z = 0; z <= 3.2; z += 0.35) pt(x0 + x, 2.2 + 0.9 * (1 - Math.abs(z - 1.6) / 1.6), z0 + z, 3);
        STALLS.push([x0 + 1.7, z0 + (side < 0 ? 4.4 : -1.2)]);
      }
      const GATE = 17;
      post(-3.6, GATE, 4.2, 4); post(3.2, GATE, 4.2, 4);
      for (let x = -3.6; x <= 3.6; x += 0.25) for (let y = 3.6; y <= 4.6; y += 0.3) pt(x, y, GATE + 0.2, 5);
      const people = [];
      for (let i = 0; i < 270; i++) { const r = Math.sqrt(rnd()), a = rnd() * Math.PI; people.push(person(Math.cos(a) * r * 11, -12 + Math.sin(a) * r * 10 + jit(0.6), rnd)); }
      for (const [sx, sz] of STALLS) for (let i = 0; i < 7; i++) people.push(person(sx + jit(4), sz + jit(1.8), rnd));
      const W = [];
      const spawn = (w, first) => {
        w.x = jit(5); w.z = 26 + rnd() * (first ? 14 : 4);
        const toStall = rnd() < 0.35, s = STALLS[Math.floor(rnd() * STALLS.length)];
        w.tx = toStall ? s[0] + jit(3) : jit(14); w.tz = toStall ? s[1] + jit(1.5) : -3 + rnd() * 2;
        w.v = 1.1 + rnd() * 0.5; w.hot = 0; w.in = false;
      };
      for (let i = 0; i < 46; i++) { const w = person(0, 0, rnd, { walking: true }); spawn(w, true); if (i < 30) { w.z = GATE - rnd() * 18; w.x = w.tx * (1 - (GATE - w.z) / 20) + jit(2); w.in = true; } W.push(w); people.push(w); }
      return {
        people,
        anchors: { gate: [0, 4.6, GATE], stage: [0, 1.6, -9] },
        update(dt) {
          for (const w of W) {
            const dx = w.tx - w.x, dz = w.tz - w.z, d = Math.hypot(dx, dz);
            if (d < 0.4) { spawn(w, false); continue; }
            const lane = w.z > GATE - 1 ? (0 - w.x) * 0.6 : dx, len = Math.hypot(lane, dz) || 1;
            w.x += (lane / len) * w.v * dt; w.z += (dz / len) * w.v * dt;
            if (!w.in && w.z < GATE) { w.in = true; w.hot = 1; bump(); }
            w.hot = Math.max(0, w.hot - dt / 2.6);
          }
        },
      };
    },

    // Group tour: a guide with a flag leads the group round a park trail past a tiered pavilion; the coach waits.
    tour(k) {
      const { rnd, jit, pt, ground, box, ring, tree } = k;
      ground(-30, 30, -20, 22, 0.95, 0.6);
      const way = [];
      for (let i = 0; i < 240; i++) { const a = (i / 240) * Math.PI * 2; way.push([19 * Math.cos(a) + 2.5 * Math.sin(3 * a), 2 + 12 * Math.sin(a) + 1.5 * Math.cos(2 * a)]); }
      const trail = loop(way);
      for (let s = 0; s < trail.total; s += 0.28) { const [x, z, dx, dz] = trail.at(s); for (let i = 0; i < 3; i++) { const o = jit(2.8); pt(x - dz * o, 0, z + dx * o, 1); } }
      // The pavilion in the middle: three round tiers under conical roofs.
      const cone = (r0, r1, y0, y1) => { for (let y = y0; y <= y1 + 0.01; y += 0.28) ring(0, y, 1, r0 + ((r1 - r0) * (y - y0)) / (y1 - y0), 0.36, 4); };
      for (const r of [5.2, 4.6]) ring(0, r === 5.2 ? 0.3 : 0.6, 1, r, 0.34, 2);
      for (let y = 0.6; y <= 2.6; y += 0.4) ring(0, y, 1, 3, 0.4, 3);
      cone(3.9, 2.3, 2.8, 3.7);
      for (let y = 3.7; y <= 4.6; y += 0.3) ring(0, y, 1, 2.2, 0.4, 3);
      cone(3.0, 1.4, 4.8, 5.6);
      for (let y = 5.6; y <= 6.3; y += 0.3) ring(0, y, 1, 1.4, 0.4, 3);
      cone(2.1, 0.2, 6.4, 7.8);
      for (let y = 7.8; y <= 8.6; y += 0.15) pt(0, y, 1, 5);
      // Trees, kept off the trail, the pavilion and the coach bay.
      const near = (x, z) => way.some(([a, b]) => Math.hypot(a - x, b - z) < 3.4);
      let planted = 0, tries = 0;
      while (planted < 30 && tries < 600) {
        tries += 1;
        const x = jit(58), z = -18 + rnd() * 38;
        if (near(x, z) || Math.hypot(x, z - 1) < 7 || (x > 11 && z > 13)) continue;
        tree(x, z, 1.2 + rnd() * 0.6, 1.1 + rnd() * 0.5); planted += 1;
      }
      // The coach, parked at the meeting point, with a window band and wheels.
      box(13, 0.5, 16, 9, 2.6, 2.6, 0.4, 3);
      for (let x = 13.4; x <= 21.6; x += 0.3) for (let y = 1.9; y <= 2.6; y += 0.25) { pt(x, y, 15.9, 5); pt(x, y, 18.7, 5); }
      for (const wx of [14.8, 20.2]) for (const wz of [15.9, 18.7]) for (let a = 0; a < 6.28; a += 0.5) pt(wx + Math.cos(a) * 0.45, 0.5 + Math.sin(a) * 0.45, wz, 5);
      for (let s = 0; s <= 1; s += 0.04) for (let i = 0; i < 2; i++) pt(13 - s * 5 + jit(0.8), 0, 15.6 - s * 3.6 + jit(0.8), 1);

      const people = [];
      for (let i = 0; i < 14; i++) { const a = rnd() * Math.PI * 2, r = 5.6 + rnd() * 1.4; people.push(person(Math.cos(a) * r, 1 + Math.sin(a) * r, rnd)); }
      for (let i = 0; i < 4; i++) people.push(person(12 + jit(2), 14.6 + jit(1.2), rnd));
      const guide = person(0, 0, rnd, { walking: true, flag: true, v: 1.25 });
      people.push(guide);
      const group = [];
      for (let i = 0; i < 31; i++) { const g = person(0, 0, rnd, { walking: true, lag: 1.6 + i * 0.42 + jit(0.3), side: jit(2.2) }); group.push(g); people.push(g); }
      let sG = 0;
      return {
        people,
        cam: { yaw: 0.2, swing: 0.14 },
        anchors: { a: () => [guide.x, 3.4, guide.z], b: [17.5, 3.3, 17.3] },
        update(dt, time) {
          sG += 1.25 * dt;
          const [gx, gz] = trail.at(sG);
          guide.x = gx; guide.z = gz;
          group.forEach((g, i) => {
            const stray = i === group.length - 1 ? Math.max(0, Math.sin(time / 5)) * 6 : 0;
            const [x, z, dx, dz] = trail.at(sG - g.lag - stray);
            const o = g.side + Math.sin(time * 1.3 + g.ph) * 0.18;
            g.x = x - dz * o; g.z = z + dx * o;
            g.hot = stray > 3 ? Math.min(1, (stray - 3) / 2) : 0;
          });
        },
      };
    },

    // Exhibition: a hall under arched ribs, a grid of booths, a forum stage, visitors checking in at the door.
    expo(k, bump) {
      const { rnd, jit, pt, ground, box, bar, arch } = k;
      ground(-28, 28, -18, 18, 0.85, 0.7);
      for (const x of [-28, -14, 0, 14, 28]) for (let a = 0; a <= Math.PI; a += 0.03) pt(x, 1.2 + Math.sin(a) * 9, -18 + (1 - Math.cos(a)) * 18, 1);
      for (const a of [Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) bar(-28, 1.2 + Math.sin(a) * 9, -18 + (1 - Math.cos(a)) * 18, 28, 1.2 + Math.sin(a) * 9, -18 + (1 - Math.cos(a)) * 18, 0.6, 1);
      const FRONTS = [];
      for (const z0 of [-13, -4.5, 4]) for (const x0 of [-12, -3, 6, 15]) {
        for (let x = 0; x <= 7; x += 0.4) for (let y = 0; y <= 2.4; y += 0.4) pt(x0 + x, y, z0, 2);
        for (const sx of [x0, x0 + 7]) for (let z = 0; z <= 2.8; z += 0.4) for (let y = 0; y <= 2.4; y += 0.4) pt(sx, y, z0 + z, 2);
        for (let x = 0; x <= 7; x += 0.25) for (let y = 2.6; y <= 3.0; y += 0.2) pt(x0 + x, y, z0 + 0.1, 4);
        box(x0 + 2.4, 0, z0 + 2.6, 2.2, 1, 0.8, 0.4, 3);
        FRONTS.push([x0 + 3.5, z0 + 5.4]);
      }
      box(-27, 0, -17, 13, 0.9, 5, 0.5, 3);
      for (let x = -25.5; x <= -15.5; x += 0.4) for (let y = 2; y <= 6.5; y += 0.4) pt(x, y, -16.8, 2);
      arch(0, 17, 3.6, 4.4);
      const people = [], SEATS = [];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { const p = person(-25.6 + c * 1.3, -8 + r * 1.6, rnd, { pose: 'sit' }); people.push(p); SEATS.push(p); }
      for (const [fx, fz] of FRONTS) for (let i = 0; i < 3; i++) people.push(person(fx + jit(5), fz - 1.4 + jit(1.4), rnd));
      const GATE = 17, W = [];
      const plan = (w) => {
        const gx = jit(3);
        const route = [[gx, GATE + 0.5], [gx, 13.5]];
        const stops = 2 + Math.floor(rnd() * 2);
        for (let i = 0; i < stops; i++) { const f = FRONTS[Math.floor(rnd() * FRONTS.length)]; route.push([f[0] + jit(4), f[1] + jit(0.8), 2 + rnd() * 4]); }
        route.push(rnd() < 0.5 ? [-20.5 + jit(8), -1.5 + jit(1.5), 3] : [30, 0.5 + jit(1)]);
        go(w, route, 1.1 + rnd() * 0.5);
        w.x = jit(5); w.z = 24 + rnd() * 6; w.in = false; w.hot = 0;
      };
      for (let i = 0; i < 46; i++) { const w = person(0, 0, rnd, { walking: true }); plan(w); w.z += rnd() * 10; W.push(w); people.push(w); }
      return {
        people,
        anchors: { a: [0, 4.8, GATE], b: [-20.5, 6.8, -16.8] },
        update(dt) {
          for (const w of W) {
            if (follow(w, dt)) plan(w);
            if (!w.in && w.z < GATE) { w.in = true; w.hot = 1; bump(); }
            w.hot = Math.max(0, w.hot - dt / 2.6);
          }
        },
      };
    },

    // Outdoor market: two rows of striped tents along an avenue, string lights, a rain cloud rolling in.
    market(k, bump) {
      const { rnd, jit, pt, ground, tent, arch } = k;
      ground(-30, 30, -20, 22, 0.95, 0.6);
      for (let x = -30; x <= 30; x += 0.33) for (let i = 0; i < 2; i++) pt(x + jit(0.3), 0, 3 + jit(4.6), 1);
      const FRONTS = [];
      for (let i = 0; i < 7; i++) {
        const x0 = -26 + i * 7.6;
        tent(x0, -4.4, 4.6, 3.6); FRONTS.push([x0 + 2.3, 0.4]);
        tent(x0 + 2.4, 6.8, 4.6, 3.6); FRONTS.push([x0 + 4.7, 5.6]);
      }
      for (let i = 0; i < 7; i++) {
        const xa = -23.7 + i * 7.6;
        for (let s = 0; s <= 1; s += 1 / 26) pt(xa + 7.6 * s, 4.3 - Math.sin(s * Math.PI) * 0.8, 3, 2, Math.round(s * 26) % 3 === 0 ? 1 : 0);
      }
      arch(-25, 3, 3, 4.4, false);
      const puffs = [[8, 9, -13, 2], [10.6, 9.5, -12.4, 1.7], [5.8, 8.8, -12, 1.6], [9.4, 10.2, -13.6, 1.5]];
      for (const [cx, cy, cz, r] of puffs) for (let i = 0; i < 120; i++) { const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, c = Math.sqrt(1 - u * u); pt(cx + c * Math.cos(a) * r, cy + u * r * 0.6, cz + c * Math.sin(a) * r, u > 0 ? 1 : 2); }
      const drops = Array.from({ length: 70 }, () => [4.5 + rnd() * 8, rnd() * 7.5, -15 + rnd() * 5]);
      const people = [];
      for (const [fx, fz] of FRONTS) { people.push(person(fx + jit(2), fz + (fz < 3 ? -2.2 : 2.2), rnd)); for (let i = 0; i < 2; i++) people.push(person(fx + jit(3.5), fz + jit(1), rnd)); }
      const W = [];
      const plan = (w) => {
        const stops = [];
        for (let i = 2 + Math.floor(rnd() * 3); i > 0; i--) { const f = FRONTS[Math.floor(rnd() * FRONTS.length)]; stops.push([f[0] + jit(2.5), f[1] + jit(0.8), 1.5 + rnd() * 3.5]); }
        stops.sort((a, b) => a[0] - b[0]);
        const route = [[-25.5, 3 + jit(3)], [-22, 3 + jit(3)], ...stops, [33, 3 + jit(3)]];
        go(w, route, 1.0 + rnd() * 0.5);
        w.x = -33 + rnd() * 4; w.z = 3 + jit(3); w.in = false; w.hot = 0;
      };
      for (let i = 0; i < 44; i++) { const w = person(0, 0, rnd, { walking: true }); plan(w); w.x -= rnd() * 12; W.push(w); people.push(w); }
      return {
        people,
        cam: { yaw: 0.28 },
        anchors: { a: [-25, 4.6, 3], b: [8.5, 10.8, -13] },
        update(dt) {
          for (const w of W) {
            if (follow(w, dt)) plan(w);
            if (!w.in && w.x > -25) { w.in = true; w.hot = 1; bump(); }
            w.hot = Math.max(0, w.hot - dt / 2.6);
          }
          for (const d of drops) { d[1] -= 9 * dt; if (d[1] < 0) { d[1] = 7.6; d[0] = 4.5 + rnd() * 8; d[2] = -15 + rnd() * 5; } }
        },
        draw(put) { for (const [x, y, z] of drops) { put(x, y, z, 3, 0, false, 0); put(x, y + 0.25, z, 3, 0, false, 0); } },
      };
    },

    // Wedding: round tables either side of the aisle, a floral arch on the stage, a photo wall; guests arrive and sit.
    wedding(k, bump) {
      const { rnd, jit, pt, ground, box, ring, arch } = k;
      ground(-28, 28, -19, 19, 0.85, 0.7);
      for (let z = -13; z <= 17; z += 0.3) for (let i = 0; i < 3; i++) pt(jit(3.2), 0, z + jit(0.3), 1);
      box(-9, 0, -18.5, 18, 1, 4.5, 0.5, 3);
      for (let a = 0; a <= Math.PI; a += 0.06) for (const dz of [0, 0.4]) pt(Math.cos(a) * 3.6, 1 + Math.sin(a) * 3.8, -15.2 + dz, 3, Math.round(a / 0.06) % 3 === 0 ? 2 : 0);
      const SEATS = [], ROWS = [-9, -3, 3, 9];
      for (const tz of ROWS) for (const tx of [-16, -10.5, -5, 5, 10.5, 16]) {
        ring(tx, 0.75, tz, 1.3, 0.24, 2); ring(tx, 0.45, tz, 1.32, 0.3, 2); ring(tx, 0.15, tz, 1.34, 0.36, 2);
        for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 1.15; pt(tx + Math.cos(a) * r, 0.75, tz + Math.sin(a) * r, 1); }
        for (let y = 0.8; y <= 1.25; y += 0.15) pt(tx, y, tz, 3, y > 1.1 ? 1 : 0);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.2, sx = tx + Math.cos(a) * 2.05, sz = tz + Math.sin(a) * 2.05;
          for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18], [0, 0]]) pt(sx + dx, 0.45, sz + dz, 3);
          SEATS.push({ x: sx, z: sz, lane: tz + (tz < 0 ? -3 : 3), taken: false });
        }
      }
      for (let z = 7; z <= 13; z += 0.3) for (let y = 0; y <= 3; y += 0.3) pt(26, y, z, 2, (Math.abs(z - 10) > 2.8 || y > 2.8) ? 1 : 0);
      arch(0, 17, 3.4, 4.4);
      const people = [], movers = [], GATE = 17;
      SEATS.forEach((s) => { if (rnd() < 0.56) { s.taken = true; const p = person(s.x, s.z, rnd, { pose: 'sit', seat: s, state: 'seated' }); people.push(p); movers.push(p); } });
      const free = () => SEATS.filter((s) => !s.taken);
      const arrive = (p, s) => {
        s.taken = true; p.seat = s; p.state = 'arrive'; p.pose = 'stand'; p.in = false; p.hot = 0;
        const gx = jit(2);
        p.x = gx + jit(2); p.z = 23 + rnd() * 5;
        go(p, [[gx, GATE + 0.5], [gx, 13.5], [jit(1.5), s.lane], [s.x, s.lane], [s.x, s.z]], 1.1 + rnd() * 0.4);
      };
      const walkers = [];
      for (let i = 0; i < 10; i++) { const f = free(); if (!f.length) break; const p = person(0, 0, rnd); arrive(p, f[Math.floor(rnd() * f.length)]); p.z -= rnd() * 18; people.push(p); movers.push(p); walkers.push(p); }
      let trips = 0, gap = 0;
      return {
        people,
        anchors: { a: [0, 4.6, GATE], b: [0, 5.2, -15.2] },
        update(dt) {
          gap -= dt;
          for (const p of movers) {
            if (p.state === 'seated') {
              p.walking = false;
              if (trips < 4 && rnd() < dt * 0.012) { trips += 1; p.state = 'photo'; p.pose = 'stand'; const s = p.seat; go(p, [[s.x, s.lane], [22, s.lane], [24.6, 10 + jit(4), 3 + rnd() * 3], [22, s.lane], [s.x, s.lane], [s.x, s.z]], 1.1); p.hot = 0.5; }
              continue;
            }
            if (follow(p, dt)) {
              if (p.state === 'photo') trips -= 1;
              if (p.state === 'idle') { const f = free(); if (f.length && gap <= 0) { gap = 1.2; arrive(p, f[Math.floor(rnd() * f.length)]); } continue; }
              p.state = 'seated'; p.pose = 'sit'; p.x = p.seat.x; p.z = p.seat.z;
              if (walkers.includes(p)) { const q = person(0, 0, rnd, { state: 'idle', route: [], i: 0 }); people.push(q); movers.push(q); walkers.splice(walkers.indexOf(p), 1, q); q.x = 999; }
            }
            if (p.state === 'arrive' && !p.in && p.z < GATE) { p.in = true; p.hot = 1; bump(); }
            p.hot = Math.max(0, p.hot - dt / 2.6);
          }
        },
      };
    },

    // Sports: runners circle an oval course and are counted at the finish arch; stands behind, an aid tent aside.
    sports(k, bump) {
      const { rnd, jit, pt, ground, tent, box, arch } = k;
      ground(-30, 30, -20, 22, 0.95, 0.55);
      const way = [];
      for (let x = -14; x < 14; x += 0.5) way.push([x, 10]);
      for (let a = Math.PI / 2; a > -Math.PI / 2; a -= 0.06) way.push([14 + Math.cos(a) * 9, 1 + Math.sin(a) * 9]);
      for (let x = 14; x > -14; x -= 0.5) way.push([x, -8]);
      for (let a = -Math.PI / 2; a > -1.5 * Math.PI; a -= 0.06) way.push([-14 + Math.cos(a) * 9, 1 + Math.sin(a) * 9]);
      const track = loop(way);
      for (let s = 0; s < track.total; s += 0.22) {
        const [x, z, dx, dz] = track.at(s);
        for (let i = 0; i < 3; i++) { const o = jit(3.6); pt(x - dz * o, 0, z + dx * o, 1); }
        for (const o of [-1.9, 1.9]) if (Math.round(s / 0.22) % 2) pt(x - dz * o, 0, z + dx * o, 2);
      }
      for (let tier = 0; tier < 5; tier++) for (let x = -16; x <= 16; x += 0.45) { pt(x, 0.5 + tier * 0.55, -12.5 - tier * 0.9, 3); pt(x, tier * 0.55, -12.5 - tier * 0.9, 2); }
      arch(0, 10, 3.2, 4.4, false);
      tent(7, -5.4, 3.4, 3.2);
      box(7.4, 0, -1.6, 2.6, 0.8, 0.7, 0.35, 3);
      const people = [];
      for (let tier = 0; tier < 5; tier++) for (let x = -15.5; x <= 15.5; x += 0.95) if (rnd() < 0.72) people.push(person(x + jit(0.3), -12.6 - tier * 0.9, rnd, { pose: 'sit', y: 0.55 * tier + 0.05 }));
      for (let i = 0; i < 3; i++) people.push(person(7.8 + i * 0.9, -0.4, rnd));
      for (let i = 0; i < 28; i++) people.push(person(-11 + rnd() * 22, 13.6 + rnd() * 1.6, rnd));
      const FINISH = 14, R = [];
      for (let i = 0; i < 64; i++) { const r = person(0, 0, rnd, { walking: true, run: true, s: rnd() * track.total, v: 2.2 + rnd() * 1.2, side: jit(3) }); R.push(r); people.push(r); }
      const place = (r) => { const [x, z, dx, dz] = track.at(r.s); r.x = x - dz * r.side; r.z = z + dx * r.side; };
      R.forEach(place);
      return {
        people,
        anchors: { a: [0, 4.6, 10], b: [8.7, 3.4, -3.8] },
        update(dt) {
          for (const r of R) {
            const before = ((r.s % track.total) + track.total) % track.total;
            r.s += r.v * dt;
            const after = ((r.s % track.total) + track.total) % track.total;
            if (before < FINISH && after >= FINISH) { r.hot = 1; bump(); }
            r.hot = Math.max(0, r.hot - dt / 2.2);
            place(r);
          }
        },
      };
    },

    // Concert: a big stage with screens and a lighting truss, a dense jumping crowd, beams sweeping, buses for later.
    concert(k, bump) {
      const { rnd, jit, pt, ground, box, post, bar, arch } = k;
      ground(-30, 30, -20, 22, 0.95, 0.6);
      box(-15, 0, -19.5, 30, 1.8, 7, 0.6, 3);
      for (let x = -10; x <= 10; x += 0.42) for (let y = 3.5; y <= 10; y += 0.42) pt(x, y, -19, 2);
      for (const sx of [-17.5, 12.5]) for (let x = 0; x <= 5; x += 0.42) for (let y = 4; y <= 8.4; y += 0.42) pt(sx + x, y, -14, 2);
      for (const x of [-15.6, 15.2]) for (const z of [-19, -12.6]) post(x, z, 13, 4);
      for (let x = -15.6; x <= 15.6; x += 0.3) for (const z of [-19, -12.6]) { pt(x, 13, z, 4); pt(x, 13.4, z, 4); }
      for (const x of [-13, 12.6]) for (let y = 6; y <= 10.5; y += 0.3) for (const dx of [0, 0.4]) pt(x + dx, y, -12.4, 5);
      bar(-15, 0.5, -10.4, 15, 0.5, -10.4, 0.3, 4); bar(-15, 1.1, -10.4, 15, 1.1, -10.4, 0.3, 4);
      box(-3, 0, 3, 6, 2.4, 2.6, 0.45, 3);
      for (const gx of [-6, 0, 6]) arch(gx, 17, 1.6, 4);
      for (const bz of [-18.6, -15]) { box(-28, 0.5, bz, 8.5, 2.5, 2.4, 0.45, 3); for (let x = -27.6; x <= -20; x += 0.3) for (let y = 1.8; y <= 2.5; y += 0.25) pt(x, y, bz + 2.5, 5); }
      const people = [];
      for (let i = 0; i < 560; i++) {
        const z = -9.6 + rnd() ** 1.5 * 17.6, x = jit(31 - (z + 9.6) * 0.15);
        if (x > -3.6 && x < 3.6 && z > 2.4 && z < 6.2) continue;
        people.push(person(x, z, rnd, { jump: rnd() < 0.7 }));
      }
      const W = [], GATE = 17;
      const plan = (w) => {
        const lx = [-6, 0, 6][Math.floor(rnd() * 3)] + jit(1.4);
        go(w, [[lx, GATE + 0.5], [lx, 14], [jit(26), 7.6 + rnd() * 2.4]], 1.15 + rnd() * 0.5);
        w.x = lx + jit(3); w.z = 23 + rnd() * 8; w.in = false; w.hot = 0;
      };
      for (let i = 0; i < 52; i++) { const w = person(0, 0, rnd, { walking: true }); plan(w); w.z -= rnd() * 14; W.push(w); people.push(w); }
      const BEAMS = [-12, -7, -2.5, 2.5, 7, 12];
      return {
        people,
        cam: { yaw: 0.22 },
        anchors: { a: [0, 4.4, GATE], b: [-23.7, 3.4, -15.6] },
        update(dt) {
          for (const w of W) {
            if (follow(w, dt)) plan(w);
            if (!w.in && w.z < GATE) { w.in = true; w.hot = 1; bump(); }
            w.hot = Math.max(0, w.hot - dt / 2.6);
          }
        },
        draw(put, time) {
          BEAMS.forEach((bx, i) => {
            const tx = bx + Math.sin(time * 0.6 + i) * 7, tz = -2 + Math.cos(time * 0.45 + i * 1.7) * 6;
            for (let q = 0.04; q <= 1; q += 0.04) put(bx + (tx - bx) * q, 12.6 * (1 - q), -15 + (tz + 15) * q, 0, 0, false, 1);
            for (let a = 0; a < 6.28; a += 0.45) put(tx + Math.cos(a) * 1.3, 0.05, tz + Math.sin(a) * 1.3, 0, 0, false, 2);
          });
        },
      };
    },

    // Product launch: curved tiered seating facing a stage and an LED wall with the product; guests arrive and sit.
    launch(k, bump) {
      const { rnd, jit, pt, ground, box, post } = k;
      ground(-28, 28, -19, 19, 0.85, 0.7);
      box(-11, 0, -18.5, 22, 1.2, 5, 0.5, 3);
      for (let x = -9; x <= 9; x += 0.4) for (let y = 2.2; y <= 8.2; y += 0.4) pt(x, y, -17.8, 2);
      for (let t = 0; t < 6.28; t += 0.05) { const c = Math.cos(t), s = Math.sin(t); pt(Math.sign(c) * Math.min(1.6, Math.abs(c) * 2.4), 5.2 + Math.sign(s) * Math.min(2.2, Math.abs(s) * 3), -17.6, 0, 2); }
      box(6, 1.2, -15, 1, 1.3, 0.8, 0.3, 4);
      const CX = 0, CZ = -15, ROWS = 8, AISLE = 0.4;
      const tierY = (r) => Math.max(0, Math.min(ROWS - 1, (r - 9) / 1.9)) * 0.35;
      const SEATS = [];
      for (let i = 0; i < ROWS; i++) {
        const r = 9 + i * 1.9, y = i * 0.35, stepA = 1.05 / r;
        for (let a = -1.08; a <= 1.08; a += 0.4 / r) pt(CX + Math.sin(a) * (r + 0.9), y, CZ + Math.cos(a) * (r + 0.9), 1);
        for (let a = -1.06; a <= 1.06; a += stepA) {
          if (Math.abs(Math.abs(a) - AISLE) < stepA * 0.9) continue;
          const sx = CX + Math.sin(a) * r, sz = CZ + Math.cos(a) * r;
          for (const [dx, dz] of [[-0.2, 0], [0.2, 0], [0, -0.2], [0, 0.2]]) pt(sx + dx, y + 0.45, sz + dz, 3);
          SEATS.push({ x: sx, z: sz, y, a, r, taken: false });
        }
      }
      box(-5, 0, 9.6, 10, 1.4, 2.4, 0.45, 3);
      for (const cx of [-3.4, 0, 3.4]) { post(cx, 10.4, 1, 4, 1.4); box(cx - 0.2, 2.5, 10.2, 0.8, 0.6, 0.8, 0.25, 5); }
      const people = [], movers = [], GATE = 17;
      SEATS.forEach((s) => { if (rnd() < 0.5) { s.taken = true; people.push(person(s.x, s.z, rnd, { pose: 'sit', y: s.y })); } });
      const free = () => SEATS.filter((s) => !s.taken);
      const arrive = (p, s) => {
        s.taken = true; p.seat = s; p.in = false; p.hot = 0; p.pose = 'stand'; p.y = 0;
        const side = Math.sign(s.a) || 1, gx = jit(2), aisleA = side * AISLE;
        const top = [CX + Math.sin(aisleA) * 24.5, CZ + Math.cos(aisleA) * 24.5];
        const row = [CX + Math.sin(aisleA) * s.r, CZ + Math.cos(aisleA) * s.r];
        p.x = gx + jit(3); p.z = 23 + rnd() * 5;
        go(p, [[gx, GATE + 0.5], [gx, 14], [top[0], 13], top, row, [s.x, s.z]], 1.1 + rnd() * 0.4);
      };
      for (let i = 0; i < 14; i++) { const f = free(); if (!f.length) break; const p = person(0, 0, rnd, { walking: true }); arrive(p, f[Math.floor(rnd() * f.length)]); p.z -= rnd() * 20; people.push(p); movers.push(p); }
      let gap = 0;
      return {
        people,
        anchors: { a: [0, 4.6, GATE], b: [0, 8.8, -17.8] },
        update(dt) {
          gap -= dt;
          for (const p of movers) {
            if (p.pose === 'sit') {
              const f = free();
              if (f.length && gap <= 0 && rnd() < dt * 0.6) { gap = 1.4; arrive(p, f[Math.floor(rnd() * f.length)]); }
              continue;
            }
            if (follow(p, dt)) {
              const s = p.seat; p.pose = 'sit'; p.walking = false; p.x = s.x; p.z = s.z; p.y = s.y;
              people.push(person(s.x, s.z, rnd, { pose: 'sit', y: s.y }));
              p.x = 999; p.seat = null;
              continue;
            }
            const r = Math.hypot(p.x - CX, p.z - CZ);
            p.y = p.z < 8 ? tierY(r) : 0;
            if (!p.in && p.z < GATE) { p.in = true; p.hot = 1; bump(); }
            p.hot = Math.max(0, p.hot - dt / 2.6);
          }
        },
      };
    },
  };

  for (const fig of figs) {
    const cv = fig.querySelector('canvas');
    const build = SCENES[fig.dataset.scan] || SCENES.event;
    if (!cv || !cv.getContext) continue;
    const ctx = cv.getContext('2d');
    const count = fig.querySelector('[data-count]');
    let total = count ? Number(count.dataset.start) || 0 : 0, live = false;
    const fmt = new Intl.NumberFormat(document.documentElement.lang || 'en');
    const bump = () => { if (!live) return; total += 1; if (count) count.textContent = fmt.format(total); };
    const k = kit(7);
    const sc = build(k, bump);
    const cam = { yaw: 0.24, swing: 0.12, pitch: 0.6, zoom: 1, cx: 0.48, cy: 0.5, ...sc.cam };
    // Run the scene for twenty seconds before showing it, so it opens mid-event.
    for (let i = 0; i < 400; i++) sc.update(0.05, i * 0.05);
    live = true;
    const S = k.S, people = sc.people, calls = [...fig.querySelectorAll('[data-anchor]')];

    let Wd = 0, Hd = 0, dpr = 1, f = 1, cx = 0, cy = 0;
    const size = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(2, devicePixelRatio || 1); Wd = r.width; Hd = r.height;
      cv.width = Math.round(Wd * dpr); cv.height = Math.round(Hd * dpr);
      f = Math.min(Wd / 58, Hd / 40) * 80 * cam.zoom; cx = Wd * cam.cx; cy = Hd * cam.cy;
    };
    const ro = new ResizeObserver(size); ro.observe(cv); size();

    let tiltX = 0, tiltY = 0;
    fig.addEventListener('pointermove', (e) => { const r = fig.getBoundingClientRect(); tiltX = ((e.clientX - r.left) / r.width - 0.5) * 0.08; tiltY = ((e.clientY - r.top) / r.height - 0.5) * 0.05; });
    fig.addEventListener('pointerleave', () => { tiltX = 0; tiltY = 0; });
    const D = 64;
    let cY = 1, sY = 0, cP = 1, sP = 0;
    const proj = (x, y, z, out) => {
      const z0 = z + 2;
      const x1 = x * cY - z0 * sY, z1 = x * sY + z0 * cY;
      const y2 = y * cP - z1 * sP, z2 = y * sP + z1 * cP;
      const depth = D - z2;
      out[0] = cx + (f * x1) / depth; out[1] = cy - (f * y2) / depth; out[2] = depth;
    };

    // Buckets of squares per colour, rebuilt each frame.
    const buckets = Array.from({ length: NT + HOT.length }, () => []);
    const o = [0, 0, 0];
    let sweep = 0;
    const put = (x, y, z, t, hot, body, lit) => {
      proj(x, y, z, o);
      if (o[2] < 8 || o[0] < -4 || o[0] > Wd + 4 || o[1] < -4 || o[1] > Hd + 4) return;
      const sz = body ? Math.max(1, Math.min(2.2, 92 / o[2])) : Math.max(1, Math.min(3, 115 / o[2]));
      const near = Math.abs(x - sweep);
      let b;
      if (lit) b = NT + lit - 1;
      else if (t < 0 || hot > 0.66) b = NT + 2;
      else if (hot > 0.33) b = NT + 1;
      else if (near < 0.9 && t > 0) b = NT + (near < 0.45 ? 1 : 0);
      else b = Math.max(0, t - (o[2] > 72 ? 1 : 0));
      buckets[b].push(o[0] - sz / 2, o[1] - sz / 2, sz);
    };

    let last = performance.now(), t0 = last, running = false, raf = 0;
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const time = 20 + (now - t0) / 1000;
      const yaw = cam.yaw + Math.sin(time / 19) * cam.swing + tiltX, pitch = cam.pitch + tiltY;
      cY = Math.cos(yaw); sY = Math.sin(yaw); cP = Math.cos(pitch); sP = Math.sin(pitch);
      const cyc = (time % 7.5) / 7.5, e = cyc < 0.5 ? 2 * cyc * cyc : 1 - (-2 * cyc + 2) ** 2 / 2;
      sweep = -34 + e * 68;
      if (!reduce) sc.update(dt, time);
      for (const b of buckets) b.length = 0;
      for (const p of S) put(p[0], p[1], p[2], p[3], 0, false, p[4]);
      for (const p of people) {
        if (p.x > 900) continue;
        const body = p.pose === 'sit' ? SIT : STAND;
        const lift = p.jump ? Math.max(0, Math.sin(time * 5.2 + p.ph * 0.4)) * 0.16 : p.walking ? Math.sin(time * (p.run ? 11 : 6) + p.ph) * (p.run ? 0.07 : 0.04) : 0;
        const bob = !p.walking && !p.jump ? Math.sin(time * 2.2 + p.ph) * 0.05 : 0;
        for (const q of body) put(p.x + q[0], p.y + q[1] + lift + (q[1] > 1 ? bob : 0), p.z + q[2], q[3], p.hot, true, 0);
        if (p.flag) for (const q of FLAG) put(p.x + q[0], p.y + q[1] + lift, p.z + q[2], q[3], 0, true, 0);
      }
      if (sc.draw) sc.draw(put, time);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, Wd, Hd);
      buckets.forEach((b, i) => {
        ctx.fillStyle = i < NT ? TONES[i] : HOT[i - NT];
        for (let j = 0; j < b.length; j += 3) ctx.fillRect(b[j], b[j + 1], b[j + 2], b[j + 2]);
      });
      for (const c of calls) {
        let a = sc.anchors[c.dataset.anchor];
        if (typeof a === 'function') a = a();
        if (!a) continue;
        proj(a[0], a[1], a[2], o);
        const half = c.offsetWidth / 2, x = Math.min(Wd - half - 8, Math.max(half + 8, o[0]));
        c.style.setProperty('--x', x.toFixed(1) + 'px'); c.style.setProperty('--y', o[1].toFixed(1) + 'px');
        c.style.setProperty('--shift', Math.max(-half + 12, Math.min(half - 12, o[0] - x)).toFixed(1) + 'px');
      }
      fig.classList.add('is-live');
      if (running) raf = requestAnimationFrame(frame);
    };
    const start = () => { if (running || reduce) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    if (reduce) { t0 = performance.now() - 3200; requestAnimationFrame(frame); new ResizeObserver(() => requestAnimationFrame(frame)).observe(cv); }
    else {
      const io = new IntersectionObserver((en) => { for (const x of en) if (x.isIntersecting && !document.hidden) start(); else stop(); });
      io.observe(fig);
      document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else { const r = fig.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) start(); } });
    }
  }
}
