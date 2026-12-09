/*! Natcho shoppable magazine viewer v1. Page flip (wide screens): StPageFlip 2.0.7 (MIT, vendor/). Icons: Lucide (ISC). Font: Tajawal (OFL).
 * No cart calls: every product action is a plain link to the product page on natchostore.com. */
(function () {
  'use strict';
  if (window.__ntmMag) return; window.__ntmMag = 1;
  var CFG = window.NTM_CONFIG || {};
  if (/^(soon|hide)$/.test(new URLSearchParams(location.search).get('ntm_pending') || '')) CFG.pending = new URLSearchParams(location.search).get('ntm_pending');   // owner preview of both options
  var QS = new URLSearchParams(location.search);
  var DEBUG = QS.get('ntm_debug') === '1';
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FRAMED = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();
  var ON_STORE = /(^|\.)natchostore\.com$/.test(location.hostname);
  var NOW = (function () { var q = QS.get('ntm_now'); var d = q ? new Date(q + 'T12:00:00+03:00') : new Date(); return isNaN(d) ? new Date() : d; })();
  var ENTRY = { source: QS.get('utm_source') || (document.referrer ? 'referral' : 'direct'), medium: QS.get('utm_medium') || '' };
  var WIDE_MQ = window.matchMedia('(min-width: 900px)'), FLOWMODE = false;
  var ED = null, OFFERS = [], BYID = {}, SECS = [], app = document.getElementById('ntm-app');

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function sar(v) { if (v == null || isNaN(v)) return ''; return (Math.round(v * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function img(src, w) { return src && /^https:\/\/media\.zid\.store\//.test(src) ? 'https://img.zid.store/img/fit=scale-down,width=' + w + ',height=' + w + '/' + src : (src || ''); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  /* Lucide icons (ISC License, https://lucide.dev) */
  function lu(inner, cls) { return '<svg class="ntm-ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>'; }
  var I = {
    left: lu('<path d="m15 18-6-6 6-6"/>'), right: lu('<path d="m9 18 6-6-6-6"/>'), x: lu('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'),
    grid: lu('<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>'),
    share: lu('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>'),
    search: lu('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>'),
    bag: lu('<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>'),
    cal: lu('<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>'),
    info: lu('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>'),
    pkg: lu('<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>'),
    book: lu('<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>'),
    tap: lu('<path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>'),
    receipt: lu('<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>')
  };
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function dayMonth(iso) { var p = iso.split('-'); return +p[2] + ' ' + MONTHS[+p[1] - 1]; }
  function fullDate(iso) { var p = iso.split('-'); return +p[2] + ' ' + MONTHS[+p[1] - 1] + ' ' + p[0]; }

  /* ---------- tracking: dataLayer only (IDs not wired until the owner confirms them) ---------- */
  window.dataLayer = window.dataLayer || [];
  if (CFG.ga4Id && !ON_STORE && typeof window.gtag !== 'function') {   // standalone only: on natchostore.com the store's own GTM already runs
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', CFG.ga4Id, { linker: { domains: ['natchostore.com'] }, content_group: 'magazine' });
    var gs = document.createElement('script'); gs.async = true; gs.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CFG.ga4Id); document.head.appendChild(gs);
  }
  var dbgBox = null;
  function track(ev, p) {
    try {
      var o = { event: ev, magazine_id: ED && ED.id, magazine_view: WIDE_MQ.matches ? 'flip' : 'pager', magazine_host: ON_STORE ? 'store' : 'standalone', magazine_entry_source: ENTRY.source };
      for (var k in p) o[k] = p[k];
      if (o.ecommerce) window.dataLayer.push({ ecommerce: null });
      window.dataLayer.push(o);
      if (typeof window.gtag === 'function' && CFG.ga4Id) { var g = {}; for (var j in o) if (j !== 'event') g[j] = o[j]; window.gtag('event', ev, g); }
      if (DEBUG) {
        if (!dbgBox) { dbgBox = el('div', 'ntm-dbg'); dbgBox.setAttribute('aria-hidden', 'true'); document.body.appendChild(dbgBox); }
        dbgBox.insertBefore(el('div', '', esc(ev + ' ' + JSON.stringify(p || {}))), dbgBox.firstChild);
        console.log('[ntm]', ev, o);
      }
    } catch (e) {}
  }
  function gaItem(o) {
    return { item_id: o.kind === 'single' ? o.hk_sku : o.id, item_name: o.title, item_category: secOf(o).title, item_variant: o.kind, price: o.price,
      discount: o.old ? Math.round((o.old - o.price) * 100) / 100 : 0, promotion_id: ED.id, promotion_name: ED.name, creative_slot: o.id };
  }
  function withUtm(u, content) {
    if (ON_STORE || !u) return u;
    try { var x = new URL(u); x.searchParams.set('utm_source', ENTRY.source === 'direct' || ENTRY.source === 'referral' ? 'magazine' : ENTRY.source);
      x.searchParams.set('utm_medium', ENTRY.medium || 'magazine'); x.searchParams.set('utm_campaign', 'magazine_' + ED.id); if (content) x.searchParams.set('utm_content', content); return x.toString(); } catch (e) { return u; }
  }
  function leave(u) { if (FRAMED) { var w = window.open(u, '_blank', 'noopener'); if (!w) location.href = u; } else location.href = u; }

  /* ---------- state ---------- */
  function phase() {
    var from = new Date(ED.valid_from + 'T00:00:00+03:00'), to = new Date(ED.valid_to + 'T23:59:59+03:00');
    if (NOW < from) return { k: 'soon', days: Math.ceil((from - NOW) / 864e5) };
    if (NOW > to) return { k: 'over' };
    return { k: 'on', left: Math.ceil((to - NOW) / 864e5) };
  }
  function chipHTML() {
    var p = phase();
    if (p.k === 'soon') return '<span class="ntm-chip"><i></i><span class="ntm-chip-l">عروض 2027 </span>من <bdi>' + dayMonth(ED.valid_from) + '</bdi> لحد <bdi>' + dayMonth(ED.valid_to) + '</bdi></span>';
    if (p.k === 'over') return '<span class="ntm-chip"><i></i>انتهت عروض هذا العدد</span>';
    if (p.left <= 3) return '<span class="ntm-chip ntm-urgent"><i></i>' + (p.left <= 1 ? 'آخر يوم للعروض' : 'باقي <bdi>' + p.left + '</bdi> أيام على نهاية العروض') + '</span>';
    return '<span class="ntm-chip"><i></i>العروض سارية لحد <bdi>' + dayMonth(ED.valid_to) + '</bdi></span>';
  }
  function isLive(o) { return o.status === 'live' && !!o.url; }
  function secOf(o) { for (var i = 0; i < SECS.length; i++) if (SECS[i].id === o.section) return SECS[i]; return SECS[0]; }
  function secOffers(id) { return OFFERS.filter(function (o) { return o.section === id && (isLive(o) || CFG.pending !== 'hide'); }).sort(function (a, b) { return (isLive(b) - isLive(a)) || (OFFERS.indexOf(a) - OFFERS.indexOf(b)); }); }
  function nOffers(n) { return n === 1 ? 'عرض واحد' : n === 2 ? 'عرضين' : n <= 10 ? n + ' عروض' : n + ' عرض'; }
  function visibleCount() { return OFFERS.filter(function (o) { return isLive(o) || CFG.pending !== 'hide'; }).length; }
  function liveCount() { return OFFERS.filter(isLive).length; }

  /* ---------- editorial fragments (design rounds d1+: cut-outs, price stamps, openers, shelves) ---------- */
  var ISS = {};
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  var MOBNO = null;   // section id -> mobile screen number (pager) ; null in the flipbook
  function pageNo(s) { return MOBNO && MOBNO[s.id] ? MOBNO[s.id] : s.page; }
  function secNo(s) { return pad2(SECS.indexOf(s) + 1); }
  function secMax(s) { return secOffers(s.id).reduce(function (m, o) { return Math.max(m, o.save_pct || 0); }, 0); }
  function dekHTML(s) { return esc(s.dek || s.sub || '').replace(/\s\{max\}%/, '\u00a0{max}%').replace('{max}%', '<bdi>' + secMax(s) + '%</bdi>'); }
  function srcOf(it, w) { return (w <= 420 && it.cut_s) || it.cut || img(it.img, w); }   // 360px cut-outs for shelves/thumbnails, 720px for heroes
  function fig(o, w, eager) {
    var ld = eager ? ' fetchpriority="high"' : ' loading="lazy"';
    if (o.kind !== 'bundle' && (o.cut || o.img))
      return '<span class="ntm-fig' + (o.cut ? '' : ' ntm-framed') + '"><img src="' + esc(srcOf(o, w)) + '" alt=""' + ld + ' decoding="async"><i class="ntm-cs"></i></span>';
    var comps = o.comps || [], cs = [];
    comps.forEach(function (c) { if (c.img) { cs.push(c); if (comps.length === 1 && c.qty > 1) cs.push(c); } });   // «قطعتين»: show the pair
    cs = cs.slice(0, 4);
    if (!cs.length) return '<span class="ntm-fig"><span class="ntm-noimg"></span></span>';
    var S = { 1: [1], 2: [1, .9], 3: [.86, 1, .9], 4: [.8, 1, .92, .78] }[cs.length];
    var u = cs.map(function (c, i) { var ar = c.cut ? (c.ar || .6) : Math.min(c.ar || 1, 1.2) * .9; return { c: c, s: S[i], w: ar * S[i] }; });
    var x = 0, pos = [];
    u.forEach(function (it, i) { if (i) x -= .16 * Math.min(it.w, u[i - 1].w); pos.push(x); x += it.w; });
    var Wt = x, mid = (u.length - 1) / 2, html = '', pair = comps.length === 1;
    u.forEach(function (it, i) {
      html += '<span class="ntm-fm' + (it.c.cut ? '' : ' ntm-framed') + '" style="right:' + (pos[i] / Wt * 100).toFixed(2) + '%;width:' + (it.w / Wt * 100).toFixed(2) + '%;height:' + Math.round(it.s * 100) + '%;z-index:' + (10 - Math.round(Math.abs(i - mid) * 2)) + '">' +
        '<img src="' + esc(srcOf(it.c, 360)) + '" alt=""' + ld + ' decoding="async"></span>';
      if (i && !pair) html += '<b class="ntm-plus" style="right:' + ((pos[i] + .08 * Math.min(it.w, u[i - 1].w)) / Wt * 100).toFixed(2) + '%">+</b>';
    });
    return '<span class="ntm-fig ntm-fam" style="--ntm-far:' + Wt.toFixed(3) + '"><span class="ntm-famw">' + html + '</span><i class="ntm-cs"></i></span>';
  }
  function stamp(o, cls) {
    var p = sar(o.price);
    return '<span class="ntm-st' + (p.length >= 4 ? ' ntm-st-l' : '') + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + (o.old ? '<span class="ntm-st-o"><s><bdi>' + sar(o.old) + '</bdi></s></span>' : '<span class="ntm-st-o">سعر العدد</span>') +
      '<b><bdi>' + p + '</bdi></b><small>ر.س</small>' + (o.save_pct >= 5 ? '<em>وفّر <bdi>' + o.save_pct + '%</bdi></em>' : '') + '</span>';
  }
  function offerLabel(o) { return o.title + '، ' + sar(o.price) + ' ريال' + (o.old ? ' بدل ' + sar(o.old) : '') + (o.save_pct >= 5 ? '، خصم ' + o.save_pct + '%' : '') + (isLive(o) ? '' : '، قريبًا على المتجر'); }
  function cue(o, hero) { return isLive(o) ? '' : '<span class="ntm-cue ntm-cue-soon">قريبًا على المتجر</span>'; }
  function kindTag(o) { if (o.kind !== 'bundle') return ''; var n = (o.comps || []).length; return '<span class="ntm-kind">' + (n > 1 ? 'باقة · ' + (n === 2 ? 'منتجين' : '<bdi>' + n + '</bdi> منتجات') : 'باقة') + '</span>'; }
  function openTag(o, cls, label, st) {
    var live = isLive(o);
    return '<' + (live ? 'a href="' + esc(withUtm(o.url, o.id)) + '" data-offer="' + o.id + '"' : 'div role="group"') + ' class="ntm-card ' + cls + (live ? '' : ' ntm-soon') + '" aria-label="' + esc(label || offerLabel(o)) + '"' + (st || '') + '>';
  }
  function closeTag(o) { return isLive(o) ? '</a>' : '</div>'; }
  function place(i, n, cols) { var r = n % cols; return r && i === n - r ? ' style="grid-column:' + (cols - r + 1) + ' / span 2"' : ''; }
  function itemHTML(o, w, cls, st) {
    return openTag(o, 'ntm-it' + (cls ? ' ' + cls : ''), null, st) +
      '<span class="ntm-it-f" aria-hidden="true">' + fig(o, w) + stamp(o) + kindTag(o) + '</span>' +
      '<span class="ntm-it-t" aria-hidden="true"><span class="ntm-nm">' + esc(o.title) + '</span>' + cue(o) + '</span>' + closeTag(o);
  }
  function ordered(s) {
    var os = secOffers(s.id); if (!os.length) return os;
    var live = os.filter(isLive), pool = live.length ? live : os;
    var hero = pool.slice().sort(function (a, b) { return b.save_pct - a.save_pct; })[0];
    return [hero].concat(os.filter(function (o) { return o !== hero; }));
  }
  function heroKick(o, s) { if (o.save_pct && o.save_pct === secMax(s)) return 'أكبر خصم في القسم'; return isLive(o) ? 'متاح للطلب الآن' : 'اختيارنا من القسم'; }
  function heroHTML(o, s, w) {
    return openTag(o, 'ntm-hero') + '<span class="ntm-hero-f" aria-hidden="true"><span class="ntm-hero-sq"><i class="ntm-disc"></i>' + fig(o, w, true) + stamp(o, 'ntm-st-xl') + kindTag(o) + '</span></span>' +
      '<span class="ntm-hero-t" aria-hidden="true"><span class="ntm-hk">' + heroKick(o, s) + '</span><span class="ntm-hn">' + esc(o.title) + '</span>' +
      (o.save_amt > 0 ? '<span class="ntm-hs">توفّر <bdi>' + sar(o.save_amt) + '</bdi> ر.س</span>' : '') + cue(o, 1) + '</span>' + closeTag(o);
  }
  function rh(s) { return '<div class="ntm-rh" aria-hidden="true"><span><span class="ntm-rh-m"><b>مجلة ناتشو</b> · </span>العدد <bdi>' + esc(ISS.no) + '</bdi></span><span>' + (s ? esc(s.title) : esc(ISS.season)) + '</span></div>'; }
  function folio(n) { return '<div class="ntm-fo' + (n % 2 ? ' ntm-fo-odd' : '') + '"><b aria-hidden="true"><bdi>' + pad2(n) + '</bdi></b><span>' + esc(ED.note) + ' · natchostore.com</span></div>'; }
  function mfolio() { return '<div class="ntm-fo"><span>' + esc(ED.note) + ' · natchostore.com</span></div>'; }
  function opHead(s) {
    var m = secMax(s), n = secOffers(s.id).length;
    return '<header class="ntm-oh"><div class="ntm-kick"><span class="ntm-kn" aria-hidden="true"><bdi>' + secNo(s) + '</bdi></span><span class="ntm-kl">' + esc(s.title) +
      '<small><bdi>' + nOffers(n) + '</bdi>' + (m ? ' · خصومات لحد <bdi>' + m + '%</bdi>' : '') + '</small></span></div>' +
      '<h2 class="ntm-hl">' + esc(s.head || s.title) + '</h2><p class="ntm-dek">' + dekHTML(s) + '</p></header>';
  }
  function shHead(s, part, parts) {
    return '<header class="ntm-oh-s"><span class="ntm-kn" aria-hidden="true"><bdi>' + secNo(s) + '</bdi></span><h2>كمان في <b>' + esc(s.title) + '</b>' +
      (parts > 1 ? ' <small>(<bdi>' + part + '/' + parts + '</bdi>)</small>' : '') + '</h2></header>';
  }
  function priceHTML(o) {
    return '<span class="ntm-prc"><span class="ntm-now"><bdi>' + sar(o.price) + '</bdi><small>ر.س</small></span>' +
      (o.old ? '<del class="ntm-old"><span class="ntm-sr">بدل </span><bdi>' + sar(o.old) + '</bdi><small>ر.س</small></del>' : '') + '</span>';
  }
  function cardHTML(o, w) {   // compact card: all-offers list only
    var live = isLive(o);
    return openTag(o, 'ntm-lc') + (o.save_pct >= 5 ? '<span class="ntm-badge" aria-hidden="true">خصم <bdi>' + o.save_pct + '%</bdi></span>' : '') +
      (o.kind === 'bundle' ? '<span class="ntm-kind" aria-hidden="true">باقة</span>' : '') +
      '<span class="ntm-ph ntm-m-' + (secOf(o).mood || 'skin') + '" aria-hidden="true">' + fig(o, w) + '</span>' +
      '<span class="ntm-nm" aria-hidden="true">' + esc(o.title) + '</span><span aria-hidden="true">' + priceHTML(o) + '</span>' +
      (live ? '<span class="ntm-tapme" aria-hidden="true">' + I.tap + 'التفاصيل والطلب</span>' : '<span class="ntm-soonlbl" aria-hidden="true">قريبًا على المتجر</span>') + closeTag(o);
  }
  function maxSave() { return OFFERS.reduce(function (m, o) { return Math.max(m, isLive(o) || CFG.pending !== 'hide' ? o.save_pct : 0); }, 0); }
  function picks() { return OFFERS.filter(function (o) { return (isLive(o) || CFG.pending !== 'hide') && o.save_pct > 0; }).sort(function (a, b) { return b.save_pct - a.save_pct; }).slice(0, 5); }
  var HOWTO = '<div class="ntm-howto"><h3>إزاي تطلب؟</h3><ol><li>اضغط على المنتج اللي عاجبك.</li><li>شوف السعر والتوفير ومدة العرض.</li><li>اضغط «اطلبه من ناتشو» وكمّل الطلب في المتجر.</li></ol></div>';

  /* cover: masthead, issue line, theme, cover lines, product still-life on a light disc */
  function coverPicks() {
    var ids = ['skin', 'honey', 'skinset', 'hair', 'health'].concat(SECS.map(function (s) { return s.id; })), out = [], used = {};
    ids.forEach(function (id) {
      if (out.length >= 5 || used['s:' + id]) return;
      var os = secOffers(id).slice().sort(function (a, b) { return (isLive(b) - isLive(a)) || (b.save_pct - a.save_pct); });
      for (var i = 0; i < os.length; i++) {
        var cands = os[i].cut ? [os[i]] : (os[i].comps || []).filter(function (c) { return c.cut; });
        for (var j = 0; j < cands.length; j++) { var c = cands[j]; if (c.ar <= 1.05 && !used[c.cut]) { used[c.cut] = used['s:' + id] = 1; out.push(c); return; } }
      }
    });
    return out;
  }
  var SLOTS = [[50, 74, 6], [27, 56, 5], [73, 59, 5], [11, 42, 4], [89, 44, 4]];
  function coverArt() {
    return '<div class="ntm-cv-art" aria-hidden="true"><i class="ntm-cv-disc"></i><i class="ntm-cv-pod"></i>' + coverPicks().map(function (c, i) {
      var s = SLOTS[i]; return '<img class="ntm-cv-p" src="' + esc(i ? (c.cut_s || c.cut) : c.cut) + '" alt="" decoding="async"' + (i === 0 ? ' fetchpriority="high"' : '') + ' style="left:' + s[0] + '%;height:' + s[1] + '%;z-index:' + s[2] + '">';
    }).join('') + '<span class="ntm-st ntm-st-cv"><span class="ntm-st-o">خصومات لحد</span><b><bdi>' + maxSave() + '%</bdi></b></span></div>';
  }
  function datesLine(p) { return p.k === 'soon' ? 'العروض من <bdi>' + dayMonth(ED.valid_from) + '</bdi> لحد <bdi>' + fullDate(ED.valid_to) + '</bdi>' : p.k === 'over' ? 'انتهت عروض هذا العدد' : 'العروض سارية لحد <bdi>' + fullDate(ED.valid_to) + '</bdi>'; }
  function coverHTML(desk) {
    var lines = SECS.slice(0, desk ? 4 : 3).map(function (s) { return '<button type="button" class="ntm-cvl" data-sec="' + s.id + '"><b>' + esc(s.head || s.title) + '</b><span>' + esc(s.title) + (FLOWMODE ? '' : ' · ص <bdi>' + pageNo(s) + '</bdi>') + '</span></button>'; }).join('');
    return '<div class="' + (desk ? 'ntm-pg ' : '') + 'ntm-cv">' +
      '<div class="ntm-cv-top"><img src="assets/logo-green-128.png" alt="" width="48" height="48"><span>العدد <bdi>' + esc(ISS.no) + '</bdi> · ' + esc(ISS.season) + '</span><span class="ntm-cv-url">natchostore.com</span></div>' +
      '<h1 class="ntm-mast"><small>مجلة </small>ناتشو<span class="ntm-sr"> — ' + esc(ED.name) + '</span></h1>' +
      '<div class="ntm-cv-iss" aria-hidden="true"><span>' + esc(ED.name) + '</span></div>' +
      '<div class="ntm-cv-body"><div class="ntm-cv-txt"><p class="ntm-cv-theme">' + esc(ISS.theme).replace('… ', '… <br class="ntm-dbr">') + '</p><div class="ntm-cv-lines">' + lines + '</div></div>' + coverArt() + '</div>' +
      '<div class="ntm-cv-foot">' + I.cal + '<span>' + datesLine(phase()) + '</span><span class="ntm-cv-vat">' + esc(ED.note) + '</span></div></div>';
  }
  function tocHTML(desk) {
    var items = SECS.map(function (s) {
      var os = secOffers(s.id), lv = os.filter(isLive).length, top = ordered(s)[0], m = secMax(s);
      return '<button type="button" class="ntm-toc-i ntm-m-' + (s.mood || 'skin') + '" data-sec="' + s.id + '"><span class="ntm-tn" aria-hidden="true"><bdi>' + secNo(s) + '</bdi></span>' +
        '<span class="ntm-tt"><small class="ntm-tk">' + esc(s.title) + '</small><b>' + esc(s.head || s.title) + '</b><small class="ntm-tm"><span class="ntm-tk2">' + esc(s.title) + ' · </span><bdi>' + nOffers(os.length) + '</bdi>' + (m ? ' · لحد <bdi>' + m + '%</bdi>' : '') + '</small>' +
        (lv ? '<small class="ntm-avl ntm-avl-on">' + (lv === os.length ? 'كلها متاحة للطلب الآن' : lv === 1 ? 'عرض واحد متاح الآن' : '<bdi>' + lv + '</bdi> متاحة للطلب الآن') + '</small>' : '<small class="ntm-avl">قريبًا على المتجر</small>') + '</span>' +
        '<span class="ntm-thumb" aria-hidden="true">' + (top ? fig(top, 200) : '') + '</span><span class="ntm-go" aria-hidden="true">ص <bdi>' + pageNo(s) + '</bdi></span></button>';
    }).join('');
    var note = '<aside class="ntm-note-ed" aria-label="كلمة العدد"><span class="ntm-kl2">كلمة العدد</span><p>' + esc(ISS.note) + '</p><span class="ntm-sign">— ' + esc(ISS.sign) + '</span></aside>';
    return '<div class="' + (desk ? 'ntm-pg' : 'ntm-spg') + ' ntm-ed ntm-toc-pg">' + rh(null) + '<h2 class="ntm-toc-t">في هذا العدد</h2>' +
      '<div class="ntm-toc-g"><div class="ntm-toc">' + items + '</div>' + (desk ? '<div class="ntm-toc-side">' + note + HOWTO + '</div>' : '') + '</div>' + (desk ? folio(2) : mfolio()) + '</div>';
  }
  function noteHTML() {   // phones: the editor's note gets its own page
    return '<div class="ntm-spg ntm-ed ntm-toc-pg ntm-note-pg">' + rh(null) + '<span class="ntm-kl2">كلمة العدد</span><p class="ntm-pull">' + esc(ISS.theme) + '</p>' + factsHTML() +
      '<div class="ntm-note-ed"><p>' + esc(noteText()) + '</p><span class="ntm-sign">— ' + esc(ISS.sign) + '</span></div>' + HOWTO + mfolio() + '</div>';
  }
  // Desktop spreads (owner 12-09, «الأول الكفر بس… ولما أقلب صفحتين… وآخر صفحة برضو»): the book needs an even page
  // count so the front and back covers each stand alone. When it is odd, this page goes in before the back cover.
  function noteText() { return String(ISS.note || '').replace(/\s*[^.!؟]*اضغط[^.!؟]*[.!؟]?/g, '').trim(); }   // no «اضغط» (owner 12-08)
  function deskNoteHTML(n) {
    var list = SECS.map(function (s) {
      return '<li class="ntm-m-' + (s.mood || 'skin') + '"><span class="ntm-dn-no"><bdi>' + secNo(s) + '</bdi></span><span class="ntm-dn-t"><b>' + esc(s.head || s.title) + '</b><small>' + esc(s.title) + ' · <bdi>' + nOffers(secOffers(s.id).length) + '</bdi></small></span><span class="ntm-dn-p">ص <bdi>' + pageNo(s) + '</bdi></span></li>';
    }).join('');
    return '<div class="ntm-pg ntm-ed ntm-toc-pg ntm-dnote">' + rh(null) + '<span class="ntm-kl2">كلمة العدد</span><h2 class="ntm-hl">' + esc(ISS.theme) + '</h2>' +
      '<div class="ntm-note-ed"><p>' + esc(noteText()) + '</p><span class="ntm-sign">— ' + esc(ISS.sign) + '</span></div>' + factsHTML() +
      '<h3 class="ntm-dn-h">في هذا العدد</h3><ol class="ntm-dn-l">' + list + '</ol>' + folio(n) + '</div>';
  }
  function picksHTML(desk, n) {
    var ps = picks();
    return '<div class="' + (desk ? 'ntm-pg' : 'ntm-spg') + ' ntm-ed ntm-dark ntm-pk-pg">' + rh(null) + '<span class="ntm-kl2">قائمة العدد</span><h2 class="ntm-hl">أكبر <bdi>' + ps.length + '</bdi> خصومات في العدد</h2>' +
      '<p class="ntm-dek">من الأكبر للأصغر، من كل أقسام العدد.</p><ol class="ntm-pk">' + ps.map(function (o, i) {
        return '<li>' + openTag(o, 'ntm-pk-i', 'رقم ' + (i + 1) + ': ' + offerLabel(o)) + '<span class="ntm-pk-n" aria-hidden="true"><bdi>' + (i + 1) + '</bdi></span><span class="ntm-pk-f" aria-hidden="true">' + fig(o, 240) + '</span>' +
          '<span class="ntm-pk-t" aria-hidden="true"><span class="ntm-nm">' + esc(o.title) + '</span><small>' + esc(secOf(o).title) + '</small>' + cue(o) + '</span>' + stamp(o) + closeTag(o) + '</li>';
      }).join('') + '</ol>' +
      (desk ? folio(n) : mfolio()) + '</div>';
  }
  function factsHTML() {
    var n = OFFERS.filter(function (o) { return isLive(o) || CFG.pending !== 'hide'; }).length;
    return '<ul class="ntm-facts" aria-label="العدد بالأرقام"><li><b><bdi>' + n + '</bdi></b><span>عرض</span></li><li><b><bdi>' + SECS.length + '</bdi></b><span>أقسام</span></li><li><b><bdi>' + maxSave() + '%</bdi></b><span>أكبر خصم</span></li></ul>';
  }
  function secRow() {
    return '<div class="ntm-bks-r">' + SECS.map(function (s) { var top = ordered(s)[0];
      return '<button type="button" class="ntm-bks ntm-m-' + (s.mood || 'skin') + '" data-sec="' + s.id + '" aria-label="' + esc(s.title) + '"><span class="ntm-thumb" aria-hidden="true">' + (top ? fig(top, 200) : '') + '</span><span aria-hidden="true">' + esc(s.title) + '</span></button>';
    }).join('') + '</div>';
  }
  function backHTML(desk) {
    return '<div class="' + (desk ? 'ntm-pg ' : '') + 'ntm-bk"><img src="assets/logo-green-256.png" alt="" width="120" height="120"><span class="ntm-bk-m" aria-hidden="true">ناتشو</span><h2>كل عروض العدد في مكان واحد</h2>' +
      '<p>العروض من <bdi>' + dayMonth(ED.valid_from) + '</bdi> لحد <bdi>' + fullDate(ED.valid_to) + '</bdi> أو حتى نفاد الكمية. ' + esc(ED.note) + '.</p>' +
      '<div class="ntm-bk-a">' +
      '<a class="ntm-btn ntm-ghost" href="' + esc(withUtm(ED.store + '/', 'back_store')) + '" data-out="back_store">' + I.bag + 'تسوّق من natchostore.com</a></div>' +
      secRow() + '<div class="ntm-bk-iss">مجلة ناتشو · العدد <bdi>' + esc(ISS.no) + '</bdi> · ' + esc(ISS.season) + '</div></div>';
  }

  /* ---------- model of pages (designed edition pages) ---------- */
  function secPlan(s) {
    var os = ordered(s), n = os.length, allB = os.every(function (o) { return o.kind === 'bundle'; });
    if (allB && n >= 2 && n <= 4) return [{ tpl: 'sets', items: os }];
    if (n <= 5) return [{ tpl: 'opener', items: os }];
    var out = [{ tpl: 'opener', items: os.slice(0, 4) }];
    for (var i = 4; i < n; i += 6) out.push({ tpl: 'shelf', items: os.slice(i, i + 6) });
    return out;
  }
  function pagesModel() {
    return ED.pages.map(function (p) {
      p.label = p.type === 'cover' ? 'الغلاف' : p.type === 'contents' ? 'الفهرس' : p.type === 'picks' ? 'أكبر الخصومات' : p.type === 'back' ? 'الخاتمة' : p.sec.title;
      return p;
    });
  }

  /* ================= shell ================= */
  function shell() {
    var n = OFFERS.filter(function (o) { return isLive(o) || CFG.pending !== 'hide'; }).length;
    app.innerHTML = '<main id="ntm-stage" class="ntm-stage ntm-flowstage" tabindex="-1" aria-label="مجلة ناتشو — ' + esc(ED.name) + '"></main>' +
      '<nav class="ntm-dock" aria-label="أدوات المجلة">' +
        '<button type="button" class="ntm-dock-b ntm-dock-all" data-a="all" aria-haspopup="dialog">' + I.grid + '<span>كل العروض</span><span class="ntm-count"><bdi>' + n + '</bdi></span></button>' +
        '<button type="button" class="ntm-dock-b ntm-dock-i" data-a="share" aria-label="مشاركة المجلة">' + I.share + '</button>' +
      '</nav><div class="ntm-sr" role="status" aria-live="polite" id="ntm-live"></div>';
    app.removeAttribute('aria-busy');
    $('.ntm-dock [data-a="all"]', app).onclick = function () { openDrawer(this); };
    $('.ntm-dock [data-a="share"]', app).onclick = function () { share(null); };
  }
  function shellOld() {
    app.innerHTML =
      '<header class="ntm-top"><div class="ntm-bar">' +
        '<a class="ntm-brand" href="' + esc(withUtm(ED.store + '/', 'header_logo')) + '" data-out="header_logo"><img src="assets/logo-green-128.png" alt="ناتشو — الذهاب للمتجر" width="36" height="36">' +
        '<span class="ntm-brand-t"><b><span class="ntm-narrow-only">مجلة ناتشو</span><span class="ntm-wide-only">مجلة ناتشو · ' + esc(ED.name) + '</span></b>' + chipHTML() + '</span></a>' +
        '<button type="button" class="ntm-btn ntm-pri ntm-allbtn" data-a="all" aria-haspopup="dialog">' + I.grid + '<span class="ntm-alltxt">كل العروض</span><span class="ntm-count"><bdi>' + OFFERS.filter(function (o) { return isLive(o) || CFG.pending !== 'hide'; }).length + '</bdi></span></button>' +
        '<button type="button" class="ntm-btn ntm-icon" data-a="share" aria-label="مشاركة المجلة">' + I.share + '</button>' +
      '</div><nav class="ntm-tabs" aria-label="أقسام المجلة"></nav></header>' +
      '<main id="ntm-stage" class="ntm-stage" tabindex="-1" aria-label="صفحات المجلة"></main>' +
      '<div class="ntm-foot"><div class="ntm-foot-in">' +
        '<button type="button" class="ntm-btn ntm-icon" data-a="prev" aria-label="الصفحة السابقة">' + I.right + '</button>' +
        '<div class="ntm-pos" aria-live="polite"></div>' +
        '<button type="button" class="ntm-btn ntm-icon" data-a="next" aria-label="الصفحة التالية">' + I.left + '</button>' +
      '</div></div>' +
      '<div class="ntm-sr" role="status" aria-live="polite" id="ntm-live"></div>';
    app.removeAttribute('aria-busy');
    $('[data-a="all"]', app).onclick = function () { openDrawer(this); };
    $('[data-a="share"]', app).onclick = function () { share(null); };
    $$('[data-out]', app).forEach(outLink);
  }
  function outLink(a) {
    a.addEventListener('click', function (e) {
      var href = a.getAttribute('href'); track('magazine_store_click', { link_id: a.getAttribute('data-out'), link_url: href });
      if (FRAMED) { e.preventDefault(); leave(href); }
    });
  }
  function announce(t) { var r = $('#ntm-live'); if (r) { r.textContent = ''; setTimeout(function () { r.textContent = t; }, 40); } }
  function stageHeight() {
    var top = $('.ntm-top', app), foot = $('.ntm-foot', app), vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    var h = vh - (top ? top.offsetHeight : 0) - (foot && getComputedStyle(foot).display !== 'none' ? foot.offsetHeight : 0);
    var dock = $('.ntm-dock', app), dh = dock ? dock.offsetHeight + 20 : 0; h -= dh;   // v29: the page never sits under the dock
    document.documentElement.style.setProperty('--ntm-dock-h', dh + 'px');
    document.documentElement.style.setProperty('--ntm-stage-h', Math.max(380, Math.round(h)) + 'px');
    return Math.max(380, Math.round(h));
  }

  /* ================= book view (owner 12-08): pages turn like a printed magazine, swipe on phones, no app chrome ================= */
  function mobileScreens() {
    var stage = $('#ntm-stage'), H = stageHeight(), W = stage.clientWidth || window.innerWidth;
    var cols = W >= 600 ? 3 : 2, itemH = W < 360 ? 164 : W >= 600 ? 236 : 198;
    var inner = H - 18, headOp = W >= 600 ? 196 : W < 360 ? 170 : 182, headSh = W >= 600 ? 96 : 84, foH = 30, heroMin = W < 360 ? 186 : 200;
    var cap = inner - headOp - foH - heroMin - 12 >= itemH ? cols : 0;
    var rows = Math.max(1, Math.floor((inner - headSh - foH - 12) / itemH)), per = rows * cols;
    var screens = [];
    pagesModel().forEach(function (pg) {
      if (pg.type !== 'section') { screens.push({ pg: pg, kind: pg.type }); return; }
      if (!pg.first) return;
      var sec = pg.sec, os = ordered(sec), rest = os.slice(1);
      var ex = rest.length <= cap ? rest.length : rest.length - cap === 1 ? Math.max(0, cap - 1) : cap;   // opener = hero + one shelf row when it fits
      screens.push({ pg: pg, kind: 'opener', sec: sec, hero: os[0], items: rest.slice(0, ex), cols: cols });
      rest = rest.slice(ex);
      var chunks = Math.ceil(rest.length / per), size = chunks ? Math.ceil(rest.length / chunks) : 0;
      for (var c = 0; c < chunks; c++) screens.push({ pg: pg, kind: 'shelf', sec: sec, items: rest.slice(c * size, (c + 1) * size), part: c + 2, parts: chunks + 1, cols: cols });
    });
    MOBNO = {}; screens.forEach(function (x, i) { if (x.kind === 'opener' && !MOBNO[x.sec.id]) MOBNO[x.sec.id] = i + 1; });
    screens.forEach(function (x, i) { x.label = x.pg.label + (x.kind === 'shelf' ? ' (' + x.part + '/' + x.parts + ')' : x.kind === 'opener' && screens[i + 1] && screens[i + 1].kind === 'shelf' ? ' (1/' + screens[i + 1].parts + ')' : ''); });
    document.documentElement.style.setProperty('--ntm-ih', itemH + 'px');
    return screens;
  }
  var root_tap_block = 0;
  function buildBook() {
    FLOWMODE = false;
    var stage = $('#ntm-stage'), screens = mobileScreens(), N = screens.length, H = stageHeight(), W = stage.clientWidth || window.innerWidth;
    // RTL paper book: the library turns pages like a left-to-right book, so the whole book is mirrored (.ntm-book-rtl)
    // and every page's content is mirrored back. Pages stay in reading order; the page lifts from the left edge and
    // turns to the right, following the finger.
    stage.innerHTML = '<div class="ntm-bookwrap ntm-bookwrap-rtl"><div class="ntm-book ntm-book-m ntm-book-rtl" role="region" aria-roledescription="كتاب" aria-label="مجلة ناتشو"></div></div>';
    var book = $('.ntm-book', stage), flip = null, cur = 0;
    book.style.width = W + 'px'; book.style.height = H + 'px';
    for (var i = 0; i < N; i++) {
      var x = screens[i], html = x.kind === 'cover' ? coverHTML(false) : x.kind === 'picks' ? picksHTML(false) : x.kind === 'back' ? backHTML(false) : screenHTML(x);
      var wrap = el('div', 'ntm-flippage', '<section class="ntm-screen ntm-bookpg" aria-label="' + esc(x.label) + '">' + html + '</section>');
      wrap.setAttribute('data-density', i === 0 || i === N - 1 ? 'hard' : 'soft'); wrap.setAttribute('data-i', i); book.appendChild(wrap);
    }
    function sync(via) {
      $$('.ntm-flippage', book).forEach(function (n) { var vis = +n.getAttribute('data-i') === cur; n.setAttribute('aria-hidden', vis ? 'false' : 'true'); n.toggleAttribute('inert', !vis); });
      seen(screens[cur].pg, cur + 1, via, screens[cur].label);
    }
    function go(i, via) { i = Math.max(0, Math.min(N - 1, i)); if (flip) { flip.turnToPage(i); } cur = i; sync(via || 'nav'); }
    var api = { kind: 'book', count: N, go: go, cur: function () { return cur; },
      next: function () { if (flip && cur < N - 1) flip.flipNext('bottom'); }, prev: function () { if (flip && cur > 0) flip.flipPrev('bottom'); },
      half: null, _f: function () { return flip; },
      pageOf: function (n) { for (var k = 0; k < N; k++) if (screens[k].pg.n === n || (screens[k].sec && screens[k].sec.nums.indexOf(n) > -1)) return k; return 0; },
      offerScreen: function (id) { for (var k = 0; k < N; k++) if ((screens[k].hero && screens[k].hero.id === id) || (screens[k].items || []).some(function (o) { return o.id === id; })) return k; return -1; },
      destroy: function () { try { flip && flip.destroy(); } catch (e) {} } };
    loadFlipLib().then(function () {
      if (!window.St || !window.St.PageFlip) throw new Error('no lib');
      flip = new St.PageFlip(book, { width: W, height: H, size: 'fixed', usePortrait: true, showCover: true, startPage: cur, drawShadow: true, maxShadowOpacity: .3,
        flippingTime: RM ? 1 : 700, mobileScrollSupport: true, clickEventForward: true, disableFlipByClick: false, useMouseEvents: false, showPageCorners: false });
      flip.loadFromHTML($$('.ntm-flippage', book));
      flip.on('flip', function (e) { cur = e.data; sync('flip'); });
      book.classList.add('ntm-ready'); sync('open');
      dragTurn(book, flip, { mirror: true, W: W, pageW: W, canGo: function (d) { return d > 0 ? cur < N - 1 : cur > 0; } });
    }).catch(function () { render('scroll'); });
    return api;
  }
  // Pages turn only by dragging (owner 12-08), with a finger or the mouse, starting anywhere — products included.
  // The drag starts from the edge the hand moves away from, so the fold follows the hand: moving right turns forward
  // (RTL). mirror: the phone book is mirrored on screen (.ntm-bookwrap-rtl), so screen x runs backwards in the library.
  // A plain tap/click never turns a page: it reaches the product link. A drag never opens a link (bindPages guard).
  function dragTurn(book, flip, opt) {
    var t0 = null, dragging = false, dir = 0, x0 = 0, last = null, W = opt.W;
    function down(cx, cy) {
      if (flip.getState && flip.getState() !== 'read') { t0 = null; return; }
      var r = book.getBoundingClientRect(); t0 = { x: cx, y: cy, top: r.top, at: Date.now() }; dragging = false; last = null;
    }
    function lib(dx, y) { return { x: opt.mirror ? x0 - dx : x0 + dx, y: y }; }
    function move(cx, cy, e) {
      if (!t0) return; var dx = cx - t0.x, dy = cy - t0.y;
      if (!dragging) {
        if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) { if (Math.abs(dy) > 14) t0 = null; return; }
        dir = dx > 0 ? 1 : -1;                                             // +1 forward
        if (!opt.canGo(dir)) { t0 = null; return; }
        if (opt.mirror) x0 = dir > 0 ? W - 2 : 2;
        else { var R = flip.getRender().getRect(); W = R.width; x0 = dir > 0 ? R.left + 2 : R.left + R.width - 2; }   // spreads sit centred in the frame
        dragging = true; root_tap_block = Date.now();
        flip.startUserTouch({ x: x0, y: t0.y - t0.top });
      }
      if (e && e.cancelable) e.preventDefault();
      root_tap_block = Date.now();
      last = lib(dx, cy - t0.top); flip.userMove(last, true);
    }
    function up(cx) {
      if (!t0) return; var was = t0; t0 = null; if (!dragging) return; dragging = false; root_tap_block = Date.now();
      var dx = cx - was.x, quick = Date.now() - was.at < 400 && Math.abs(dx) > 30, y = last ? last.y : was.y - was.top;
      if (quick || Math.abs(dx) > opt.pageW * .25) {   // a flick or a long pull finishes the turn: carry the fold past the spine
        var k = 0, from = last ? last.x : x0, to = lib(dir * W * 1.1, y).x;
        (function step() { k++; flip.userMove({ x: from + (to - from) * k / 4, y: y }, true); if (k < 4) requestAnimationFrame(step); else flip.userStop({ x: to, y: y }); })();
      } else flip.userStop(last || { x: x0, y: y });
    }
    book.addEventListener('touchstart', function (e) { if (e.touches.length !== 1) { t0 = null; return; } down(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    book.addEventListener('touchmove', function (e) { move(e.touches[0].clientX, e.touches[0].clientY, e); }, { passive: false });
    book.addEventListener('touchend', function (e) { up(e.changedTouches[0].clientX); }, { passive: true });
    book.addEventListener('touchcancel', function (e) { up(e.changedTouches[0].clientX); }, { passive: true });
    book.addEventListener('mousedown', function (e) { if (e.button !== 0) return; e.preventDefault(); down(e.clientX, e.clientY); });
    window.addEventListener('mousemove', function (e) { if (t0) move(e.clientX, e.clientY, e); });
    window.addEventListener('mouseup', function (e) { up(e.clientX); });
  }

  /* ================= scroll view (owner 12-08: plain vertical scroll like a printed flyer, no app chrome) ================= */
  function flowSecHTML(s, cols) {
    var os = ordered(s), alt = SECS.indexOf(s) % 2, rest = os.slice(1);
    return '<div class="ntm-spg ntm-ed ntm-flow ntm-m-' + (s.mood || 'skin') + (alt ? ' ntm-op-big' : '') + '">' + rh(s) + opHead(s) +
      '<div class="ntm-op-hero">' + (alt ? '<span class="ntm-wm" aria-hidden="true"><bdi>' + secNo(s) + '</bdi></span>' : '') + heroHTML(os[0], s, 560) + '</div>' +
      (rest.length ? '<div class="ntm-shelf ntm-shelf-g" style="--ntm-gc:' + cols * 2 + '">' + rest.map(function (o, i) { return cols === 2 && rest.length % 2 && i === rest.length - 1 ? itemHTML(o, 560, 'ntm-orph', ' style="grid-column:1 / -1"') : itemHTML(o, 320, '', place(i, rest.length, cols)); }).join('') + '</div>' : '') + '</div>';
  }
  function buildScroll() {
    var stage = $('#ntm-stage'), W = stage.clientWidth || window.innerWidth, wide = WIDE_MQ.matches, model = pagesModel(), blocks = [];
    FLOWMODE = !wide;
    var wrap = el('div', 'ntm-flowwrap' + (wide ? ' ntm-flow-pages' : ''));
    if (wide) {
      document.documentElement.style.setProperty('--ntm-pw', Math.min(W - 48, 760) + 'px');
      model.forEach(function (pg) { blocks.push({ pg: pg, html: pageHTML(pg, model.length) }); });
    } else {
      var cols = W >= 600 ? 3 : 2;
      document.documentElement.style.setProperty('--ntm-ih', (W < 360 ? 196 : W >= 600 ? 250 : 224) + 'px');
      model.forEach(function (pg) {
        if (pg.type === 'section') { if (pg.first) blocks.push({ pg: pg, html: flowSecHTML(pg.sec, cols) }); return; }
        blocks.push({ pg: pg, html: pg.type === 'cover' ? coverHTML(false) : pg.type === 'picks' ? picksHTML(false) : backHTML(false) });
      });
    }
    blocks.forEach(function (b) {
      var sc = el('section', (wide ? '' : 'ntm-screen ') + 'ntm-fl ntm-fl-' + b.pg.type, b.html); sc.id = 'ntm-p' + b.pg.n; sc.setAttribute('aria-label', b.pg.label); b.el = sc; wrap.appendChild(sc);
    });
    stage.innerHTML = ''; stage.appendChild(wrap);
    var io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; for (var k = 0; k < blocks.length; k++) if (blocks[k].el === e.target) seen(blocks[k].pg, k + 1, 'scroll', blocks[k].pg.label); }); }, { rootMargin: '-45% 0px -45% 0px' });
      blocks.forEach(function (b) { io.observe(b.el); });
    }
    function go(i) { var b = blocks[Math.max(0, Math.min(blocks.length - 1, i))]; if (b) b.el.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); }
    return { kind: 'scroll', count: blocks.length, go: go, cur: function () { return 0; },
      pageOf: function (n) { for (var k = 0; k < blocks.length; k++) if (blocks[k].pg.n === n || (blocks[k].pg.sec && blocks[k].pg.sec.nums.indexOf(n) > -1)) return k; return 0; },
      offerScreen: function () { return -1; }, destroy: function () { io && io.disconnect(); } };
  }

  /* ================= (unused since 12-08) mobile pager: story screens ================= */
  var view = null;   // { kind, screens, go(i), cur(), destroy() }
  function screenHTML(s) {
    var sec = s.sec, alt = SECS.indexOf(sec) % 2, cls = 'ntm-spg ntm-ed ntm-m-' + (sec.mood || 'skin') + (alt ? ' ntm-op-big' : ''), gc = ' style="--ntm-gc:' + (s.cols * 2) + '"';
    var items = function (list) { return list.map(function (o, i) { return itemHTML(o, 320, '', place(i, list.length, s.cols)); }).join(''); };
    if (s.kind === 'opener') return '<div class="' + cls + ' ntm-sp-op">' + rh(sec) + opHead(sec) + '<div class="ntm-op-hero">' + (alt ? '<span class="ntm-wm" aria-hidden="true"><bdi>' + secNo(sec) + '</bdi></span>' : '') + heroHTML(s.hero, sec, 560) + '</div>' +
      (s.items.length ? '<div class="ntm-shelf"' + gc + '>' + items(s.items) + '</div>' : '') + mfolio() + '</div>';
    return '<div class="' + cls + ' ntm-sp-sh">' + rh(sec) + shHead(sec, s.part, s.parts) + '<div class="ntm-shelf ntm-shelf-g"' + gc + '>' + items(s.items) + '</div>' + mfolio() + '</div>';
  }
  function buildPager() {
    var stage = $('#ntm-stage'), H = stageHeight(), W = stage.clientWidth || window.innerWidth;
    var cols = W >= 600 ? 3 : 2, itemH = W < 360 ? 164 : W >= 600 ? 236 : 198;
    var inner = H - 18, headOp = W >= 600 ? 196 : W < 360 ? 170 : 182, headSh = W >= 600 ? 96 : 84, foH = 30, heroMin = W < 360 ? 186 : 200;
    var cap = inner - headOp - foH - heroMin - 12 >= itemH ? cols : 0;
    var rows = Math.max(1, Math.floor((inner - headSh - foH - 12) / itemH)), per = rows * cols;
    var screens = [];
    pagesModel().forEach(function (pg) {
      if (pg.type !== 'section') { screens.push({ pg: pg, kind: pg.type }); if (pg.type === 'contents' && ISS.note) screens.push({ pg: pg, kind: 'note' }); return; }
      if (!pg.first) return;
      var s = pg.sec, os = ordered(s), rest = os.slice(1);
      var ex = rest.length <= cap ? rest.length : 0;   // opener = hero (+ the whole section when it fits); shelves are then filled evenly
      screens.push({ pg: pg, kind: 'opener', sec: s, hero: os[0], items: rest.slice(0, ex), cols: cols });
      rest = rest.slice(ex);
      var chunks = Math.ceil(rest.length / per), size = chunks ? Math.ceil(rest.length / chunks) : 0;
      for (var c = 0; c < chunks; c++) screens.push({ pg: pg, kind: 'shelf', sec: s, items: rest.slice(c * size, (c + 1) * size), part: c + 1, parts: chunks, cols: cols });
    });
    MOBNO = {}; screens.forEach(function (s, i) { if (s.kind === 'opener' && !MOBNO[s.sec.id]) MOBNO[s.sec.id] = i + 1; });
    document.documentElement.style.setProperty('--ntm-ih', itemH + 'px');
    var pager = el('div', 'ntm-pager'); pager.setAttribute('dir', 'rtl');
    screens.forEach(function (s, i) {
      var sc = el('section', 'ntm-screen'); sc.id = 'ntm-s' + i; sc.setAttribute('aria-roledescription', 'صفحة');
      var lbl = s.kind === 'note' ? 'كلمة العدد' : s.pg.label + (s.kind === 'shelf' ? ' (' + (s.part + 1) + '/' + (s.parts + 1) + ')' : s.kind === 'opener' && screens[i + 1] && screens[i + 1].kind === 'shelf' ? ' (1/' + (screens[i + 1].parts + 1) + ')' : '');
      s.label = lbl;
      sc.setAttribute('aria-label', lbl + ' — صفحة ' + (i + 1) + ' من ' + screens.length);
      sc.innerHTML = s.kind === 'cover' ? coverHTML(false) : s.kind === 'contents' ? tocHTML(false) : s.kind === 'note' ? noteHTML() : s.kind === 'picks' ? picksHTML(false) : s.kind === 'back' ? backHTML(false) : screenHTML(s);
      if (i > 0) sc.classList.add('ntm-away');
      pager.appendChild(sc);
    });
    stage.innerHTML = ''; stage.appendChild(pager);
    function moreCue() { $$('.ntm-spg', pager).forEach(function (p) { var m = p.scrollTop + p.clientHeight < p.scrollHeight - 8; p.classList.toggle('ntm-more', m);
      if (!p._ntmMore) { p._ntmMore = 1; p.addEventListener('scroll', function () { p.classList.toggle('ntm-more', p.scrollTop + p.clientHeight < p.scrollHeight - 8); }, { passive: true }); } }); }
    requestAnimationFrame(moreCue); try { document.fonts.ready.then(moreCue); } catch (e) {}
    var cur = 0, raf = 0;
    function idx() { return Math.max(0, Math.min(screens.length - 1, Math.round(Math.abs(pager.scrollLeft) / (pager.clientWidth || 1)))); }
    function onScroll() { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { var i = idx(); if (i !== cur) { cur = i; changed('swipe'); } }); }
    pager.addEventListener('scroll', onScroll, { passive: true });
    function changed(via) {
      $$('.ntm-screen', pager).forEach(function (n, k) { n.classList.toggle('ntm-away', k !== cur); });
      var s = screens[cur]; setPos(cur + 1, screens.length, s.pg, s.label); seen(s.pg, cur + 1, via, s.label);
    }
    function go(i, via) {
      i = Math.max(0, Math.min(screens.length - 1, i));
      // RTL scroll offsets are negative in current engines: i-th screen sits at -(i * width)
      pager.scrollTo({ left: -i * pager.clientWidth, behavior: RM ? 'auto' : 'smooth' });
      setTimeout(function () { if (idx() !== i) pager.scrollLeft = -i * pager.clientWidth; }, RM ? 30 : 600);
      if (i !== cur) { cur = i; changed(via || 'nav'); }
    }
    changed('open');
    // one-time swipe hint on the cover (skipped with reduced motion or after the first visit)
    try { if (!RM && !sessionStorage.getItem('ntm_hint')) { sessionStorage.setItem('ntm_hint', '1');
      setTimeout(function () { if (cur !== 0 || !pager.animate) return; pager.firstChild.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(28px)' }, { transform: 'translateX(0)' }], { duration: 700, easing: 'ease-in-out' }); }, 1400); } } catch (e) {}
    return { kind: 'pager', count: screens.length, go: go, cur: function () { return cur; },
      pageOf: function (n) { for (var k = 0; k < screens.length; k++) if (screens[k].pg.n === n || (screens[k].sec && screens[k].sec.nums.indexOf(n) > -1)) return k; return 0; },
      offerScreen: function (id) { for (var k = 0; k < screens.length; k++) if ((screens[k].hero && screens[k].hero.id === id) || (screens[k].items || []).some(function (o) { return o.id === id; })) return k; return -1; },
      destroy: function () { pager.removeEventListener('scroll', onScroll); } };
  }

  /* ================= wide screens: flipbook ================= */
  function pageHTML(pg, total) {
    if (pg.type === 'cover') return coverHTML(true);
    if (pg.type === 'contents') return tocHTML(true);
    if (pg.type === 'picks') return picksHTML(true, pg.n);
    if (pg.type === 'back') return backHTML(true);
    if (pg.type === 'note') return deskNoteHTML(pg.n);
    var s = pg.sec, n = pg.n, items = pg.items, cls = 'ntm-pg ntm-ed ntm-m-' + (s.mood || 'skin') + (n % 2 ? ' ntm-odd' : ' ntm-even') + (SECS.indexOf(s) % 2 ? ' ntm-op-big' : '');
    var grid = function (list, cols, w, extra) { return list.map(function (o, i) { return itemHTML(o, w, extra, place(i, list.length, cols)); }).join(''); };
    if (pg.tpl === 'opener') return '<div class="' + cls + ' ntm-pg-op">' + rh(s) + opHead(s) + '<div class="ntm-op-hero">' + heroHTML(items[0], s, 640) + '</div>' +
      (items.length > 1 ? '<div class="ntm-shelf ntm-shelf-row">' + items.slice(1).map(function (o) { return itemHTML(o, 360); }).join('') + '</div>' : '') + folio(n) + '</div>';
    if (pg.tpl === 'sets') return '<div class="' + cls + ' ntm-pg-sets">' + rh(s) + opHead(s) + '<div class="ntm-sets">' + grid(items, 2, 360, 'ntm-panel') + '</div>' + folio(n) + '</div>';
    return '<div class="' + cls + ' ntm-pg-sh">' + rh(s) + shHead(s, 1, 1) + '<p class="ntm-dek ntm-dek-s">' + dekHTML(s) + '</p><div class="ntm-shelf ntm-shelf-g">' + grid(items, 3, 420) + '</div>' + folio(n) + '</div>';
  }
  function buildFlip() {
    MOBNO = null;
    var stage = $('#ntm-stage'), H = stageHeight(), model = pagesModel().slice(), N;
    if (model.length % 2) { var bk = model.pop(); model.push({ n: model.length + 1, type: 'note', label: 'كلمة العدد' }); model.push(Object.assign({}, bk, { n: model.length + 1 })); }
    N = model.length;
    var avail = Math.min(stage.clientWidth || window.innerWidth, 1500) - 2 * 52 - 60;
    var ph = Math.min(H - 40, 1000), pw = Math.round(ph / 1.25);
    if (pw * 2 > avail) { pw = Math.floor(avail / 2); ph = Math.round(pw * 1.25); }
    document.documentElement.style.setProperty('--ntm-pw', pw + 'px');
    stage.innerHTML = '<div class="ntm-desk"><button type="button" class="ntm-arrow" data-a="dprev" aria-label="الصفحة السابقة">' + I.right + '</button>' +
      '<div class="ntm-book" role="region" aria-roledescription="كتاب" aria-label="المجلة"></div><button type="button" class="ntm-arrow" data-a="dnext" aria-label="الصفحة التالية">' + I.left + '</button></div>';
    var book = $('.ntm-book', stage), flip = null, cur = 0;   // cur = index into model (0 = cover)
    book.style.width = 2 * pw + 'px'; book.style.height = ph + 'px';   // reserve the spread's box: no layout shift while the flip library loads
    // RTL book: the library reads left-to-right, so pages go in reversed (back cover first) and it opens on the last index.
    for (var i = N - 1; i >= 0; i--) {
      var wrap = el('div', 'ntm-flippage', pageHTML(model[i], N)); wrap.setAttribute('data-density', i === 0 || i === N - 1 ? 'hard' : 'soft'); wrap.setAttribute('data-n', model[i].n); book.appendChild(wrap);
    }
    function spreadOf(i) { if (i === 0) return [0]; if (i === N - 1 && N % 2 === 0) return [N - 1]; var a = i % 2 ? i : i - 1; return [a, a + 1].filter(function (k) { return k < N; }); }
    function sync(via) {
      var sp = spreadOf(cur);
      $('[data-a="dnext"]', stage).disabled = sp[sp.length - 1] >= N - 1; $('[data-a="dprev"]', stage).disabled = sp[0] <= 0;
      setPos(sp.map(function (k) { return k + 1; }).join('–'), N, model[sp[0]]);
      // Only the visible spread is focusable: the library keeps hidden pages in the DOM.
      $$('.ntm-flippage', book).forEach(function (n) { var k = +n.getAttribute('data-n') - 1; var vis = sp.indexOf(k) > -1; n.setAttribute('aria-hidden', vis ? 'false' : 'true'); n.toggleAttribute('inert', !vis); });
      sp.forEach(function (k) { seen(model[k], k + 1, via); });
    }
    function fallback() {   // no flip library: show the spread side by side
      book.innerHTML = ''; book.className = 'ntm-book ntm-flipfallback ntm-ready';
      var sp = spreadOf(cur).slice().reverse();
      sp.forEach(function (k) { var w = el('div', 'ntm-flippage', pageHTML(model[k], N)); w.setAttribute('data-n', model[k].n); book.appendChild(w); });
      bindPages(stage); sync('fallback');
    }
    function go(i, via) {
      i = Math.max(0, Math.min(N - 1, i));
      if (flip) { flip.turnToPage(N - 1 - i); cur = i; sync(via || 'nav'); }
      else { cur = i; fallback(); }
    }
    $('[data-a="dnext"]', stage).onclick = function () { if (flip) flip.flipPrev(); else go(spreadOf(cur).pop() + 1, 'arrow'); track('magazine_nav', { via: 'arrow', dir: 'next' }); };
    $('[data-a="dprev"]', stage).onclick = function () { if (flip) flip.flipNext(); else go(spreadOf(cur)[0] - 1, 'arrow'); track('magazine_nav', { via: 'arrow', dir: 'prev' }); };
    var api = { kind: 'flip', count: N, go: go, cur: function () { return cur; }, pageOf: function (n) { return n - 1; }, half: null, _f: function () { return flip; },
      offerScreen: function (id) { for (var k = 0; k < N; k++) if ((model[k].items || []).some(function (o) { return o.id === id; })) return k; return -1; }, destroy: function () { try { flip && flip.destroy(); } catch (e) {} } };
    loadFlipLib().then(function () {
      if (!window.St || !window.St.PageFlip) throw new Error('no lib');
      flip = new St.PageFlip(book, { width: pw, height: ph, size: 'fixed', showCover: true, usePortrait: false, mobileScrollSupport: false, maxShadowOpacity: .3,
        startPage: N - 1, clickEventForward: true, disableFlipByClick: true, flippingTime: RM ? 1 : 700, useMouseEvents: false, showPageCorners: false });
      flip.loadFromHTML($$('.ntm-flippage', book));
      // a closed book sits in the middle: the lone front cover (last index, drawn on the left half) and the lone back
      // cover (index 0, drawn on the right half) slide to the centre; any turn slides the book back to full width.
      var desk = $('.ntm-desk', stage);
      function center() { var st = flip.getState(), i = flip.getCurrentPageIndex(); var sh = st !== 'read' ? 0 : i >= N - 1 ? pw / 2 : i === 0 ? -pw / 2 : 0; desk.style.transform = sh ? 'translateX(' + sh + 'px)' : ''; }
      flip.on('changeState', center);
      flip.on('flip', function (e) { cur = N - 1 - e.data; sync('flip'); center(); });
      desk.classList.add('ntm-desk-c'); center();
      // RTL spreads (pages reversed): forward = the library's back turn, i.e. lift the left page to the right
      dragTurn(book, flip, { mirror: false, W: pw * 2, pageW: pw, canGo: function (d) { return d > 0 ? flip.getCurrentPageIndex() > 0 : flip.getCurrentPageIndex() < N - 1; } });
      bindPages(stage); book.classList.add('ntm-ready'); sync('open');
    }).catch(function () { book.classList.add('ntm-ready'); fallback(); });
    return api;
  }
  var flipLib = null;
  function loadFlipLib() {
    if (window.St && window.St.PageFlip) return Promise.resolve();
    if (!flipLib) flipLib = new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'vendor/page-flip.browser.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    return flipLib;
  }

  /* ================= shared navigation ================= */
  var seenSet = {};
  function seen(pg, idx, via, lbl) { var key = (view ? view.kind : '') + idx; if (seenSet[key]) return; seenSet[key] = 1; track('magazine_page_view', { magazine_page: idx, magazine_page_label: lbl || pg.label, magazine_section: pg.sec ? pg.sec.id : pg.type, via: via }); }
  function setPos(label, total, pg, lbl) {
    var pos = $('.ntm-pos', app);
    if (pos) pos.innerHTML = '<b>' + esc(lbl || pg.label) + '</b> · <bdi>' + label + '</bdi> / <bdi>' + total + '</bdi><div class="ntm-dots" aria-hidden="true">' +
      Array.apply(null, Array(Math.min(total, 14))).map(function (_, k) { return '<span' + (k + 1 === +String(label).split('–')[0] ? ' class="ntm-on"' : '') + '></span>'; }).join('') + '</div>';
    $$('.ntm-tab', $('.ntm-tabs', app)).forEach(function (t) {
      var on = t.getAttribute('data-sec') === (pg.sec ? pg.sec.id : pg.type);
      t.setAttribute('aria-current', on ? 'true' : 'false');
      if (on && t.scrollIntoView && !RM) { var nav = t.parentNode; var r = t.getBoundingClientRect(), nr = nav.getBoundingClientRect(); if (r.left < nr.left || r.right > nr.right) nav.scrollBy({ left: r.left - nr.left - 20, behavior: 'smooth' }); }
    });
    if (view) { var pv = $('[data-a="prev"]', app), nx = $('[data-a="next"]', app); if (pv) pv.disabled = view.cur() === 0; if (nx) nx.disabled = view.cur() >= view.count - 1; }
  }
  function tabs() {
    var nav = $('.ntm-tabs', app);
    nav.innerHTML = '<button type="button" class="ntm-tab" data-sec="cover">الغلاف</button><button type="button" class="ntm-tab" data-sec="contents">الفهرس</button>' +
      SECS.map(function (s) { return '<button type="button" class="ntm-tab" data-sec="' + s.id + '">' + esc(s.short) + '</button>'; }).join('');
    nav.onclick = function (e) { var t = e.target.closest('.ntm-tab'); if (!t) return; goSection(t.getAttribute('data-sec'), 'tab'); };
  }
  function goSection(id, via) {
    var n = id === 'cover' ? 1 : id === 'contents' ? 2 : (SECS.filter(function (s) { return s.id === id; })[0] || {}).page || 1;
    view.go(view.pageOf(n), via); track('magazine_nav', { via: via, target: id }); announce('انتقلت إلى ' + (pagesModel()[n - 1] || {}).label);
  }
  function bindPages(root) {
    if (root._ntmBound) return; root._ntmBound = 1;
    root.addEventListener('pointerdown', function (e) { root._pd = [e.clientX, e.clientY]; }, true);
    root.addEventListener('click', function (e) {
      var pd = root._pd; if ((pd && Math.abs(e.clientX - pd[0]) + Math.abs(e.clientY - pd[1]) > 12) || Date.now() - root_tap_block < 350) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    root.addEventListener('click', function (e) {
      if (view && view.half && !e.target.closest('a, button')) {
        var pd = root._pd || [e.clientX, e.clientY];
        if (Date.now() - root_tap_block > 400 && Math.abs(e.clientX - pd[0]) + Math.abs(e.clientY - pd[1]) < 10) { if (view.half(e.clientX) === 'next') next(); else prev(); }
        return;
      }
      var c = e.target.closest('a[data-offer]');
      if (c) { var o = BYID[c.getAttribute('data-offer')];
        if (o && isLive(o)) { e.preventDefault(); track('magazine_product_preview', { offer_id: o.id, item_id: gaItem(o).item_id }); openSheet(o, c); return; }
        if (o) { track('magazine_product_click', { offer_id: o.id, link_url: o.url, item_id: gaItem(o).item_id }); track('select_item', { ecommerce: { item_list_id: ED.id, item_list_name: ED.name, items: [gaItem(o)] } }); }
        if (FRAMED) { e.preventDefault(); leave(c.href); } return; }
      var s = e.target.closest('[data-sec]'); if (s && (s.classList.contains('ntm-toc-i') || s.classList.contains('ntm-cvl') || s.classList.contains('ntm-bks'))) { goSection(s.getAttribute('data-sec'), 'toc'); return; }
      var a = e.target.closest('[data-a]');
      if (a && a.getAttribute('data-a') === 'start') { view.go(1, 'start'); track('magazine_start_click', {}); }
      if (a && a.getAttribute('data-a') === 'all2') openDrawer(a);
    });
    $$('[data-out]', root).forEach(outLink);
  }

  function render(force) {
    if (view) view.destroy();
    var keep = 1, mode = force || (/[?&]view=scroll/.test(location.search) ? 'scroll' : WIDE_MQ.matches ? 'flip' : 'book');
    document.documentElement.classList.toggle('ntm-bookmode', mode !== 'scroll');
    view = mode === 'scroll' ? buildScroll() : mode === 'flip' ? buildFlip() : buildBook();
    window.NTM_VIEW = view;   // read-only handle for the QA scripts
    bindPages($('#ntm-stage'));
    if (keep > 1) view.go(view.pageOf(keep), 'resize');
  }
  function currentPageN() { try { return pagesModel()[view.kind === 'flip' ? view.cur() : 0].n; } catch (e) { return 1; } }

  /* ================= product sheet ================= */
  var sheetEl = null, scrim = null, lastFocus = null, openOffer = null;
  function trapKeys(root, e) {
    if (e.key !== 'Tab') return;
    var f = $$('a[href],button:not([disabled]),input,[tabindex]:not([tabindex="-1"])', root).filter(function (n) { return n.offsetParent !== null; });
    if (!f.length) return; var a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }
  function openSheet(o, trigger) {
    if (!o || !isLive(o)) return;
    closeAll(true);
    lastFocus = trigger || document.activeElement; openOffer = o;
    var p = phase(), s = secOf(o), url = withUtm(o.url, o.id);
    scrim = el('div', 'ntm-scrim'); sheetEl = el('div', 'ntm-sheet');
    sheetEl.setAttribute('role', 'dialog'); sheetEl.setAttribute('aria-modal', 'true'); sheetEl.setAttribute('aria-labelledby', 'ntm-sheet-t');
    var facts = '<li>' + I.cal + '<span>' + (p.k === 'soon' ? 'العرض يبدأ <bdi>' + fullDate(ED.valid_from) + '</bdi> ويستمر لحد <bdi>' + fullDate(ED.valid_to) + '</bdi>' : p.k === 'over' ? 'انتهى العرض في <bdi>' + fullDate(ED.valid_to) + '</bdi>' : 'العرض سارٍ لحد <bdi>' + fullDate(ED.valid_to) + '</bdi> أو حتى نفاد الكمية') + '</span></li>' +
      '<li>' + I.receipt + '<span>' + esc(ED.note) + '</span></li>' + (o.kind === 'bundle' ? '<li>' + I.pkg + '<span>باقة بسعر واحد — المنتجات تحت</span></li>' : '');
    var note = '';
    if (p.k === 'soon') note = '<div class="ntm-note">' + I.info + ' سعر العرض يبدأ <bdi>' + dayMonth(ED.valid_from) + '</bdi>. قبل كده السعر في المتجر ممكن يكون مختلف — السعر النهائي هو اللي يظهر في صفحة المنتج.</div>';
    else if (p.k === 'over') note = '<div class="ntm-note">' + I.info + ' العرض انتهى. تقدر تشوف السعر الحالي في صفحة المنتج.</div>';
    sheetEl.innerHTML = '<div class="ntm-grab" aria-hidden="true"></div><button type="button" class="ntm-btn ntm-icon ntm-sheet-x" data-a="close" aria-label="إغلاق">' + I.x + '</button>' +
      '<div class="ntm-sheet-b"><div class="ntm-sheet-img ntm-m-' + (s.mood || 'skin') + '">' + (o.save_pct >= 5 ? '<span class="ntm-badge">خصم <bdi>' + o.save_pct + '%</bdi></span>' : '') + fig(o, 700, true) + '</div><div>' +
      '<div class="ntm-sheet-sec">' + esc(s.title) + (o.kind === 'bundle' ? ' · باقة' : '') + '</div><h2 id="ntm-sheet-t">' + esc(o.title) + '</h2>' + priceHTML(o) +
      (o.save_amt > 0 ? '<div style="margin-top:8px"><span class="ntm-save">وفّر <bdi>' + sar(o.save_amt) + '</bdi> ر.س · خصم <bdi>' + o.save_pct + '%</bdi></span></div>' : '') +
      '<div class="ntm-live-price"></div>' +
      '<ul class="ntm-facts">' + facts + '</ul>' + note +
      (o.kind === 'bundle' && o.comps && o.comps.length ? '<ul class="ntm-comps" aria-label="محتويات الباقة">' + o.comps.map(function (c) { return '<li>' + (c.img ? '<img src="' + esc(img(c.img, 120)) + '" alt="" loading="lazy">' : '') + '<span>' + esc(c.name) + '</span><b>×<bdi>' + c.qty + '</bdi></b></li>'; }).join('') + '</ul>' : '') +
      '</div></div>' +
      '<div class="ntm-sheet-a"><a class="ntm-cta" href="' + esc(url) + '" data-cta="' + o.id + '">' + I.bag + (p.k === 'over' ? 'شوف المنتج في ناتشو' : 'اطلبه من ناتشو') + '</a>' +
      '<button type="button" class="ntm-btn ntm-icon" data-a="sshare" aria-label="مشاركة العرض">' + I.share + '</button></div>';
    document.body.appendChild(scrim); document.body.appendChild(sheetEl);
    if (o.img && !o.cut) { var big = new Image(), tgt = $('.ntm-sheet-img img', sheetEl); big.onload = function () { if (tgt) tgt.src = big.src; }; big.src = img(o.img, 700); }
    document.body.style.overflow = 'hidden'; app.setAttribute('aria-hidden', 'true'); app.inert = true;
    requestAnimationFrame(function () { scrim.classList.add('ntm-open'); sheetEl.classList.add('ntm-open'); });
    setTimeout(function () { var x = $('[data-a="close"]', sheetEl); x && x.focus({ preventScroll: true }); }, 60);
    scrim.onclick = function () { closeSheet(); };
    $('[data-a="close"]', sheetEl).onclick = function () { closeSheet(); };
    $('[data-a="sshare"]', sheetEl).onclick = function () { share(o); };
    sheetEl.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); trapKeys(sheetEl, e); });
    $('.ntm-cta', sheetEl).addEventListener('click', function (e) {
      track('magazine_product_click', { offer_id: o.id, link_url: o.url, item_id: gaItem(o).item_id });
      track('select_item', { ecommerce: { item_list_id: ED.id, item_list_name: ED.name, items: [gaItem(o)] } });
      if (FRAMED) { e.preventDefault(); leave(this.href); }
    });
    swipeToClose(sheetEl);
    track('select_promotion', { ecommerce: { promotion_id: ED.id, promotion_name: ED.name, creative_slot: o.id, items: [gaItem(o)] } });
    track('view_item', { ecommerce: { currency: 'SAR', value: o.price, items: [gaItem(o)] } });
    try { history.replaceState(null, '', '#' + o.id); } catch (e) {}
    if (ON_STORE && o.pid) livePrice(o);
  }
  function livePrice(o) {   // same-origin only (natchostore.com): show the store's live price when it differs from the magazine
    fetch('/api/v1/products/' + encodeURIComponent(o.pid), { headers: { Accept: 'application/json' } }).then(function (r) { return r.ok ? r.json() : null; }).then(function (p) {
      if (!p || openOffer !== o || !sheetEl) return; p = p.data || p.product || p;
      var now = p.sale_price != null ? +p.sale_price : +p.price; if (isNaN(now) || Math.abs(now - o.price) < .01) return;
      var box = $('.ntm-live-price', sheetEl); if (box) box.innerHTML = '<div class="ntm-note">' + I.info + ' السعر في المتجر الآن: <b><bdi>' + sar(now) + '</bdi> ر.س</b></div>';
    }).catch(function () {});
  }
  function swipeToClose(sh) {
    var y0 = null, dy = 0, body = $('.ntm-sheet-b', sh);
    sh.addEventListener('touchstart', function (e) { if (body.scrollTop > 0 && !e.target.closest('.ntm-grab')) return; y0 = e.touches[0].clientY; dy = 0; sh.style.transition = 'none'; }, { passive: true });
    sh.addEventListener('touchmove', function (e) { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); if (dy > 0) sh.style.transform = 'translateY(' + dy + 'px)'; }, { passive: true });
    sh.addEventListener('touchend', function () { if (y0 == null) return; sh.style.transition = ''; sh.style.transform = ''; if (dy > 90) closeSheet(); y0 = null; });
  }
  function closeSheet(silent) {
    if (!sheetEl) return; var s = sheetEl, sc = scrim; sheetEl = scrim = null; openOffer = null;
    s.classList.remove('ntm-open'); sc.classList.remove('ntm-open');
    setTimeout(function () { s.remove(); sc.remove(); }, RM ? 0 : 320);
    if (!$('.ntm-drawer.ntm-open')) { document.body.style.overflow = ''; app.removeAttribute('aria-hidden'); app.inert = false; }
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    if (!silent && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  /* ================= all offers drawer ================= */
  var drawer = null, drawerFocus = null;
  function openDrawer(trigger) {
    drawerFocus = trigger || document.activeElement;
    if (!drawer) {
      drawer = el('div', 'ntm-drawer'); drawer.setAttribute('role', 'dialog'); drawer.setAttribute('aria-modal', 'true'); drawer.setAttribute('aria-labelledby', 'ntm-dr-t');
      drawer.innerHTML = '<div class="ntm-dr-h"><div class="ntm-dr-row"><h2 id="ntm-dr-t">كل عروض العدد</h2><button type="button" class="ntm-btn ntm-icon" data-a="dclose" aria-label="إغلاق">' + I.x + '</button></div>' +
        '<div class="ntm-dr-row"><label class="ntm-search">' + I.search + '<span class="ntm-sr">ابحث في العروض</span><input type="search" placeholder="ابحث: سيروم، عسل، شامبو…" autocomplete="off" enterkeyhint="search"></label></div>' +
        '<div class="ntm-dr-row ntm-filters" role="group" aria-label="ترتيب وتصفية"><button type="button" class="ntm-tab" data-f="all" aria-pressed="true">الكل</button>' +
        '<button type="button" class="ntm-tab" data-f="live" aria-pressed="false">متاح الآن</button><button type="button" class="ntm-tab" data-f="save" aria-pressed="false">الأكبر خصمًا</button>' +
        '<button type="button" class="ntm-tab" data-f="bundle" aria-pressed="false">الباقات</button><button type="button" class="ntm-tab" data-f="cheap" aria-pressed="false">الأقل سعرًا</button></div></div>' +
        '<div class="ntm-dr-b"><div class="ntm-dr-in"></div></div>';
      document.body.appendChild(drawer);
      var f = 'all', q = '', input = $('input', drawer), t = 0;
      function paint() {
        var norm = function (s) { return String(s).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase(); };
        var list = OFFERS.filter(function (o) { return isLive(o) || CFG.pending !== 'hide'; }).filter(function (o) {
          if (f === 'live' && !isLive(o)) return false; if (f === 'bundle' && o.kind !== 'bundle') return false;
          if (q) { var hay = norm(o.title + ' ' + secOf(o).title + ' ' + (o.comps || []).map(function (c) { return c.name; }).join(' ')); return norm(q).split(/\s+/).every(function (w) { return hay.indexOf(w) > -1; }); }
          return true;
        });
        var box = $('.ntm-dr-in', drawer), html = '';
        if (f === 'save' || f === 'cheap') {
          list.sort(function (a, b) { return f === 'save' ? b.save_pct - a.save_pct : a.price - b.price; });
          html = '<div class="ntm-list">' + list.map(function (o) { return cardHTML(o, 300); }).join('') + '</div>';
        } else {
          SECS.forEach(function (s) { var g = list.filter(function (o) { return o.section === s.id; }).sort(function (a, b) { return isLive(b) - isLive(a); }); if (g.length) html += '<h3>' + esc(s.title) + ' <small>(<bdi>' + g.length + '</bdi>)</small></h3><div class="ntm-list">' + g.map(function (o) { return cardHTML(o, 300); }).join('') + '</div>'; });
        }
        box.innerHTML = list.length ? html : '<p class="ntm-empty">مفيش عروض بالاسم ده. جرّب كلمة تانية.</p>';
        announce(list.length + ' عرض');
      }
      drawer.__paint = paint; paint();
      input.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { q = input.value.trim(); paint(); if (q.length > 1) track('search', { search_term: q.slice(0, 40) }); }, 220); });
      $('.ntm-filters', drawer).onclick = function (e) { var b = e.target.closest('[data-f]'); if (!b) return; f = b.getAttribute('data-f'); $$('[data-f]', drawer).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); paint(); track('magazine_list_filter', { filter: f }); };
      $('[data-a="dclose"]', drawer).onclick = closeDrawer;
      drawer.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheetEl) closeDrawer(); trapKeys(drawer, e); });
      $('.ntm-dr-b', drawer).addEventListener('click', function (e) { var c = e.target.closest('[data-offer]'), o = c && BYID[c.getAttribute('data-offer')]; if (o && isLive(o)) { e.preventDefault(); track('magazine_product_preview', { offer_id: o.id, item_id: gaItem(o).item_id }); openSheet(o, c); } });
    }
    drawer.classList.add('ntm-open'); document.body.style.overflow = 'hidden'; app.setAttribute('aria-hidden', 'true'); app.inert = true;
    setTimeout(function () { $('[data-a="dclose"]', drawer).focus({ preventScroll: true }); }, 60);
    track('magazine_list_open', {});
  }
  function closeDrawer() {
    if (!drawer || !drawer.classList.contains('ntm-open')) return;
    drawer.classList.remove('ntm-open'); document.body.style.overflow = ''; app.removeAttribute('aria-hidden'); app.inert = false;
    if (drawerFocus && drawerFocus.focus) drawerFocus.focus({ preventScroll: true });
  }
  function closeAll(keepDrawer) { closeSheet(true); if (!keepDrawer) closeDrawer(); }
  /* sheet opened from inside the drawer: the drawer stays open underneath */
  var _open = openSheet; openSheet = function (o, t) { _open(o, t); if (drawer && drawer.classList.contains('ntm-open') && sheetEl) drawer.inert = true; };
  var _close = closeSheet; closeSheet = function (s) { if (drawer) drawer.inert = false; _close(s); if (drawer && drawer.classList.contains('ntm-open')) { document.body.style.overflow = 'hidden'; app.inert = true; } };

  /* ================= share ================= */
  function toast(t) { var x = $('.ntm-toast'); if (x) x.remove(); x = el('div', 'ntm-toast', esc(t)); document.body.appendChild(x); announce(t); setTimeout(function () { x.remove(); }, 2600); }
  function share(o) {
    var base = location.origin + location.pathname, url = base + '?utm_source=share&utm_medium=magazine_share&utm_campaign=magazine_' + ED.id + (o ? '#' + o.id : '');
    var text = o ? o.title + ' بـ ' + sar(o.price) + ' ر.س' + (o.old ? ' بدل ' + sar(o.old) + ' ر.س' : '') + ' — مجلة ناتشو' : 'مجلة ناتشو — ' + ED.name;
    track('share', { method: navigator.share ? 'native' : 'copy', content_type: o ? 'offer' : 'magazine', item_id: o ? o.id : ED.id });
    if (navigator.share) { navigator.share({ title: 'مجلة ناتشو', text: text, url: url }).catch(function () {}); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('تم نسخ الرابط'); }).catch(function () { window.prompt('انسخ الرابط', url); });
  }

  /* ================= boot ================= */
  function keys() {
    document.addEventListener('keydown', function (e) {
      if (sheetEl || (drawer && drawer.classList.contains('ntm-open'))) return;
      if (/input|textarea/i.test((e.target || {}).tagName || '')) return;
      if (e.key === 'ArrowLeft') { next(); e.preventDefault(); } else if (e.key === 'ArrowRight') { prev(); e.preventDefault(); }
    });
  }
  function next() { if (view.next) { view.next(); track('magazine_nav', { via: 'arrow', dir: 'next' }); } else if (view.kind === 'flip') $('[data-a="dnext"]').click(); else { view.go(view.cur() + 1, 'arrow'); track('magazine_nav', { via: 'arrow', dir: 'next' }); } }
  function prev() { if (view.prev) { view.prev(); track('magazine_nav', { via: 'arrow', dir: 'prev' }); } else if (view.kind === 'flip') $('[data-a="dprev"]').click(); else { view.go(view.cur() - 1, 'arrow'); track('magazine_nav', { via: 'arrow', dir: 'prev' }); } }
  function deepLink() {
    var h = location.hash.replace('#', '');
    if (BYID[h] && view.kind !== 'scroll') { var k = view.offerScreen(h); if (k > -1) view.go(k, 'deeplink'); }
    else if (BYID[h]) { var t = $('[data-offer="' + h + '"]'); if (t) setTimeout(function () { t.scrollIntoView({ block: 'center' }); t.classList.add('ntm-flash'); }, 300); }
    else if (/^p\d+$/.test(h)) view.go(view.pageOf(+h.slice(1)), 'deeplink');
  }
  function start(d) {
    ED = d; OFFERS = d.offers || []; SECS = d.sections || [];
    OFFERS.forEach(function (o) { BYID[o.id] = o; });
    // Sections with nothing to show (pending offers hidden) drop out; pages are renumbered from the data.
    SECS = SECS.filter(function (s) { return secOffers(s.id).length > 0; });
    ISS = d.issue || { no: '01', season: '', theme: d.name, note: '', sign: 'فريق ناتشو' };
    var pgs = [{ n: 1, type: 'cover' }];
    SECS.forEach(function (s) {
      secPlan(s).forEach(function (p, k) { p.n = pgs.length + 1; p.type = 'section'; p.section = s.id; p.sec = s; p.first = k === 0; pgs.push(p); if (!k) s.page = p.n; });
      s.nums = pgs.filter(function (p) { return p.sec === s; }).map(function (p) { return p.n; });
    });
    if (picks().length >= 3) pgs.push({ n: pgs.length + 1, type: 'picks' });
    pgs.push({ n: pgs.length + 1, type: 'back' }); ED.pages = pgs;
    document.title = 'مجلة ناتشو | ' + d.name;
    shell(); render(); keys();
    var rt = 0, lastW = window.innerWidth, lastWide = WIDE_MQ.matches;
    window.addEventListener('resize', function () {
      clearTimeout(rt); rt = setTimeout(function () {
        if (WIDE_MQ.matches !== lastWide || Math.abs(window.innerWidth - lastW) > 40) { lastWide = WIDE_MQ.matches; lastW = window.innerWidth; render(); }
        else stageHeight();
      }, 200);
    });
    track('magazine_open', { magazine_live_offers: liveCount(), magazine_offers: OFFERS.length, magazine_phase: phase().k });
    deepLink();
  }
  fetch(CFG.dataUrl || 'data/edition.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(start).catch(function (e) {
    app.removeAttribute('aria-busy');
    app.innerHTML = '<div class="ntm-fail" role="alert"><p>تعذّر تحميل المجلة. جرّب تحدّث الصفحة.</p><p><a href="https://natchostore.com/">تسوّق من natchostore.com</a></p></div>';
    track('magazine_error', { error: String(e && e.message || e).slice(0, 80) });
  });
})();
