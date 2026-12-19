/*
 * Liwa365 v1.1 scenery: the golden-hour desert hero, a detailed date palm, the Liwa365 van and the
 * destination skylines. Original hand-written SVG (no images, no libraries, works offline).
 * It is illustration only: nothing here reads or changes reservations, money or run status.
 * Motion (fronds, drifting sand, dust, the hero van) is CSS and stops with prefers-reduced-motion.
 */
(function (root) {
  'use strict';
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const f1 = n => Math.round(n * 10) / 10;
  const pt = (x, y) => `${f1(x)},${f1(y)}`;
  let uid = 0;

  /* ---------- a date palm with leaflets, leaf-base texture and date bunches ---------- */
  /**
   * x,y = foot of the trunk, h = height. opts: {seed, lean, fruit:'rutab'|'khalal'|null, id (gradient prefix),
   * sway (true: fronds move gently), far (0..1 atmospheric fade), flat (one colour silhouette)}.
   */
  function palm(x, y, h, opts = {}) {
    const R = rng(opts.seed || 7), s = h / 100, lean = (opts.lean || 0) * s, id = opts.id || 'sc';
    const tx = x + lean, ty = y - h, flat = opts.flat;
    const tw0 = 4.4 * s, tw1 = 2.6 * s;
    // trunk: slight S-bend, tapering
    const cx1 = x + lean * 0.15 + (R() - 0.5) * 6 * s, cy1 = y - h * 0.5;
    const L = [], Rt = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, u = 1 - t;
      const px = u * u * x + 2 * u * t * cx1 + t * t * tx, py = u * u * y + 2 * u * t * cy1 + t * t * ty;
      const w = tw0 + (tw1 - tw0) * t;
      L.push([px - w, py]); Rt.push([px + w, py]);
    }
    const trunkD = 'M' + L.map(p => pt(p[0], p[1])).join(' L') + ' L' + Rt.reverse().map(p => pt(p[0], p[1])).join(' L') + 'Z';
    let out = `<path d="${trunkD}" fill="${flat || `url(#${id}trunk)`}"/>`;
    if (!flat) {
      // leaf-base scars: little chevrons climbing the trunk, lit on the sun side
      let sc = '';
      for (let i = 1; i < 12; i++) {
        const t = i / 12.4, u = 1 - t, px = u * u * x + 2 * u * t * cx1 + t * t * tx, py = u * u * y + 2 * u * t * cy1 + t * t * ty, w = (tw0 + (tw1 - tw0) * t) * 1.05;
        sc += `M${pt(px - w, py - 1.2 * s)} L${pt(px, py + 1.1 * s)} L${pt(px + w, py - 1.2 * s)}`;
      }
      out += `<path d="${sc}" stroke="#4A2A14" stroke-width="${f1(0.9 * s)}" fill="none" opacity=".55"/><path d="${sc}" stroke="#E2B27A" stroke-width="${f1(0.45 * s)}" fill="none" opacity=".45" transform="translate(${f1(0.9 * s)} ${f1(-0.6 * s)})"/>`;
    }
    // date bunches under the crown
    if (opts.fruit && !flat) {
      const cols = opts.fruit === 'rutab' ? ['#B8702C', '#8C4A1C', '#D08A3A', '#6E3516'] : ['#E8B83C', '#D99A28', '#F0C95A', '#C9862A'];
      [-1, 1, 0.2].forEach((d, k) => {
        const bx = tx + d * 6 * s, by = ty + 7 * s + k * 1.5 * s;
        out += `<path d="M${pt(tx, ty + 2 * s)} Q${pt(bx + d * 2 * s, by - 3 * s)} ${pt(bx + d * 3 * s, by + 3 * s)}" stroke="#D9A441" stroke-width="${f1(1.1 * s)}" fill="none"/>`;
        for (let i = 0; i < 13; i++) {
          const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 4.4 * s, ex = bx + d * 3 * s + Math.cos(a) * r, ey = by + 6 * s + Math.abs(Math.sin(a)) * r * 1.5 + i * 0.25 * s;
          out += `<ellipse cx="${f1(ex)}" cy="${f1(ey)}" rx="${f1(1.25 * s)}" ry="${f1(1.75 * s)}" fill="${cols[i % 4]}"/>`;
        }
        out += `<ellipse cx="${f1(bx + d * 2.4 * s)}" cy="${f1(by + 5 * s)}" rx="${f1(0.6 * s)}" ry="${f1(0.9 * s)}" fill="#FFE7B0" opacity=".7"/>`;
      });
    }
    // fronds: curved midrib with jagged leaflet edges; older fronds hang lower and are drier
    const n = opts.fronds || 13;
    let fr = '';
    for (let i = 0; i < n; i++) {
      const base = -180 + (i + 0.5) * (180 / n) + (R() - 0.5) * 10;            // spread over the upper half
      const droop = Math.abs(base + 90) / 90;                                    // 0 at the top, 1 at the sides
      const len = (40 + R() * 16) * s * (1 - droop * 0.08);
      const ang = base * Math.PI / 180;
      const ex = tx + Math.cos(ang) * len, ey = ty + Math.sin(ang) * len * 0.62 + droop * droop * len * 0.62;
      const mx = tx + Math.cos(ang) * len * 0.55, my = ty + Math.sin(ang) * len * 0.75 - (1 - droop) * 6 * s;
      const old = i === 0 || i === n - 1 ? R() < 0.7 : R() < 0.08;
      const col = flat || (old ? '#8E7A3E' : droop > 0.6 ? `url(#${id}frD)` : `url(#${id}frL)`);
      const up = [], dn = [];
      const W = (6.2 + R() * 1.8) * s;
      for (let k = 0; k <= 18; k++) {
        const t = k / 18, u = 1 - t;
        const px = u * u * tx + 2 * u * t * mx + t * t * ex, py = u * u * ty + 2 * u * t * my + t * t * ey;
        const dx = 2 * u * (mx - tx) + 2 * t * (ex - mx), dy = 2 * u * (my - ty) + 2 * t * (ey - my), dl = Math.hypot(dx, dy) || 1;
        const nx = -dy / dl, ny = dx / dl;
        const w = W * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15)), 0.8) * (k % 2 ? 1 : 0.42) * (t < 0.08 ? 0.3 : 1);
        // leaflets droop: the lower edge hangs further than the upper edge
        up.push([px + nx * w * 0.75 + dx / dl * w * 0.25, py + ny * w * 0.75 + dy / dl * w * 0.25]);
        dn.push([px - nx * w * 1.05 + dx / dl * w * 0.2, py - ny * w * 1.05 + dy / dl * w * 0.2 + w * 0.35]);
      }
      const d = 'M' + pt(tx, ty) + ' L' + up.map(p => pt(p[0], p[1])).join(' L') + ' L' + dn.reverse().map(p => pt(p[0], p[1])).join(' L') + 'Z';
      const rib = flat ? '' : `<path d="M${pt(tx, ty)} Q${pt(mx, my)} ${pt(ex, ey)}" stroke="${old ? '#B59A52' : '#9DB87A'}" stroke-width="${f1(0.7 * s)}" fill="none" opacity=".8"/>`;
      const sw = opts.sway ? ` class="sw" style="transform-origin:${f1(tx)}px ${f1(ty)}px;animation-delay:-${f1(R() * 6)}s;animation-duration:${f1(5 + R() * 3)}s"` : '';
      fr += `<g${sw}><path d="${d}" fill="${col}"/>${rib}</g>`;
    }
    out += fr + (flat ? '' : `<ellipse cx="${f1(tx)}" cy="${f1(ty + 1.5 * s)}" rx="${f1(3.2 * s)}" ry="${f1(2.4 * s)}" fill="#4F3A1A"/>`);
    return `<g class="palm2"${opts.far ? ` opacity="${1 - opts.far * 0.5}"` : ''}>${out}</g>`;
  }
  const palmDefs = id => `<linearGradient id="${id}trunk" x1="0" x2="1"><stop offset="0" stop-color="#5A3417"/><stop offset=".55" stop-color="#8A5A2E"/><stop offset="1" stop-color="#C08A50"/></linearGradient>
    <linearGradient id="${id}frL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5E8A4A"/><stop offset=".6" stop-color="#3D6B43"/><stop offset="1" stop-color="#2A5038"/></linearGradient>
    <linearGradient id="${id}frD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3F6E46"/><stop offset="1" stop-color="#1F4231"/></linearGradient>`;

  /* ---------- the Liwa365 van (side view, facing right). Wheels are .wh groups so they can turn. ---------- */
  function van(opts = {}) {
    const id = opts.id || `vn${++uid}_`;
    const wheel = cx => `<g class="wh" style="transform-origin:${cx}px 9px"><circle cx="${cx}" cy="9" r="4.6" fill="#1E231F"/><circle cx="${cx}" cy="9" r="2.6" fill="#C9C2B0"/><path d="M${cx - 2.4},9 h4.8 M${cx},6.6 v4.8" stroke="#6B6658" stroke-width=".9"/><circle cx="${cx}" cy="9" r=".9" fill="#3A3A34"/></g>`;
    return `<g class="van2">
      <defs><linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF8"/><stop offset=".7" stop-color="#F1EADB"/><stop offset="1" stop-color="#D9CDB4"/></linearGradient>
      <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#DCEBE3"/><stop offset="1" stop-color="#7FA394"/></linearGradient></defs>
      <ellipse class="van-shadow" cx="1" cy="13.6" rx="22" ry="2.4" fill="#3A2A14" opacity=".22"/>
      <g class="van-body">
        <path d="M-20,8 V-9 Q-20,-12 -17,-12 H6 Q9,-12 10.5,-9.5 L15.5,-2 Q20,-1 21,2 V8 Z" fill="url(#${id}b)" stroke="#214E3B" stroke-width="1.1"/>
        <path d="M-20,1.5 H21" stroke="#214E3B" stroke-width="2.2"/><path d="M-20,4 H21" stroke="#C5A059" stroke-width=".9"/>
        <path d="M7,-10 L11.6,-3 H7 Z" fill="url(#${id}g)" stroke="#214E3B" stroke-width=".7"/>
        <path d="M-1,-10 H5 V-3 H-1 Z" fill="url(#${id}g)" opacity=".9"/>
        <path d="M-17,-9.5 H-4 V-1.5 H-17 Z" fill="#F8F3E9" stroke="#E2D3B5" stroke-width=".5"/>
        <g transform="translate(-10.5,-5.6)"><path d="M0,-3.2 C-2,-1 -3.2,1 -3.2,2.2 M0,-3.2 C2,-1 3.2,1 3.2,2.2 M0,-3.2 V3" stroke="#214E3B" stroke-width=".9" fill="none" stroke-linecap="round"/><circle r=".9" cy="-3.2" fill="#C5A059"/></g>
        <rect x="19.2" y="3.2" width="2" height="1.6" rx=".4" fill="#F7D488"/><rect x="-20.6" y="2.6" width="1.4" height="2" fill="#B5432F"/>
        <path d="M-6,-12.8 H4" stroke="#6B5A3A" stroke-width="1.2" stroke-linecap="round"/>
      </g>
      ${wheel(-11)}${wheel(12)}
    </g>`;
  }

  /* ---------- skylines (simplified silhouettes for a sense of place) ---------- */
  const SKY = {
    dubai: f => `<path fill="${f}" d="M-46,30 V12 h7 V4 h6 V30 Z M-30,30 V-2 h8 V30 Z M-19,30 V8 h6 V30 Z"/>
      <path fill="${f}" d="M-9,30 L-7,8 L-5.5,-6 L-4,-18 L-2.4,-30 L-1.2,-40 L-.4,-50 L0,-58 L.4,-50 L1.2,-40 L2.4,-30 L4,-18 L5.5,-6 L7,8 L9,30 Z"/>
      <path fill="${f}" d="M12,30 V2 Q14,-14 22,-22 Q20,-6 20,6 V30 Z M24,30 V6 h7 V30 Z M33,30 V14 h9 V30 Z"/>`,
    'abu dhabi': f => `<path fill="${f}" d="M-46,30 V0 h8 V30 Z M-36,30 V-12 Q-32,-16 -28,-12 V30 Z M-26,30 V6 h6 V30 Z"/>
      <path fill="${f}" d="M-16,30 V16 h4 v-4 a8,8 0 0 1 16,0 v4 h4 V30 Z"/><path fill="${f}" d="M-15,30 V2 h1.6 V-2 l.8,-1 .8,1 V30 Z M11,30 V2 h1.6 V-2 l.8,-1 .8,1 V30 Z"/>
      <path fill="${f}" d="M-6,12 a2.6,2.6 0 0 1 5.2,0 Z M1,12 a2.6,2.6 0 0 1 5.2,0 Z"/><path fill="${f}" d="M-4,6 a4,4 0 0 1 8,0 Z M-.2,1.4 h.4 v-2 h-.4 Z"/>
      <path fill="${f}" d="M18,30 V-4 Q24,-10 30,-4 V30 Z M32,30 V8 h10 V30 Z"/>`,
    'al ain': f => `<path fill="${f}" opacity=".55" d="M-50,30 L-38,14 L-30,16 L-18,0 L-8,-6 L2,-14 L10,-12 L20,-2 L30,4 L40,14 L50,30 Z"/>
      <path fill="${f}" opacity=".35" d="M-8,-6 L2,-14 L10,-12 L4,-8 Z"/>
      <path fill="${f}" d="M-22,30 V16 h3 v-3 h3 v3 h3 v-3 h3 v3 h3 v-3 h3 v3 h3 V30 Z M-24,30 V10 h5 V30 Z M9,30 V10 h5 V30 Z M-24,10 l2.5,-3 2.5,3 Z M9,10 l2.5,-3 2.5,3 Z"/>`,
    liwa: f => `<path fill="#E0A965" d="M-50,30 C-36,12 -22,-8 -6,-14 C4,-10 18,8 30,14 C38,18 44,24 50,30 Z"/><path fill="#C98A52" opacity=".75" d="M-6,-14 C4,-10 18,8 30,14 C16,12 4,2 -6,-14 Z"/><path d="M-6,-14 C-20,-8 -34,10 -50,30" stroke="#FFE7BC" stroke-width=".8" fill="none" opacity=".7"/>
      <path fill="${f}" d="M-36,30 V22 h12 V30 Z M-38,22 h16 v-1.5 h-16 Z M34,30 c0,-8 1,-14 2,-18 M36,12 c-4,-3 -8,-2 -10,1 M36,12 c4,-3 8,-2 10,1 M36,12 c-2,-4 -6,-6 -9,-5 M36,12 c2,-4 6,-6 9,-5" stroke="${f}" stroke-width="1.4"/>`,
    other: f => `<path fill="${f}" d="M-30,30 V4 h10 V30 Z M-17,30 V-8 h10 V30 Z M-4,30 V2 h12 V30 Z M11,30 V12 h14 V30 Z"/>`
  };
  /** A skyline for a run's city. lit: green with warm windows (reached), else muted. */
  function skyline(name, lit) {
    const n = String(name || '').toLowerCase(), key = /dubai/.test(n) ? 'dubai' : /abu dhabi/.test(n) ? 'abu dhabi' : /al ain/.test(n) ? 'al ain' : /liwa|madinat|zayed|ruwais|dhafra/.test(n) ? 'liwa' : 'other';
    const f = lit ? '#214E3B' : '#B8AE98';
    const win = lit && key !== 'al ain' && key !== 'liwa' ? `<g fill="#F1C76A" opacity=".9">${[[-27, 4], [-27, 12], [-27, 20], [-16, 14], [-16, 22], [26, 12], [26, 20], [36, 18], [36, 24], [-42, 16], [-42, 24]].map(([x, y]) => `<rect x="${x}" y="${y}" width="2" height="2.6"/>`).join('')}</g>` : '';
    return `<g class="skyline sk-${key.replace(' ', '-')}">${SKY[key](f)}${win}</g>`;
  }

  /* ---------- the golden-hour hero ---------- */
  function hero() {
    const id = `hx${++uid}_`, R = rng(19);
    // a dune silhouette from crest points (smooth), with a shadowed lee side below each crest
    const dune = (pts, fill, shade, base = 262) => {
      let d = `M-20,${base} L${pt(pts[0][0], pts[0][1])}`;
      for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], mx = (x0 + x1) / 2; d += ` C${pt(mx, y0)} ${pt(mx, y1)} ${pt(x1, y1)}`; }
      d += ` L420,${base} Z`;
      let sh = '';
      for (let i = 1; i < pts.length - 1; i++) {
        const [x, y] = pts[i]; if (y > pts[i - 1][1] || y > pts[i + 1][1]) continue;     // only on crests
        const w = 38 + (i % 3) * 14, k = ((y - 120) / 120 + 0.6) * 0.75;
        // the slip face: a soft crescent on the side away from the sun, with a lit crest line
        sh += `<path d="M${pt(x, y)} C${pt(x - w * 0.3, y + 3 * k)} ${pt(x - w * 0.85, y + 8 * k)} ${pt(x - w * 1.45, y + 13 * k)} C${pt(x - w * 0.95, y + 17 * k)} ${pt(x - w * 0.25, y + 19 * k)} ${pt(x + w * 0.35, y + 17 * k)} C${pt(x + w * 0.18, y + 9 * k)} ${pt(x + w * 0.06, y + 3 * k)} ${pt(x, y)} Z" fill="${shade}" opacity=".5"/>`;
        sh += `<path d="M${pt(x + 1, y)} C${pt(x - w * 0.3, y + 3 * k)} ${pt(x - w * 0.85, y + 8 * k)} ${pt(x - w * 1.45, y + 13 * k)}" stroke="#FFE9BF" stroke-width=".7" fill="none" opacity=".6"/>`;
      }
      return `<path d="${d}" fill="${fill}"/>${sh}`;
    };
    const ripples = (y0, n, op) => Array.from({ length: n }, (_, i) => { const y = y0 + i * 5.5, a = R() * 30; return `<path d="M${f1(-10 + a)},${f1(y)} C${f1(80 + a)},${f1(y - 4)} ${f1(160 + a)},${f1(y + 3)} ${f1(240 + a)},${f1(y - 1)}" stroke="#A86F3A" stroke-width=".6" fill="none" opacity="${op}"/>`; }).join('');
    const ROAD = 'M170,262 C196,244 252,240 262,226 S236,204 268,194 S328,180 344,166 S366,150 374,146';
    const motes = Array.from({ length: 16 }, (_, i) => `<circle class="mote" cx="${f1(R() * 400)}" cy="${f1(150 + R() * 90)}" r="${f1(0.5 + R() * 0.9)}" fill="#FFF1D2" opacity="${f1(0.35 + R() * 0.4)}" style="animation-delay:-${f1(R() * 9)}s;animation-duration:${f1(7 + R() * 6)}s"/>`).join('');
    return `<svg class="hero-art hero3" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration: a Liwa date farm at golden hour, dunes and a road leading to a distant city">
      <defs>
        <linearGradient id="${id}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6E7CB"/><stop offset=".45" stop-color="#F8D9A4"/><stop offset=".72" stop-color="#F4BE7C"/><stop offset="1" stop-color="#EAAE6E"/></linearGradient>
        <radialGradient id="${id}sun" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(318 118) scale(150 110)"><stop offset="0" stop-color="#FFF4D6"/><stop offset=".12" stop-color="#FFE2A0" stop-opacity=".95"/><stop offset=".4" stop-color="#F9C77A" stop-opacity=".45"/><stop offset="1" stop-color="#F4BE7C" stop-opacity="0"/></radialGradient>
        <linearGradient id="${id}d1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9B97E"/><stop offset="1" stop-color="#DDA56A"/></linearGradient>
        <linearGradient id="${id}d2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0C489"/><stop offset="1" stop-color="#D9A062"/></linearGradient>
        <linearGradient id="${id}d3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F5CF97"/><stop offset="1" stop-color="#E0AA6A"/></linearGradient>
        <linearGradient id="${id}haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F8D9A4" stop-opacity="0"/><stop offset="1" stop-color="#F8D9A4" stop-opacity=".85"/></linearGradient>
        <linearGradient id="${id}road" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#5B4B3A"/><stop offset="1" stop-color="#9E8466"/></linearGradient>
        ${palmDefs(id)}
      </defs>
      <rect width="400" height="250" fill="url(#${id}sky)"/>
      <rect width="400" height="250" fill="url(#${id}sun)"/>
      <circle cx="318" cy="118" r="15" fill="#FFF3D2"/>
      <g opacity=".5"><path d="M30,52 C70,46 110,50 150,46" stroke="#FFF5E0" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M220,40 C250,36 280,38 300,35" stroke="#FFF5E0" stroke-width="2" stroke-linecap="round" fill="none"/></g>
      <g transform="translate(362,128) scale(.42)" opacity=".5">${skyline('Abu Dhabi', false).replace(/#B8AE98/g, '#C9966A')}</g>
      ${dune([[-20, 140], [40, 128], [110, 138], [170, 124], [250, 134], [330, 128], [420, 136]], '#E7B57D', '#D9A06B')}
      <rect y="110" width="400" height="44" fill="url(#${id}haze)" opacity=".6"/>
      <!-- the farm: barasti fence, mud-brick house, water tank, far palms -->
      <g class="farm">
        ${[[150, 150, 32, 3], [164, 152, 26, 4], [26, 150, 30, 5], [12, 152, 24, 6], [262, 146, 22, 8]].map(([x, y, h, sd]) => palm(x, y, h, { seed: sd, id, far: 0.6, flat: '#7E8A5E' })).join('')}
        <path d="M60,156 V140 h4 v-3 h4 v3 h4 v-3 h4 v3 h4 v-3 h4 v3 h4 V156 Z" fill="#D7A877"/><path d="M60,156 V140 h4 v-3 h4 v3 h4 v-3 h4 v3 h4 v-3 h4 v3 h4 V156 Z" fill="none" stroke="#B9824F" stroke-width=".6"/>
        <path d="M60,140 h28" stroke="#F3D3A2" stroke-width=".8"/><rect x="66" y="146" width="4" height="6" fill="#7A4C28"/><rect x="77" y="145" width="5" height="11" rx="2.5" fill="#6B4022"/>
        <path d="M88,156 V146 h22 V156 Z" fill="#C99566"/><path d="M88,146 h22" stroke="#EFC896" stroke-width=".7"/>
        <g stroke="#9A6E3C" stroke-width=".7">${Array.from({ length: 30 }, (_, i) => `<path d="M${112 + i * 1.6},157 v-${f1(6 + (i % 3))}"/>`).join('')}</g>
        <g transform="translate(130,140)"><rect x="-1" y="0" width="1.2" height="16" fill="#7A5A3A"/><rect x="7" y="0" width="1.2" height="16" fill="#7A5A3A"/><rect x="-3" y="-6" width="13" height="7" rx="1" fill="#E8DCC3" stroke="#9C8460" stroke-width=".6"/></g>
      </g>
      ${dune([[-20, 172], [60, 158], [130, 170], [200, 156], [290, 168], [360, 154], [420, 160]], `url(#${id}d1)`, '#C98D57')}
      <path class="sand-blow" d="M200,156 C214,150 230,150 246,146" stroke="#FFE7BC" stroke-width="3" stroke-linecap="round" fill="none" opacity=".0"/>
      ${palm(118, 182, 62, { seed: 31, id, lean: 6, sway: true, fruit: 'khalal', fronds: 12 })}
      ${palm(98, 186, 48, { seed: 44, id, lean: -10, sway: true, fronds: 11 })}
      ${dune([[-20, 200], [70, 186], [150, 198], [240, 182], [330, 196], [420, 188]], `url(#${id}d2)`, '#C98A52')}
      ${ripples(206, 6, 0.18)}
      <!-- road with worn edges and centre line; tyre tracks off-road -->
      <path d="${ROAD}" stroke="#E7C796" stroke-width="15" stroke-linecap="round" fill="none" opacity=".7"/>
      <path d="${ROAD}" stroke="url(#${id}road)" stroke-width="11" stroke-linecap="round" fill="none"/>
      <path d="${ROAD}" stroke="#F3E3C2" stroke-width=".9" stroke-dasharray="6 7" fill="none" opacity=".9"/>
      <g stroke="#B98552" stroke-width=".8" fill="none" opacity=".55" stroke-dasharray="1.6 1.4"><path d="M-10,236 C40,222 90,226 140,214 S200,202 226,200"/><path d="M-10,241 C40,227 92,231 142,219 S202,207 228,205"/></g>
      ${dune([[-20, 232], [90, 220], [180, 236], [300, 224], [420, 234]], `url(#${id}d3)`, '#D69B5E', 262)}
      <g class="hero-van" transform="translate(298 186) rotate(-17) scale(.62)"><g class="hv-in">${van({ id: id + 'v' })}</g></g>
      <g class="dust">${[0, 1, 2, 3].map(i => `<circle cx="${284 - i * 5}" cy="${193 + i * 2}" r="${2.2 + i * 1.1}" fill="#F3D2A0" opacity="${0.5 - i * 0.1}" style="animation-delay:-${i * 0.6}s"/>`).join('')}</g>
      ${palm(46, 238, 128, { seed: 3, id, lean: -14, sway: true, fruit: 'rutab', fronds: 14 })}
      ${palm(14, 244, 92, { seed: 9, id, lean: 10, sway: true, fronds: 12 })}
      ${palm(84, 246, 76, { seed: 12, id, lean: 16, sway: true, fruit: 'khalal', fronds: 12 })}
      <path d="M-10,252 C40,240 80,244 120,250 Z" fill="#E4AE6E" opacity=".8"/>
      ${motes}
    </svg>`;
  }

  root.LiwaScene = { hero, palm, palmDefs, van, skyline, rng };
})(typeof window !== 'undefined' ? window : globalThis);
