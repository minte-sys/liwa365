/*
 * Liwa365 product illustrations, v1.1 ("premium editorial" set).
 * Hand-built SVG, no external images, works offline. One shared art direction for every product:
 *   - camera: slightly above, three-quarter view;
 *   - light: warm, from the upper left (golden hour), so highlights sit top-left and shadows fall to the lower right;
 *   - every object has a soft contact shadow on a pale linen surface;
 *   - shapes are drawn with seeded randomness, so dates and fibres are irregular but the same on every load.
 * These are illustrations, not photographs of any producer's stock (the product page says so).
 *
 * Optional real artwork: if js/art-assets.js lists a file for a kind (for example art/products/khalas.webp),
 * that image is shown on top and this SVG stays underneath as the fallback (also if the file fails to load).
 */
(function (root) {
  'use strict';
  let uid = 0;
  const SHARED = {}; // id -> gradients shared inside one illustration
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /** Small seeded random generator (mulberry32), so every illustration is irregular but stable. */
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const f1 = n => Math.round(n * 10) / 10;

  /* ---------- shared pieces ---------- */
  /** Linen surface + paper grain + the soft vignette every product sits in. */
  function stage(id, W, H) {
    return `<defs>
      <radialGradient id="${id}bg" cx="38%" cy="30%" r="85%"><stop offset="0" stop-color="#FBF5EA"/><stop offset=".62" stop-color="#F1E6D2"/><stop offset="1" stop-color="#E2D0B0"/></radialGradient>
      <linearGradient id="${id}tbl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EADBC0"/><stop offset="1" stop-color="#DCC6A1"/></linearGradient>
      <filter id="${id}grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .12  0 0 0 .09 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
      <filter id="${id}soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
      <filter id="${id}soft2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter>
      <filter id="${id}blur1" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1"/></filter>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#${id}bg)"/>
    <path d="M0 ${H * 0.66} C${W * 0.3} ${H * 0.62} ${W * 0.7} ${H * 0.63} ${W} ${H * 0.6} V${H} H0 Z" fill="url(#${id}tbl)" opacity=".75"/>
    <path d="M0 ${H * 0.66} C${W * 0.3} ${H * 0.62} ${W * 0.7} ${H * 0.63} ${W} ${H * 0.6}" stroke="#FFF8EC" stroke-width="1.2" fill="none" opacity=".7"/>
    <rect width="${W}" height="${H}" fill="#000" filter="url(#${id}grain)"/>`;
  }
  /** Contact shadow: a dark, tight core and a wide soft falloff, offset to the lower right (light from upper left). */
  const shadow = (id, cx, cy, rx, ry, k = 1) => `<ellipse cx="${cx + rx * 0.08}" cy="${cy + ry * 0.35}" rx="${rx * 1.08}" ry="${ry * 1.5}" fill="#4A2E14" opacity="${0.16 * k}" filter="url(#${id}soft)"/><ellipse cx="${cx + rx * 0.04}" cy="${cy}" rx="${rx * 0.92}" ry="${ry * 0.55}" fill="#3A220E" opacity="${0.28 * k}" filter="url(#${id}soft2)"/>`;

  /**
   * One date: an irregular oblong (8 jittered control points), a three-stop body gradient, wrinkles that run along the
   * fruit with a lighter edge beside each fold (relief), a translucent warm rim on the lit side, a calyx scar and a gloss.
   * tone: 'khalas' (caramel), 'dark' (stuffed dates), 'rutab' (half-ripe), 'khalal' (yellow), 'tamr' (deep).
   */
  const TONES = {
    khalas: ['#D49A55', '#9A5A24', '#5A2E10', '#F2C27A'],
    dark: ['#9A5E30', '#5E3317', '#2E170A', '#C98B4E'],
    tamr: ['#B87B42', '#7A4219', '#3E1D08', '#E0A564'],
    khalal: ['#F4D25A', '#E1AE2C', '#A9741A', '#FFF0A8'],
    rutab: ['#EDC05A', '#C8882E', '#7A4316', '#FBE09A']
  };
  function date(id, cx, cy, len, wid, rot, tone, r, opts = {}) {
    const T = TONES[tone] || TONES.khalas, g = `${id}d${++uid}`, gt = `${id}t${tone}`;
    // one body gradient per tone per illustration (shared by every date of that tone, keeps the SVG small)
    const reg = SHARED[id] || (SHARED[id] = {});
    if (!reg[tone]) reg[tone] = `<radialGradient id="${gt}" cx="34%" cy="30%" r="80%"><stop offset="0" stop-color="${T[3]}"/><stop offset=".28" stop-color="${T[0]}"/><stop offset=".68" stop-color="${T[1]}"/><stop offset="1" stop-color="${T[2]}"/></radialGradient>`;
    if (opts.ripe && !reg.ripe) reg.ripe = `<linearGradient id="${id}ripe" x1="0" x2="1"><stop offset="0" stop-color="#9A5A24" stop-opacity="0"/><stop offset=".35" stop-color="#8A4A1C"/><stop offset="1" stop-color="#4E2610"/></linearGradient>`;
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, j = 1 + (r() - 0.5) * 0.12, pinch = 1 - 0.1 * Math.cos(a * 2) * (opts.round ? 0 : 1);
      pts.push([Math.cos(a) * len * j, Math.sin(a) * wid * j * pinch]);
    }
    // smooth closed path through the points (Catmull-Rom -> cubic Bézier)
    let d = `M${f1(pts[0][0])},${f1(pts[0][1])}`;
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[(i - 1 + 10) % 10], p1 = pts[i], p2 = pts[(i + 1) % 10], p3 = pts[(i + 2) % 10];
      d += ` C${f1(p1[0] + (p2[0] - p0[0]) / 6)},${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)},${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])},${f1(p2[1])}`;
    }
    d += 'Z';
    let wr = '';
    const nw = opts.smooth ? 2 : 9 + Math.floor(r() * 5);
    for (let i = 0; i < nw; i++) {
      // short, wavy folds of the dried skin (not straight veins): they start and stop at random along the fruit
      const yy = (r() - 0.5) * wid * 1.4, x0 = -len * (0.2 + r() * 0.6), x1 = x0 + len * (0.35 + r() * 0.6), b1 = (r() - 0.5) * wid * 0.55, b2 = (r() - 0.5) * wid * 0.55;
      const path = `M${f1(x0)},${f1(yy)} C${f1(x0 + (x1 - x0) * 0.33)},${f1(yy + b1)} ${f1(x0 + (x1 - x0) * 0.66)},${f1(yy + b2)} ${f1(x1)},${f1(yy + b1 * 0.3)}`;
      wr += `<path d="${path}" stroke="${T[2]}" stroke-width="${f1(0.6 + r() * 0.8)}" fill="none" opacity="${opts.smooth ? 0.14 : 0.34}" stroke-linecap="round"/>`;
      wr += `<path d="${path}" transform="translate(-.7 -1.1)" stroke="${T[3]}" stroke-width=".7" fill="none" opacity="${opts.smooth ? 0.16 : 0.3}" stroke-linecap="round"/>`;
    }
    // half-ripe rutab: the brown, soft part creeps in from the tip
    const ripe = opts.ripe ? `<path d="M${f1(len * (1 - opts.ripe * 2))},${f1(-wid)} Q${f1(len * (0.9 - opts.ripe * 1.4))},0 ${f1(len * (1 - opts.ripe * 2))},${f1(wid)} L${f1(len * 1.2)},${f1(wid)} L${f1(len * 1.2)},${f1(-wid)} Z" fill="url(#${id}ripe)" clip-path="url(#${g}c)" opacity=".92"/>` : '';
    return `<g transform="translate(${f1(cx)} ${f1(cy)}) rotate(${f1(rot)})">
      <defs><path id="${g}p" d="${d}"/><clipPath id="${g}c"><use href="#${g}p"/></clipPath></defs>
      <use href="#${g}p" fill="url(#${gt})"/>
      ${ripe}
      <g clip-path="url(#${g}c)">${wr}
        <use href="#${g}p" fill="none" stroke="${T[3]}" stroke-width="${f1(wid * 0.22)}" opacity=".22" transform="translate(${f1(-wid * 0.12)} ${f1(-wid * 0.16)})"/>
        <use href="#${g}p" fill="none" stroke="${T[2]}" stroke-width="${f1(wid * 0.3)}" opacity=".35" transform="translate(${f1(wid * 0.14)} ${f1(wid * 0.2)})"/>
      </g>
      <ellipse cx="${f1(-len * 0.22)}" cy="${f1(-wid * 0.5)}" rx="${f1(len * 0.42)}" ry="${f1(wid * 0.14)}" fill="#FFF6E2" opacity="${opts.smooth ? 0.6 : 0.42}" filter="url(#${id}blur1)"/>
      <ellipse cx="${f1(-len * 0.36)}" cy="${f1(-wid * 0.52)}" rx="${f1(len * 0.1)}" ry="${f1(wid * 0.06)}" fill="#FFFFFF" opacity="${opts.smooth ? 0.7 : 0.5}"/>
      ${opts.noCap ? '' : `<g transform="translate(${f1(-len * 0.97)} 0)"><ellipse rx="${f1(wid * 0.2)}" ry="${f1(wid * 0.3)}" fill="${T[2]}" opacity=".7"/><ellipse rx="${f1(wid * 0.11)}" ry="${f1(wid * 0.18)}" fill="#E9C990" opacity=".85"/></g>`}
    </g>`;
  }

  /* ---------- 1. Khalas dates on a woven palm-leaf tray (khoos) ---------- */
  function khalas(id) {
    const W = 400, H = 300, r = rng(11);
    // tray: an oval of woven palm-leaf strips, seen from above at an angle
    const tx = 200, ty = 196, rx = 150, ry = 58;
    let weave = '';
    for (let i = -14; i <= 14; i++) {
      const x = tx + i * 11;
      weave += `<path d="M${x - 40},${ty - 70} L${x + 40},${ty + 70}" stroke="${i % 2 ? '#C9A066' : '#B88A4E'}" stroke-width="7.5" opacity=".95"/>`;
      weave += `<path d="M${x + 40},${ty - 70} L${x - 40},${ty + 70}" stroke="${i % 2 ? '#D8B27A' : '#C29560'}" stroke-width="7.5" stroke-dasharray="9 7" opacity=".9"/>`;
    }
    const rim = Array.from({ length: 46 }, (_, i) => { const a = (i / 46) * Math.PI * 2; return `<ellipse cx="${f1(tx + Math.cos(a) * rx)}" cy="${f1(ty + Math.sin(a) * ry)}" rx="7" ry="4.2" transform="rotate(${f1(a * 57.3 + 90)} ${f1(tx + Math.cos(a) * rx)} ${f1(ty + Math.sin(a) * ry)})" fill="${i % 2 ? '#A97B42' : '#C49863'}"/>`; }).join('');
    const spots = [[150, 176, -14], [204, 168, 8], [258, 178, -4], [122, 206, 20], [176, 204, -26], [232, 206, 12], [284, 206, -18], [204, 236, 4], [150, 236, 16], [258, 236, -10]];
    const dates = spots.sort((a, b) => a[1] - b[1]).map(([x, y, a]) => shadow(id, x + 3, y + 13, 25, 7, 0.9) + date(id, x + (r() - 0.5) * 6, y, 25 + r() * 4, 16.5 + r() * 2.5, a, r() < 0.25 ? 'tamr' : 'khalas', r, { round: true })).join('');
    return `${stage(id, W, H)}
      ${shadow(id, tx + 8, ty + ry * 0.6, rx, ry * 0.7, 1.1)}
      <ellipse cx="${tx}" cy="${ty + 7}" rx="${rx + 4}" ry="${ry + 6}" fill="#7E5628"/>
      <clipPath id="${id}tray"><ellipse cx="${tx}" cy="${ty}" rx="${rx - 4}" ry="${ry - 3}"/></clipPath>
      <g clip-path="url(#${id}tray)"><rect x="${tx - rx}" y="${ty - ry}" width="${rx * 2}" height="${ry * 2}" fill="#B98C52"/>${weave}
        <ellipse cx="${tx}" cy="${ty}" rx="${rx}" ry="${ry}" fill="url(#${id}trayShade)"/></g>
      <defs><radialGradient id="${id}trayShade" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#FFF2D8" stop-opacity=".28"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#3A220E" stop-opacity=".35"/></radialGradient></defs>
      ${rim}
      ${dates}`;
  }

  /* ---------- 2. Sidr honey: glass jar with refraction, linen-paper label, knurled lid, wooden dipper ---------- */
  function honey(id) {
    const W = 400, H = 300;
    const jx = 176, top = 62, bot = 252, w = 112;
    const knurl = Array.from({ length: 30 }, (_, i) => `<rect x="${jx - w / 2 + 6 + i * 3.4}" y="${top - 6}" width="1.4" height="25" fill="#2A1A0C" opacity="${0.18 + (i % 3) * 0.06}"/>`).join('');
    return `${stage(id, W, H)}
      <defs>
        <linearGradient id="${id}hy" x1="0" x2="1"><stop offset="0" stop-color="#7A3E08"/><stop offset=".18" stop-color="#C77A14"/><stop offset=".42" stop-color="#F0B33A"/><stop offset=".6" stop-color="#E39B22"/><stop offset=".85" stop-color="#A85A0C"/><stop offset="1" stop-color="#6A3306"/></linearGradient>
        <linearGradient id="${id}hv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD978" stop-opacity=".55"/><stop offset=".35" stop-color="#FFC24A" stop-opacity="0"/><stop offset="1" stop-color="#5A2A04" stop-opacity=".5"/></linearGradient>
        <linearGradient id="${id}glass" x1="0" x2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".5"/><stop offset=".08" stop-color="#FFFFFF" stop-opacity=".05"/><stop offset=".86" stop-color="#FFFFFF" stop-opacity="0"/><stop offset=".95" stop-color="#FFFFFF" stop-opacity=".35"/><stop offset="1" stop-color="#FFFFFF" stop-opacity=".1"/></linearGradient>
        <linearGradient id="${id}lid" x1="0" x2="1"><stop offset="0" stop-color="#4B3A1E"/><stop offset=".25" stop-color="#B79A5A"/><stop offset=".45" stop-color="#8C7340"/><stop offset="1" stop-color="#3E2F17"/></linearGradient>
        <linearGradient id="${id}wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9AE77"/><stop offset=".5" stop-color="#B07A44"/><stop offset="1" stop-color="#7C5028"/></linearGradient>
        <radialGradient id="${id}glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#F7B640" stop-opacity=".55"/><stop offset="1" stop-color="#F7B640" stop-opacity="0"/></radialGradient>
        <clipPath id="${id}jar"><path d="M${jx - w / 2},${top + 26} Q${jx - w / 2},${top + 16} ${jx - w / 2 + 10},${top + 14} H${jx + w / 2 - 10} Q${jx + w / 2},${top + 16} ${jx + w / 2},${top + 26} V${bot - 16} Q${jx + w / 2},${bot} ${jx + w / 2 - 16},${bot} H${jx - w / 2 + 16} Q${jx - w / 2},${bot} ${jx - w / 2},${bot - 16} Z"/></clipPath>
      </defs>
      ${shadow(id, jx + 10, bot, w * 0.62, 12, 1.2)}
      <ellipse cx="${jx + 34}" cy="${bot + 4}" rx="58" ry="9" fill="url(#${id}glow)"/>
      <g clip-path="url(#${id}jar)">
        <rect x="${jx - w / 2}" y="${top}" width="${w}" height="${bot - top}" fill="#F3E2BE" opacity=".35"/>
        <rect x="${jx - w / 2}" y="${top + 34}" width="${w}" height="${bot - top}" fill="url(#${id}hy)"/>
        <rect x="${jx - w / 2}" y="${top + 34}" width="${w}" height="${bot - top}" fill="url(#${id}hv)"/>
        <path d="M${jx - w / 2},${top + 36} Q${jx},${top + 30} ${jx + w / 2},${top + 36} V${top + 40} Q${jx},${top + 35} ${jx - w / 2},${top + 40} Z" fill="#FFE29A" opacity=".75"/>
        <ellipse cx="${jx - 10}" cy="${top + 120}" rx="22" ry="62" fill="#FFD36A" opacity=".28" filter="url(#${id}soft2)"/>
        <path d="M${jx + 26},${top + 52} q8,60 -2,130" stroke="#FFE7A8" stroke-width="3" fill="none" opacity=".35"/>
        ${[[jx - 30, top + 160, 2.2], [jx + 18, top + 96, 1.6], [jx - 6, top + 188, 1.2], [jx + 30, top + 150, 1.8]].map(([x, y, s]) => `<circle cx="${x}" cy="${y}" r="${s}" fill="#FFF2C4" opacity=".55"/>`).join('')}
        <rect x="${jx - w / 2}" y="${top}" width="${w}" height="${bot - top}" fill="url(#${id}glass)"/>
      </g>
      <path d="M${jx - w / 2 + 7},${top + 30} V${bot - 22}" stroke="#FFFFFF" stroke-width="5" opacity=".42" stroke-linecap="round"/>
      <path d="M${jx - w / 2 + 16},${top + 34} V${top + 80}" stroke="#FFFFFF" stroke-width="2" opacity=".35" stroke-linecap="round"/>
      <path d="M${jx + w / 2 - 6},${top + 34} V${bot - 26}" stroke="#FFFFFF" stroke-width="1.6" opacity=".4" stroke-linecap="round"/>
      <g>
        <path d="M${jx - 40},${top + 92} H${jx + 40} V${top + 160} H${jx - 40} Z" fill="#F7EEDC"/>
        <path d="M${jx - 40},${top + 92} H${jx + 40} V${top + 160} H${jx - 40} Z" fill="#000" filter="url(#${id}grain)"/>
        <path d="M${jx - 40},${top + 92} H${jx - 30} V${top + 160} H${jx - 40} Z" fill="#7A4E1E" opacity=".08"/>
        <rect x="${jx - 34}" y="${top + 98}" width="68" height="56" fill="none" stroke="#214E3B" stroke-width=".9"/>
        <path d="M${jx},${top + 106} l6,3.5 v7 l-6,3.5 l-6,-3.5 v-7 z" fill="none" stroke="#A66B3D" stroke-width="1.3"/>
        <text x="${jx}" y="${top + 134}" text-anchor="middle" font-family="'Playfair Display',Georgia,serif" font-size="12" fill="#214E3B">Sidr honey</text>
        <text x="${jx}" y="${top + 147}" text-anchor="middle" font-family="Manrope,system-ui,sans-serif" font-size="8" letter-spacing="1.6" fill="#8A6A3A">LIWA · 250 G</text>
      </g>
      <path d="M${jx - w / 2 + 4},${top - 6} H${jx + w / 2 - 4} Q${jx + w / 2 + 2},${top - 6} ${jx + w / 2 + 2},${top} V${top + 16} Q${jx + w / 2 + 2},${top + 20} ${jx + w / 2 - 4},${top + 20} H${jx - w / 2 + 4} Q${jx - w / 2 - 2},${top + 20} ${jx - w / 2 - 2},${top + 16} V${top} Q${jx - w / 2 - 2},${top - 6} ${jx - w / 2 + 4},${top - 6} Z" fill="url(#${id}lid)"/>
      ${knurl}
      <path d="M${jx - w / 2 + 2},${top - 2} H${jx + w / 2 - 2}" stroke="#E7D3A0" stroke-width="1.2" opacity=".6"/>
      <g transform="translate(268 238) rotate(-16)">
        ${shadow(id, 18, 12, 72, 6, 0.9)}
        <rect x="-50" y="-4" width="104" height="8" rx="4" fill="url(#${id}wood)"/>
        <path d="M-50,-1 H50" stroke="#F1CE9A" stroke-width="1" opacity=".6"/>
        <g transform="translate(-58 0)">${[-12, -4, 4, 12].map(x => `<ellipse cx="${x}" cy="0" rx="3.4" ry="13" fill="url(#${id}wood)"/>`).join('')}<ellipse cx="0" cy="0" rx="14" ry="12" fill="#D9921C" opacity=".55"/>
          <path d="M-2,10 q-1,10 2,16 q3,-6 1,-16" fill="#E9A42A" opacity=".85"/></g>
      </g>
      <path d="M200 262 q22 6 40 2" stroke="#E9A42A" stroke-width="4" fill="none" stroke-linecap="round" opacity=".55"/>`;
  }

  /* ---------- 3. Fresh rutab: a hanging bunch (shamrikh strands), yellow khalal ripening to amber rutab ---------- */
  function rutab(id) {
    const W = 400, H = 300, r = rng(23);
    let strands = '', fruit = '';
    const base = [214, 20];
    const items = [];
    for (let s = 0; s < 9; s++) {
      const ang = -0.95 + s * 0.24 + (r() - 0.5) * 0.08, L = 170 + r() * 50;
      const ex = base[0] + Math.sin(ang) * L * 0.95, ey = base[1] + Math.cos(ang) * L * 0.62 + 40;
      const cx1 = base[0] + Math.sin(ang) * L * 0.35, cy1 = base[1] + 70;
      strands += `<path d="M${base[0]},${base[1]} Q${f1(cx1)},${f1(cy1)} ${f1(ex)},${f1(ey)}" stroke="${s % 2 ? '#D6B26A' : '#C59D55'}" stroke-width="${f1(2.6 - s * 0.08)}" fill="none" stroke-linecap="round"/>`;
      for (let k = 0; k < 5; k++) {
        const t = 0.42 + k * 0.13 + (r() - 0.5) * 0.04;
        const x = (1 - t) * (1 - t) * base[0] + 2 * (1 - t) * t * cx1 + t * t * ex, y = (1 - t) * (1 - t) * base[1] + 2 * (1 - t) * t * cy1 + t * t * ey;
        if (r() < 0.12) continue;
        const ripeness = r();
        items.push({ x: x + (r() - 0.5) * 6, y: y + 14, a: 90 + (r() - 0.5) * 30 + Math.sin(ang) * 20, tone: ripeness < 0.45 ? 'khalal' : 'rutab', ripe: ripeness < 0.45 ? 0 : ripeness < 0.8 ? 0.18 + r() * 0.15 : 0.45, z: y });
      }
    }
    items.sort((a, b) => a.z - b.z);
    for (const it of items) fruit += `<path d="M${f1(it.x)},${f1(it.y - 16)} l0,3" stroke="#B48E4A" stroke-width="1.4"/>` + date(id, it.x, it.y, 14.5, 11.5, it.a, it.tone, r, { ripe: it.ripe, smooth: true, round: true });
    return `${stage(id, W, H)}
      ${shadow(id, 220, 268, 120, 10, 1)}
      <path d="M214,20 q-30,-14 -60,-34" stroke="#A9823F" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M214,20 q-30,-14 -60,-34" stroke="#E3C88E" stroke-width="2" fill="none" stroke-linecap="round" opacity=".6"/>
      ${strands}${fruit}`;
  }

  /* ---------- 4. Stuffed dates: split dates with almonds, on a small handmade ceramic plate ---------- */
  function stuffed(id) {
    const W = 400, H = 300, r = rng(37);
    const px = 200, py = 196;
    const placed = [[132, 182, -18], [200, 168, 4], [268, 182, 18], [160, 222, -6], [240, 222, 10]].sort((a, b) => a[1] - b[1]);
    const pieces = placed.map(([x, y, a]) => {
      const len = 36 + r() * 4, wid = 17 + r() * 2;
      return shadow(id, x + 4, y + 15, 30, 7, 0.8) + date(id, x, y, len, wid, a, 'dark', r, { noCap: true, round: true }) +
        `<g transform="translate(${x} ${y - 2}) rotate(${a})">
          <path d="M${-len * 0.66},1 Q0,${-wid * 0.5} ${len * 0.66},1 Q0,${wid * 0.42} ${-len * 0.66},1 Z" fill="#241005" opacity=".8"/>
          <path d="M${-len * 0.58},${-1} C${-len * 0.3},${-wid * 1.05} ${len * 0.32},${-wid * 1.05} ${len * 0.56},${-2} Q${len * 0.05},${wid * 0.2} ${-len * 0.58},${-1} Z" fill="url(#${id}alm)"/>
          <path d="M${-len * 0.58},${-1} C${-len * 0.3},${-wid * 1.05} ${len * 0.32},${-wid * 1.05} ${len * 0.56},${-2}" stroke="#A77A44" stroke-width=".9" fill="none" opacity=".5"/>
          <path d="M${-len * 0.36},${-wid * 0.42} Q0,${-wid * 0.86} ${len * 0.3},${-wid * 0.5}" stroke="#FFFFFF" stroke-width="2" fill="none" opacity=".55" stroke-linecap="round"/>
          <path d="M${-len * 0.2},${-wid * 0.22} Q${len * 0.05},${-wid * 0.4} ${len * 0.3},${-wid * 0.2}" stroke="#B88A52" stroke-width=".7" fill="none" opacity=".45"/>
        </g>`;
    }).join('');
    return `${stage(id, W, H)}
      <defs>
        <radialGradient id="${id}plate" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#FFFCF4"/><stop offset=".7" stop-color="#EFE6D4"/><stop offset="1" stop-color="#CDBFA4"/></radialGradient>
        <linearGradient id="${id}alm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBEFD6"/><stop offset=".5" stop-color="#EBD1A2"/><stop offset="1" stop-color="#C79A62"/></linearGradient>
      </defs>
      ${shadow(id, px + 10, py + 34, 150, 22, 1)}
      <ellipse cx="${px}" cy="${py + 12}" rx="156" ry="56" fill="#BFAF92"/>
      <ellipse cx="${px}" cy="${py + 6}" rx="154" ry="54" fill="url(#${id}plate)"/>
      <ellipse cx="${px}" cy="${py + 8}" rx="122" ry="38" fill="none" stroke="#D8CAB0" stroke-width="2"/>
      <ellipse cx="${px}" cy="${py + 6}" rx="146" ry="50" fill="none" stroke="#214E3B" stroke-width="2.2" stroke-dasharray="1 7" stroke-linecap="round" opacity=".55"/>
      <path d="M${px - 120},${py - 26} q60,-26 150,-22" stroke="#FFFFFF" stroke-width="5" fill="none" opacity=".55" stroke-linecap="round" filter="url(#${id}blur1)"/>
      ${pieces}
      <g transform="translate(318 250) rotate(12)">${shadow(id, 2, 6, 13, 4, 0.7)}<path d="M-12,0 Q0,-11 12,0 Q0,6 -12,0 Z" fill="url(#${id}alm)"/><path d="M-8,-1 Q0,-6 8,-1" stroke="#F3D7AE" stroke-width="1" fill="none" opacity=".7"/></g>`;
  }

  /* ---------- 5. Date syrup (dibs): dark, translucent syrup in a glass bottle with a kraft tag and a spoon ---------- */
  function syrup(id) {
    const W = 400, H = 300;
    const bx = 178, top = 34, bot = 258, w = 84, neck = 26;
    const body = `M${bx - neck / 2},${top + 30} V${top + 60} Q${bx - w / 2},${top + 78} ${bx - w / 2},${top + 112} V${bot - 14} Q${bx - w / 2},${bot} ${bx - w / 2 + 14},${bot} H${bx + w / 2 - 14} Q${bx + w / 2},${bot} ${bx + w / 2},${bot - 14} V${top + 112} Q${bx + w / 2},${top + 78} ${bx + neck / 2},${top + 60} V${top + 30} Z`;
    return `${stage(id, W, H)}
      <defs>
        <linearGradient id="${id}sy" x1="0" x2="1"><stop offset="0" stop-color="#1E0B04"/><stop offset=".22" stop-color="#5A2410"/><stop offset=".4" stop-color="#8E3E16"/><stop offset=".58" stop-color="#4A1D0B"/><stop offset="1" stop-color="#170803"/></linearGradient>
        <linearGradient id="${id}sg" x1="0" x2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".45"/><stop offset=".1" stop-color="#FFFFFF" stop-opacity=".04"/><stop offset=".88" stop-color="#FFFFFF" stop-opacity="0"/><stop offset=".96" stop-color="#FFFFFF" stop-opacity=".3"/><stop offset="1" stop-color="#FFFFFF" stop-opacity=".05"/></linearGradient>
        <linearGradient id="${id}cork" x1="0" x2="1"><stop offset="0" stop-color="#8A6234"/><stop offset=".4" stop-color="#C79A62"/><stop offset="1" stop-color="#76502A"/></linearGradient>
        <clipPath id="${id}bt"><path d="${body}"/></clipPath>
      </defs>
      ${shadow(id, bx + 10, bot, w * 0.62, 10, 1.2)}
      <ellipse cx="${bx + 30}" cy="${bot + 3}" rx="40" ry="6" fill="#8E3E16" opacity=".18" filter="url(#${id}soft2)"/>
      <g clip-path="url(#${id}bt)">
        <rect x="${bx - w / 2}" y="${top}" width="${w}" height="${bot}" fill="#EADBC0" opacity=".3"/>
        <rect x="${bx - w / 2}" y="${top + 66}" width="${w}" height="${bot}" fill="url(#${id}sy)"/>
        <path d="M${bx - w / 2},${top + 68} Q${bx},${top + 62} ${bx + w / 2},${top + 68} V${top + 71} Q${bx},${top + 66} ${bx - w / 2},${top + 71}Z" fill="#B0562A" opacity=".6"/>
        <ellipse cx="${bx - 8}" cy="${top + 150}" rx="14" ry="60" fill="#C2582A" opacity=".22" filter="url(#${id}soft2)"/>
        <rect x="${bx - w / 2}" y="${top}" width="${w}" height="${bot}" fill="url(#${id}sg)"/>
      </g>
      <path d="${body}" fill="none" stroke="#FFFFFF" stroke-width="1" opacity=".35"/>
      <path d="M${bx - w / 2 + 7},${top + 116} V${bot - 22}" stroke="#FFFFFF" stroke-width="4" opacity=".4" stroke-linecap="round"/>
      <path d="M${bx - neck / 2 + 4},${top + 34} V${top + 58}" stroke="#FFFFFF" stroke-width="2" opacity=".45" stroke-linecap="round"/>
      <rect x="${bx - neck / 2 - 2}" y="${top + 4}" width="${neck + 4}" height="30" rx="3" fill="url(#${id}cork)"/>
      ${Array.from({ length: 14 }, (_, i) => `<circle cx="${bx - neck / 2 + 2 + (i * 7) % (neck - 2)}" cy="${top + 9 + ((i * 11) % 22)}" r=".9" fill="#5A3A18" opacity=".5"/>`).join('')}
      <path d="M${bx - neck / 2 - 2},${top + 28} H${bx + neck / 2 + 2}" stroke="#214E3B" stroke-width="5"/>
      <rect x="${bx - 30}" y="${top + 136}" width="60" height="66" fill="#F7EEDC"/>
      <rect x="${bx - 30}" y="${top + 136}" width="60" height="66" fill="#000" filter="url(#${id}grain)"/>
      <rect x="${bx - 25}" y="${top + 141}" width="50" height="56" fill="none" stroke="#214E3B" stroke-width=".9"/>
      <g transform="translate(${bx} ${top + 160})"><ellipse rx="6" ry="9" fill="#7A4219"/><path d="M-3,-6 q3,-2 6,0" stroke="#E0A564" stroke-width="1" fill="none"/></g>
      <text x="${bx}" y="${top + 184}" text-anchor="middle" font-family="'Playfair Display',Georgia,serif" font-size="11" fill="#214E3B">Date syrup</text>
      <text x="${bx}" y="${top + 194}" text-anchor="middle" font-family="Manrope,system-ui,sans-serif" font-size="6.5" letter-spacing="1.4" fill="#8A6A3A">DIBS · 500 ML</text>
      <path d="M${bx + neck / 2 + 1},${top + 30} C${bx + 36},${top + 40} ${bx + 46},${top + 64} ${bx + 52},${top + 84}" stroke="#8C6A3E" stroke-width="1.1" fill="none"/>
      <g transform="translate(${bx + 54} ${top + 82}) rotate(14)"><path d="M-12,0 H12 L16,8 V30 H-16 V8 Z" fill="#C89B63"/><path d="M-12,0 H12 L16,8 V30 H-16 V8 Z" fill="#000" filter="url(#${id}grain)"/><circle cx="0" cy="7" r="2.4" fill="#F1E2C4"/><path d="M-10,17 H10 M-10,22 H6" stroke="#6E4020" stroke-width="1" opacity=".55"/></g>
      <g transform="translate(296 250) rotate(-10)">${shadow(id, 8, 6, 50, 5, 0.8)}
        <path d="M-48,-2 H14" stroke="#B9A47E" stroke-width="5" stroke-linecap="round"/><path d="M-48,-3 H14" stroke="#F3E8D0" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>
        <ellipse cx="28" cy="0" rx="18" ry="10" fill="#C9B48C"/><ellipse cx="28" cy="0" rx="14" ry="7" fill="url(#${id}sy)"/><ellipse cx="23" cy="-2.6" rx="5" ry="1.6" fill="#E07A3A" opacity=".55"/></g>`;
  }

  /* ---------- 6. Sadu weaving: a folded hand-woven band with diamond and triangle rows, fibres and fringe ---------- */
  function craft(id) {
    const W = 400, H = 300, r = rng(53);
    const RED = '#9B2F22', RED2 = '#7E2219', BLK = '#2A211A', CRM = '#F1E4CB', GLD = '#C79A45';
    // the cloth: a long band, folded once, lying on the surface in perspective
    const band = (x, y, wd, ht, sk, flip) => {
      let rows = '';
      const stripes = [[0, 0.1, BLK], [0.1, 0.2, RED], [0.2, 0.26, CRM], [0.26, 0.74, RED2], [0.74, 0.8, CRM], [0.8, 0.9, RED], [0.9, 1, BLK]];
      for (const [a, b, c] of stripes) rows += `<path d="M${x + sk * a},${y + ht * a} H${x + wd + sk * a} L${x + wd + sk * b},${y + ht * b} H${x + sk * b} Z" fill="${c}"/>`;
      // the central diamond row (shajarah / eyoon-style motif, simplified with respect)
      const n = 9, cw = wd / n, my = 0.5, mh = 0.2;
      for (let i = 0; i < n; i++) {
        const cx = x + cw * (i + 0.5) + sk * my, cy = y + ht * my;
        rows += `<path d="M${cx - cw * 0.42},${cy} L${cx},${cy - ht * mh} L${cx + cw * 0.42},${cy} L${cx},${cy + ht * mh} Z" fill="${CRM}"/>`;
        rows += `<path d="M${cx - cw * 0.22},${cy} L${cx},${cy - ht * mh * 0.52} L${cx + cw * 0.22},${cy} L${cx},${cy + ht * mh * 0.52} Z" fill="${i % 2 ? BLK : GLD}"/>`;
      }
      for (const [yy, dir] of [[0.23, 1], [0.77, -1]]) for (let i = 0; i < n * 2; i++) {
        const cx = x + (wd / (n * 2)) * (i + 0.5) + sk * yy, cy = y + ht * yy;
        rows += `<path d="M${cx - wd / (n * 4)},${cy + dir * ht * 0.03} L${cx},${cy - dir * ht * 0.03} L${cx + wd / (n * 4)},${cy + dir * ht * 0.03} Z" fill="${BLK}" opacity=".85"/>`;
      }
      // weft fibres: many short, slightly wavy lines across the band, and warp lines along it
      let fib = '';
      for (let i = 0; i < 90; i++) { const t = r(), xx = x + wd * r() + sk * t, yy = y + ht * t; fib += `<path d="M${f1(xx)},${f1(yy)} q${f1(2 + r() * 3)},${f1((r() - 0.5) * 1.6)} ${f1(5 + r() * 6)},0" stroke="${r() < 0.5 ? '#FFFFFF' : '#000000'}" stroke-width=".6" opacity="${f1(0.08 + r() * 0.12)}" fill="none"/>`; }
      for (let i = 0; i < 26; i++) { const t = i / 26; fib += `<path d="M${f1(x + wd * t)},${y} L${f1(x + wd * t + sk)},${y + ht}" stroke="#000" stroke-width=".5" opacity=".07"/>`; }
      return `<g>${rows}${fib}<path d="M${x},${y} H${x + wd} L${x + wd + sk},${y + ht} H${x + sk} Z" fill="url(#${id}clothShade${flip ? 'b' : 'a'})"/></g>`;
    };
    const fringe = (x, y, wd, sk, k) => Array.from({ length: 24 }, (_, i) => { const xx = x + (wd / 24) * (i + 0.5) + sk, ln = 14 + r() * 8; return `<path d="M${f1(xx)},${y} q${f1((r() - 0.5) * 6)},${f1(ln * 0.6)} ${f1((r() - 0.5) * 4)},${f1(ln)}" stroke="${i % 3 ? CRM : RED}" stroke-width="1.8" fill="none" stroke-linecap="round" opacity="${k}"/>`; }).join('');
    return `${stage(id, W, H)}
      <defs>
        <linearGradient id="${id}clothShadea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF4DC" stop-opacity=".22"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#1A0E06" stop-opacity=".32"/></linearGradient>
        <linearGradient id="${id}clothShadeb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1A0E06" stop-opacity=".38"/><stop offset=".4" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#FFF4DC" stop-opacity=".14"/></linearGradient>
      </defs>
      ${shadow(id, 210, 250, 170, 16, 1.2)}
      ${band(58, 150, 250, 96, 44, false)}
      ${fringe(58, 246, 250, 44, 1)}
      <path d="M58,150 Q40,136 58,122" stroke="${BLK}" stroke-width="3" fill="none" opacity=".6"/>
      <g transform="translate(0 -2)">${shadow(id, 190, 150, 150, 8, 0.9)}${band(78, 70, 230, 78, 30, true)}</g>
      <path d="M78,68 Q60,58 74,46 L304,46 Q318,56 308,68" fill="${RED2}"/>
      <path d="M74,46 L304,46" stroke="${CRM}" stroke-width="1.4" opacity=".55"/>
      <g transform="translate(330 232)">${shadow(id, 4, 18, 20, 6, 0.8)}<circle r="17" fill="${GLD}"/><circle r="17" fill="none" stroke="#8A6A2A" stroke-width="1"/>${Array.from({ length: 10 }, (_, i) => `<path d="M-16,${-12 + i * 2.7} Q0,${-15 + i * 2.7} 16,${-12 + i * 2.7}" stroke="#8A6A2A" stroke-width=".7" fill="none" opacity=".6"/>`).join('')}<path d="M12,8 q14,4 22,-4" stroke="${GLD}" stroke-width="2" fill="none"/></g>`;
  }

  /* ---------- 7. A Liwa gift box (closed), for mixed boxes and "other" ---------- */
  function gift(id) {
    const W = 400, H = 300;
    return `${stage(id, W, H)}
      <defs>
        <linearGradient id="${id}kf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C79B63"/><stop offset="1" stop-color="#A8773F"/></linearGradient>
        <linearGradient id="${id}kt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E3BE86"/><stop offset="1" stop-color="#C89B63"/></linearGradient>
      </defs>
      ${shadow(id, 214, 252, 130, 14, 1.2)}
      <path d="M90,132 L200,176 V258 L90,214 Z" fill="url(#${id}kf)"/>
      <path d="M200,176 L318,128 V210 L200,258 Z" fill="#9C6C38"/>
      <path d="M90,132 L206,86 L318,128 L200,176 Z" fill="url(#${id}kt)"/>
      <path d="M90,132 L206,86 L318,128 L200,176 Z M90,132 L200,176 V258 L90,214 Z M200,176 L318,128 V210 L200,258 Z" fill="#000" filter="url(#${id}grain)"/>
      <path d="M140,112 L256,158 V240" stroke="#214E3B" stroke-width="12" fill="none"/>
      <path d="M262,106 L146,152 V234" stroke="#2C6249" stroke-width="12" fill="none"/>
      <g transform="translate(204 132)"><circle r="20" fill="#C5A059"/><circle r="15" fill="none" stroke="#8C6A2E" stroke-width="1.2"/><text y="4" text-anchor="middle" font-family="'Playfair Display',Georgia,serif" font-size="11" fill="#214E3B">Liwa</text></g>
      <path d="M200,176 V258" stroke="#F0D9B0" stroke-width="1" opacity=".5"/>`;
  }

  const CACHE = {};
  /** Tighter framing for small product cards (same drawing, zoomed on the object; 4:3). */
  const FOCUS = { dates: '50 112 300 225', stuffed: '50 118 300 225', rutab: '60 40 300 225', honey: '66 58 240 180', syrup: '38 40 280 210', craft: '40 40 320 240', gift: '70 72 280 210', other: '70 72 280 210' };
  const DRAW = { dates: khalas, stuffed, rutab, honey, syrup, craft, gift, other: gift };
  const ALT = { dates: 'Illustration of Khalas dates on a woven palm-leaf tray', stuffed: 'Illustration of dates filled with almonds on a small plate', rutab: 'Illustration of a hanging bunch of fresh rutab, yellow to amber', honey: 'Illustration of a glass jar of Sidr honey with a wooden dipper', syrup: 'Illustration of a glass bottle of dark date syrup', craft: 'Illustration of a folded hand-woven Sadu band', gift: 'Illustration of a Liwa gift box' };
  const AR_LABELS = [
    ['font-size="12" fill="#214E3B">Sidr honey<', 'font-size="12" fill="#214E3B">عسل سدر<'],
    ['letter-spacing="1.6" fill="#8A6A3A">LIWA · 250 G<', 'fill="#8A6A3A">ليوا · ٢٥٠ غ<'],
    ['font-size="11" fill="#214E3B">Date syrup<', 'font-size="11" fill="#214E3B">دبس التمر<'],
    ['letter-spacing="1.4" fill="#8A6A3A">DIBS · 500 ML<', 'fill="#8A6A3A">٥٠٠ مل<'],
    ['fill="#214E3B">Liwa</text>', 'fill="#214E3B">ليوا</text>']
  ];
  /** Optional real artwork listed in js/art-assets.js (window.LIWA_ART_ASSETS.products[kind] = 'art/products/....webp'). */
  function assetFor(kind) { const A = root.LIWA_ART_ASSETS && root.LIWA_ART_ASSETS.products; const u = A && A[kind]; return typeof u === 'string' && /^art\/[\w\/.-]+\.(webp|png|jpg|avif)$/.test(u) ? u : null; }
  /**
   * The large product illustration. size: 'hero' (product page) or 'card' (product rows). Decorative by default
   * (the product name is always written next to it); pass {label:true} to give it its own description.
   */
  function productHero(kind, opts = {}) {
    const k = DRAW[kind] ? kind : 'gift';
    // drawn once per kind, then copied with fresh ids (ids must be unique on the page, or a hidden copy breaks the others)
    if (!CACHE[k]) { const id = `PAID${k}_`; const body = DRAW[k](id); CACHE[k] = body + (SHARED[id] ? `<defs>${Object.values(SHARED[id]).join('')}</defs>` : ''); delete SHARED[id]; }
    const id = `pa${++uid}_`;
    // labels painted on the drawings follow the site language (Arabic text must not be letter-spaced, or it breaks apart)
    let art = CACHE[k];
    if (root.LiwaLang && root.LiwaLang.site && root.LiwaLang.site() === 'ar') AR_LABELS.forEach(([a, b]) => { art = art.split(a).join(b); });
    const svg = `<svg class="pa-hero-svg" viewBox="${opts.size === 'card' ? FOCUS[k] : '0 0 400 300'}" preserveAspectRatio="xMidYMid slice" ${opts.label ? `role="img" aria-label="${esc(ALT[k] || ALT.gift)}"` : 'aria-hidden="true" focusable="false"'}>${art.split(`PAID${k}_`).join(id)}</svg>`;
    const src = assetFor(k);
    const img = src ? `<img class="pa-hero-img" src="${esc(src)}" alt="" width="1200" height="900" decoding="async" loading="${opts.size === 'hero' ? 'eager' : 'lazy'}" onerror="this.remove()">` : '';
    return `<span class="pa-hero pa-hero-${k} ${opts.size === 'card' ? 'pa-card' : ''}">${svg}${img}</span>`;
  }
  /** Gradients that date() registered for illustration id (for drawings outside productHero, like the Liwa Box). */
  function takeDefs(id) { const d = SHARED[id] ? Object.values(SHARED[id]).join('') : ''; delete SHARED[id]; return d; }
  root.LiwaProductArt = { productHero, kinds: Object.keys(DRAW), assetFor, date, rng, takeDefs };
})(typeof window !== 'undefined' ? window : globalThis);
