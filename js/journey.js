/*
 * Liwa365: presentation rules for the visitor experience (no DOM, no money maths of its own).
 * Every number shown on the journey, box and receipt comes from js/finance.js (LF) through these
 * helpers, so the visitor screens and the producer dashboard can never disagree.
 * Used by js/app.js and tested in tests/journey.test.js.
 */
(function (root) {
  const LFX = (typeof module !== 'undefined') ? require('./finance.js') : root.LF;

  /* Where the delivery marker sits on the illustrated route (0 = Liwa, 1 = destination city).
     The first 80 % of the road is the money: estimated contribution towards the trip target.
     At 80 % there is a gate. Reaching the gate does NOT unlock the city: only producer approval,
     customer reconfirmation and scheduling move the marker beyond it. */
  const GATE = 0.8;
  const BEYOND_GATE = { reconfirmation: 0.86, approved: 0.92, scheduled: 1, completed: 1 };
  const APPROACHING = 0.75;

  /**
   * Honest visitor-facing state of a run.
   * run: {status}; a: analysis from LF.analyseRun (or the shared database's public progress):
   *   {orders, progress (0..1), breakEven, additionalOrders}
   */
  function journeyState(run, a) {
    a = a || {};
    const progress = Math.max(0, Math.min(1, Number(a.progress) || 0));
    const pct = Math.floor(progress * 100 + 1e-9);
    const st = run && run.status;
    let key, label, tone;
    switch (st) {
      case 'cancelled': key = 'cancelled'; label = 'Cancelled'; tone = 'stop'; break;
      case 'completed': key = 'completed'; label = 'Completed'; tone = 'done'; break;
      case 'scheduled': key = 'scheduled'; label = 'Scheduled'; tone = 'done'; break;
      case 'approved': key = 'approved'; label = 'Approved · awaiting schedule'; tone = 'go'; break;
      case 'reconfirmation': key = 'reconfirmation'; label = 'Waiting for buyers to reconfirm'; tone = 'wait'; break;
      case 'producer_review': key = 'producer_review'; label = 'Awaiting producer review'; tone = 'wait'; break;
      default:
        if (a.breakEven) { key = 'target_reached'; label = 'Estimated target reached · awaiting producer review'; tone = 'wait'; }
        else if (progress >= APPROACHING) { key = 'approaching'; label = 'Almost enough orders to go ahead'; tone = 'warm'; }
        else { key = 'collecting'; label = 'Taking reservations'; tone = 'warm'; }
    }
    const LATE = ['reconfirmation', 'approved', 'scheduled', 'completed'];
    const past = s => LATE.includes(st) && LATE.indexOf(st) >= LATE.indexOf(s); // run has reached stage s
    let markerT = GATE * progress;
    if (a.breakEven && BEYOND_GATE[st] != null) markerT = BEYOND_GATE[st];
    if (st === 'cancelled') markerT = GATE * progress;
    const milestones = [
      { key: 'target', label: 'Estimated target', done: !!a.breakEven || past('reconfirmation') },
      { key: 'producer', label: 'Producer review', done: past('reconfirmation') },
      { key: 'reconfirm', label: 'You reconfirm', done: past('approved') },
      { key: 'approved', label: 'Approved', done: past('approved') },
      { key: 'scheduled', label: 'Scheduled', done: past('scheduled') }
    ];
    return {
      key, label, tone, pct, progress, markerT,
      gateOpen: past('reconfirmation') && !!a.breakEven,
      cityLit: st === 'scheduled' || st === 'completed',
      open: st === 'collecting' || st === 'producer_review',
      needsProducer: st === 'collecting' || st === 'producer_review',
      needsReconfirm: ['collecting', 'producer_review', 'reconfirmation'].includes(st),
      confirmedDelivery: st === 'scheduled' || st === 'completed',
      orders: a.orders || 0,
      additionalOrders: a.breakEven ? 0 : (a.additionalOrders == null ? null : a.additionalOrders),
      milestones
    };
  }

  /** One sentence for visitors: what has to happen before this run is real. */
  function nextStepText(j) {
    switch (j.key) {
      case 'collecting': case 'approaching':
        return j.additionalOrders != null && j.additionalOrders > 0
          ? `About ${j.additionalOrders} more similar order${j.additionalOrders === 1 ? '' : 's'} would reach the estimated target. Then the producer reviews it.`
          : 'More reservations are needed before the producer can review this run.';
      case 'target_reached': case 'producer_review': return 'The producer still has to check stock and decide. Nothing is confirmed yet.';
      case 'reconfirmation': return 'Customers are being asked to reconfirm. Only reconfirmed orders count for approval.';
      case 'approved': return 'Approved by the organiser. A date, driver and pickup point still have to be scheduled.';
      case 'scheduled': return 'Scheduled. Pay on pickup at the pickup point.';
      case 'completed': return 'This run has been completed.';
      case 'cancelled': return 'This run was cancelled. Nothing is owed.';
    }
    return '';
  }

  /* ---------------- Liwa Box ---------------- */
  /** Product family for the illustration only (never used for money). */
  function productKind(name) {
    const n = String(name || '').toLowerCase();
    if (/stuffed|almond/.test(n)) return 'stuffed';
    const c = LFX.categoryOf(name);
    return c === 'other' ? 'gift' : c;
  }

  /**
   * Summary of the box being built. Prices come from the product catalogue; the total uses
   * LF.orderFigures (the same function the producer dashboard uses for sales).
   * producers = DISTINCT producer IDs among selected products, not the number of products.
   */
  function boxSummary(cart, products) {
    const lines = [];
    for (const [id, q] of Object.entries(cart || {})) {
      if (!q) continue;
      const p = (products || []).find(x => x.id === id); if (!p) continue;
      lines.push({ id, qty: q, name: p.name, price: p.price, producerId: p.producerId, kind: productKind(p.name), lineTotal: Math.round(q * p.price * 100) / 100 });
    }
    const items = lines.reduce((t, l) => t + l.qty, 0);
    const producerIds = [...new Set(lines.map(l => l.producerId))];
    const total = LFX.orderFigures(cart || {}, products || [], 0).sales;
    const maxItems = 30; // same cap as LF.validateItems
    return { lines, items, producers: producerIds.length, producerIds, total, maxItems, fill: Math.min(1, items / maxItems) };
  }

  /* ---------------- From Palm to Home ---------------- */
  const HARVEST_STAGES = [
    { key: 'winter', name: 'Winter', when: 'Sep – Jan', title: 'Discover and register interest',
      text: 'Festival season. You meet producers and say what you would like from the next harvest. Palms rest after the last harvest and are pruned and cleaned.' },
    { key: 'spring', name: 'Spring', when: 'Feb – Apr', title: 'Pollination and fruit set',
      text: 'Farmers pollinate the female palms by hand, usually in February and March. Small green fruit (hababouk, then kimri) starts to form.' },
    { key: 'early', name: 'Early summer', when: 'May', title: 'Fruit grows and colours',
      text: 'Bunches are thinned and supported. Fruit swells and turns yellow or red (the khalal stage).' },
    { key: 'harvest', name: 'Harvest', when: 'Jun', title: 'Rutab ripens; producers confirm',
      text: 'Fruit softens into rutab, starting with early varieties. Only now can a producer confirm what they will actually have, and at what price.' },
    { key: 'fulfil', name: 'Fulfilment', when: 'Jul – Aug', title: 'Shared city runs',
      text: 'If enough people reconfirm, a shared run can carry fresh rutab to your city. The Liwa Dates Festival usually takes place in July.' }
  ];
  /** Calendar position (not a farm report). month: 1..12 */
  function harvestStageIndex(month) {
    const m = Number(month);
    if ([2, 3, 4].includes(m)) return 1;
    if (m === 5) return 2;
    if (m === 6) return 3;
    if ([7, 8].includes(m)) return 4;
    return 0;
  }
  /** Status of one saved pledge, in plain words. */
  function pledgeStatusText(status) {
    return { interest: 'Interest registered · not an order', withdrawn: 'Withdrawn', converted: 'Turned into a reservation' }[status] || 'Not found in the current data';
  }

  /* ---------------- sharing ---------------- */
  function shareText(run, j, url) {
    return `Liwa365 · shared run Liwa → ${run.city}\n${j.pct}% of the estimated target reached · ${j.label}.\n` +
      `It only goes ahead if enough people join, the producer approves and everyone reconfirms. Nothing to pay now.\n${url}`;
  }
  /** Short public reference for a reservation or pledge ID (first 8 characters, upper case). */
  const refOf = id => String(id || '').slice(0, 8).toUpperCase();
  function findByRef(list, ref) {
    const r = String(ref || '').trim().toUpperCase().replace(/[^0-9A-Z-]/g, '');
    if (r.length < 8) return null; // references are always 8 characters
    return (list || []).find(x => refOf(x.id) === r.slice(0, 8)) || null;
  }

  /* ---------------- moving My Box to another browser ----------------
   * Telegram, Instagram and WhatsApp open links in their own browser, which keeps its own storage. A reservation
   * made there is invisible in Safari or Chrome. The private link carries the reservation's ID and its secret key
   * (and the items, which the shared database keeps private), so opening it in another browser adds the
   * reservation to My Box there, with the same right to cancel or reconfirm. Anyone with the link has that right. */
  function keepLink(base, mode, m, lang) {
    const items = Object.entries(m.items || {}).filter(([, q]) => q > 0).map(([id, q]) => encodeURIComponent(id) + '*' + q).join(',');
    return base + '?mode=' + (mode === 'pilot' ? 'pilot' : 'demo') + (lang === 'ar' || lang === 'en' ? '&lang=' + lang : '') + '#keep=' + encodeURIComponent(m.id) + '~' + m.tok + (items ? '~' + items : '');
  }
  /** Read a private link (or just the part after #keep=). Returns {id, tok, items, mode} or null. */
  function parseKeep(text) {
    const s = String(text || '').trim();
    const k = /#?keep=([^\s#]+)/.exec(s); if (!k) return null;
    const parts = k[1].split('~'); if (parts.length < 2) return null;
    let id; try { id = decodeURIComponent(parts[0]).toLowerCase(); } catch (e) { return null; }
    const tok = parts[1].toLowerCase();
    if (!id || !/^[0-9a-f]{16,128}$/i.test(tok)) return null;
    const items = {};
    if (parts[2]) for (const x of parts[2].split(',')) { const m = /^(.+)\*(\d{1,2})$/.exec(x); if (!m) continue; try { items[decodeURIComponent(m[1])] = +m[2]; } catch (e) {} }
    const md = /[?&]mode=(pilot|demo)\b/.exec(s);
    return { id, tok, items, mode: md ? md[1] : null };
  }
  /** Telegram, Instagram, Facebook, WhatsApp, Snapchat, TikTok, LinkedIn and Android web views (best effort: not every app says so). */
  const IN_APP = /\b(Telegram|Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Snapchat|TikTok|musical_ly|BytedanceWebview|LinkedInApp|Line\/|MicroMessenger)\b|; wv\)/i;
  const inAppBrowser = ua => IN_APP.test(String(ua || ''));

  /** The REKO-style pickup card for one reservation: where, when, what, confirmed? Plain words, no money maths.
   *  res: {status} or null when unknown; run: {status, pickup, date, time, proposed}. */
  function pickupState(res, run) {
    const st = res ? res.status : 'unknown', rs = run ? run.status : 'unknown';
    if (st === 'cancelled') return { key: 'cancelled', confirmed: false, text: 'You cancelled this reservation. Nothing to collect and nothing to pay.' };
    if (rs === 'cancelled') return { key: 'run_cancelled', confirmed: false, text: 'This run was cancelled. Nothing to collect and nothing to pay.' };
    if (rs === 'completed') return { key: 'completed', confirmed: true, text: 'This run is completed.' };
    if (rs === 'scheduled') return st === 'reconfirmed' ? { key: 'confirmed', confirmed: true, text: 'Yes. Your pickup is confirmed. Come to the place and time above and pay on pickup.' }
      : { key: 'not_reconfirmed', confirmed: false, text: 'The run is scheduled, but you did not reconfirm, so your box may not be packed. Ask the organiser.' };
    if (rs === 'approved') return { key: 'approved', confirmed: false, text: st === 'reconfirmed' ? 'Almost. The organiser approved the run and is setting the final time.' : 'Not for you yet: you did not reconfirm in time.' };
    if (rs === 'reconfirmation') return st === 'reconfirmed' ? { key: 'waiting_org', confirmed: false, text: 'Not yet. You reconfirmed. Now the organiser approves the run.' }
      : { key: 'your_turn', confirmed: false, text: 'Not yet. Your turn: the run is going ahead, so please reconfirm below.' };
    if (rs === 'collecting' || rs === 'producer_review') return { key: 'collecting', confirmed: false, text: 'Not yet. The run still needs enough orders and the producer\'s approval. If it goes ahead, you will be asked to reconfirm.' };
    return { key: 'unknown', confirmed: false, text: 'Unknown. This run is not in the current data.' };
  }

  /* ---------------- order deadline (v0.8.1) ----------------
   * Orders close CUTOFF_DAYS days before the run, at 23:59 UAE time, unless the run has its own `ordersClose` date.
   * Shown as a countdown. In this version it is a stated deadline: the app and database do not refuse a reservation
   * after it; the organiser closes the run (moves it past producer review). */
  const CUTOFF_DAYS = 3;
  function orderCutoff(run) {
    if (!run) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(run.ordersClose || '')) return run.ordersClose;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(run.date || '')) return null;
    const d = new Date(run.date + 'T12:00:00+04:00'); d.setUTCDate(d.getUTCDate() - CUTOFF_DAYS);
    return d.toISOString().slice(0, 10);
  }
  const uaeDay = t => Math.floor((t.getTime() + 4 * 3600e3) / 86400e3);
  /** Countdown for runs that take reservations. Returns null for other stages. */
  function cutoffState(run, now) {
    if (!run || !['collecting', 'producer_review'].includes(run.status)) return null;
    const c = orderCutoff(run); if (!c) return null;
    now = now || new Date();
    const end = new Date(c + 'T23:59:59+04:00'), days = uaeDay(end) - uaeDay(now);
    if (now > end) return { key: 'passed', days: 0, date: c, text: 'Order deadline passed. The organiser decides whether late reservations still count.' };
    if (days === 0) return { key: 'today', days: 0, date: c, text: 'Orders close today at 23:59' };
    if (days === 1) return { key: 'soon', days: 1, date: c, text: 'Orders close tomorrow' };
    return { key: days <= 3 ? 'soon' : 'days', days, date: c, text: `Orders close in ${days} days` };
  }

  /* ---------------- "Remind me when rutab is in season" (v0.8.1) ----------------
   * Liwa365 collects no phone numbers and sends no messages. The reminder is saved on the visitor's own phone:
   * a calendar entry for 1 July (start of the rutab season) or a note they send to themselves on WhatsApp. */
  function seasonStart(now) {
    now = now || new Date();
    const y = new Date(now.getTime() + 4 * 3600e3).getUTCFullYear();
    const thisYear = new Date(y + '-07-01T09:00:00+04:00');
    return now < thisYear ? thisYear : new Date((y + 1) + '-07-01T09:00:00+04:00');
  }
  function seasonReminder(product, city, url, now) {
    const start = seasonStart(now), end = new Date(start.getTime() + 1800e3);
    const d = x => x.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const e = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
    const name = product ? product.name : 'Fresh Liwa rutab';
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Liwa365//Rutab reminder//EN', 'BEGIN:VEVENT',
      `UID:rutab-${start.getUTCFullYear()}-${product ? product.id : 'any'}@liwa365`, `DTSTAMP:${d(now || new Date())}`, `DTSTART:${d(start)}`, `DTEND:${d(end)}`,
      `SUMMARY:${e('Liwa rutab season: ' + name)}`,
      `DESCRIPTION:${e(`Reminder you saved from Liwa365${city ? ' for ' + city : ''}. Fresh rutab is usually picked from late June to August. This is not an order. Open Liwa365 to see if a run is taking reservations: ${url}`)}`,
      `URL:${url}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${e('Liwa rutab season')}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const text = `Reminder from Liwa365: fresh Liwa rutab (${name}) is usually in season from late June to August. Check for a run${city ? ' to ' + city : ''}: ${url}`;
    return { start, ics, whatsapp: 'https://wa.me/?text=' + encodeURIComponent(text), text };
  }

  /* ---------------- "Stay connected" (v1.0.2) ----------------
   * Liwa365 sends no messages. What it can do is tell the visitor the one next step for each reservation, and let
   * them save that step as a calendar alert on their own phone:
   *   - before the order deadline: "check this run" on the evening orders close (not a pickup, nothing confirmed);
   *   - only when the run is scheduled, the visitor reconfirmed, and it has a real date, time and pickup point:
   *     the pickup itself, in UAE time.
   * The files hold no reference, token or private link: only the public run link (#run=<id>). */
  const CITY_AR = { 'Abu Dhabi': 'أبوظبي', 'Al Ain': 'العين', 'Dubai': 'دبي', 'Sharjah / Northern Emirates': 'الشارقة / الإمارات الشمالية', 'Ruwais / Madinat Zayed': 'الرويس / مدينة زايد' };
  const cityIn = (c, ar) => (ar && CITY_AR[c]) || c;
  const ICS_ESC = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\r?\n/g, '\\n');
  const icsStamp = x => x.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  /** Public run link only: anything after '#' (for example a private #keep= link) is dropped. */
  function publicRunUrl(base, run) { return String(base || '').split('#')[0] + '#run=' + encodeURIComponent(run.id); }
  function hasPickupDetails(run) { return !!(run && /^\d{4}-\d{2}-\d{2}$/.test(run.date || '') && /^\d{2}:\d{2}$/.test(run.time || '') && String(run.pickup || '').trim() && !run.proposed); }
  /** The one next step for a reservation. key: check | wait | reconfirm | pickup | wait_details | ask_org | null */
  function followUp(res, run, now) {
    now = now || new Date();
    const st = res ? res.status : 'submitted', rs = run ? run.status : null;
    if (!run || st === 'cancelled' || rs === 'cancelled' || rs === 'completed') return null;
    if (rs === 'scheduled') return st !== 'reconfirmed' ? { key: 'ask_org' } : (hasPickupDetails(run) ? { key: 'pickup', date: run.date, time: run.time } : { key: 'wait_details' });
    if (rs === 'reconfirmation') return { key: st === 'reconfirmed' ? 'wait' : 'reconfirm' };
    if (rs === 'approved') return { key: st === 'reconfirmed' ? 'wait_details' : 'ask_org' };
    const c = orderCutoff(run);
    if (c && now < new Date(c + 'T18:00:00+04:00')) return { key: 'check', date: c };
    return { key: 'wait' };
  }
  function calFile(o) {
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Liwa365//Stay connected//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      `UID:${o.uid}@liwa365`, `DTSTAMP:${icsStamp(o.now || new Date())}`, `DTSTART:${icsStamp(o.start)}`, `DTEND:${icsStamp(o.end)}`,
      `STATUS:${o.status}`, `SUMMARY:${ICS_ESC(o.summary)}`, o.location ? `LOCATION:${ICS_ESC(o.location)}` : null,
      `DESCRIPTION:${ICS_ESC(o.description)}`, `URL:${o.url}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${ICS_ESC(o.summary)}`, `TRIGGER:${o.alarm}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n');
  }
  /** Calendar alert at 18:00 UAE on the day orders close. Not a pickup; nothing is confirmed. */
  function checkRunReminder(run, baseUrl, lang, now) {
    const c = orderCutoff(run); if (!c) return null;
    const start = new Date(c + 'T18:00:00+04:00'), end = new Date(start.getTime() + 900e3), url = publicRunUrl(baseUrl, run), ar = lang === 'ar';
    const summary = ar ? `تحقّق من رحلة ليوا إلى ${cityIn(run.city, true)}` : `Check the Liwa Run to ${run.city}`;
    const description = ar ? `تذكير حفظته من ليوا365. تُغلق الطلبات اليوم الساعة 23:59 بتوقيت الإمارات. هذا ليس موعد استلام ولم يُؤكَّد شيء بعد: افتح الرابط لترى إن وصلت الرحلة إلى هدفها. ليوا365 لا ترسل رسائل. ${url}`
      : `Reminder you saved from Liwa365. Orders close today at 23:59 UAE time. This is not a pickup and nothing is confirmed yet: open the link to see if the run reached its target. Liwa365 sends no messages. ${url}`;
    return { start, file: `liwa-run-${run.id}-check.ics`, ics: calFile({ uid: `check-${run.id}`, start, end, status: 'TENTATIVE', summary, description, url, alarm: 'PT0M', now }) };
  }
  /** Pickup entry. Only for a scheduled run with a real date, time and pickup point, and only if the visitor reconfirmed. */
  function pickupReminder(run, res, lines, baseUrl, lang, now) {
    const f = followUp(res, run, now); if (!f || f.key !== 'pickup') return null;
    const start = new Date(`${run.date}T${run.time}:00+04:00`), end = new Date(start.getTime() + 3600e3), url = publicRunUrl(baseUrl, run), ar = lang === 'ar';
    const what = (lines || []).map(l => `${l.qty} × ${l.name}`).join(', ');
    const summary = ar ? `استلام صندوق ليوا · ${cityIn(run.city, true)}` : `Collect your Liwa box · ${run.city}`;
    const description = ar ? `الرحلة مجدولة وقد أكّدت حجزك. ${what ? 'ما ستستلمه: ' + what + '. ' : ''}الدفع عند الاستلام. ${url}`
      : `The run is scheduled and you reconfirmed. ${what ? 'To collect: ' + what + '. ' : ''}Pay on pickup. ${url}`;
    return { start, file: `liwa-run-${run.id}-pickup.ics`, ics: calFile({ uid: `pickup-${run.id}`, start, end, status: 'CONFIRMED', summary, location: run.pickup, description, url, alarm: '-PT2H', now }) };
  }

  /* ---------------- Liwa Time Capsule (v1.2) ----------------
   * A note to yourself for the rutab season, kept ONLY in this browser (localStorage). Liwa365 never uploads it,
   * needs no account, email or phone, and the calendar file never contains the note, a reference or a token.
   * It never claims to monitor a tree or to guarantee availability: the ladder below says plainly which of
   * general season / producer listing / interest / reservation / purchase is actually true. */
  const CAPSULE_MAX = 5, CAPSULE_MSG = 280;
  function makeCapsule(o, now) {
    now = now || new Date();
    const msg = String(o.msg || '').replace(/\s+$/, '').slice(0, CAPSULE_MSG);
    if (!o.productId) throw new Error('Choose a product.');
    if (!o.city) throw new Error('Choose your city.');
    return { id: o.id, productId: o.productId, city: o.city, msg, pledgeId: o.pledgeId || null, createdAt: now.toISOString(), opensOn: seasonStart(now).toISOString() };
  }
  function capsuleState(c, now) {
    now = now || new Date();
    const open = new Date(c.opensOn), days = Math.max(0, uaeDay(open) - uaeDay(now));
    return { sealed: now < open, days, opensOn: open };
  }
  /** ctx: { product, pledge (from the data, or null), reservations: [{status, runStatus}] for this product on this phone } */
  function capsuleLadder(c, ctx) {
    const p = ctx.product, pl = ctx.pledge, rs = (ctx.reservations || []).filter(r => r.status !== 'cancelled' && r.runStatus !== 'cancelled');
    return [
      { key: 'season', on: true, text: 'General season: fresh rutab is usually picked from late June to August. This is the UAE calendar, not a report from a farm.' },
      { key: 'producer', on: !!(p && p.season === 'summer'), text: p && p.season === 'summer' ? 'The producer lists this product for the summer harvest. Price and quantity are confirmed only at harvest.' : 'No producer lists this product for the summer right now.' },
      { key: 'interest', on: !!(pl && pl.status !== 'withdrawn'), text: !c.pledgeId ? 'No interest registered. This capsule is only on your phone; producers do not see it.' : !pl ? 'Your interest was not found in the current data.' : pl.status === 'withdrawn' ? 'You withdrew your interest.' : pl.status === 'converted' ? 'Your interest became a reservation.' : 'You registered non-binding interest. It is not an order.' },
      { key: 'reservation', on: rs.length > 0, text: rs.length ? 'You have a reservation for this product on this phone.' : 'No reservation yet. Nothing is reserved for you.' },
      { key: 'purchase', on: false, text: 'No purchase. Liwa365 takes no payment; you pay the producer only at pickup.' }
    ];
  }
  function capsuleIcs(c, product, url, now, ar) {
    const start = new Date(c.opensOn), end = new Date(start.getTime() + 1800e3);
    const name = product ? product.name : (ar ? 'رطب ليوا' : 'Liwa rutab');
    const base = String(url || '').split('#')[0];
    const sum = ar ? `افتح كبسولة ليوا الزمنية: ${name}` : `Open your Liwa Time Capsule: ${name}`;
    const desc = ar ? `ختمت ملاحظة في ليوا365 لموسم الرطب (${cityIn(c.city, true)}). الملاحظة محفوظة على هذا الهاتف فقط؛ افتح ليوا365 في المتصفح نفسه لقراءتها. هذا ليس طلبًا ولا يضمن توفر المنتج. ${base}`
      : `You sealed a note in Liwa365 for the rutab season (${c.city}). The note stays on this phone only; open Liwa365 in the same browser to read it. This is not an order and availability is not guaranteed. ${base}`;
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Liwa365//Time capsule//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      `UID:capsule-${String(c.id).slice(0, 8)}-${start.getUTCFullYear()}@liwa365`, `DTSTAMP:${icsStamp(now || new Date())}`, `DTSTART:${icsStamp(start)}`, `DTEND:${icsStamp(end)}`,
      `SUMMARY:${ICS_ESC(sum)}`, `DESCRIPTION:${ICS_ESC(desc)}`, `URL:${base}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${ICS_ESC(sum)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    return ics;
  }

  const api = { CAPSULE_MAX, CAPSULE_MSG, makeCapsule, capsuleState, capsuleLadder, capsuleIcs, publicRunUrl, hasPickupDetails, followUp, checkRunReminder, pickupReminder, CUTOFF_DAYS, orderCutoff, cutoffState, seasonStart, seasonReminder, keepLink, parseKeep, inAppBrowser, pickupState, GATE, APPROACHING, journeyState, nextStepText, productKind, boxSummary, HARVEST_STAGES, harvestStageIndex, pledgeStatusText, shareText, refOf, findByRef };
  if (typeof module !== 'undefined') module.exports = api; else root.LJ = api;
})(typeof window !== 'undefined' ? window : globalThis);
