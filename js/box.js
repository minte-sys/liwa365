/*
 * Liwa365 "Liwa Box" v1.1: a premium 2.5D gift box drawn from a small 3D model (no 3D library).
 * - Kraft-paper box with real wall thickness, a deep green interior, six compartments with fluted paper cups,
 *   gold-foil Liwa365 mark and a band of Emirati-inspired geometry on the front.
 * - Hinged lid: its corners are computed from the hinge angle, so it really rotates (it is not a sliding rectangle).
 * - What is drawn always comes from the same box summary as the numbers (LJ.boxSummary): one item per product,
 *   ×N for quantities, "+N more" beyond six products. It never shows anything that is not in the reservation.
 * - Motion: products fly from their card into a compartment (curved path, slight rotation, landing, contact shadow);
 *   removed products lift out; the others slide to their new place. After a SAVED reservation: lid closes on its
 *   hinge, the ribbon wraps the box, the gold seal is pressed on, the reference label appears (about 1.8 s).
 *   Reduced motion: no movement, the final state is shown at once. Nothing here blocks a tap.
 * The sealed box means "your reservation is saved". It does not mean packed, approved, paid or sent; the text around it says so.
 */
(function (root) {
  'use strict';
  const PA = () => root.LiwaProductArt;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const f1 = n => Math.round(n * 10) / 10;
  let uid = 0;

  /* ---------- the little 3D model ---------- */
  // world units: x across (−W/2..W/2), y up (0..H), z depth (0 = front .. D = back). Camera a little to the left and above.
  const isAr = () => !!(root.LiwaLang && root.LiwaLang.site && root.LiwaLang.site() === 'ar'); // words painted inside the drawing follow the site language
  const W = 214, D = 100, H = 32, T = 4; // T = cardboard thickness
  const VB = '0 -70 360 300';
  function P(x, y, z) { const s = 1 - z * 0.0019; return [f1(166 + x * s + z * 0.42), f1(214 - y * s - z * 1.2)]; }
  const poly = pts => 'M' + pts.map(p => p.join(',')).join(' L') + ' Z';
  const quad = (a, b, c, d) => poly([P(...a), P(...b), P(...c), P(...d)]);
  /** Lid corners for hinge angle th (degrees): 0 = closed on top, 104 = open, leaning back. */
  function lidCorners(th) {
    const a = th * Math.PI / 180, L = D + 6, x0 = -W / 2 - 3, x1 = W / 2 + 3, y = H + 1, z = D + 2;
    const fy = y + L * Math.sin(a), fz = z - L * Math.cos(a);
    return { back: [[x0, y, z], [x1, y, z]], front: [[x1, fy, fz], [x0, fy, fz]], a };
  }
  function lidSvg(id, th) {
    const c = lidCorners(th), inner = th > 53; // the inside of the lid faces the camera once it is lifted past ~53°
    const d = quad(c.back[0], c.back[1], c.front[0], c.front[1]);
    // lid rim (its thickness) along the free edge
    const a = c.a, ny = Math.cos(a) * 9, nz = Math.sin(a) * 9; // the rim drops "down" relative to the lid
    const r0 = c.front[0], r1 = c.front[1];
    const rim = quad(r1, r0, [r0[0], r0[1] - ny, r0[2] - nz], [r1[0], r1[1] - ny, r1[2] - nz]);
    // a gold geometric border and the mark, on whichever face is towards us
    const mid = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    const inset = (t) => { const bl = mid(c.back[0], c.front[1], t), br = mid(c.back[1], c.front[0], t), fl = mid(c.back[0], c.front[1], 1 - t), fr = mid(c.back[1], c.front[0], 1 - t); return [mid(bl, br, t * 0.5), mid(br, bl, t * 0.5), mid(fr, fl, t * 0.5), mid(fl, fr, t * 0.5)]; };
    const b = inset(0.12);
    const center = P(...mid(mid(c.back[0], c.back[1], 0.5), mid(c.front[0], c.front[1], 0.5), 0.5));
    const sy = Math.max(0.12, Math.abs(Math.sin(a - Math.PI / 2 + 0.6))) * (inner ? 0.9 : 0.62);
    return `<g class="lid" data-th="${f1(th)}">
      <path d="${d}" fill="${inner ? `url(#${id}lidIn)` : `url(#${id}kraftTop)`}"/>
      <path d="${d}" fill="#000" filter="url(#${id}grain)" opacity="${inner ? 0.5 : 1}"/>
      <path d="${quad(...b)}" fill="none" stroke="${inner ? '#C5A059' : '#B08A44'}" stroke-width="1.2" opacity="${inner ? 0.75 : 0.55}" stroke-dasharray="${inner ? '6 3 1 3' : '0'}"/>
      <g transform="translate(${center[0]} ${center[1]}) scale(1 ${f1(sy)})" opacity="${inner ? 0.9 : 0.85}">
        <circle r="17" fill="none" stroke="#C5A059" stroke-width="1.4"/><use href="#star8" x="-14" y="-14" width="28" height="28" color="#C5A059"/>
      </g>
      <path d="${rim}" fill="${inner ? '#8E6334' : '#A97A44'}"/>
    </g>`;
  }

  /* ---------- small product pieces that sit in the compartments (same light as the big illustrations) ---------- */
  function piece(kind, id, r) {
    const date = PA() && PA().date;
    const cup = (w = 22) => `<ellipse cx="0" cy="2" rx="${w}" ry="${w * 0.42}" fill="#3A1F0E"/>${Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return `<path d="M${f1(Math.cos(a) * w * 0.8)},${f1(2 + Math.sin(a) * w * 0.34)} L${f1(Math.cos(a) * w)},${f1(2 + Math.sin(a) * w * 0.42)}" stroke="#5B341A" stroke-width="2.4"/>`; }).join('')}<ellipse cx="0" cy="2" rx="${w * 0.78}" ry="${w * 0.32}" fill="#24120A"/>`;
    switch (kind) {
      case 'dates': return cup() + (date ? date(id, -8, -2, 11, 7, -18, 'khalas', r, { round: true }) + date(id, 8, -1, 11, 7, 14, 'tamr', r, { round: true }) + date(id, 0, -8, 11, 7, -4, 'khalas', r, { round: true }) : '');
      case 'stuffed': return cup() + (date ? [[-8, -2, -14], [8, -3, 12]].map(([x, y, a]) => date(id, x, y, 12, 6.5, a, 'dark', r, { round: true, noCap: true }) + `<g transform="translate(${x} ${y - 1.5}) rotate(${a})"><path d="M-7,0 C-4,-6 4,-6 7,0 Q0,2 -7,0 Z" fill="#F1DDB4"/><path d="M-4,-2.4 Q0,-4.4 4,-2.6" stroke="#FFF" stroke-width="1" fill="none" opacity=".6"/></g>`).join('') : '');
      case 'rutab': return `<path d="M0,-22 Q-2,-10 -10,-4 M0,-22 Q2,-10 10,-5 M0,-22 Q0,-10 0,-2" stroke="#C59D55" stroke-width="1.4" fill="none"/>` + (date ? [[-10, -2, 'khalal'], [10, -3, 'rutab'], [0, 2, 'rutab'], [-4, -10, 'khalal'], [6, -11, 'khalal']].map(([x, y, t], i) => date(id, x, y, 7.5, 6, 90 + (i - 2) * 8, t, r, { smooth: true, round: true, ripe: t === 'rutab' ? 0.25 : 0 })).join('') : '');
      case 'honey': return `<ellipse cx="2" cy="4" rx="15" ry="4.5" fill="#3A220E" opacity=".3"/><path d="M-12,-20 H12 V0 a4,4 0 0 1 -4,4 H-8 a4,4 0 0 1 -4,-4 Z" fill="url(#${id}hon)"/><rect x="-13" y="-27" width="26" height="8" rx="2" fill="#8C7340"/><path d="M-12,-27 H12" stroke="#E7D3A0" stroke-width="1" opacity=".7"/><rect x="-8" y="-14" width="16" height="10" fill="#F7EEDC"/><path d="M-9,-18 V-2" stroke="#FFF" stroke-width="2.2" opacity=".5" stroke-linecap="round"/>`;
      case 'syrup': return `<ellipse cx="2" cy="4" rx="12" ry="4" fill="#3A220E" opacity=".3"/><path d="M-4,-36 h8 v8 q8,4 8,12 v14 a4,4 0 0 1 -4,4 h-16 a4,4 0 0 1 -4,-4 v-14 q0,-8 8,-12 z" fill="url(#${id}syr)"/><rect x="-5" y="-40" width="10" height="6" rx="1.5" fill="#B98C58"/><rect x="-7" y="-16" width="14" height="10" fill="#F7EEDC"/><path d="M-8,-20 V-2" stroke="#FFF" stroke-width="1.6" opacity=".45" stroke-linecap="round"/>`;
      case 'craft': return `<ellipse cx="2" cy="5" rx="20" ry="5" fill="#3A220E" opacity=".3"/><path d="M-18,-12 H14 a6,8 0 0 1 0,16 H-18 Z" fill="#9B2F22"/><path d="M-18,-8 H16 M-18,0 H16" stroke="#F1E4CB" stroke-width="2"/><path d="M-18,-4 l4,-3 4,3 4,-3 4,3 4,-3 4,3 4,-3 4,3" stroke="#2A211A" stroke-width="1.6" fill="none"/><ellipse cx="14" cy="-4" rx="6" ry="8" fill="#7E2219"/><ellipse cx="14" cy="-4" rx="3" ry="4.4" fill="#C79A45"/>${[-14, -8, -2].map(x => `<path d="M${x},4 v6" stroke="#F1E4CB" stroke-width="1.4"/>`).join('')}`;
      default: return `<ellipse cx="2" cy="5" rx="16" ry="5" fill="#3A220E" opacity=".3"/><path d="M-14,-14 H14 V4 H-14 Z" fill="#C89B63"/><path d="M-14,-14 L-8,-20 H18 L14,-14 Z" fill="#E0BB85"/><path d="M14,-14 L18,-20 V-2 L14,4 Z" fill="#9C6C38"/><path d="M0,-14 V4 M3,-20 L-3,-14" stroke="#214E3B" stroke-width="3.4"/>`;
    }
  }
  /** Compartment centres (front row first in the list is drawn last). 3 columns × 2 rows. */
  const SLOTS = [[-68, 78], [0, 78], [68, 78], [-68, 36], [0, 36], [68, 36]];

  function defs(id) {
    return `<defs>
      <linearGradient id="${id}kraftF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9985C"/><stop offset="1" stop-color="#AE7E46"/></linearGradient>
      <linearGradient id="${id}kraftL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#D9AD72"/><stop offset="1" stop-color="#C49158"/></linearGradient>
      <linearGradient id="${id}kraftTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E2B97F"/><stop offset="1" stop-color="#C5955B"/></linearGradient>
      <linearGradient id="${id}lidIn" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#173A2B"/><stop offset="1" stop-color="#2A5E46"/></linearGradient>
      <linearGradient id="${id}wallIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1D4434"/><stop offset="1" stop-color="#10291E"/></linearGradient>
      <linearGradient id="${id}floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#173A2B"/><stop offset="1" stop-color="#21503B"/></linearGradient>
      <linearGradient id="${id}foil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E9D08F"/><stop offset=".45" stop-color="#B8903F"/><stop offset=".55" stop-color="#F3DDA0"/><stop offset="1" stop-color="#A27C34"/></linearGradient>
      <linearGradient id="${id}hon" x1="0" x2="1"><stop offset="0" stop-color="#8A4A0A"/><stop offset=".45" stop-color="#F0B33A"/><stop offset="1" stop-color="#9A5A0C"/></linearGradient>
      <linearGradient id="${id}syr" x1="0" x2="1"><stop offset="0" stop-color="#1E0B04"/><stop offset=".42" stop-color="#8E3E16"/><stop offset="1" stop-color="#170803"/></linearGradient>
      <filter id="${id}grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="3"/><feColorMatrix type="matrix" values="0 0 0 0 .3  0 0 0 0 .2  0 0 0 0 .1  0 0 0 .14 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
      <filter id="${id}blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>
      <filter id="${id}blur2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6"/></filter>
    </defs>`;
  }

  /** Body of the box: shadow, inner walls, floor, compartments, items, front and left walls, rim, branding. */
  function body(id, summary, opts) {
    const lines = summary.lines.slice(0, 6), extra = summary.lines.length - lines.length, r = PA() ? PA().rng(5) : Math.random;
    const iL = -W / 2 + T, iR = W / 2 - T, iF = T, iB = D - T;
    let s = '';
    // ground contact shadow (light from upper left -> shadow to the right and back)
    s += `<path d="${quad([-W / 2 - 4, 0, -10], [W / 2 + 22, 0, -10], [W / 2 + 22, 0, D * 0.7], [-W / 2, 0, D * 0.7])}" fill="#3A220E" opacity=".16" filter="url(#${id}blur)"/>`;
    s += `<path d="${quad([-W / 2, 0, 0], [W / 2, 0, 0], [W / 2 + 6, 0, D], [-W / 2, 0, D])}" fill="#2A1608" opacity=".25" filter="url(#${id}blur2)"/>`;
    // inner back wall, inner right wall (lit), inner left wall is hidden by the left wall top (camera from the left)
    s += `<path d="${quad([iL, 0, iB], [iR, 0, iB], [iR, H, iB], [iL, H, iB])}" fill="url(#${id}wallIn)"/>`;
    s += `<path d="${quad([iR, 0, iF], [iR, 0, iB], [iR, H, iB], [iR, H, iF])}" fill="#285C45"/>`;
    s += `<path d="${quad([iL, 0, iF], [iL, 0, iB], [iL, H, iB], [iL, H, iF])}" fill="#10291E"/>`;
    s += `<path d="${quad([iL, 0, iF], [iR, 0, iF], [iR, 0, iB], [iL, 0, iB])}" fill="url(#${id}floor)"/>`;
    // gold geometric pattern printed on the inside of the back wall
    const pb = []; for (let i = 0; i < 9; i++) { const x = iL + 14 + i * ((iR - iL - 28) / 8); pb.push(P(x, H * 0.62, iB)); }
    s += pb.map(p => `<use href="#star8" x="${p[0] - 6}" y="${p[1] - 6}" width="12" height="12" color="#C5A059" opacity=".55"/>`).join('');
    // dividers (kraft board, 28 high): one across, two along
    const dv = (a, b, c, d2) => `<path d="${quad(a, b, c, d2)}" fill="#B9874E"/>`;
    s += dv([iL, 0, 58], [iR, 0, 58], [iR, 11, 58], [iL, 11, 58]) + `<path d="${quad([iL, 11, 56], [iR, 11, 56], [iR, 11, 58], [iL, 11, 58])}" fill="#E3BE86"/>`;
    // items: back row first (painter's order), each with its own contact shadow, qty badge on top
    const placed = lines.map((l, i) => ({ l, i, slot: SLOTS[i] }));
    const drawItem = (p, front) => {
      const [x, z] = p.slot; const c = P(x, 0, z), sc = 1 - z * 0.0019;
      const grew = !opts.still && (opts.prevQty ? (opts.prevQty[p.l.id] || 0) < p.l.qty : false);
      const pid = `${id}i${p.i}`;
      return `<g class="tok" data-id="${esc(p.l.id)}" transform="translate(${c[0]} ${c[1] - 2}) scale(${f1(sc * 1.55)})"><g class="tok-in${grew ? ' new' : ''}">
        <ellipse cx="3" cy="4" rx="24" ry="7" fill="#06140E" opacity=".45" filter="url(#${id}blur2)"/>
        ${piece(p.l.kind, id, r)}
        ${p.l.qty > 1 ? `<g transform="translate(18 -26)"><rect x="-12" y="-9" width="25" height="17" rx="8.5" fill="#F8F3E9" stroke="#214E3B" stroke-width="1.2"/><text x="0.5" y="4" text-anchor="middle" font-family="Manrope,system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#214E3B">×${p.l.qty}</text></g>` : ''}
      </g></g>`;
    };
    s += placed.filter(p => p.slot[1] > 57).map(p => drawItem(p)).join('');
    // the across-divider again in front of the back row (its front face)
    s += dv([iL, 0, 56], [iR, 0, 56], [iR, 11, 56], [iL, 11, 56]).replace('#B9874E', '#A9773F');
    s += placed.filter(p => p.slot[1] <= 57).map(p => drawItem(p, true)).join('');
    // outer left wall (lit), front wall, the rim (cardboard thickness)
    s += `<path d="${quad([-W / 2, 0, 0], [-W / 2, 0, D], [-W / 2, H, D], [-W / 2, H, 0])}" fill="url(#${id}kraftL)"/>`;
    s += `<path d="${quad([-W / 2, 0, 0], [W / 2, 0, 0], [W / 2, H, 0], [-W / 2, H, 0])}" fill="url(#${id}kraftF)"/>`;
    s += `<path d="${quad([-W / 2, 0, 0], [W / 2, 0, 0], [W / 2, H, 0], [-W / 2, H, 0])} ${quad([-W / 2, 0, 0], [-W / 2, 0, D], [-W / 2, H, D], [-W / 2, H, 0])}" fill="#000" filter="url(#${id}grain)"/>`;
    // seam/fold lines
    s += `<path d="M${P(-W / 2, 0, 0).join(',')} L${P(-W / 2, H, 0).join(',')}" stroke="#F0D2A2" stroke-width="1.2" opacity=".8"/>`;
    s += `<path d="M${P(-W / 2 + 2, 5, 0).join(',')} L${P(W / 2 - 2, 5, 0).join(',')}" stroke="#8F6330" stroke-width=".8" opacity=".45"/>`;
    // rim: top of the four walls
    const rim = (a, b) => `<path d="${quad(a[0], a[1], b[1], b[0])}" fill="#E8C690"/>`;
    s += rim([[-W / 2, H, 0], [W / 2, H, 0]], [[iL, H, iF], [iR, H, iF]]);
    s += rim([[-W / 2, H, 0], [-W / 2, H, D]], [[iL, H, iF], [iL, H, iB]]);
    s += rim([[W / 2, H, 0], [W / 2, H, D]], [[iR, H, iF], [iR, H, iB]]).replace('#E8C690', '#D9B27A');
    s += rim([[-W / 2, H, D], [W / 2, H, D]], [[iL, H, iB], [iR, H, iB]]).replace('#E8C690', '#D9B27A');
    // gold-foil mark and geometric band on the front
    const band = []; for (let i = 0; i < 15; i++) { const x0 = -W / 2 + 12 + i * ((W - 24) / 15), x1 = x0 + (W - 24) / 30; band.push(`M${P(x0, H - 9, 0).join(',')} L${P(x1, H - 5, 0).join(',')} L${P(x0 + (W - 24) / 15, H - 9, 0).join(',')}`); }
    s += `<path d="${band.join(' ')}" stroke="url(#${id}foil)" stroke-width="1.4" fill="none"/>`;
    s += `<path d="M${P(-W / 2 + 12, H - 11, 0).join(',')} L${P(W / 2 - 12, H - 11, 0).join(',')} M${P(-W / 2 + 12, H - 3, 0).join(',')} L${P(W / 2 - 12, H - 3, 0).join(',')}" stroke="url(#${id}foil)" stroke-width=".9"/>`;
    const fc = P(0, H * 0.3, 0);
    // on the sealed box the ribbon, seal and reference label carry the branding, so the front mark would only collide with the stamps
    if (!opts.sealed) s += `<g transform="translate(${fc[0]} ${fc[1]})"><text x="0" y="5" text-anchor="middle" font-family="'Playfair Display',Georgia,serif" font-size="14" font-weight="600" fill="url(#${id}foil)" letter-spacing=".5" data-noi18n>Liwa<tspan font-size="11" dx="1" dy="-6">365</tspan></text></g>`;
    // producer stamps (one per producer, like a rubber stamp on kraft)
    s += summary.producerIds.slice(0, 5).map((pid, i) => {
      const nm = (opts.names && opts.names[pid]) || pid, w = String(nm).replace(/\(.*?\)/g, '').trim().split(/\s+/), ini = ((w[0] || '?')[0] + (w[1] ? w[1][0] : '')).toUpperCase();
      const p = P(i < 2 ? -W / 2 + 16 + i * 21 : W / 2 - 16 - (i - 2) * 21, H * 0.4, 0);
      return `<g class="stamp" transform="translate(${p[0]} ${p[1]}) rotate(${(i * 7) % 11 - 5})"><circle r="9.5" fill="none" stroke="#7A4219" stroke-width="1.4" stroke-dasharray="2 1.4" opacity=".75"/><text y="3.6" text-anchor="middle" font-family="Manrope,system-ui,sans-serif" font-size="8" font-weight="800" fill="#7A4219" opacity=".8">${esc(ini)}</text><title>${esc(nm)}</title></g>`;
    }).join('');
    if (extra > 0) { const p = P(W / 2 - 8, H + 4, 10); s += `<text x="${p[0]}" y="${p[1]}" text-anchor="end" font-family="Manrope,system-ui,sans-serif" font-size="11" font-weight="800" fill="#214E3B">${isAr() ? `+${extra} أخرى` : `+${extra} more`}</text>`; }
    if (!lines.length) { const p = P(0, 0, 58); s += `<text class="box-empty" x="${p[0]}" y="${p[1] - 4}" text-anchor="middle" font-family="'Playfair Display',Georgia,serif" font-style="italic" font-size="13" fill="#C5A059">${isAr() ? 'أضف منتجات من الأسفل' : 'Add products below'}</text>`; }
    if (PA() && PA().takeDefs) s += `<defs>${PA().takeDefs(id)}</defs>`;
    return s;
  }

  /** The open box being filled. opts: {names, prevQty, still}. */
  function render(summary, opts = {}) {
    const id = `bx${++uid}_`, n = summary.items;
    const label = n ? `Your Liwa Box: ${n} item${n === 1 ? '' : 's'} (${summary.lines.length} product${summary.lines.length === 1 ? '' : 's'}) from ${summary.producers} producer${summary.producers === 1 ? '' : 's'}` : 'Your Liwa Box is empty';
    return `<svg class="liwabox lb2" viewBox="${VB}" role="img" aria-label="${esc(label)}" data-bid="${id}">${defs(id)}${lidSvg(id, 96)}${body(id, summary, opts)}</svg>`;
  }

  /* ---------- the sealing sequence (after a SAVED reservation) ---------- */
  function ribbonPaths() {
    const a = [P(0, 0, -0.5), P(0, H + 2, -0.5), P(0, H + 2, D + 2)], b = [P(-W / 2 - 0.5, 0, D / 2), P(-W / 2 - 0.5, H + 2, D / 2), P(W / 2 + 3, H + 2, D / 2)];
    const d = pts => 'M' + pts.map(p => p.join(',')).join(' L');
    return [d(a), d(b)];
  }
  /** Sealed box markup. Classes .lid and .seal are kept for the existing tests and the reduced-motion rule. */
  function sealed(ref, producers, summary, opts = {}) {
    const id = `sb${++uid}_`, sm = summary || { lines: [], items: 0, producers, producerIds: [] };
    const [ra, rb] = ribbonPaths(), sc = P(0, H + 3, D / 2), lab = P(W / 2 - 60, H * 0.36, 0);
    return `<svg class="sealbox lb2" viewBox="${VB}" role="img" aria-label="Sealed Liwa Box, reference ${esc(ref)}, ${producers} producer${producers === 1 ? '' : 's'}" data-bid="${id}">${defs(id)}
      <g class="lidwrap-back"></g>${body(id, sm, { still: true, sealed: true, names: opts.names })}<g class="lidwrap">${lidSvg(id, 0)}</g>
      <g class="ribbon"><path class="rb rb1" d="${ra}" stroke="#1F4A37" stroke-width="15" fill="none" stroke-linejoin="round"/><path class="rb rb1h" d="${ra}" stroke="#3C7A5D" stroke-width="2" fill="none" opacity=".7" transform="translate(-4 0)"/>
        <path class="rb rb2" d="${rb}" stroke="#1F4A37" stroke-width="13" fill="none" stroke-linejoin="round"/><path class="rb rb2h" d="${rb}" stroke="#3C7A5D" stroke-width="2" fill="none" opacity=".7" transform="translate(0 -3)"/></g>
      <g class="seal" transform="translate(${sc[0]} ${sc[1]})"><g class="seal-in"><ellipse cx="2" cy="3" rx="31" ry="15" fill="#2A1608" opacity=".35" filter="url(#${id}blur2)"/>
        <g transform="scale(1 .52)"><circle r="31" fill="url(#${id}foil)"/>${Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2; return `<circle cx="${f1(Math.cos(a) * 31)}" cy="${f1(Math.sin(a) * 31)}" r="3.4" fill="url(#${id}foil)"/>`; }).join('')}<circle r="23" fill="none" stroke="#8C6A2E" stroke-width="1.4"/><use href="#star8" x="-20" y="-20" width="40" height="40" color="#8C6A2E"/></g>
        <text y="2" text-anchor="middle" font-family="'Playfair Display',Georgia,serif" font-size="12" font-weight="700" fill="#3E2A0E">${producers}</text><text y="10" text-anchor="middle" font-family="Manrope,system-ui,sans-serif" font-size="5.5" font-weight="800" fill="#3E2A0E" ${isAr() ? '' : 'letter-spacing=".4"'}>${isAr() ? (producers === 1 ? 'منتج' : 'منتجين') : 'PRODUCER' + (producers === 1 ? '' : 'S')}</text></g></g>
      <g class="reflabel" transform="translate(${lab[0]} ${lab[1] + 4})"><rect x="-58" y="-11" width="116" height="22" rx="2" fill="#F8F3E9" stroke="#C5A059" stroke-width="1"/><circle cx="-48" cy="0" r="2.4" fill="#C89B63"/><text x="6" y="5" text-anchor="middle" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="13" font-weight="700" fill="#5B3418" letter-spacing="2" data-noi18n>${esc(ref)}</text></g>
    </svg>`;
  }
  /** Play the sealing sequence inside container el (≈1.8 s). Returns a function that jumps to the end. */
  function playSeal(el) {
    const svg = el.querySelector('svg.sealbox'); if (!svg) return () => {};
    const id = svg.dataset.bid, wrap = svg.querySelector('.lidwrap'), back = svg.querySelector('.lidwrap-back');
    const reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rbs = [...svg.querySelectorAll('.rb')], seal = svg.querySelector('.seal-in'), label = svg.querySelector('.reflabel');
    rbs.forEach(p => { const L = p.getTotalLength ? p.getTotalLength() : 400; p.style.strokeDasharray = L; p.style.strokeDashoffset = reduce ? 0 : L; });
    if (reduce) return () => {};
    if (seal) seal.style.opacity = 0; if (label) label.style.opacity = 0;
    let raf = 0, done = false; const t0 = performance.now();
    const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const setLid = th => { const html = lidSvg(id, th); if (th > 90) { back.innerHTML = html; wrap.innerHTML = ''; } else { wrap.innerHTML = html; back.innerHTML = ''; } };
    const finish = () => { if (done) return; done = true; cancelAnimationFrame(raf); setLid(0); rbs.forEach(p => { p.style.strokeDashoffset = 0; }); if (seal) { seal.style.opacity = 1; seal.style.transform = ''; } if (label) { label.style.opacity = 1; label.style.transform = ''; } };
    setLid(96);
    const step = now => {
      const t = now - t0;
      // 0–150 ms products settle (static), 150–750 lid closes on its hinge with a small soft landing
      if (t >= 150 && t <= 820) { const k = Math.min(1, (t - 150) / 600); setLid(k < 1 ? 96 * (1 - ease(k)) : 0); }
      // 800–1300 the ribbon wraps: first along, then across
      rbs.forEach((p, i) => { const L = parseFloat(p.style.strokeDasharray) || 400, st = 820 + (i > 1 ? 220 : 0), k = Math.max(0, Math.min(1, (t - st) / 300)); p.style.strokeDashoffset = L * (1 - ease(k)); });
      // 1350–1600 the seal is pressed: starts large and light, lands with a slight squash
      if (seal && t >= 1340) { const k = Math.min(1, (t - 1340) / 260), s = k < 0.8 ? 1.5 - 0.55 * (k / 0.8) : 0.95 + 0.05 * ((k - 0.8) / 0.2); seal.style.opacity = Math.min(1, k * 2.5); seal.style.transform = `scale(${s.toFixed(3)})`; }
      // 1600–1850 the reference label slides out from the front
      if (label && t >= 1600) { const k = Math.min(1, (t - 1600) / 250); label.style.opacity = k; label.style.transform = `translateY(${(1 - ease(k)) * 10}px)`; }
      if (t < 1900) raf = requestAnimationFrame(step); else finish();
    };
    raf = requestAnimationFrame(step);
    return finish;
  }

  /* ---------- live motion while filling the box ---------- */
  const reduceMotion = () => root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Positions of the item groups in the box, by product id (for FLIP). */
  function positions(container) { const out = {}; container.querySelectorAll('svg.lb2 .tok').forEach(g => { const r = g.getBoundingClientRect(); out[g.dataset.id] = { x: r.left + r.width / 2, y: r.top + r.height / 2, html: g.outerHTML }; }); return out; }
  /**
   * After the box was re-rendered: products that moved slide from their old place, removed ones lift out, and a
   * product that was just added flies in from its card (fromEl). Never blocks input; safe for fast repeated taps.
   */
  function animateChange(container, before, change) {
    if (reduceMotion() || !container.animate) return;
    const svg = container.querySelector('svg.lb2'); if (!svg) return;
    const now = positions(container);
    for (const [pid, p] of Object.entries(now)) {
      const g = svg.querySelector(`.tok[data-id="${CSS.escape(pid)}"] .tok-in`); if (!g) continue;
      const old = before[pid];
      if (old && (Math.abs(old.x - p.x) > 1 || Math.abs(old.y - p.y) > 1)) {
        const m = svg.getScreenCTM(); const k = m ? 1 / m.a : 1;
        g.animate([{ transform: `translate(${(old.x - p.x) * k / 1.3}px, ${(old.y - p.y) * k / 1.3}px)` }, { transform: 'translate(0,0)' }], { duration: 360, easing: 'cubic-bezier(.3,.7,.2,1)' });
      }
    }
    for (const [pid, old] of Object.entries(before)) {
      if (now[pid]) continue;
      // removed: a copy of the item lifts out of the box and fades
      const tmp = document.createElementNS('http://www.w3.org/2000/svg', 'g'); tmp.innerHTML = old.html; const g = tmp.firstElementChild; if (!g) continue;
      g.classList.remove('tok'); g.classList.add('leaving'); g.removeAttribute('data-id'); g.setAttribute('aria-hidden', 'true'); svg.appendChild(g);
      const a = g.querySelector('.tok-in').animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: 'translate(0,-26px) rotate(-6deg)', opacity: 0 }], { duration: 320, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' });
      a.onfinish = () => g.remove();
    }
    if (change && change.added && change.fromEl) fly(container, change.added, change.fromEl);
  }
  /** A copy of the product card art travels on a gentle arc into the box, turning slightly as it goes, then lands. */
  function fly(container, pid, fromEl) {
    const svg = container.querySelector('svg.lb2'); const tok = svg && svg.querySelector(`.tok[data-id="${CSS.escape(pid)}"]`); if (!tok || !fromEl) return;
    const a = fromEl.getBoundingClientRect(), b = tok.getBoundingClientRect();
    const vis = r => r.bottom > 0 && r.top < innerHeight; if (!vis(a) || !vis(b)) { const ti = tok.querySelector('.tok-in'); ti && ti.animate([{ transform: 'translateY(-14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.7,.3,1)' }); return; }
    const ghost = fromEl.cloneNode(true); ghost.classList.add('fly-ghost'); ghost.removeAttribute('id');
    Object.assign(ghost.style, { position: 'fixed', left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', margin: 0, zIndex: 30, pointerEvents: 'none' });
    document.body.appendChild(ghost);
    const ti = tok.querySelector('.tok-in'); if (ti) ti.style.opacity = 0;
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2), lift = Math.min(90, 40 + Math.abs(dx) * 0.25);
    const end = Math.max(0.35, Math.min(0.8, b.width / a.width));
    const frames = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10, e = t * t * (3 - 2 * t); const x = dx * e, y = dy * e - lift * 4 * t * (1 - t), rot = (dx > 0 ? 1 : -1) * 10 * Math.sin(Math.PI * t), s = 1 + (end - 1) * e + 0.06 * Math.sin(Math.PI * t); frames.push({ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${s.toFixed(3)})`, opacity: t > 0.9 ? 1 - (t - 0.9) * 6 : 1, offset: t }); }
    const anim = ghost.animate(frames, { duration: 560, easing: 'cubic-bezier(.45,.05,.55,.95)' });
    anim.onfinish = anim.oncancel = () => { ghost.remove(); if (ti && ti.isConnected) { ti.style.opacity = ''; ti.animate([{ transform: 'translateY(-5px) scale(1.04)' }, { transform: 'translateY(1px) scale(.99)', offset: 0.6 }, { transform: 'none' }], { duration: 220, easing: 'ease-out' }); } };
  }

  root.LiwaBox = { render, sealed, playSeal, positions, animateChange, fly, lidCorners, P, SLOTS };
})(typeof window !== 'undefined' ? window : globalThis);
