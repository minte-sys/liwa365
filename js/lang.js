/*
 * Liwa365 language choice, shared by the website (Arabic / English) and the "Ask Liwa" helper
 * (Arabic / English / Hindi). Loaded in <head> so the page starts in the right direction.
 *
 * Order: ?lang=en|ar|hi in the link (wins, for links shared with judges) > the visitor's saved
 * choice > Arabic (default). Hindi is available in the helper and read-aloud only; with Hindi
 * chosen, the website screens are shown in English.
 * Switch the whole feature off by setting window.LIWA_FEATURES = { languages: false } in
 * config.js, or by deleting this script line: everything then stays in English.
 */
(function (root) {
  'use strict';
  const KEY = 'liwa365_lang', LANGS = ['ar', 'en', 'hi'], DEFAULT = 'ar';
  const F = root.LIWA_FEATURES || {};
  const ON = !(F.languages === false || F.languages === 'off');
  let fromUrl = null;
  try { const q = new URLSearchParams(location.search).get('lang'); if (LANGS.includes(q)) fromUrl = q; } catch (e) {}
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  let lang = !ON ? 'en' : (fromUrl || (LANGS.includes(saved) ? saved : DEFAULT));
  const subs = [];
  const site = () => (lang === 'ar' ? 'ar' : 'en');
  function apply() {
    const h = document.documentElement;
    h.lang = site(); h.dir = site() === 'ar' ? 'rtl' : 'ltr';
  }
  function set(l, opts) {
    if (!ON || !LANGS.includes(l) || l === lang) return;
    lang = l; try { localStorage.setItem(KEY, l); } catch (e) {}
    apply(); subs.forEach(f => { try { f(lang, opts || {}); } catch (e) {} });
  }
  apply();
  // v1.0: in Arabic, keep the page invisible for the moment before js/i18n-site.js swaps our English wording,
  // so text does not jump (layout shift). A safety timer shows it anyway if that script never runs.
  if (site() === 'ar') { document.documentElement.classList.add('i18n-pending'); setTimeout(() => document.documentElement.classList.remove('i18n-pending'), 2500); }
  root.LiwaLang = { get: () => lang, site, set, on: f => subs.push(f), enabled: ON, LANGS };
})(window);
