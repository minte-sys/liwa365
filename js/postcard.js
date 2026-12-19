/*
 * Liwa365 v1.1 "Living Postcard": a keepsake picture of your box's journey, to save or share.
 * Privacy by design: it never contains your reservation code, token, private link or any personal detail.
 * It shows the city, the products, the makers and the run's honest status (not confirmed until approved).
 * Drawn as SVG; "Save picture" turns it into a PNG on this device (nothing is uploaded).
 */
(function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isAr = () => !!(root.LiwaLang && root.LiwaLang.site && root.LiwaLang.site() === 'ar');
  const T = s => (root.LiwaSite && root.LiwaSite.t ? root.LiwaSite.t(s) : s);
  const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

  /**
   * d = {city, pct, status, products:[names], makers:[names]}. Only these fields are used, so nothing private can leak in.
   */
  function svg(d) {
    const ar = isAr(), W = 1200, H = 800;
    const dir = ar ? ' direction="rtl"' : '';
    const tx = ar ? 560 : 660, ta = 'start'; // in Arabic, direction=rtl makes "start" the right edge
    const hero = root.LiwaScene ? root.LiwaScene.hero().replace('<svg class="hero-art hero3"', `<svg x="${ar ? 630 : 30}" y="30" width="540" height="740"`).replace(/ role="img" aria-label="[^"]*"/, '') : '';
    const title = ar ? 'مِن ليوا، مع الحب.' : 'From Liwa, with love.';
    const runLine = ar ? `رحلة ليوا ← ${T(d.city)}` : `Liwa → ${d.city} run`;
    const items = (d.products || []).slice(0, 4).map(p => clip(T(p), 34));
    const more = (d.products || []).length > 4 ? (ar ? `و${d.products.length - 4} أخرى` : `and ${d.products.length - 4} more`) : '';
    const makers = (d.makers || []).slice(0, 3).map(m => clip(T(m), 38));
    const status = ar ? `${d.pct}% من الهدف التقديري · لم تتأكد بعد` : `${d.pct}% of the estimated target · not confirmed yet`;
    const fine = ar ? 'رسم توضيحي. ليس تأكيدًا للتوصيل. لا يحتوي على رمز الحجز.' : 'Illustration. Not a delivery confirmation. Contains no reservation code.';
    const L = (y, s, size, opts = '') => `<text x="${tx}" y="${y}" text-anchor="${ta}"${dir} font-size="${size}" ${opts}>${esc(s)}</text>`;
    let y = 350;
    const lines = [
      L(330, runLine, 30, 'font-family="Manrope,Segoe UI,system-ui,sans-serif" font-weight="800" fill="#214E3B"'),
      ...items.map(s => (y += 44, L(y, (ar ? '\u200F' : '') + '• ' + s, 26, 'font-family="Manrope,Segoe UI,system-ui,sans-serif" fill="#3A2A18"'))),
      more ? (y += 40, L(y, more, 22, 'font-family="Manrope,Segoe UI,system-ui,sans-serif" fill="#6B5A3A"')) : '',
      makers.length ? (y += 54, L(y, ar ? 'من صنع:' : 'Made by:', 20, 'font-family="Manrope,Segoe UI,system-ui,sans-serif" fill="#8A6A3A" font-weight="700"')) : '',
      ...makers.map(m => (y += 32, L(y, m, 22, 'font-family="Manrope,Segoe UI,system-ui,sans-serif" fill="#6B3A1E" font-weight="700"')))
    ].join('');
    const stampX = ar ? 70 : 1010;
    return `<svg xmlns="http://www.w3.org/2000/svg" class="postcard-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(title + ' ' + runLine + '. ' + status)}" data-noi18n="">
      <defs><linearGradient id="pcpaper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBF6EC"/><stop offset="1" stop-color="#F1E6D0"/></linearGradient>
        <pattern id="pcair" width="40" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="20" height="16" fill="#B5432F"/><rect x="20" width="20" height="16" fill="#214E3B"/></pattern></defs>
      <rect width="${W}" height="${H}" fill="url(#pcair)"/><rect x="12" y="12" width="${W - 24}" height="${H - 24}" fill="url(#pcpaper)"/>
      <rect x="30" y="30" width="540" height="740" fill="#F6E7CB" transform="translate(${ar ? 600 : 0} 0)"/>${hero}
      <path d="M600,90 V710" stroke="#D8C7A6" stroke-width="2"/>
      <g transform="translate(${stampX} 50)"><rect width="120" height="150" fill="#FFFDF8" stroke="#C5A059" stroke-width="3" stroke-dasharray="6 5"/><rect x="12" y="12" width="96" height="104" fill="#214E3B"/>
        <g transform="translate(60 92)">${root.LiwaScene ? root.LiwaScene.palm(0, 0, 70, { seed: 4, flat: '#C5A059' }) : ''}</g>
        <text x="60" y="138" text-anchor="middle" font-family="Manrope,system-ui,sans-serif" font-size="15" font-weight="800" fill="#214E3B" letter-spacing="2">LIWA365</text></g>
      <g transform="translate(${ar ? 280 : 900} 140)" opacity=".55" fill="none" stroke="#6B3A1E" stroke-width="2.5"><circle r="54"/><circle r="44"/><path d="M60,-14 q20,-10 40,0 t40,0 t40,0 M60,0 q20,-10 40,0 t40,0 t40,0 M60,14 q20,-10 40,0 t40,0 t40,0"/>
        <text y="-8" text-anchor="middle" font-family="Manrope,system-ui,sans-serif" font-size="13" font-weight="800" fill="#6B3A1E" stroke="none" letter-spacing="1">${ar ? 'ليوا' : 'LIWA'}</text><text y="14" text-anchor="middle" font-family="Manrope,system-ui,sans-serif" font-size="11" font-weight="700" fill="#6B3A1E" stroke="none">${ar ? 'الظفرة' : 'AL DHAFRA'}</text></g>
      <text x="${tx}" y="270" text-anchor="${ta}"${dir} font-family="'Playfair Display',Georgia,serif" font-style="italic" font-size="54" fill="#214E3B">${esc(title)}</text>
      ${lines}
      <g transform="translate(0 ${Math.min(690, Math.max(y + 64, 600))})"><rect x="${ar ? 50 : 650}" y="-34" width="510" height="52" rx="26" fill="#FFF8EA" stroke="#C5A059" stroke-width="2"/>
        <text x="${ar ? 530 : 684}" y="0" text-anchor="${ta}"${dir} font-family="Manrope,Segoe UI,system-ui,sans-serif" font-size="19" font-weight="800" fill="#6B3A1E">${esc(status)}</text></g>
      <text x="${tx}" y="740" text-anchor="${ta}"${dir} font-family="Manrope,Segoe UI,system-ui,sans-serif" font-size="16" fill="#6B5A3A">${esc(fine)}</text>
    </svg>`;
  }
  /** Turn the postcard into a PNG on this device and offer it as a download. Falls back to the SVG file. */
  function save(svgText, name = 'liwa365-postcard') {
    const dl = (href, ext) => { const a = document.createElement('a'); a.href = href; a.download = `${name}.${ext}`; document.body.appendChild(a); a.click(); setTimeout(() => { a.remove(); if (href.startsWith('blob:')) URL.revokeObjectURL(href); }, 1500); };
    const blob = new Blob([svgText], { type: 'image/svg+xml' }), url = URL.createObjectURL(blob);
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement('canvas'); c.width = 1200; c.height = 800; c.getContext('2d').drawImage(img, 0, 0, 1200, 800); URL.revokeObjectURL(url);
          c.toBlob(b => { if (b) { dl(URL.createObjectURL(b), 'png'); resolve('png'); } else { dl(URL.createObjectURL(blob), 'svg'); resolve('svg'); } }, 'image/png');
        } catch (e) { dl(url, 'svg'); resolve('svg'); }
      };
      img.onerror = () => { dl(url, 'svg'); resolve('svg'); };
      img.src = url;
    });
  }
  root.LiwaPostcard = { svg, save };
})(typeof window !== 'undefined' ? window : globalThis);
