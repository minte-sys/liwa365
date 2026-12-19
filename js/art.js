/*
 * Liwa365 original SVG artwork (no external images, no fonts needed, works offline).
 * Everything here is illustration. It never invents data: the route, box and palm are drawn from
 * values passed in by js/app.js, which come from js/finance.js via js/journey.js.
 */
(function (root) {
  'use strict';
  const C = { ivory: '#F8F3E9', sand: '#EFE4CF', dune1: '#E8D6B4', dune2: '#DCC195', dune3: '#CFAE78', palm: '#214E3B', palm2: '#2F6A50', leaf: '#3E7A5C',
    date: '#A66B3D', dateDk: '#6E4020', gold: '#C5A059', olive: '#242D26', mute: '#B8AE98', road: '#E2D3B5', kraft: '#C89B63', kraftDk: '#A9773F' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let uid = 0; const nid = p => p + (++uid);

  /* ---------- a date palm (reused everywhere) ---------- */
  function palm(x, y, h, opt = {}) {
    const s = h / 100, lean = opt.lean || 0, col = opt.color || C.palm, col2 = opt.color2 || C.leaf;
    const tx = x + lean * s, ty = y - h;
    const trunk = `<path d="M${x - 4 * s},${y} Q${x + lean * 0.4 * s},${y - h * 0.55} ${tx - 2.2 * s},${ty} L${tx + 2.2 * s},${ty} Q${x + lean * 0.4 * s + 3 * s},${y - h * 0.55} ${x + 4 * s},${y} Z" fill="${opt.trunk || C.dateDk}"/>`;
    let rings = '';
    for (let i = 1; i < 9; i++) { const t = i / 9, rx = x + (tx - x) * t * t, ry = y - h * t; rings += `<path d="M${rx - 3.6 * s},${ry} q${3.6 * s},${1.6 * s} ${7.2 * s},0" stroke="${C.date}" stroke-width="${0.9 * s}" fill="none" opacity=".7"/>`; }
    const angles = opt.angles || [-168, -140, -112, -70, -40, -12, 14];
    const fronds = angles.map((a, i) => {
      const L = (i % 2 ? 46 : 54) * s, w = 11 * s;
      return `<path transform="translate(${tx},${ty}) rotate(${a})" d="M0,0 Q${L * 0.45},${-w} ${L},${w * 0.35} Q${L * 0.5},${w * 0.1} 0,0 Z" fill="${i % 2 ? col2 : col}"/>`;
    }).join('');
    const extra = opt.fruit ? fruit(tx, ty + 4 * s, s, opt.fruit) : '';
    return `<g class="palm">${trunk}${rings}${extra}${fronds}<circle cx="${tx}" cy="${ty}" r="${3 * s}" fill="${col}"/></g>`;
  }
  // Hanging date bunches; kind: 'flower' | 'green' | 'khalal' | 'rutab'
  function fruit(x, y, s, kind) {
    if (kind === 'flower') return [-1, 1].map(d => `<path d="M${x + d * 6 * s},${y} q${d * 10 * s},${8 * s} ${d * 8 * s},${22 * s}" stroke="#F3E6C2" stroke-width="${5 * s}" stroke-linecap="round" fill="none"/>` +
      Array.from({ length: 5 }, (_, i) => `<circle cx="${x + d * (9 + i * 0.6) * s}" cy="${y + (6 + i * 4) * s}" r="${1.4 * s}" fill="#FFF8E1"/>`).join('')).join('');
    const col = { green: ['#7FA65A', '#93B96B'], khalal: ['#E0B23C', '#D39A2B'], rutab: ['#B9772F', '#7A4520'] }[kind] || ['#7FA65A', '#93B96B'];
    let out = '';
    [-1, 1].forEach(d => {
      const bx = x + d * 9 * s, by = y + 4 * s;
      out += `<path d="M${x},${y} Q${bx},${by - 2 * s} ${bx + d * 3 * s},${by + 10 * s}" stroke="${C.gold}" stroke-width="${1.4 * s}" fill="none"/>`;
      for (let i = 0; i < 9; i++) {
        const cx = bx + d * 2 * s + ((i % 3) - 1) * 3.6 * s, cy = by + 9 * s + Math.floor(i / 3) * 5.2 * s;
        const c = kind === 'rutab' ? (i % 2 ? col[1] : col[0]) : col[i % 2];
        out += `<ellipse cx="${cx}" cy="${cy}" rx="${2.1 * s}" ry="${3 * s}" fill="${c}"/>`;
      }
    });
    return out;
  }

  /* ---------- delivery vehicle ---------- */
  function van(label) {
    return `<g class="van">
      <ellipse cx="0" cy="11" rx="17" ry="2.6" fill="${C.olive}" opacity=".18"/>
      <path d="M-16,-6 h20 v14 h-20 z" fill="${C.ivory}" stroke="${C.palm}" stroke-width="1.6"/>
      <rect x="-13" y="-3" width="7" height="6" fill="${C.kraft}" stroke="${C.kraftDk}" stroke-width=".8"/><rect x="-5" y="-1" width="6" height="5" fill="${C.kraft}" stroke="${C.kraftDk}" stroke-width=".8"/>
      <path d="M4,-2 h7 l5,5 v5 h-12 z" fill="${C.palm}"/><path d="M6,0 h4.4 l3,3 h-7.4 z" fill="#CFE0D6"/>
      <circle cx="-9" cy="9" r="3.4" fill="${C.olive}"/><circle cx="-9" cy="9" r="1.3" fill="${C.ivory}"/><circle cx="10" cy="9" r="3.4" fill="${C.olive}"/><circle cx="10" cy="9" r="1.3" fill="${C.ivory}"/>
      ${label != null ? `<g transform="translate(0,-21)"><rect x="-17" y="-9" width="34" height="17" rx="8.5" fill="${C.palm}"/><text x="0" y="3.6" text-anchor="middle" font-size="10.5" font-weight="800" fill="#fff" font-family="Manrope,system-ui,sans-serif" class="van-pct">${esc(label)}</text><path d="M-3,8 l3,4 l3,-4z" fill="${C.palm}"/></g>` : ''}
    </g>`;
  }

  /* ---------- destination cities (generic silhouettes, not landmarks) ---------- */
  function city(name, lit) {
    const f = lit ? C.palm : C.mute, w = lit ? C.gold : '#D8CFBD';
    const win = (x, y, n, step = 6) => Array.from({ length: n }, (_, i) => `<rect x="${x}" y="${y + i * step}" width="2.2" height="2.6" fill="${w}"/>`).join('');
    const n = String(name || '').toLowerCase();
    if (/al ain/.test(n)) return `<g><path d="M-38,30 L-20,4 L-8,14 L6,-6 L22,12 L40,30 Z" fill="${f}" opacity=".55"/><rect x="-10" y="12" width="22" height="18" fill="${f}"/><path d="M-10,12 h4 v-3 h3 v3 h4 v-3 h3 v3 h4 v-3 h3 v3 h1" fill="${f}"/>${win(-3, 17, 2)}${win(5, 17, 2)}${palm(24, 30, 26, { color: f, color2: f, trunk: f })}</g>`;
    if (/dubai/.test(n)) return `<g><rect x="-34" y="4" width="11" height="26" fill="${f}"/><rect x="-20" y="-6" width="10" height="36" fill="${f}"/><path d="M-6,30 V-8 L-1,-38 L4,-8 V30 Z" fill="${f}"/><rect x="8" y="0" width="12" height="30" fill="${f}"/><path d="M24,30 V6 Q31,-4 36,6 V30 Z" fill="${f}"/>${win(-31, 9, 3)}${win(-17, 0, 4)}${win(-2, -2, 5)}${win(12, 5, 3)}</g>`;
    if (/abu dhabi/.test(n)) return `<g><rect x="-34" y="6" width="12" height="24" fill="${f}"/><path d="M-19,30 V-4 Q-13,-14 -7,-4 V30 Z" fill="${f}"/><rect x="-4" y="-14" width="10" height="44" fill="${f}"/><rect x="9" y="-2" width="11" height="32" fill="${f}"/><path d="M22,30 v-12 a10,10 0 0 1 20,0 v12 z" fill="${f}"/>${win(-31, 11, 3)}${win(-14, 2, 4)}${win(0, -9, 6)}${win(13, 4, 4)}</g>`;
    if (/sharjah|northern/.test(n)) return `<g><path d="M-30,30 v-14 a12,12 0 0 1 24,0 v14 z" fill="${f}"/><rect x="-2" y="-14" width="5" height="44" fill="${f}"/><circle cx="0.5" cy="-16" r="3" fill="${f}"/><rect x="8" y="2" width="12" height="28" fill="${f}"/><rect x="23" y="10" width="14" height="20" fill="${f}"/>${win(11, 7, 3)}${win(27, 14, 2)}</g>`;
    if (/ruwais|madinat|zayed/.test(n)) return `<g><rect x="-30" y="12" width="18" height="18" fill="${f}"/><rect x="-10" y="6" width="16" height="24" fill="${f}"/><rect x="8" y="16" width="14" height="14" fill="${f}"/>${win(-25, 16, 2)}${win(-4, 10, 3)}${palm(30, 30, 30, { color: f, color2: f, trunk: f })}</g>`;
    return `<g><rect x="-26" y="4" width="12" height="26" fill="${f}"/><rect x="-10" y="-8" width="12" height="38" fill="${f}"/><rect x="6" y="2" width="14" height="28" fill="${f}"/>${win(-22, 9, 3)}${win(-6, -3, 5)}${win(10, 7, 3)}</g>`;
  }

  /* ---------- Unlock the Liwa Journey: the route ---------- */
  const ROUTE_D = 'M62,124 C112,70 150,146 204,104 S270,58 306,98';
  /**
   * j = LJ.journeyState(...). The marker position is applied after insertion by placeRoute(),
   * which measures the real path, so the van always sits exactly on the road.
   */
  function route(run, j, opts = {}) {
    const id = nid('rt'), big = !!opts.big, S = root.LiwaScene;
    const label = `Liwa to ${run.city}: ${j.pct}% of the estimated target reached. ${j.label}.${j.confirmedDelivery ? '' : ' Not a confirmed delivery.'}`;
    const ar = root.LiwaLang && root.LiwaLang.site && root.LiwaLang.site() === 'ar';
    const waiting = j.pct >= 100 && !j.gateOpen;
    const cityName = esc(run.city.replace(' / Northern Emirates', '').replace('Ruwais / ', ''));
    if (!S) return routeV0(run, j, opts, id, big, label);
    // v1.1: golden-hour dunes, a detailed palm grove at Liwa, a city skyline, a traditional gate and the Liwa365 van
    const contour = [0, 1, 2].map(i => `<path d="M-10,${150 + i * 10} C80,${128 + i * 10} 160,${168 + i * 8} 370,${138 + i * 10}" stroke="#B9824F" stroke-width=".7" fill="none" opacity="${0.3 - i * 0.07}"/>`).join('');
    const door = sx => `<g class="gd" transform="translate(${sx * 9} 0) scale(${j.gateOpen ? 0.22 : 1} 1) translate(${-sx * 9} 0)"><rect x="${sx < 0 ? -9 : 0}" y="-17" width="9" height="25" fill="#8A5A2E" stroke="#5A3417" stroke-width=".6"/><path d="M${sx < 0 ? -9 : 0},-8 h9 M${sx < 0 ? -9 : 0},0 h9" stroke="#5A3417" stroke-width=".5"/>${[-12, -4, 4].map(y => `<circle cx="${sx * 4.5}" cy="${y}" r=".6" fill="#E2C07A"/>`).join('')}</g>`;
    const gate = `<g class="rt-gate${j.gateOpen ? ' open' : ''}">
        <path d="M-17,8 V-14 h3 v-2.4 h2.4 v2.4 h2.6 V8 Z M17,8 V-14 h-3 v-2.4 h-2.4 v2.4 h-2.6 V8 Z" fill="#E2BE8A" stroke="#A8743F" stroke-width=".7"/>
        <path d="M-9,8 V-6 Q-9,-15 0,-17 Q9,-15 9,-6 V8 Z" fill="#3A2A18" opacity=".85"/>
        <path d="M-10.5,-6 Q-10.5,-16.5 0,-19 Q10.5,-16.5 10.5,-6" fill="none" stroke="#C5A059" stroke-width="1.6"/>
        <g clip-path="url(#${id}arch)">${door(-1)}${door(1)}</g>
        ${j.gateOpen ? `<circle cx="0" cy="-22.5" r="4.2" fill="${C.palm}"/><path d="M-2,-22.5 l1.5,1.6 l2.7,-3.2" stroke="#fff" stroke-width="1.3" fill="none"/>`
          : `<g transform="translate(0 -1)"><rect x="-2.2" y="-1.4" width="4.4" height="3.6" rx=".6" fill="#C5A059"/><path d="M-1.3,-1.4 v-1.3 a1.3,1.3 0 0 1 2.6,0 v1.3" stroke="#C5A059" stroke-width=".9" fill="none"/></g>`}
        ${waiting ? `<g transform="translate(0 30)"><rect x="-42" y="-6" width="84" height="12" rx="6" fill="#FFF8EA" stroke="#C5A059" stroke-width=".7"/><text y="2.6" text-anchor="middle" font-family="Manrope,system-ui,sans-serif" font-size="6.6" font-weight="800" fill="#6B3A1E">${ar ? 'بانتظار مراجعة المنتج' : 'Awaiting producer review'}</text></g>` : ''}
      </g>`;
    return `<svg class="route r2${big ? ' big' : ''}" viewBox="0 0 360 178" role="img" aria-label="${esc(label)}" data-key="${esc(opts.key || run.id)}" data-t="${j.markerT}"${opts.from != null ? ` data-from="${opts.from}"` : ''} data-gate="${j.gateOpen ? 1 : 0}" preserveAspectRatio="xMidYMid meet">
      <defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF1DE"/><stop offset=".6" stop-color="#F7DDB0"/><stop offset="1" stop-color="#F1C98E"/></linearGradient>
        <radialGradient id="${id}sun" cx="300" cy="70" r="120" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFF3D0" stop-opacity=".95"/><stop offset="1" stop-color="#FFF3D0" stop-opacity="0"/></radialGradient>
        <linearGradient id="${id}d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EEC48C"/><stop offset="1" stop-color="#E2AE70"/></linearGradient>
        <clipPath id="${id}arch"><path d="M-9,8 V-6 Q-9,-15 0,-17 Q9,-15 9,-6 V8 Z"/></clipPath>${S.palmDefs(id)}</defs>
      <rect width="360" height="178" fill="url(#${id}g)"/><rect width="360" height="178" fill="url(#${id}sun)"/>
      <path d="M-10,112 C60,98 120,110 190,100 S300,92 370,104 V190 H-10Z" fill="#EBC28C" opacity=".55"/>
      <path d="M-10,140 C60,112 120,132 190,118 S300,104 370,122 V190 H-10Z" fill="url(#${id}d)"/>
      <g class="rt-city" transform="translate(318,112)"><g transform="translate(0 6) scale(.8)">${S.skyline(run.city, j.cityLit)}</g></g>
      <path d="M150,124 C170,118 196,116 214,118 C196,124 172,126 150,124 Z" fill="#D49A5E" opacity=".5"/>
      ${contour}
      <ellipse cx="44" cy="141" rx="40" ry="7" fill="#9FC2AE" opacity=".8"/><ellipse cx="44" cy="140" rx="28" ry="3.6" fill="#CFE3D6" opacity=".7"/>
      ${S.palm(30, 141, 64, { seed: 5, id, lean: -8, fruit: 'rutab', fronds: 11 })}${S.palm(56, 143, 50, { seed: 8, id, lean: 10, fronds: 10 })}${S.palm(12, 145, 38, { seed: 2, id, lean: 4, fronds: 9 })}
      <text x="40" y="166" text-anchor="middle" class="rt-lbl">${ar ? 'ليوا' : 'Liwa'}</text>
      <text x="318" y="166" text-anchor="middle" class="rt-lbl">${cityName}</text>
      <path d="${ROUTE_D}" stroke="#C99B62" stroke-width="13" stroke-linecap="round" fill="none" opacity=".6"/>
      <path d="${ROUTE_D}" stroke="#E9D3AC" stroke-width="10" stroke-linecap="round" fill="none"/>
      <path d="${ROUTE_D}" stroke="#FFF8EA" stroke-width="1" stroke-dasharray="5 6" fill="none" opacity=".9"/>
      <path class="rt-locked" d="${ROUTE_D}" stroke="${C.gold}" stroke-width="2.4" stroke-dasharray="2 5" stroke-linecap="round" fill="none"/>
      <path class="rt-prog" d="${ROUTE_D}" stroke="${C.palm}" stroke-width="4" stroke-linecap="round" fill="none" opacity=".9"/>
      ${gate}
      <g class="rt-dust" opacity="0">${[0, 1, 2].map(i => `<circle cx="${-20 - i * 5}" cy="${8 - i}" r="${2 + i}" fill="#F3D2A0" opacity="${0.6 - i * 0.15}"/>`).join('')}</g>
      <g class="rt-van"><g class="rt-van-in" transform="scale(.82)">${S.van({ id: id + 'v' })}</g><g transform="translate(0,-15)"><rect x="-17" y="-9" width="34" height="17" rx="8.5" fill="${C.palm}"/><text x="0" y="3.6" text-anchor="middle" font-size="10.5" font-weight="800" fill="#fff" font-family="Manrope,system-ui,sans-serif" class="van-pct">${esc(j.pct + '%')}</text><path d="M-3,8 l3,4 l3,-4z" fill="${C.palm}"/></g></g>
    </svg>`;
  }
  function routeV0(run, j, opts, id, big, label) {
    const contour = [0, 1, 2].map(i => `<path d="M-10,${150 + i * 10} C80,${128 + i * 10} 160,${168 + i * 8} 370,${138 + i * 10}" stroke="${C.dune3}" stroke-width="1" fill="none" opacity="${0.35 - i * 0.08}"/>`).join('');
    return `<svg class="route${big ? ' big' : ''}" viewBox="0 0 360 178" role="img" aria-label="${esc(label)}" data-key="${esc(opts.key || run.id)}" data-t="${j.markerT}"${opts.from != null ? ` data-from="${opts.from}"` : ''} data-gate="${j.gateOpen ? 1 : 0}" preserveAspectRatio="xMidYMid meet">
      <defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.ivory}"/><stop offset="1" stop-color="${C.sand}"/></linearGradient></defs>
      <rect width="360" height="178" fill="url(#${id}g)"/>
      <path d="M-10,140 C60,112 120,132 190,118 S300,104 370,122 V190 H-10Z" fill="${C.dune1}" opacity=".7"/>
      ${contour}
      <ellipse cx="44" cy="140" rx="36" ry="7" fill="#BFD3C3" opacity=".75"/>
      ${palm(30, 140, 62, { lean: -8 })}${palm(54, 142, 48, { lean: 10, angles: [-160, -128, -96, -60, -28, 4] })}${palm(14, 144, 36, { lean: 4, angles: [-150, -110, -60, -20, 10] })}
      <text x="40" y="166" text-anchor="middle" class="rt-lbl">Liwa</text>
      <g transform="translate(318,112)">${city(run.city, j.cityLit)}</g>
      <text x="318" y="166" text-anchor="middle" class="rt-lbl">${esc(run.city.replace(' / Northern Emirates', '').replace('Ruwais / ', ''))}</text>
      <path d="${ROUTE_D}" stroke="${C.road}" stroke-width="11" stroke-linecap="round" fill="none"/>
      <path d="${ROUTE_D}" stroke="${C.ivory}" stroke-width="1.4" stroke-dasharray="5 6" fill="none" opacity=".9"/>
      <path class="rt-locked" d="${ROUTE_D}" stroke="${C.gold}" stroke-width="3" stroke-dasharray="2 5" stroke-linecap="round" fill="none"/>
      <path class="rt-prog" d="${ROUTE_D}" stroke="${C.palm}" stroke-width="5" stroke-linecap="round" fill="none"/>
      <g class="rt-gate">
        <path d="M-9,8 V-6 a9,9 0 0 1 18,0 V8" fill="none" stroke="${C.date}" stroke-width="3.2"/>
        <circle cx="0" cy="-3" r="5.6" fill="${j.gateOpen ? C.palm : C.ivory}" stroke="${j.gateOpen ? C.palm : C.date}" stroke-width="1.4"/>
        ${j.gateOpen ? `<path d="M-2.6,-3 l1.9,2 l3.5,-4" stroke="#fff" stroke-width="1.6" fill="none"/>` : `<rect x="-2.4" y="-3.6" width="4.8" height="3.8" rx=".6" fill="${C.date}"/><path d="M-1.5,-3.6 v-1.4 a1.5,1.5 0 0 1 3,0 v1.4" stroke="${C.date}" stroke-width="1" fill="none"/>`}
      </g>
      <g class="rt-van">${van(j.pct + '%')}</g>
    </svg>`;
  }
  const reduceMotion = () => root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lastT = {};
  /** Put the van, gate and progress line on the measured road. Animates from the last known position. */
  function placeRoute(svg) {
    try { placeRoute1(svg, svg.dataset.key || ''); } catch (e) { /* hidden or unsupported: the text figures remain */ }
  }
  function placeRoute1(svg, key) {
    const path = svg.querySelector('.rt-prog'); if (!path || !path.getTotalLength) return;
    const L = path.getTotalLength(), T = Math.max(0, Math.min(1, Number(svg.dataset.t) || 0));
    const gate = svg.querySelector('.rt-gate'), gp = path.getPointAtLength(L * Math.min(1, (root.LJ ? root.LJ.GATE : 0.8) + (svg.classList.contains('r2') ? 0.14 : 0))); // v1.1: the gate stands just ahead, so a van waiting at it stays visible
    gate.setAttribute('transform', `translate(${gp.x},${gp.y - 6})`);
    const locked = svg.querySelector('.rt-locked');
    locked.style.strokeDasharray = `2 5`; locked.style.opacity = svg.dataset.gate === '1' ? '0' : '1';
    path.style.strokeDasharray = `${L} ${L}`;
    const vanEl = svg.querySelector('.rt-van'), inner = svg.querySelector('.rt-van-in'), wheels = inner ? [...inner.querySelectorAll('.wh')] : [], body = inner && inner.querySelector('.van-body'), dust = svg.querySelector('.rt-dust');
    // v1.1: the van follows the road's direction, its wheels turn with the distance covered (r 4.6 at scale .82) and the body rides a little
    const set = (t, moving) => {
      const p = path.getPointAtLength(L * t); vanEl.setAttribute('transform', `translate(${p.x},${p.y - 9})`); path.style.strokeDashoffset = String(L * (1 - t));
      if (!inner) return;
      const q = path.getPointAtLength(Math.min(L, L * t + 2)), o = path.getPointAtLength(Math.max(0, L * t - 2));
      const ang = Math.max(-28, Math.min(28, Math.atan2(q.y - o.y, q.x - o.x) * 180 / Math.PI)), dist = L * t;
      inner.setAttribute('transform', `translate(0 3) rotate(${ang.toFixed(1)}) scale(.82)`);
      const spin = (dist / (4.6 * 0.82)) * 180 / Math.PI; wheels.forEach((w, i) => { w.style.transformOrigin = '0px 0px'; w.setAttribute('transform', `rotate(${spin.toFixed(1)} ${i ? 12 : -11} 9)`); });
      if (body) body.setAttribute('transform', moving ? `translate(0 ${(Math.sin(dist * 0.9) * 0.5).toFixed(2)})` : '');
      if (dust) { dust.setAttribute('transform', `translate(${p.x},${p.y - 6}) rotate(${ang.toFixed(1)})`); dust.setAttribute('opacity', moving ? '1' : '0'); }
    };
    const from = svg.dataset.from != null && svg.dataset.from !== '' ? Number(svg.dataset.from) : key in lastT ? lastT[key] : 0; lastT[key] = T; svg.removeAttribute('data-from');
    if (reduceMotion() || Math.abs(from - T) < 0.002) return set(T);
    const t0 = performance.now(), dur = Math.min(1800, 700 + Math.abs(T - from) * 2200);
    const step = now => { const k = Math.min(1, (now - t0) / dur), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; set(from + (T - from) * e, k < 1); if (k < 1) requestAnimationFrame(step); };
    set(from, true); requestAnimationFrame(step);
  }

  /* ---------- product illustrations ---------- */
  const SYMBOLS = `<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">
    <symbol id="ic-dates" viewBox="0 0 48 48"><ellipse cx="18" cy="27" rx="8.5" ry="13.5" transform="rotate(-18 18 27)" fill="#6E4020"/><ellipse cx="30" cy="26" rx="8.5" ry="13.5" transform="rotate(15 30 26)" fill="#A66B3D"/><path d="M27 16c2-2 5-2 7 0" stroke="#E9CF9F" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M14 18c1.5-2.4 4-3 6-2" stroke="#C99467" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M33 13.5l2-3" stroke="#C5A059" stroke-width="2.4" stroke-linecap="round"/></symbol>
    <symbol id="ic-stuffed" viewBox="0 0 48 48"><ellipse cx="24" cy="26" rx="11" ry="16" fill="#5E3519"/><path d="M24 12c-4 5-4 23 0 28c4-5 4-23 0-28z" fill="#F1E2C4"/><path d="M24 15c-2 5-2 17 0 22" stroke="#C9A877" stroke-width="1.4" fill="none"/><circle cx="35" cy="10" r="4" fill="#C5A059"/><path d="M15 16c1-2 3-3 5-3" stroke="#9C6A43" stroke-width="2" fill="none" stroke-linecap="round"/></symbol>
    <symbol id="ic-rutab" viewBox="0 0 48 48"><path d="M24 4c0 8-3 12-6 16" stroke="#C5A059" stroke-width="2" fill="none"/><path d="M24 4c1 8 5 12 8 15" stroke="#C5A059" stroke-width="2" fill="none"/><g><ellipse cx="16" cy="25" rx="5" ry="7" fill="#E0B23C"/><ellipse cx="25" cy="27" rx="5" ry="7" fill="#B9772F"/><ellipse cx="33" cy="24" rx="5" ry="7" fill="#E0B23C"/><ellipse cx="20" cy="36" rx="5" ry="7" fill="#7A4520"/><ellipse cx="30" cy="37" rx="5" ry="7" fill="#B9772F"/></g><path d="M23 30a3 4 0 0 1 3-4" stroke="#F3D79A" stroke-width="1.4" fill="none"/></symbol>
    <symbol id="ic-honey" viewBox="0 0 48 48"><rect x="13" y="7" width="22" height="7" rx="2" fill="#214E3B"/><path d="M11 16h26v20a6 6 0 0 1-6 6H17a6 6 0 0 1-6-6z" fill="#D9A441"/><path d="M11 22h26" stroke="#B57F22" stroke-width="2"/><rect x="16" y="25" width="16" height="11" rx="1.5" fill="#F8F3E9"/><path d="M24 27.5l3.5 2v4l-3.5 2-3.5-2v-4z" fill="none" stroke="#A66B3D" stroke-width="1.4"/></symbol>
    <symbol id="ic-syrup" viewBox="0 0 48 48"><rect x="20" y="4" width="8" height="5" rx="1.2" fill="#C5A059"/><path d="M20 9h8v6c5 2 7 5 7 10v15a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4V25c0-5 2-8 7-10z" fill="#4E2A12"/><rect x="16" y="26" width="16" height="11" rx="1.5" fill="#F8F3E9"/><ellipse cx="24" cy="31.5" rx="3" ry="4" fill="#A66B3D"/><path d="M18 18c1-1 2-1.6 3-2" stroke="#8A5A33" stroke-width="1.6" fill="none" stroke-linecap="round"/></symbol>
    <symbol id="ic-craft" viewBox="0 0 48 48"><rect x="7" y="9" width="34" height="30" rx="2" fill="#8E2F25"/><path d="M7 17h34M7 31h34" stroke="#F8F3E9" stroke-width="2"/><path d="M7 24l5-5 5 5 5-5 5 5 5-5 5 5 5-5" stroke="#F8F3E9" stroke-width="2" fill="none"/><path d="M7 24l5 5 5-5 5 5 5-5 5 5 5-5 5 5" stroke="#C5A059" stroke-width="2" fill="none"/><path d="M7 13h34M7 35h34" stroke="#242D26" stroke-width="2.4"/><path d="M12 39v4M20 39v4M28 39v4M36 39v4" stroke="#C5A059" stroke-width="1.6"/></symbol>
    <symbol id="ic-gift" viewBox="0 0 48 48"><rect x="8" y="18" width="32" height="22" rx="2" fill="#C89B63"/><rect x="6" y="13" width="36" height="7" rx="1.5" fill="#A9773F"/><path d="M24 13v27" stroke="#214E3B" stroke-width="4"/><path d="M24 13c-4-6-10-6-10-2s6 2 10 2c4 0 10 2 10-2s-6-4-10 2" fill="none" stroke="#214E3B" stroke-width="2"/></symbol>
    <symbol id="i-discover" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M15.5 8.5l-2.2 4.8-4.8 2.2 2.2-4.8z" fill="currentColor"/></symbol>
    <symbol id="i-route" viewBox="0 0 24 24"><circle cx="5" cy="18" r="2.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7 17c5-1 2-7 7-8s3-3 3-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="2.4 2.2" stroke-linecap="round"/><path d="M18 2.5a3.5 3.5 0 0 1 3.5 3.5c0 2.6-3.5 6-3.5 6s-3.5-3.4-3.5-6A3.5 3.5 0 0 1 18 2.5z" fill="none" stroke="currentColor" stroke-width="1.8"/></symbol>
    <symbol id="i-palm" viewBox="0 0 24 24"><path d="M12 22c.4-4 .6-8 0-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 10C9 6 5 6 3 8c3-.4 6 .5 9 2zm0 0c3-4 7-4 9-2-3-.4-6 .5-9 2zm0 0c-1-4-4-6-7-6 2 1.5 4 3.5 7 6zm0 0c1-4 4-6 7-6-2 1.5-4 3.5-7 6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></symbol>
    <symbol id="i-box" viewBox="0 0 24 24"><path d="M3.5 9h17v11a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 9l2.5-5h12l2.5 5M12 4v5M9.5 13h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>
    <symbol id="i-sound" viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol><symbol id="i-chat" viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="9" cy="10.5" r="1.2" fill="currentColor"/><circle cx="12" cy="10.5" r="1.2" fill="currentColor"/><circle cx="15" cy="10.5" r="1.2" fill="currentColor"/></symbol><symbol id="i-mic" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol><symbol id="i-link" viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3.2-3.2a4 4 0 0 0-5.7-5.7L11.6 6.7M14 10a4 4 0 0 0-5.7 0l-3.2 3.2a4 4 0 0 0 5.7 5.7l1.6-1.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol><symbol id="i-share" viewBox="0 0 24 24"><circle cx="18" cy="5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="6" cy="12" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="18" cy="19" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.3 10.8l7.4-4.4M8.3 13.2l7.4 4.4" stroke="currentColor" stroke-width="1.8"/></symbol>
    <symbol id="i-store" viewBox="0 0 24 24"><path d="M4 10v10h16V10M3 10l2-6h14l2 6zM9 20v-5h6v5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></symbol>
    <symbol id="i-back" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
    <symbol id="i-cal" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>
    <symbol id="i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
    <symbol id="i-lock" viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="1.8"/></symbol>
    <symbol id="star8" viewBox="-10 -10 20 20"><path d="M0-9l2.6 2.7H6.4v3.8L9 0 6.4 2.6v3.8H2.6L0 9l-2.6-2.6h-3.8V2.6L-9 0l2.6-2.5v-3.8h3.8z" fill="none" stroke="currentColor" stroke-width="1.1"/></symbol>
  </svg>`;
  const icon = (name, cls) => `<svg class="ic ${cls || ''}" aria-hidden="true" focusable="false"><use href="#${name}"/></svg>`;
  const productArt = kind => `<svg class="pa pa-${kind}" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><use href="#ic-${kind}"/></svg>`;

  /* ---------- Build Your Liwa Box ---------- */
  /** summary = LJ.boxSummary(...); prevItems = item count before this change (new items drop in). */
  /**
   * The Liwa Box: one token per product (not per item) with a ×N label, so 20 items stay readable,
   * and one stamp per producer on the front. prevQty = {productId: qty} before the change; only
   * products whose quantity went up animate. Removing never animates.
   */
  function box(summary, prevQty = {}, opts = {}) {
    const lines = summary.lines.slice(0, 12), extra = summary.lines.length - lines.length;
    const cols = Math.min(6, Math.max(3, lines.length)), cw = 236 / cols;
    let items = '';
    const placed = lines.map((l, i) => ({ l, i, row: Math.floor(i / cols), col: i % cols })).sort((a, b) => b.row - a.row);
    for (const p of placed) {
      const rot = ((p.i * 53) % 9) - 4, x = 42 + p.col * cw + (cw - 44) / 2 + (p.row % 2 ? 8 : 0), y = 100 - p.row * 30;
      const grew = (prevQty[p.l.id] || 0) < p.l.qty && !opts.still;
      items += `<g class="tok${grew ? ' new' : ''}"><use href="#ic-${p.l.kind}" x="${x}" y="${y}" width="44" height="44" transform="rotate(${rot} ${x + 22} ${y + 22})"/>
        ${p.l.qty > 1 ? `<g transform="translate(${x + 34} ${y + 6})"><rect x="-11" y="-9" width="24" height="17" rx="8.5" fill="${C.ivory}" stroke="${C.palm}" stroke-width="1.4"/><text x="1" y="4" text-anchor="middle" font-family="Manrope,system-ui,sans-serif" font-size="11" font-weight="800" fill="${C.palm}">×${p.l.qty}</text></g>` : ''}</g>`;
    }
    const stamps = summary.producerIds.slice(0, 5).map((pid, i) => {
      const nm = (opts.names && opts.names[pid]) || pid, w = String(nm).replace(/\(.*?\)/g, '').trim().split(/\s+/), ini = ((w[0] || '?')[0] + (w[1] ? w[1][0] : '')).toUpperCase();
      const x = 52 + i * 30 - (i > 1 ? 0 : 0);
      return `<g class="stamp" transform="translate(${i < 2 ? 56 + i * 32 : 200 + (i - 2) * 32} 178) rotate(${(i * 7) % 11 - 5})"><circle r="12" fill="none" stroke="${C.date}" stroke-width="1.6" stroke-dasharray="2 1.5"/><text y="4" text-anchor="middle" font-family="Manrope,system-ui,sans-serif" font-size="10" font-weight="800" fill="${C.date}">${esc(ini)}</text><title>${esc(nm)}</title></g>`;
    }).join('');
    const n = summary.items;
    return `<svg class="liwabox" viewBox="0 0 320 230" role="img" aria-label="${esc(n ? `Your Liwa Box: ${n} item${n === 1 ? '' : 's'} (${summary.lines.length} product${summary.lines.length === 1 ? '' : 's'}) from ${summary.producers} producer${summary.producers === 1 ? '' : 's'}` : 'Your Liwa Box is empty')}">
      <ellipse cx="160" cy="214" rx="132" ry="9" fill="${C.olive}" opacity=".12"/>
      <path d="M30,78 L60,40 H260 L290,78 Z" fill="${C.kraftDk}"/>
      <path d="M30,78 H290 V150 H30 Z" fill="#5B3418"/>
      <path d="M60,40 L30,78 H44 L70,46 Z M260,40 L290,78 H276 L250,46 Z" fill="#8B5E30" opacity=".6"/>
      ${items}
      <path d="M22,146 H298 L290,206 a6,6 0 0 1 -6,5 H36 a6,6 0 0 1 -6,-5 Z" fill="${C.kraft}"/>
      <path d="M22,146 H298 v6 H22 Z" fill="${C.kraftDk}"/>
      <rect x="150" y="146" width="20" height="65" fill="${C.palm}"/>
      ${stamps}
      <g transform="translate(160,182)"><circle r="22" fill="${C.ivory}" stroke="${C.palm}" stroke-width="2"/><use href="#star8" x="-17" y="-17" width="34" height="34" color="${C.gold}"/>
        <text y="-2" text-anchor="middle" font-family="'Playfair Display',Georgia,serif" font-size="11" font-weight="600" fill="${C.palm}">Liwa</text><text y="10" text-anchor="middle" font-family="Manrope,system-ui,sans-serif" font-size="8" font-weight="800" fill="${C.date}" letter-spacing="1">BOX</text></g>
      ${extra > 0 ? `<text x="282" y="140" text-anchor="end" font-family="Manrope,system-ui,sans-serif" font-size="11" font-weight="800" fill="#F3E3C3">+${extra} more</text>` : ''}
      ${n ? '' : `<text x="160" y="118" text-anchor="middle" font-family="Manrope,system-ui,sans-serif" font-size="12" fill="#E9D7B8">Add products below</text>`}
    </svg>`;
  }

  /**
   * Living Oasis: one palm per producer. Height grows with that producer's real participation in
   * this dataset (active reservations that include their products + interest boxes). Not a real tree.
   * items = [{id, name, n}] ; each palm is a button-like link (data-producer) to the profile.
   */
  function oasis(items) {
    const W = 360, H = 200, n = items.length;
    const water = `<ellipse cx="180" cy="176" rx="110" ry="12" fill="#9CC3B4" opacity=".55"/><path d="M90 176 q20 -4 40 0 M200 178 q20 -4 40 0" stroke="#F8F3E9" stroke-width="1.5" fill="none" opacity=".8"/>`;
    const dunes = `<path d="M0 160 Q90 128 180 150 T360 140 V200 H0 Z" fill="${C.dune1}"/><path d="M0 182 Q120 160 240 178 T360 172 V200 H0 Z" fill="${C.dune2}"/>`;
    if (!n) return `<svg class="oasis" viewBox="0 0 ${W} ${H}" role="img" aria-label="An empty oasis waiting for its first producer">${dunes}${water}<text x="180" y="110" text-anchor="middle" font-family="'Playfair Display',Georgia,serif" font-style="italic" font-size="15" fill="${C.palm}">Waiting for the first producer</text></svg>`;
    const max = Math.max(1, ...items.map(i => i.n));
    const palms = items.slice(0, 12).map((it, i) => {
      const k = Math.min(12, n), x = 30 + (k === 1 ? 150 : i * (300 / (k - 1))), base = 168 - (i % 2) * 6;
      const h = 36 + Math.round(70 * Math.sqrt(it.n / max)) * (it.n ? 1 : 0);
      return `<g class="opalm" data-producer="${esc(it.id)}" tabindex="0" role="button" aria-label="${esc(it.name)}: ${it.n} participation${it.n === 1 ? '' : 's'}. Open profile">${palm(x, base, h, { lean: (i % 3 - 1) * 8, fruit: it.n ? 'rutab' : null })}<text x="${x}" y="${base + 14}" text-anchor="middle" font-family="Manrope,system-ui,sans-serif" font-size="9" font-weight="800" fill="${C.olive}">${it.n}</text></g>`;
    }).join('');
    return `<svg class="oasis" viewBox="0 0 ${W} ${H}" role="group" aria-label="Living Oasis: one palm per producer">${dunes}${water}${palms}</svg>`;
  }

  /** Pack, Seal & Join: the closed, sealed box (after a reservation has really been saved). */
  function sealedBox(ref, producers) {
    return `<svg class="sealbox" viewBox="0 0 320 230" role="img" aria-label="Sealed Liwa Box, reference ${esc(ref)}, ${producers} producer${producers === 1 ? '' : 's'}">
      <ellipse cx="160" cy="214" rx="132" ry="9" fill="${C.olive}" opacity=".12"/>
      <path d="M30,78 H290 V150 H30 Z" fill="#5B3418"/>
      <g class="lid"><path d="M22,70 H298 L290,148 H30 Z" fill="${C.kraftDk}"/><path d="M22,70 H298 v8 H22 Z" fill="#8B5E30"/></g>
      <path d="M22,146 H298 L290,206 a6,6 0 0 1 -6,5 H36 a6,6 0 0 1 -6,-5 Z" fill="${C.kraft}"/>
      <rect x="150" y="70" width="20" height="141" fill="${C.palm}"/>
      <g class="seal" transform="translate(160,140)"><circle r="34" fill="${C.gold}"/><use href="#star8" x="-30" y="-30" width="60" height="60" color="#A9843F"/><circle r="22" fill="${C.ivory}"/>
        <text y="-3" text-anchor="middle" font-family="'Playfair Display',Georgia,serif" font-size="15" font-weight="600" fill="${C.palm}">${producers}</text><text y="9" text-anchor="middle" font-family="Manrope,system-ui,sans-serif" font-size="6.5" font-weight="800" fill="${C.date}" letter-spacing=".5">PRODUCER${producers === 1 ? '' : 'S'}</text></g>
      <rect x="104" y="185" width="112" height="19" rx="2" fill="${C.ivory}"/><text x="160" y="198" text-anchor="middle" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="13" font-weight="700" fill="#5B3418" letter-spacing="2">${esc(ref)}</text>
    </svg>`;
  }

  /* ---------- From Palm to Home: the palm through the year ---------- */
  function seasonPalm(idx) {
    const sunY = [70, 52, 40, 32, 34][idx] || 60, sky = ['#EEF0EA', '#F4F1E4', '#F8EED8', '#FAE8C8', '#F9E4C2'][idx];
    const fr = [null, 'flower', 'green', 'khalal', 'rutab'][idx];
    return `<svg class="seasonpalm" viewBox="0 0 220 240" role="img" aria-label="Illustration of a date palm in the ${esc(LJstage(idx))} stage">
      <rect width="220" height="240" fill="${sky}" rx="0"/>
      <circle cx="166" cy="${sunY}" r="20" fill="${C.gold}" opacity=".85"/><circle cx="166" cy="${sunY}" r="30" fill="${C.gold}" opacity=".15"/>
      <path d="M0,200 C60,180 130,196 220,184 V240 H0Z" fill="${C.dune2}"/><path d="M0,214 C70,204 150,222 220,206 V240 H0Z" fill="${C.dune3}" opacity=".8"/>
      ${palm(96, 212, 150, { lean: 6, fruit: fr })}
      ${idx === 4 ? `<g transform="translate(176,206)">${van(null)}</g><rect x="20" y="194" width="24" height="16" fill="${C.kraft}" stroke="${C.kraftDk}"/><rect x="26" y="182" width="20" height="13" fill="${C.kraft}" stroke="${C.kraftDk}"/>` : ''}
      ${idx === 0 ? `<path d="M30,60 a12,12 0 1 0 14,-14 a9,9 0 1 1 -14,14z" fill="#D9D5C5"/>` : ''}
    </svg>`;
  }
  const LJstage = i => (root.LJ && root.LJ.HARVEST_STAGES[i] ? root.LJ.HARVEST_STAGES[i].name : 'seasonal').toLowerCase();

  /* ---------- Liwa Time Capsule (v1.2): a clay jar sealed with a palm-frond lid and a wax star. No painted words. ---------- */
  function capsule(opts) {
    opts = opts || {}; const sealed = opts.sealed !== false, k = nid('tc');
    return `<svg class="tc-art${opts.anim ? ' sealing' : ''}" viewBox="0 0 160 150" role="img" aria-label="${sealed ? 'Illustration: a clay jar sealed with a palm-frond lid' : 'Illustration: an opened clay jar'}">
      <defs><linearGradient id="${k}j" x1="0" x2="1"><stop offset="0" stop-color="${C.date}"/><stop offset=".55" stop-color="#C08A57"/><stop offset="1" stop-color="${C.dateDk}"/></linearGradient></defs>
      <ellipse cx="80" cy="138" rx="50" ry="7" fill="${C.dune3}" opacity=".45"/>
      <g class="tc-jar"><path d="M56,44 C40,58 34,82 40,108 C46,130 114,130 120,108 C126,82 120,58 104,44Z" fill="url(#${k}j)"/>
        <path d="M44,86 C66,94 94,94 116,86" stroke="${C.gold}" stroke-width="3" fill="none" opacity=".8"/>
        <path d="M46,98 C68,106 92,106 114,98" stroke="${C.ivory}" stroke-width="1.4" fill="none" opacity=".5" stroke-dasharray="3 4"/>
        <rect x="58" y="36" width="44" height="12" rx="4" fill="${C.dateDk}"/></g>
      ${sealed ? `<g class="tc-lid"><path d="M50,36 C62,22 98,22 110,36Z" fill="${C.leaf}"/>${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${56 + i * 9},34 L${60 + i * 8},${24 + Math.abs(2.5 - i) * 1.6}" stroke="${C.palm}" stroke-width="1.2"/>`).join('')}
        <path d="M80,24 C78,14 84,8 90,6" stroke="${C.palm}" stroke-width="2" fill="none"/></g>
        <g class="tc-seal" transform="translate(80,70)"><circle r="13" fill="#8E3B2A"/><circle r="9.5" fill="none" stroke="#B5573F" stroke-width="1.2"/><path d="M0,-6 L1.8,-1.8 L6,0 L1.8,1.8 L0,6 L-1.8,1.8 L-6,0 L-1.8,-1.8Z" fill="${C.gold}"/></g>`
      : `<g class="tc-lid open" transform="translate(112,18) rotate(24)"><path d="M-30,18 C-18,4 18,4 30,18Z" fill="${C.leaf}"/></g>
        <g><path d="M72,30 C70,16 76,10 82,8" stroke="${C.palm}" stroke-width="1.6" fill="none"/><rect x="64" y="14" width="34" height="22" rx="2" fill="${C.ivory}" stroke="${C.mute}" transform="rotate(-6 80 25)"/>
        <path d="M70,22 H92 M70,27 H88" stroke="${C.mute}" stroke-width="1.4" transform="rotate(-6 80 25)"/></g>`}
    </svg>`;
  }

  /* ---------- hero ---------- */
  function hero() {
    return `<svg class="hero-art" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration: palms of a Liwa oasis, dunes and a road leading to a distant city">
      <rect width="400" height="250" fill="${C.ivory}"/>
      <circle cx="300" cy="78" r="38" fill="${C.gold}" opacity=".9"/><circle cx="300" cy="78" r="56" fill="${C.gold}" opacity=".12"/><circle cx="300" cy="78" r="76" fill="${C.gold}" opacity=".06"/>
      <g transform="translate(360,146) scale(.62)" opacity=".55">${city('Abu Dhabi', false)}</g>
      <path d="M-10,170 C70,128 150,150 220,140 S330,120 410,140 V260 H-10Z" fill="${C.dune1}"/>
      <path d="M-10,196 C90,164 190,190 280,172 S370,170 410,176 V260 H-10Z" fill="${C.dune2}"/>
      ${[0, 1, 2, 3].map(i => `<path d="M${-10 + i * 6},${206 + i * 9} C110,${186 + i * 9} 220,${212 + i * 7} 410,${190 + i * 9}" stroke="${C.date}" stroke-width=".8" fill="none" opacity=".22"/>`).join('')}
      <path d="M120,214 C200,200 260,186 300,168 S352,150 366,150" stroke="${C.road}" stroke-width="9" stroke-linecap="round" fill="none"/>
      <path d="M120,214 C200,200 260,186 300,168 S352,150 366,150" stroke="${C.ivory}" stroke-width="1.2" stroke-dasharray="5 6" fill="none"/>
      <g transform="translate(236,190) rotate(-14) scale(.95)">${van(null)}</g>
      <ellipse cx="70" cy="222" rx="70" ry="10" fill="#BFD3C3" opacity=".8"/>
      ${palm(46, 224, 118, { lean: -12, fruit: 'rutab' })}${palm(92, 226, 96, { lean: 14, fruit: 'khalal', angles: [-162, -130, -98, -62, -30, 2, 20] })}${palm(14, 230, 70, { lean: 6, angles: [-150, -110, -64, -24, 8] })}${palm(128, 228, 54, { lean: -4, angles: [-150, -105, -60, -18, 12] })}
    </svg>`;
  }
  const logo = () => `<svg class="logo" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><circle cx="20" cy="20" r="19" fill="${C.palm}"/><path d="M8 29 C15 25 25 25 32 29" stroke="${C.gold}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M20 27 C20.4 22 20.6 18 20 14" stroke="${C.ivory}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M20 14 C16 10 11 10.5 9 13 C13 12.4 16.5 12.8 20 14Z M20 14 C24 10 29 10.5 31 13 C27 12.4 23.5 12.8 20 14Z M20 14 C18 10 15 8 11.5 8 C14.5 9.4 17 11.4 20 14Z M20 14 C22 10 25 8 28.5 8 C25.5 9.4 23 11.4 20 14Z" fill="${C.ivory}"/></svg>`;
  /** Initials tile for a producer. An illustration, not a photo. */
  function monogram(name) {
    const w = String(name || '?').replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean);
    const ini = ((w[0] || '?')[0] + (w[1] ? w[1][0] : '')).toUpperCase();
    return `<svg class="mono" viewBox="0 0 56 56" aria-hidden="true" focusable="false"><rect width="56" height="56" rx="6" fill="${C.palm}"/><use href="#star8" x="4" y="4" width="48" height="48" color="${C.gold}" opacity=".55"/><text x="28" y="34" text-anchor="middle" font-family="'Playfair Display',Georgia,serif" font-size="18" font-weight="600" fill="${C.ivory}">${esc(ini)}</text></svg>`;
  }

  root.LiwaArt = { C, SYMBOLS, icon, productArt, route, placeRoute, box, sealedBox, oasis, seasonPalm, capsule, hero, logo, monogram, palm, van, city };
})(window);
