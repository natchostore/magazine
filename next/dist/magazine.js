/*! Natcho magazine viewer v1 - forked from the El Hekma magazine viewer v3 (3e4cafb). Page flip: StPageFlip (MIT). Loads data/current.json. */
(function () {
  'use strict';
  if (window.__ntmMag) return; window.__ntmMag = 1;
  function goto(u) { location.href = u; }
  var SCRIPT = document.currentScript && document.currentScript.src || '';
  var BASE = SCRIPT ? SCRIPT.replace(/dist\/magazine(\.min)?\.js.*$/, '') : '';
  var STORE_URL = 'https://natchostore.com/';
  var FLIP_JS = BASE + 'dist/vendor/page-flip.browser.js';   // self-hosted page-flip 2.0.7 (MIT, licence beside it)
  // colours are CSS variables (:root-like block below); C.pink = the sale colour (deep green here), C.accent = fills / icons
  var C = { green: 'var(--nt-primary)', green2: 'var(--nt-primary-tint)', pink: 'var(--nt-sale)', accent: 'var(--nt-accent)', pink2: 'var(--nt-accent-tint)', ink: 'var(--nt-ink)', mute: 'var(--nt-muted)', line: 'var(--nt-line)', bg: 'var(--nt-stage)' };
  var dl;   // set below: the store's GTM dataLayer when embedded, an own list when standalone (gtag is called directly there)
  var ED = null;
  var MODEG = null;   // r7: how the reader is viewing the pages: flip (desktop book), turn (phone page turning) or scroll (phone column)
  // ON_STORE: embedded on natchostore.com (GTM reads dataLayer). Otherwise standalone (QR / WhatsApp / app links):
  // events go straight to GA4 through gtag (index.html loads it), and every product link carries UTMs.
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ON_STORE = /(^|\.)natchostore\.com$/.test(location.hostname);
  dl = ON_STORE ? (window.dataLayer = window.dataLayer || []) : (window.ntmDataLayer = window.ntmDataLayer || []);
  var QS = new URLSearchParams(location.search);
  var ENTRY = { source: QS.get('utm_source') || (document.referrer ? 'referral' : 'direct'), medium: QS.get('utm_medium') || (QS.get('utm_source') ? '' : 'none'), campaign: QS.get('utm_campaign') || 'magazine' };
  function send(ev, o, beacon) {
    if (o.ecommerce) dl.push({ ecommerce: null });   // GTM (store): clear the previous ecommerce object, the GA4 tag reads ecommerce.items
    dl.push(o);
    if (!ON_STORE && typeof window.gtag === 'function') { var g = {}; for (var k in o) if (k !== 'event' && k !== 'ecommerce') g[k] = o[k]; if (beacon) g.transport_type = 'beacon'; window.gtag('event', ev, g); }   // gtag (standalone) takes items / currency / value at the top level
  }
  // R4: product identity on the click / preview events: item_id = Zid product id (the chosen kind's own id), price = the price shown now, items[] in GA4 shape
  function ident(h) {
    if (!h) return {};
    var pr = (h.__pr || { now: h.price }).now, it = { item_id: h.pid, item_name: h.title, price: pr, item_category: h.cat || '' };
    if (!it.item_id) it.item_id = h.id;
    var o = { item_id: it.item_id, item_name: h.title, price: pr, item_category: it.item_category, currency: 'SAR', value: pr, items: [it] };
    if (ON_STORE) o.ecommerce = { currency: 'SAR', value: pr, items: [it] };
    return o;
  }
  function track(ev, p, beacon) {   // beacon: the page is about to navigate away (standalone: GA4 sends it with sendBeacon so the hit survives)
    try {
      var o = { event: ev, magazine: 'natcho-magazine', magazine_brand: 'natcho', magazine_edition: ED && ED.id, magazine_host: ON_STORE ? 'store' : 'standalone', magazine_entry_source: ENTRY.source, magazine_entry_medium: ENTRY.medium }; if (MODEG) o.magazine_mode = MODEG;
      var hh = p && p._h; for (var k in p) if (k !== '_h') o[k] = p[k];
      if (hh) { var id = ident(hh); for (var q in id) if (o[q] == null) o[q] = id[q]; }
      send(ev, o, beacon);
      if (ev === 'select_promotion') { var c = {}; for (var j in o) c[j] = o[j]; c.event = 'magazine_product_click'; send('magazine_product_click', c, beacon); }
    } catch (x) {}
  }
  function shareUrl(u, content) { try { var x = new URL(u, location.href); ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach(function (k) { x.searchParams.delete(k); }); x.searchParams.set('utm_source', 'whatsapp'); x.searchParams.set('utm_medium', 'list_share'); x.searchParams.set('utm_campaign', 'magazine_' + ((ED && ED.id) || 'edition')); if (content) x.searchParams.set('utm_content', content); return x.toString(); } catch (e) { return u; } }
  function utm(u, content) {   // standalone only: keep the original channel (qr, app, whatsapp...) on the store visit
    if (ON_STORE || !/^https:\/\/(www\.)?natchostore\.com\//.test(u || '')) return u;
    try { var x = new URL(u); x.searchParams.set('utm_source', ENTRY.source === 'direct' ? 'magazine' : ENTRY.source); x.searchParams.set('utm_medium', ENTRY.medium && ENTRY.medium !== 'none' ? ENTRY.medium : 'magazine');
      x.searchParams.set('utm_campaign', 'magazine_' + ((ED && ED.id) || 'edition')); if (content) x.searchParams.set('utm_content', content); return x.toString(); } catch (e) { return u; }
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function sar(v) { if (v == null || isNaN(v)) return ''; var r = Math.round(v * 100) / 100; return r.toLocaleString('en-US', r % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {}); }   // r2: 205.2 -> 205.20, as printed
  function media(src) { var m = String(src || '').match(/https:\/\/media\.zid\.store\/[^?#\s]+/); return m ? m[0] : src; }
  function sized(src, w) { if (PAGE_RE.test(src)) return String(src).replace(PAGE_RE, '$1' + (w <= 240 ? '-240' : w <= 900 ? '-900' : w <= 1200 ? '-1200' : '') + '.webp'); src = media(src); return /^https:\/\/media\.zid\.store\//.test(src) ? 'https://img.zid.store/img/fit=scale-down,width=' + w + '/' + src : src; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function svg(d, s) { return '<svg viewBox="0 0 24 24" width="' + (s || 18) + '" height="' + (s || 18) + '" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  /* Icons: Lucide (ISC License, https://lucide.dev; parts derived from Feather, MIT, Cole Bemis) */
  function lu(inner, sz, sw) { return '<svg viewBox="0 0 24 24" width="' + (sz || 18) + '" height="' + (sz || 18) + '" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.9) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>'; }
  var LU = {
    cartplus: '<path d="M16 5h6"/><path d="M19 2v6"/><path d="m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18"/><path d="M4.564 5H12"/><path d="M6.25 14h12.712a2 2 0 0 0 1.991-1.57l.172-1.041"/><circle cx="18" cy="20" r="2"/><circle cx="8" cy="20" r="2"/>',
    ext: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',
    check: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.34-4.34"/>',
    heart: '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>'
  };
  var I = {
    r: svg('M9 6l6 6-6 6', 22), l: svg('M15 6l-6 6 6 6', 22), bag: svg('M6 7h12l-1 13H7L6 7zm3 0a3 3 0 016 0', 16), cart: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3.06 15.19l.37-2.07c.43-2.45.65-3.67 1.5-4.4C5.78 8 7.01 8 9.47 8h5.06c2.46 0 3.68 0 4.54.72.85.73 1.07 1.95 1.5 4.4l.37 2.07c.6 3.39.9 5.08-.02 6.2-.92 1.11-2.62 1.11-6.02 1.11H9.1c-3.4 0-5.1 0-6.02-1.11-.92-1.12-.62-2.81-.02-6.2z" stroke="currentColor" stroke-width="1.9"/><path d="M7.5 8l.17-2.01A4.35 4.35 0 0112 2a4.35 4.35 0 014.33 3.99L16.5 8" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    list: svg('M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01'), share: svg('M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7M16 6l-4-4-4 4M12 2v14'), full: svg('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'),
    x: svg('M6 6l12 12M18 6L6 18'), check: svg('M5 12l5 5L20 7', 16), search: svg('M11 18a7 7 0 100-14 7 7 0 000 14zm9 3l-4.3-4.3', 16),
    storebag: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3.06 15.19l.37-2.07c.43-2.45.65-3.67 1.5-4.4C5.78 8 7.01 8 9.47 8h5.06c2.46 0 3.68 0 4.54.72.85.73 1.07 1.95 1.5 4.4l.37 2.07c.6 3.39.9 5.08-.02 6.2-.92 1.11-2.62 1.11-6.02 1.11H9.1c-3.4 0-5.1 0-6.02-1.11-.92-1.12-.62-2.81-.02-6.2z" stroke="currentColor" stroke-width="1.9"/><path d="M7.5 8l.17-2.01A4.35 4.35 0 0112 2a4.35 4.35 0 014.33 3.99L16.5 8" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    trolley: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 4h2.6l2.3 10.2h10.1l2.1-7.4H6.3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.2" cy="18.6" r="1.7" fill="currentColor"/><circle cx="16.4" cy="18.6" r="1.7" fill="currentColor"/></svg>',
    shop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l-1 12H7L6 8zm3 0V7a3 3 0 016 0v1" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'
  };

  I.cart = lu(LU.cartplus, 18); I.bag = lu(LU.ext, 17); I.list = lu(LU.grid, 18); I.share = lu(LU.share, 18); I.x = lu(LU.x, 20, 2); I.check = lu(LU.check, 18, 2.4); I.search = lu(LU.search, 17); I.heart = lu(LU.heart, 18);
  // official Saudi riyal symbol (SAMA, public domain), used as a mask so it takes the text colour
  var SRCW = [900, 1200, 1996];   // page image widths offered to the browser (files p<n>-900 / -1200 / p<n>)
  var PAGE_RE = /(assets\/pages\/p\d+)\.webp/;
  var SAR_URI = 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1124.14 1256.39'><path d='M699.62,1113.02h0c-20.06,44.48-33.32,92.75-38.4,143.37l424.51-90.24c20.06-44.47,33.31-92.75,38.4-143.37l-424.51,90.24ZM1085.73,895.8c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.33v-135.2l292.27-62.11c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.27V66.13c-50.67,28.45-95.67,66.32-132.25,110.99v403.35l-132.25,28.11V0c-50.67,28.44-95.67,66.32-132.25,110.99v525.69l-295.91,62.88c-20.06,44.47-33.33,92.75-38.42,143.37l334.33-71.05v170.26l-358.3,76.14c-20.06,44.47-33.32,92.75-38.4,143.37l375.04-79.7c30.53-6.35,56.77-24.4,73.83-49.24l68.78-101.97v-.02c7.14-10.55,11.3-23.27,11.3-36.97v-149.98l132.25-28.11v270.4l424.53-90.28Z'/></svg>") + '")';
  var CSS = [
    '.ntm{direction:rtl;color:' + C.ink + ';max-width:1440px;margin:0 auto;-webkit-font-smoothing:antialiased;overflow-x:clip}',
    '.ntm *{box-sizing:border-box}.ntm button,.ntm-sheet button,.ntm-drw button,.ntm-lb button,.ntm-tipbox button,.ntm-toast button,.ntm-fnav,.ntm-sheet,.ntm-drw,.ntm-lb,.ntm-tipbox,.ntm-toast{font-family:inherit;line-height:1.25}.ntm-sheet,.ntm-drw,.ntm-lb,.ntm-tipbox,.ntm-toast,.ntm-fnav{font-family:Tajawal,Tahoma,Arial,sans-serif}',
    '.ntm-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 12px}',
    '.ntm-ttl{display:flex;flex-direction:column;gap:3px;min-width:0}.ntm-ttl small{color:' + C.pink + ';font-weight:700;font-size:12px}.ntm-ttl b{font-size:20px;line-height:1.3}',
    '.ntm-chip{display:inline-flex;align-items:center;gap:6px;background:' + C.green2 + ';color:' + C.green + ';border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700;width:max-content;max-width:100%}',
    '.ntm-chip i{width:7px;height:7px;border-radius:50%;background:' + C.green + ';display:inline-block;flex:none}.ntm-chip.urgent{background:' + C.pink2 + ';color:' + C.pink + '}.ntm-chip.urgent i{background:' + C.pink + '}',
    '.ntm-acts{display:flex;gap:8px}.ntm-ic{display:inline-flex;align-items:center;gap:6px;height:44px;min-width:44px;padding:0 14px;border-radius:999px;border:1px solid ' + C.line + ';background:#fff;color:' + C.ink + ';font-size:13.5px;cursor:pointer;transition:border-color .15s,color .15s}',
    '.ntm-ic:hover,.ntm-ic:focus-visible{border-color:' + C.green + ';color:' + C.green + ';outline:none}.ntm-ic:focus-visible,.ntm-add:focus-visible,.ntm-x:focus-visible{box-shadow:0 0 0 3px rgba(1,114,48,.35)}.ntm-ic.pri{background:' + C.green + ';border-color:' + C.green + ';color:#fff}.ntm-ic.pri:hover{color:#fff;filter:brightness(1.05)}',
    '.ntm-page{position:relative;background:#fff;user-select:none;-webkit-user-select:none;overflow:hidden}.ntm-page>img{display:block;width:100%!important;height:auto;margin:0!important;max-width:none!important;cursor:zoom-in;background:#EEF1EA}',
    '.ntm-hs{min-height:0!important;max-height:none!important;min-width:0!important;position:absolute;display:block;border-radius:12px;cursor:pointer;-webkit-tap-highlight-color:transparent;outline:none}',
    '.ntm-hs:before{content:"";position:absolute;inset:0;border-radius:12px;border:2px solid transparent;transition:border-color .2s,background .2s}',
    '.ntm-hs:hover:before,.ntm-hs:focus-visible:before,.ntm-hs.hl:before{border-color:' + C.green + ';background:rgba(1,114,48,.08)}',
    '.ntm-dot{position:absolute;left:6px;top:6px;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.96);color:' + C.green + ';display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px ' + C.green + ',0 0 0 4px rgba(255,255,255,.85),0 3px 10px rgba(0,0,0,.3);pointer-events:none;transition:transform .3s cubic-bezier(.34,1.56,.64,1),background .15s,color .15s}',
    '.ntm-dot svg{width:20px;height:20px}.ntm-seen .ntm-dot{animation:ntmpop .34s cubic-bezier(.34,1.56,.64,1) both}.ntm-seen .ntm-hs:nth-child(3n+2) .ntm-dot{animation-delay:.06s}.ntm-seen .ntm-hs:nth-child(3n) .ntm-dot{animation-delay:.12s}@keyframes ntmpop{from{transform:scale(.4);opacity:0}to{transform:none;opacity:1}}',
    '',
    '.ntm-hs:hover .ntm-dot,.ntm-hs.hl .ntm-dot{transform:scale(1.12);background:' + C.green + ';color:#fff;box-shadow:0 0 0 2px #fff,0 3px 12px rgba(1,114,48,.45)}.ntm-hs.ntm-k-goto .ntm-dot{left:50%;top:50%;margin:-17px 0 0 -17px;background:' + C.green + ';color:#fff;box-shadow:0 0 0 3px rgba(255,255,255,.9),0 3px 10px rgba(0,0,0,.3)}',
    '@media (max-width:420px){.ntm-dot{width:30px;height:30px;left:4px;top:4px}.ntm-dot svg{width:18px;height:18px}}@keyframes ntmring{0%{transform:scale(.7);opacity:1}100%{transform:scale(1.55);opacity:0}}',
    '.ntm-tipbox{position:fixed;z-index:99998;width:280px;background:#fff;border-radius:16px;box-shadow:0 12px 32px rgba(0,0,0,.22);padding:12px;display:flex;flex-direction:column;gap:10px;opacity:0;pointer-events:none;transition:opacity .15s;direction:rtl}.ntm-tipbox.on{opacity:1;pointer-events:auto}',
    '.ntm-tipbox .tp{display:flex;gap:10px;align-items:center}.ntm-tipbox .tb{display:flex;gap:8px}.ntm-tipbox .ntm-add{flex:1;height:40px}.ntm-tipbox .ntm-sec{height:40px;padding:0 12px;font-size:13px;border-radius:10px}',
    '.ntm-tipbox img{width:56px!important;height:56px;object-fit:contain;border-radius:8px;background:#fafafa;flex:none}.ntm-tipbox>span{display:flex;flex-direction:column;gap:3px;font-size:12.5px;line-height:1.45;min-width:0}.ntm-tipbox em{font-style:normal;color:var(--nt-primary);font-weight:700;font-size:12px}',
    '.ntm-tip-unused{position:absolute;z-index:5;bottom:calc(50% + 22px);right:50%;transform:translateX(50%) translateY(6px);width:240px;background:#fff;border-radius:14px;box-shadow:0 12px 32px rgba(0,0,0,.2);padding:10px;display:flex;gap:10px;align-items:center;opacity:0;pointer-events:none;transition:opacity .18s,transform .18s}',
    '.ntm-hs:hover .ntm-tip,.ntm-hs:focus-visible .ntm-tip{opacity:1;transform:translateX(50%) translateY(0)}',
    '.ntm-tip img{width:56px!important;height:56px;object-fit:contain;border-radius:8px;background:#fafafa;flex:none}.ntm-tip>span{display:flex;flex-direction:column;gap:3px;font-size:12.5px;line-height:1.45;min-width:0}',
    '.ntm-now{color:' + C.pink + ';font-weight:800;font-size:15px;white-space:nowrap}.ntm-was{color:' + C.mute + ';text-decoration:line-through;font-size:12px;white-space:nowrap}',
    '.ntm-off{display:inline-block;background:' + C.pink2 + ';color:var(--nt-sale);font-weight:700;font-size:12px;border-radius:6px;padding:1px 6px;white-space:nowrap}.ntm-oos{color:#a8322d;font-size:12px;font-weight:700}',
    '.ntm-br{display:inline-flex;align-items:center;gap:5px;background:' + C.green2 + ';color:' + C.green + ';font-weight:700;font-size:11.5px;border-radius:8px;padding:2px 8px;width:max-content}.ntm-add.br{background:#fff;color:' + C.green + ';border:1px solid ' + C.green + '}.ntm-hs.ntm-k-br .ntm-dot{background:' + C.green + '}',
    '.ntm-pr{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 6px}',
    '@media (prefers-reduced-motion:reduce){.ntm-seen .ntm-dot{animation:none}.ntm *,.ntm-sheet *,.ntm-lb *,.ntm-drw *{transition:none!important;animation:none!important}}',
    '.ntm-desk{display:none}.ntm-dwrap{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;align-items:start}.ntm-dwrap>*{min-width:0;max-width:100%}.ntm-side{min-width:0;overflow:hidden}',
    '.ntm-stage{position:relative;display:flex;justify-content:center;align-items:center;padding:14px 66px;background:radial-gradient(ellipse at center,#fff 0,' + C.bg + ' 72%);border-radius:22px;min-height:300px}',
    '.ntm-book{transition:transform .45s ease}.ntm-arrow{position:absolute;top:50%;transform:translateY(-50%);width:50px;height:50px;border-radius:50%;border:1px solid ' + C.line + ';background:#fff;color:' + C.ink + ';display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.09);z-index:3;transition:opacity .2s,color .15s}',
    '.ntm-arrow:hover{color:' + C.green + ';border-color:' + C.green + '}.ntm-arrow[disabled]{opacity:.25;cursor:default}.ntm-arrow.next{left:8px}.ntm-arrow.prev{right:8px}',
    '.ntm-pno{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);background:rgba(19,35,26,.85);color:#fff;font-size:12px;border-radius:999px;padding:3px 12px;z-index:3}',
    '.ntm-thumbs{display:flex;gap:8px;justify-content:center;margin:12px 0 0;flex-wrap:wrap}.ntm-th{width:50px;border-radius:6px;overflow:hidden;border:2px solid transparent;cursor:pointer;opacity:.55;transition:opacity .15s,border-color .15s;background:#fff;padding:0}',
    '.ntm-th img{display:block;width:100%!important;height:auto}.ntm-th.on,.ntm-th:hover{opacity:1;border-color:' + C.green + '}',
    '.ntm-side{background:#fff;border:1px solid ' + C.line + ';border-radius:20px;padding:14px}.ntm-side h3{margin:0 0 4px;font-size:16px;color:' + C.green + '}.ntm-side>p{margin:0 0 10px;color:' + C.mute + ';font-size:12px}',
    '.ntm-side .ntm-items{display:flex;flex-direction:column;gap:10px}',
    '@media (min-width:1280px){.ntm-dwrap{grid-template-columns:minmax(0,1fr) 330px}.ntm-side{position:sticky;top:calc(var(--ntm-top,90px) + 10px);max-height:calc(100vh - var(--ntm-top,90px) - 30px);overflow:auto}}',
    '@media (min-width:900px) and (max-width:1279px){.ntm-side .ntm-items{flex-direction:row;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:6px}.ntm-side .ntm-it{flex:0 0 300px;scroll-snap-align:start}}',
    '.ntm-it{display:flex;gap:10px;align-items:center;border:1px solid ' + C.line + ';border-radius:14px;padding:9px;background:#fff;transition:border-color .15s,box-shadow .15s}',
    '.ntm-it:hover,.ntm-it.hl{border-color:' + C.green + ';box-shadow:0 6px 18px rgba(1,114,48,.12)}.ntm-it>a.im{flex:none;display:block}.ntm-it img{width:64px!important;height:64px;object-fit:contain;border-radius:10px;background:#fafafa;display:block}',
    '.ntm-it .tx{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}.ntm-it .nm{font-size:12.5px;font-weight:700;line-height:1.45;color:' + C.ink + '!important;text-decoration:none!important;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.ntm-add{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:5px;height:44px;min-width:44px;padding:0 12px;border-radius:10px;border:0;background:' + C.green + ';color:#fff;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap;transition:filter .15s,background .2s,transform .1s}.ntm-add:active{transform:scale(.97)}.ntm-add svg{flex:none}',
    '.ntm-add:hover{filter:brightness(1.06)}.ntm-add.ok{background:' + C.green + '}.ntm-add.view{background:' + C.green + ';color:#fff;border:0}.ntm-add.ok svg path{stroke-dasharray:24;stroke-dashoffset:24;animation:ntmdraw .3s .05s cubic-bezier(.2,0,0,1) forwards}@keyframes ntmdraw{to{stroke-dashoffset:0}}.ntm-add[disabled]{opacity:.5;cursor:default}',
    '.ntm-list{display:block}.ntm-chips{display:flex;gap:6px;overflow-x:auto;padding:2px 2px 10px;scrollbar-width:none}.ntm-chips::-webkit-scrollbar{display:none}',
    '.ntm-chip2{flex:none;width:44px;border-radius:6px;overflow:hidden;border:2px solid transparent;padding:0;background:#fff;opacity:.6;position:relative}.ntm-chip2 img{display:block;width:100%!important;height:auto}.ntm-chip2.on{border-color:' + C.green + ';opacity:1}',
    '.ntm-chip2 span{position:absolute;bottom:2px;left:50%;transform:translateX(-50%);background:rgba(19,35,26,.8);color:#fff;font-size:10px;border-radius:6px;padding:0 5px;line-height:15px}',
    '.ntm-pg{background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,.06);margin:0 0 18px;scroll-margin-top:calc(var(--ntm-top,0px) + 10px)}',
    '.ntm-pg .ntm-shop{padding:12px 12px 14px;border-top:1px solid ' + C.line + '}.ntm-pg .ntm-shop h3{margin:0 0 8px;font-size:14.5px;color:' + C.green + '}',
    '.ntm-pg .ntm-items{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:4px;scrollbar-width:none}.ntm-pg .ntm-items::-webkit-scrollbar{display:none}.ntm-pg .ntm-it{flex:0 0 86%;scroll-snap-align:start}',
    '.ntm-fnav{position:fixed;left:50%;bottom:calc(16px + var(--ntm-bb,0px) + env(safe-area-inset-bottom));transform:translateX(-50%) translateY(20px);z-index:9998;display:flex;align-items:center;gap:2px;background:rgba(19,35,26,.9);color:#fff;border-radius:999px;padding:3px;box-shadow:0 6px 20px rgba(0,0,0,.25);opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;direction:rtl}',
    'body.ntm-toasting .ntm-fnav{opacity:0!important;pointer-events:none!important}.ntm-fnav.show{opacity:1;pointer-events:auto;transform:translateX(-50%)}.ntm-fnav button{width:44px;height:44px;border-radius:50%;border:0;background:transparent;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer}.ntm-fnav span{font-size:12.5px;padding:0 4px;white-space:nowrap}',
    '@media (min-width:900px){.ntm-desk{display:block}.ntm-list,.ntm-fnav{display:none!important}}',
    '@media (max-width:899px){.ntm-ttl b{font-size:17px}.ntm-bar{margin-bottom:8px}.ntm-ic span{display:none}.ntm-ic{width:44px;padding:0;justify-content:center}.ntm-ic.pri span{display:inline}.ntm-ic.pri{width:auto;padding:0 12px}.ntm-ic.full{display:none}}',
    '.ntm-sheet,.ntm-drw,.ntm-lb{position:fixed;inset:0;z-index:99999;display:none;direction:rtl}.ntm-sheet.open,.ntm-drw.open,.ntm-lb.open{display:block}',
    '.ntm-bg{position:absolute;inset:0;background:rgba(20,20,20,.5);animation:ntmfade .2s}',
    '.ntm-sheet .box{position:absolute;left:0;right:0;bottom:0;background:#fff;border-radius:22px 22px 0 0;padding:10px 18px calc(18px + env(safe-area-inset-bottom));animation:ntmup .38s cubic-bezier(.05,.7,.1,1);box-shadow:0 -8px 30px rgba(0,0,0,.2);max-width:560px;margin:0 auto;max-height:85vh;overflow:auto}',
    '.ntm-grab{width:44px;height:5px;border-radius:3px;background:#ddd;margin:0 auto 12px}.ntm-sheet .ntm-row{display:flex;gap:14px;align-items:center}',
    '.ntm-sheet .ntm-row img{width:100px!important;height:100px;object-fit:contain;border-radius:14px;background:#fafafa;flex:none}.ntm-sheet h4{margin:0 0 8px;font-size:15px;line-height:1.5;font-weight:700}',
    '@media (max-width:899px){.ntm-sheet .acts{position:sticky;bottom:calc(-18px - env(safe-area-inset-bottom));z-index:3;background:#fff;margin:16px -18px 0;padding:10px 18px calc(10px + env(safe-area-inset-bottom));box-shadow:0 -8px 14px -8px rgba(19,35,26,.16)}}',
    '@media (max-width:899px){.ntm .ntm-page[data-page="1"] .ntm-hs.ntm-k-goto:after{top:-14px;bottom:-14px}}',
    '.ntm-pulse .ntm-stamp.pls:before{animation:none!important}.ntm-stamp i.pl{position:absolute;left:-19px;bottom:-12px;width:20px;height:20px;border-radius:50%;background:#fff;color:#017230;font-style:normal;font-weight:900;font-size:17px;line-height:21px;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,.3);text-shadow:none;pointer-events:none}',
    '.ntm-sheet .vat{color:' + C.mute + ';font-size:11.5px;margin-top:4px}.ntm-sheet .acts{display:flex;gap:10px;margin-top:16px}.ntm-sheet .ntm-add{flex:1;height:52px;font-size:15.5px;border-radius:14px}',
    '.ntm-sheet .box .ntm-x.qx{position:absolute;top:12px;left:12px;z-index:2}.ntm-sheet .qv{display:grid;grid-template-columns:110px 1fr;gap:16px;align-items:start}',
    '.ntm-sheet .qi{background:#fff;border-radius:16px;display:flex;align-items:center;justify-content:center;aspect-ratio:1}.ntm-sheet .qi img{width:100%!important;height:100%;object-fit:contain;border-radius:16px}',
    '.ntm-sheet .qd h4{margin:0 0 8px;font-size:16px;line-height:1.5;font-weight:700;padding-left:40px}.ntm-sheet .qd .ntm-now{font-size:20px}',
    '.ntm-sheet .qs{margin:12px 0 0;padding:0 18px 0 0;color:' + C.ink + ';font-size:13px;line-height:1.7}.ntm-sheet .qs li{margin:0 0 2px}.ntm-sheet .qs li.sk{list-style:none;height:12px;border-radius:6px;background:#ECEFE8;margin:6px 0}',
    '.ntm-sheet .acts{display:flex;gap:10px;margin-top:16px;align-items:stretch}.ntm-qty,.ntm-sheet .qty{display:flex;align-items:center;border:1px solid ' + C.line + ';border-radius:14px;overflow:hidden;flex:none}',
    '.ntm-sheet .qty button{width:44px;height:50px;border:0;background:#fff;font-size:20px;cursor:pointer;color:' + C.ink + '}.ntm-sheet .qty span{min-width:28px;text-align:center;font-weight:700}',
    '.ntm-sheet .qlink{display:inline-block;margin-top:12px;color:' + C.green + '!important;font-weight:700;font-size:13.5px;text-decoration:none!important}',
    '@media (max-width:899px){.ntm-sheet .qv{grid-template-columns:1fr}.ntm-sheet .qi{max-height:220px;aspect-ratio:auto;height:220px}.ntm-sheet .qd h4{padding-left:0}}',
    // r6: phone landscape (max-height 500px): the quick view puts the picture beside the text, capped at 35vh, so the title, price and buy button show on open
    '@media (max-height:500px){.ntm-sheet .qi{max-height:35vh}}@media (max-height:500px) and (max-width:899px){.ntm-sheet .box{max-height:calc(100vh - 8px);max-width:min(760px,100vw);padding-top:6px}.ntm-sheet .ntm-grab{margin-bottom:6px}.ntm-sheet .box .qv{grid-template-columns:minmax(0,30%) minmax(0,1fr)!important;gap:14px}.ntm-sheet .qi{height:35vh;aspect-ratio:auto}.ntm-sheet .qd .pz{margin:0 0 4px;padding-left:44px}.ntm-sheet .qd h4{margin:0 0 6px;font-size:15.5px}}',
    '@media (min-width:900px){.ntm-sheet .box{top:50%;bottom:auto;left:50%;right:auto;transform:translate(-50%,-50%);width:min(820px,92vw);max-width:none;border-radius:22px;padding:26px;animation:ntmfade .2s}.ntm-sheet .ntm-grab{display:none}.ntm-sheet .qv{grid-template-columns:330px 1fr;gap:26px}}',
    '.ntm-sec{height:50px;padding:0 16px;border-radius:14px;border:1px solid ' + C.line + ';background:#fff;color:' + C.ink + '!important;font-size:14px;cursor:pointer;display:inline-flex;align-items:center;text-decoration:none!important;white-space:nowrap}',
    '.ntm-drw .box{position:absolute;top:0;bottom:0;right:0;width:min(420px,100%);background:#fff;display:flex;flex-direction:column;animation:ntmin .34s cubic-bezier(.05,.7,.1,1);box-shadow:-8px 0 30px rgba(0,0,0,.2)}',
    '.ntm-drw .hd{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid ' + C.line + '}.ntm-drw .hd b{font-size:16px}',
    '.ntm-drw .sr{margin:12px 16px 4px;display:flex;align-items:center;gap:8px;border:1px solid ' + C.line + ';border-radius:12px;padding:0 12px;height:44px;color:' + C.mute + '}.ntm-drw .sr input{border:0;outline:0;flex:1;font:inherit;font-size:14px;background:transparent;min-width:0}',
    '.ntm-drw .bd{overflow:auto;padding:8px 16px 24px;flex:1}.ntm-drw h5{margin:14px 0 8px;font-size:13px;color:' + C.green + ';display:flex;justify-content:space-between;align-items:center}.ntm-drw h5 button{border:0;background:none;color:' + C.pink + ';font-size:12px;cursor:pointer}',
    '.ntm-drw .ntm-items{display:flex;flex-direction:column;gap:8px}.ntm-x{width:44px;height:44px;border-radius:50%;border:1px solid ' + C.line + ';background:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;color:' + C.ink + '}',
    '.ntm-lb .box{position:absolute;inset:0;display:flex;flex-direction:column}.ntm-lb .hd{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;background:rgba(20,20,20,.8);color:#fff;position:relative;z-index:2}',
    '.ntm-lb .hd .grp{display:flex;gap:8px}.ntm-lb .hd button{width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.16);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:20px}',
    '.ntm-lb .sc{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;position:relative;z-index:1}.ntm-lb .pg{margin:0 auto;transition:width .2s}',
    '.ntm-toast{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:100000;background:' + C.ink + ';color:#fff;border-radius:14px;padding:10px 14px;display:flex;gap:12px;align-items:center;font-size:13.5px;box-shadow:0 8px 24px rgba(0,0,0,.25);direction:rtl;animation:ntmup2 .25s ease;max-width:calc(100% - 32px)}',
    '.ntm-toast{min-width:min(300px,calc(100% - 32px))}.ntm-toast.top{bottom:auto;top:calc(14px + env(safe-area-inset-top));animation:ntmfade .2s}.ntm-sheet .box:focus,.ntm-drw .box:focus,.ntm-lb .box:focus{outline:none}',
    '.ntm-hs.d-bl .ntm-dot{top:auto;bottom:6px}.ntm-hs.d-br .ntm-dot{top:auto;bottom:6px;left:auto;right:6px}.ntm-hs.d-tr .ntm-dot{left:auto;right:6px}',
    '.ntm-hs.ntm-k-goto .ntm-dot{left:4px!important;top:50%!important;margin:-11px 0 0!important;width:22px!important;height:22px!important}.ntm-hs.ntm-k-goto .ntm-dot svg{width:14px;height:14px}',
    '.ntm-it .nm{-webkit-line-clamp:3}.ntm-pg .ntm-it .ntm-add.view,.ntm-side .ntm-it .ntm-add.view{width:44px;padding:0;font-size:0;gap:0}.ntm-pg .ntm-it .ntm-add.view svg,.ntm-side .ntm-it .ntm-add.view svg{width:19px;height:19px}',
    '.ntm-drw h5 button{color:' + C.green + '!important;font-weight:700;min-height:44px;padding:0 6px}.ntm-ttl small{color:' + C.green + '!important}.ntm-hs.hl:before{border-color:' + C.green + '!important;background:rgba(1,114,48,.08)!important}',
    '.ntm-drw .sr{height:48px}.ntm-drw .sr input{height:44px}.ntm-drw .sr input::-webkit-search-cancel-button{-webkit-appearance:none;width:18px;height:18px;border-radius:50%;background:#E4E9E1 url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23566459%27 stroke-width=%273%27%3E%3Cpath d=%27M18 6 6 18M6 6l12 12%27/%3E%3C/svg%3E") center/10px no-repeat;cursor:pointer}',
    '.ntm-off{color:var(--nt-sale)!important}@media (max-width:899px){.ntm{padding-bottom:70px}}',
    '@media (prefers-reduced-motion:reduce){.ntm-fnav,.ntm-toast{transition:none!important;animation:none!important}}',
    '.ntm-pr,del.ntm-was{position:relative}.ntm-sr{position:absolute!important;top:0;left:0;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}del.ntm-was{text-decoration:line-through}',
    '.ntm-hs:focus-visible{outline:3px solid ' + C.green + ';outline-offset:2px;border-radius:12px}.ntm-drw .sr:focus-within{border-color:' + C.green + ';box-shadow:0 0 0 3px rgba(1,114,48,.25)}',
    '@media (max-width:480px){.ntm-pg .ntm-it,.ntm-lstd .ntm-it,.ntm-drw .ntm-it{flex-wrap:wrap;row-gap:8px}.ntm-pg .ntm-it .tx,.ntm-lstd .ntm-it .tx,.ntm-drw .ntm-it .tx{flex:1 1 calc(100% - 80px)}.ntm-pg .ntm-it .ntm-add,.ntm-lstd .ntm-it .ntm-add,.ntm-drw .ntm-it .ntm-add{flex:1;width:auto!important;font-size:13px!important;gap:5px!important;padding:0 10px!important}.ntm-pg .ntm-it{flex:0 0 78%}.ntm-it .nm{-webkit-line-clamp:2}}',
    '.ntm-it.hl,.ntm-it:hover{border-color:' + C.green + '!important;box-shadow:0 6px 18px rgba(1,114,48,.12)!important}',
    '@media (max-width:899px){.ntm-toast:not(.top){bottom:calc(78px + var(--ntm-bb,0px) + env(safe-area-inset-bottom))}}',
    '.ntm-sheet .qd{min-width:0}@media (max-width:899px){.ntm-sheet .qv{grid-template-columns:minmax(0,1fr)!important}}@media (min-width:900px){.ntm-sheet .qv{grid-template-columns:330px minmax(0,1fr)!important}}',
    '.ntm-chip2{width:52px!important;overflow:visible!important}.ntm-chip2 em{display:block;font-style:normal;font-size:10px;line-height:1.3;color:' + C.ink + ';text-align:center;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ntm-chip2 img{border-radius:6px}',
    '.ntm-hs.ntm-k-store .ntm-dot{top:auto;bottom:-14px;left:50%;margin-left:-17px}.ntm-chip2 span{bottom:20px!important}.ntm-chips{padding-bottom:14px!important}.ntm-lstd .ntm-it{padding-left:9px!important}',
    '@media (max-width:899px){body.ntm-onstore .ntm-fnav{bottom:calc(76px + var(--ntm-bb,0px) + env(safe-area-inset-bottom))}body.ntm-onstore .ntm-toast:not(.top){bottom:calc(140px + var(--ntm-bb,0px) + env(safe-area-inset-bottom))}}',
    '.ntm-pg .ntm-items{-webkit-mask-image:linear-gradient(to left,#000 94%,transparent);mask-image:linear-gradient(to left,#000 94%,transparent)}.ntm-it .nm{min-height:44px;display:-webkit-box}',
    '.ntm-it .nm{line-height:22px!important;min-height:44px}.ntm-drw .ntm-it .nm{min-height:0}',
    '.ntm-lb .ntm-bg{background:rgba(12,14,13,.94)!important}.ntm-lb .hd button[data-z="x"]{background:#fff!important;color:' + C.ink + '!important}',
    '.ntm-dot{width:28px!important;height:28px!important;box-shadow:0 0 0 1.5px ' + C.green + ',0 2px 6px rgba(0,0,0,.22)!important}.ntm-dot svg{width:18px!important;height:18px!important}@media (max-width:420px){.ntm-dot{width:26px!important;height:26px!important}.ntm-dot svg{width:16px!important;height:16px!important}}',
    '.ntm-hs.ntm-k-store .ntm-dot{bottom:-24px!important}',
    '.ntm-side .ntm-it{flex-wrap:wrap}.ntm-side .ntm-it .tx{flex:1 1 calc(100% - 76px)}.ntm-side .ntm-it .ntm-add{flex:1;width:auto!important;font-size:13px!important;gap:5px!important;padding:0 10px!important}',
    '.ntm-sib .it .ntm-now{font-size:14px;color:' + C.pink + ';font-weight:800}.ntm-sibwrap.scrolls:not(.end) .ntm-sibrow{-webkit-mask-image:linear-gradient(to left,#000 85%,transparent);mask-image:linear-gradient(to left,#000 85%,transparent)}',
    '.ntm-add,.ntm-start,.ntm-sheet .ntm-add,.ntm-lstd .ft .ntm-add,.ntm-wa{border-radius:12px!important}',
    '.ntm-wa svg{color:#25d366}.ntm-wa:hover{background:' + C.green2 + '}',
    '.ntm-sheet .soon{display:inline-block;margin-top:8px;padding:3px 10px;border-radius:999px;background:' + C.pink2 + ';color:var(--nt-sale);font-weight:700;font-size:12px;line-height:18px}',
    '.ntm-th:focus-visible,.ntm-arrow:focus-visible,.ntm-chip2:focus-visible,.ntm-sv:focus-visible,.ntm-start:focus-visible,.ntm-wa:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(1,114,48,.35)}',
    '.ntm-chip2 em{font-size:11px!important}.ntm-chip2{opacity:1!important}.ntm-chip2:not(.on) img{opacity:.6}.ntm-side>p{text-wrap:balance}',
    '.ntm-sv.on svg,.ntm-x.qh.on svg{animation:ntmlike .28s cubic-bezier(.2,0,0,1)}@keyframes ntmlike{50%{transform:scale(1.25)}}',
    '.ntm-sheet.closing,.ntm-drw.closing{display:block}.ntm-sheet.closing .box{animation:ntmdown .2s cubic-bezier(.3,0,1,1) forwards}.ntm-drw.closing .box{animation:ntmout .2s cubic-bezier(.3,0,1,1) forwards}.ntm-sheet.closing .ntm-bg,.ntm-drw.closing .ntm-bg{animation:ntmfadeout .2s forwards}',
    '@keyframes ntmdown{to{transform:translateY(100%)}}@keyframes ntmout{to{transform:translateX(100%)}}@keyframes ntmfadeout{to{opacity:0}}@media (min-width:900px){.ntm-sheet.closing .box{animation:ntmfadeout .18s forwards}}',
    '.ntm-sheet .box .ntm-x.qh:focus-visible,.ntm-sib .it:focus-visible,.ntm-it .nm:focus-visible,.ntm-sheet .qty button:focus-visible,.ntm-lb .hd button:focus-visible,.ntm-toast button:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(1,114,48,.35)!important}',
    '.ntm-sibwrap{position:relative}.ntm-sibnav{display:none;position:absolute;top:50%;margin-top:-22px;width:44px;height:44px;border-radius:50%;border:1px solid ' + C.line + ';background:#fff;color:' + C.ink + ';align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.14);z-index:2;transition:opacity .15s,color .15s}.ntm-sibnav:hover{color:' + C.green + ';border-color:' + C.green + '}.ntm-sibnav[disabled]{opacity:0;pointer-events:none}.ntm-sibnav.prev{right:-8px}.ntm-sibnav.next{left:-8px}.ntm-sibwrap.scrolls .ntm-sibnav{display:flex}.ntm-sibnav:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(1,114,48,.35)}',
    '.ntm-sib{margin-top:16px;border-top:1px solid ' + C.line + ';padding-top:12px}.ntm-sib h5{margin:0 0 8px;font-size:13.5px;color:' + C.green + '}.ntm-sib .ntm-sibrow{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;padding-bottom:4px}.ntm-sib .ntm-sibrow::-webkit-scrollbar{display:none}',
    '.ntm-var{margin:2px 0 12px}.ntm-var h5{margin:0 0 6px;font-size:13px;color:' + C.green + '}.ntm-var .vr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.ntm-var .vc{display:flex;align-items:center;gap:8px;min-height:52px;border:1.5px solid ' + C.line + ';border-radius:12px;background:#fff;padding:6px 8px;cursor:pointer;font:inherit;font-size:12.5px;line-height:1.4;text-align:right;color:' + C.ink + '}.ntm-var .vc img{width:40px!important;height:40px;object-fit:contain;flex:none}.ntm-var .vc:hover{border-color:' + C.green + '}.ntm-var .vc.on{border-color:' + C.green + ';box-shadow:0 0 0 2px rgba(1,114,48,.2);font-weight:700}.ntm-var .vc:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(1,114,48,.35)}',
    '.ntm-sib .it{flex:1 0 118px;max-width:180px;display:flex;flex-direction:column;gap:4px;text-align:right;border:1px solid ' + C.line + ';border-radius:14px;background:#fff;padding:8px;cursor:pointer;font:inherit}.ntm-sib .it img{width:64px!important;height:64px;object-fit:contain;align-self:center}.ntm-sib .it span{font-size:12px;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:' + C.ink + '}.ntm-sib .it b{font-weight:400}.ntm-sib .it .ntm-was,.ntm-sib .it .ntm-off{display:none}',
    '.ntm-lstd .ft .sv{background:' + C.green2 + ';color:' + C.green + ';font-weight:700;font-size:13.5px;border-radius:12px;padding:8px 12px;text-align:center}',
    '.ntm-start{display:flex;align-items:center;justify-content:center;gap:6px;margin:0 12px 14px;width:calc(100% - 24px);height:50px;border:0;border-radius:14px;background:' + C.green + ';color:#fff;font:inherit;font-weight:700;font-size:15.5px;cursor:pointer}.ntm-start svg{width:20px;height:20px}',
    '.ntm-toast button{color:#fff!important;font-weight:700;text-decoration:underline;background:none;border:0;cursor:pointer;font-size:13.5px;white-space:nowrap}',
    '@keyframes ntmup{from{transform:translateY(100%)}to{transform:none}}@keyframes ntmup2{from{transform:translate(-50%,20px);opacity:0}to{transform:translateX(-50%);opacity:1}}@keyframes ntmin{from{transform:translateX(100%)}to{transform:none}}@keyframes ntmfade{from{opacity:0}to{opacity:1}}',
    '.ntm-lst{position:relative}.ntm-badge{position:absolute;top:-4px;left:-4px;min-width:19px;height:19px;padding:0 5px;border-radius:10px;background:' + C.pink + ';color:#fff;font:700 11px/19px inherit;font-style:normal;text-align:center;box-shadow:0 0 0 2px #fff}.ntm-badge.bump{animation:ntmbump .35s cubic-bezier(.2,0,0,1)}@keyframes ntmbump{40%{transform:scale(1.35)}}',
    '.ntm-sv{flex:none;width:44px;height:44px;border-radius:50%;border:1px solid ' + C.line + ';background:#fff;color:' + C.mute + ';display:flex;align-items:center;justify-content:center;cursor:pointer;transition:color .1s,background .1s,transform .1s}.ntm-sv.on{color:' + C.pink + ';background:' + C.pink2 + ';border-color:' + C.pink2 + '}.ntm-sv.on svg path{fill:currentColor}.ntm-sv:active{transform:scale(.9)}',
    '.ntm-sheet .box .ntm-x.qh{position:absolute;top:12px;right:12px;left:auto;width:auto;padding:0 14px;gap:6px;border-radius:999px;font-weight:700;font-size:13.5px;z-index:2;color:' + C.ink + ';background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.08);transition:color .1s,transform .1s}.ntm-sheet .box .ntm-x.qh.on{color:' + C.pink + ';border-color:' + C.pink2 + ';background:' + C.pink2 + '}.ntm-x.qh.on svg path{fill:currentColor}.ntm-x.qh:active{transform:scale(.9)}',
    '.ntm-lstd .box{display:flex;flex-direction:column}.ntm-lstd .bd{flex:1;overflow:auto;padding:10px 16px}.ntm-lstd .ntm-it{position:relative;padding-left:40px}.ntm-rm:after{content:"";position:absolute;inset:-8px}.ntm-rm{position:absolute;left:8px;top:8px;width:28px;height:28px;border-radius:50%;border:0;background:#EFF2EC;color:' + C.mute + ';display:flex;align-items:center;justify-content:center;cursor:pointer}',
    '.ntm-lstd .ft{border-top:1px solid ' + C.line + ';padding:12px 16px calc(14px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px}.ntm-lstd .ft:empty{display:none}.ntm-lstd .tt{display:flex;justify-content:space-between;align-items:baseline;font-size:13px;color:' + C.mute + '}.ntm-lstd .tt b{font-size:18px;color:' + C.ink + '}',
    '.ntm-lstd .ft .ntm-add{height:50px;font-size:15px;border-radius:14px}.ntm-wa{height:50px;border-radius:14px;border:0;background:#fff;border:1.5px solid ' + C.green + '!important;color:' + C.green + ';font-weight:800;font-size:15px;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer}',
    '.ntm-empty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:48px 24px;color:' + C.mute + '}.ntm-empty svg{color:' + C.pink + ';opacity:.6}.ntm-empty b{color:' + C.ink + ';font-size:16px}.ntm-empty span{font-size:13.5px;line-height:1.7}',
    '.ntm-note{text-align:center;color:' + C.mute + ';font-size:12px;margin:12px 0 0}',
    // price stamps: live HTML price laid over the printed roundel (diameter / position come from the page art, text scales with the page width)
    '.ntm-stamp{position:absolute;z-index:3;width:calc(var(--d,.12)*100%);aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3);margin:0;padding:0;min-height:0!important;min-width:0!important;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-family:Tajawal,Tahoma,Arial,sans-serif;font-weight:800;font-size:max(13px,calc(var(--pw,360px)*var(--d,.12)*.36*var(--k,1)));line-height:1.08;text-shadow:0 1px 2px rgba(0,0,0,.35);text-align:center;direction:rtl;cursor:pointer;overflow:visible;-webkit-tap-highlight-color:transparent;outline:none}',
    '.ntm-stamp:after{content:"";position:absolute;left:50%;top:50%;width:max(100%,44px);height:max(100%,44px);transform:translate(-50%,-50%);border-radius:50%}',
    '.ntm-stamp .n{display:inline-flex;align-items:center;gap:.14em;white-space:nowrap}.ntm-stamp bdi{unicode-bidi:isolate}.ntm-stamp del{font-size:max(9px,.56em);font-weight:700;opacity:.88;text-decoration:line-through;text-decoration-thickness:.09em;line-height:1;white-space:nowrap}',
    '.ntm-sar{display:inline-block;width:.7em;height:.7em;background:currentColor;-webkit-mask:' + SAR_URI + ' center/contain no-repeat;mask:' + SAR_URI + ' center/contain no-repeat;flex:none}',
    '.ntm-stamp .b{font-size:max(8.5px,.46em);font-weight:800;line-height:1;background:rgba(255,255,255,.94);color:' + C.green + ';border-radius:99px;padding:.18em .55em;margin-top:.2em;text-shadow:none;white-space:nowrap}',
    '.ntm-stamp:hover,.ntm-stamp.hl{box-shadow:0 0 0 3px ' + C.green + ',0 3px 12px rgba(0,0,0,.35)}.ntm-stamp:focus-visible{outline:3px solid ' + C.green + ';outline-offset:3px}',
    '.ntm-seen .ntm-stamp{animation:ntmstamp .32s cubic-bezier(.34,1.56,.64,1) both}@keyframes ntmstamp{from{transform:translate(-50%,-50%) scale(.6);opacity:0}to{transform:translate(-50%,-50%);opacity:1}}',
    '@media (prefers-reduced-motion:reduce){.ntm-seen .ntm-stamp{animation:none}}',

    // ---- R2 (design review r0: items 1,2,3,6,7,8,9,10 + art-director M6 tokens) ----
    '.ntm,.ntm-sheet,.ntm-drw,.ntm-lb,.ntm-tipbox,.ntm-toast,.ntm-fnav,.ntm-tnav{--nt-primary:#017230;--nt-primary-strong:#01521F;--nt-primary-tint:#E7F2EA;--nt-accent:#017230;--nt-sale:#01521F;--nt-accent-tint:#E7F2EA;--nt-ink:#13231A;--nt-muted:#566459;--nt-surface:#fff;--nt-surface-2:#F5F7F2;--nt-stage:#F1F3EA;--nt-line:#E1E7DE;--nt-line-strong:#BCC8BC;--nt-shadow-1:0 2px 8px rgba(19,35,26,.08);--nt-shadow-2:0 12px 32px rgba(19,35,26,.20);--nt-r-s:10px;--nt-r-m:16px;--nt-r-l:22px;font-family:Tajawal,Tahoma,Arial,sans-serif}',
    '.ntm *,.ntm-sheet *,.ntm-drw *,.ntm-tipbox *,.ntm-toast *,.ntm-fnav *,.ntm-lb *{font-family:inherit}',
    '.ntm-stage{background:radial-gradient(ellipse at center,#fff 0,var(--nt-stage) 78%)}.ntm-list{background:var(--nt-stage);border-radius:var(--nt-r-l);padding:8px 8px 1px}.ntm-list .ntm-pg{box-shadow:var(--nt-shadow-1)}',
    // buttons: tonal in cards, solid only for the quick-view primary, the list primary and «ابدأ التسوّق»; the header "all products" is an outline
    '.ntm-add{position:relative;height:40px;padding:0 14px;border-radius:var(--nt-r-s)!important;background:var(--nt-primary-tint);color:var(--nt-primary);font-size:13px;font-weight:700}.ntm-add:after{content:"";position:absolute;inset:-2px 0}.ntm-add:hover{filter:none;background:#D5E9DB}.ntm-add.ok,.ntm-add.view{background:var(--nt-primary-tint);color:var(--nt-primary);border:0}.ntm-add.br{background:#fff;color:var(--nt-primary);border:1px solid var(--nt-primary)}',
    '.ntm-sheet .ntm-add,.ntm-lstd .ft .ntm-add{background:var(--nt-primary);color:#fff;font-weight:800}.ntm-sheet .ntm-add:hover,.ntm-lstd .ft .ntm-add:hover{background:var(--nt-primary-strong)}.ntm-sheet .ntm-add.ok,.ntm-sheet .ntm-add.view,.ntm-lstd .ft .ntm-add.ok{background:var(--nt-primary);color:#fff}.ntm-sheet .ntm-add.br{background:#fff;color:var(--nt-primary)}.ntm-sheet .ntm-add[disabled]{background:#CFD8D0;color:var(--nt-muted);opacity:1}',
    '.ntm-start{background:var(--nt-primary);font-weight:800}.ntm-ic.pri{background:#fff;color:var(--nt-primary);border:1.5px solid var(--nt-primary);font-weight:700}.ntm-ic.pri:hover{color:var(--nt-primary-strong);filter:none;background:var(--nt-primary-tint)}',
    '.ntm-chip{font-size:13px}.ntm-chip i{width:6px;height:6px}.ntm-side h3,.ntm-pg .ntm-shop h3{color:var(--nt-ink);font-weight:800}.ntm-side h3{font-size:17px}.ntm-pg .ntm-shop h3{font-size:16px}.ntm-drw h5,.ntm-var h5,.ntm-sib h5{color:var(--nt-ink)}.ntm-drw h5{font-size:14px;font-weight:800}',
    // price system (items 1, 2): one component, three sizes (S sibling strip + tooltip, M cards, L quick view)
    '.ntm-pr{display:flex;align-items:center;flex-wrap:nowrap;gap:8px;min-width:0}.ntm-now,.ntm-was{font-variant-numeric:tabular-nums lining-nums}',
    '.ntm-now{color:var(--nt-sale);font-weight:800;font-size:19px;line-height:24px;display:inline-flex;align-items:center;white-space:nowrap}.ntm-was{color:var(--nt-muted);font-size:13px;line-height:18px;font-weight:400;text-decoration:line-through;text-decoration-thickness:1.5px}',
    '.ntm-off{display:inline-flex;align-items:center;gap:.3em;height:20px;padding:0 8px;border-radius:999px;background:var(--nt-sale);color:#fff!important;font-size:12px;font-weight:700;line-height:20px;white-space:nowrap}',
    '.ntm-now .ntm-sar,.ntm-add .ntm-sar,.ntm-lstd .sv .ntm-sar{width:.78em;height:.86em;margin-inline-start:.18em;vertical-align:-.06em}',
    '@media (max-width:899px){.ntm-now{font-size:20px}}',
    '.ntm-tipbox .ntm-now,.ntm-sheet .qd .ntm-sib .it .ntm-now,.ntm-sib .it .ntm-now{font-size:16px;line-height:20px}.ntm-tipbox .ntm-was{font-size:12px}.ntm-tipbox .ntm-off{height:18px;line-height:18px;font-size:11px;padding:0 7px}',
    '.ntm-sheet .qd .ntm-now{font-size:26px;line-height:30px}.ntm-sheet .qd .ntm-was{font-size:15px;line-height:20px}.ntm-sheet .qd .ntm-off{height:24px;line-height:24px;font-size:13px;padding:0 10px}',
    '@media (min-width:900px){.ntm-sheet .qd .ntm-now{font-size:28px;line-height:32px}}',
    '@container (max-width:230px){.ntm-it .ntm-was{display:none}.ntm-it .ntm-off .l{display:none}}',
    '.ntm-lstd .tt b{font-size:20px;line-height:24px}.ntm-lstd .tt .ntm-now{color:var(--nt-ink)}',
    // cards (items 3, 6, 9): image + name / price / action, heart on the image, whole card opens the quick view
    '.ntm-it{container-type:inline-size;position:relative;padding:12px;gap:12px;border:1px solid var(--nt-line);border-radius:var(--nt-r-m)}.ntm-qv{cursor:pointer}',
    '.ntm-it .nm{font-size:14px;line-height:21px!important;font-weight:400;min-height:44px;-webkit-line-clamp:2}.ntm-drw .ntm-it .nm{min-height:0}',
    '.ntm-side .ntm-it,.ntm-pg .ntm-it{--im:80px;display:grid;grid-template-columns:var(--im) minmax(0,1fr);grid-template-areas:"im nm" "im pz" "im ac";column-gap:12px;row-gap:6px;align-items:start;align-content:start}',
    '.ntm-pg .ntm-it{--im:88px}.ntm-side .ntm-it .tx,.ntm-pg .ntm-it .tx{display:contents}.ntm-side .ntm-it>a.im,.ntm-pg .ntm-it>a.im{grid-area:im}.ntm-side .ntm-it .nm,.ntm-pg .ntm-it .nm{grid-area:nm}.ntm-side .ntm-it .pz,.ntm-pg .ntm-it .pz{grid-area:pz;min-width:0}',
    '.ntm-side .ntm-it .ntm-add,.ntm-pg .ntm-it .ntm-add{grid-area:ac;justify-self:start;width:auto!important;flex:none;margin-top:2px;font-size:13px!important;gap:6px!important;padding:0 14px!important}.ntm-side .ntm-it .ntm-add.view,.ntm-pg .ntm-it .ntm-add.view{font-size:13px!important;gap:6px!important;width:auto!important;padding:0 14px!important}',
    '.ntm-side .ntm-it .ntm-add.view svg,.ntm-pg .ntm-it .ntm-add.view svg{width:16px;height:16px}',
    '.ntm-side .ntm-it img,.ntm-pg .ntm-it img{width:var(--im)!important;height:var(--im);border-radius:12px;background:#fff;mix-blend-mode:multiply}',
    '.ntm-side .ntm-it .ntm-sv,.ntm-pg .ntm-it .ntm-sv{position:absolute;top:18px;right:calc(12px + var(--im) - 38px);width:32px;height:32px;border:0;background:rgba(255,255,255,.94);box-shadow:var(--nt-shadow-1);color:var(--nt-muted);z-index:1}.ntm-side .ntm-it .ntm-sv:after,.ntm-pg .ntm-it .ntm-sv:after{content:"";position:absolute;inset:-6px;border-radius:50%}.ntm-side .ntm-it .ntm-sv svg,.ntm-pg .ntm-it .ntm-sv svg{width:17px;height:17px}',
    '.ntm-sv.on,.ntm-side .ntm-it .ntm-sv.on,.ntm-pg .ntm-it .ntm-sv.on{color:var(--nt-accent);background:var(--nt-accent-tint)}.ntm-empty svg{color:var(--nt-accent)}',
    '@media (max-width:480px){.ntm-pg .ntm-it{flex:0 0 calc(75% - 12px);flex-wrap:nowrap;grid-template-areas:"im nm" "im pz" "ac ac"}.ntm-pg .ntm-it .ntm-add{justify-self:stretch;width:100%!important;margin-top:0}}',
    '@media (min-width:481px) and (max-width:899px){.ntm-pg .ntm-it{flex:0 0 min(72%,340px)}}',
    '@media (max-width:360px){.ntm-pg .ntm-it{--im:84px;grid-template-columns:minmax(0,1fr);grid-template-areas:"im" "nm" "pz" "ac"}.ntm-pg .ntm-it>a.im{justify-self:center}.ntm-pg .ntm-it .ntm-sv{right:14px}}',
    '.ntm-it:hover,.ntm-it.hl{box-shadow:0 8px 20px rgba(1,114,48,.12)!important}',
    // quick view (item 7)
    '.ntm-sheet .qd .pz{margin:0 0 8px}.ntm-sheet .qd h4{margin:0 0 10px;font-size:17px;line-height:1.45;font-weight:700;text-wrap:balance}@media (min-width:900px){.ntm-sheet .qd h4{font-size:19px}.ntm-sheet .qd .pz{padding-left:44px}}',
    '.ntm-sheet .vat{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 4px;font-size:12px}.ntm-sheet .vat .cx{display:inline-flex;align-items:center;min-height:24px;padding:0 10px;border-radius:999px;background:var(--nt-surface-2);color:var(--nt-muted);font-size:12px;font-weight:700;line-height:18px}.ntm-sheet .vat .st{background:var(--nt-primary-tint);color:var(--nt-primary)}.ntm-sheet .vat .soon{margin:0;background:var(--nt-accent-tint);color:var(--nt-sale);padding:0 10px;font-size:12px;line-height:18px}',
    '.ntm-sheet .acts{align-items:stretch}.ntm-sheet .acts .ntm-add{font-size:16px;font-weight:800;padding:0 14px}.ntm-sheet .box .ntm-x.qh{position:relative;top:auto;right:auto;left:auto;flex:none;width:52px;height:52px;padding:0;border-radius:12px;border:1.5px solid var(--nt-primary);background:#fff;color:var(--nt-primary);box-shadow:none;justify-content:center}.ntm-sheet .box .ntm-x.qh.on{background:var(--nt-accent-tint);border-color:var(--nt-accent);color:var(--nt-accent)}',
    '@media (max-width:420px){.ntm-sheet .qty button{width:36px}.ntm-sheet .acts{gap:8px}.ntm-sheet .acts .ntm-add{font-size:15px;padding:0 10px;gap:5px}}@media (max-width:359px){.ntm-sheet .acts{flex-wrap:wrap}.ntm-sheet .acts .qty{order:0;flex:1 0 100%;justify-content:space-between}.ntm-sheet .acts .ntm-add{order:1;flex:1 1 calc(100% - 60px)}.ntm-sheet .acts .ntm-x.qh{order:2}.ntm-sheet .qty button{width:56px}}',
    // dots: one ring pulse the first time a page is seen (reuses ntmring), reduced-motion safe
    '.ntm-dot:after{content:"";position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 2px var(--nt-primary);opacity:0}.ntm-pulse .ntm-dot:after{animation:ntmring 1.4s .5s 2 ease-out both}@media (prefers-reduced-motion:reduce){.ntm-pulse .ntm-dot:after{animation:none}}',
    '.ntm:fullscreen{background:#fff;padding:16px 20px;overflow:auto;max-width:none}',
    // ---- R3: sticky compact bar on phones, hit areas, dots ----
    '.ntm-pgi{display:none}',
    '.ntm-hs:after{content:"";position:absolute;top:calc(-1*var(--hx-t,0px));right:calc(-1*var(--hx-r,0px));bottom:calc(-1*var(--hx-b,0px));left:calc(-1*var(--hx-l,0px))}',
    // dots: 24 px solid green, white "+", 2 px white ring, centred on a bottom corner of the hotspot box (half outside it); the viewer's data picks the corner away from price stamps
    '.ntm .ntm-hs.ntm-k-product .ntm-dot,.ntm .ntm-hs.ntm-k-store .ntm-dot{width:24px!important;height:24px!important;margin:0;left:-12px;top:auto;right:auto;bottom:-12px;background:var(--nt-primary)!important;color:#fff!important;box-shadow:0 0 0 2px #fff,0 2px 6px rgba(0,0,0,.3)!important;pointer-events:auto;cursor:pointer}',
    '.ntm .ntm-hs.ntm-k-product .ntm-dot svg,.ntm .ntm-hs.ntm-k-store .ntm-dot svg{width:15px!important;height:15px!important}',
    '.ntm .ntm-hs.ntm-k-product.d-br .ntm-dot{left:auto;right:-12px}.ntm .ntm-hs.ntm-k-product.d-tl .ntm-dot{top:-12px;bottom:auto}.ntm .ntm-hs.ntm-k-product.d-tr .ntm-dot{left:auto;right:-12px;top:-12px;bottom:auto}',
    '.ntm .ntm-hs.ntm-k-store .ntm-dot{left:50%;margin-left:-12px;bottom:-30px!important}',
    '.ntm .ntm-hs.ntm-k-goto .ntm-dot{box-shadow:0 0 0 2px #fff,0 2px 6px rgba(0,0,0,.3)!important}',
    '.ntm-dot:after{box-shadow:0 0 0 2px var(--nt-primary)}',
    '.ntm-pg .ntm-chips img,.ntm-chip2 img{aspect-ratio:499/683}',
    '@media (max-width:899px){',
    '.ntm{--ntm-bar:52px}.ntm-bar{display:contents}',
    '.ntm-ttl{flex-direction:row;flex-wrap:wrap;align-items:center;gap:2px 8px;margin:4px 0 6px}.ntm-ttl small{display:none}.ntm-ttl b{font-size:15.5px;line-height:22px}.ntm-ttl .ntm-chip{font-size:12px;padding:2px 9px;line-height:18px;flex:none}.ntm-ttl .ntm-chip .nt{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
    '.ntm-acts{position:sticky;top:max(var(--ntm-top,0px),env(safe-area-inset-top,0px));z-index:40;height:var(--ntm-bar);padding:4px 0;gap:6px;align-items:center;background:#fff;box-shadow:0 0 0 100vmax #fff;clip-path:inset(0 -100vmax)}',
    '.ntm-acts:after{content:"";position:absolute;left:-100vmax;right:-100vmax;bottom:0;height:1px;background:var(--nt-line)}',
    '.ntm-acts .ntm-ic{height:44px;font-size:13px;padding:0 12px;gap:5px}.ntm-acts .ntm-ic.pri .ct{display:none}.ntm-acts .ntm-lst{width:auto;padding:0 12px}.ntm-acts .ntm-lst span{display:inline}',
    '.ntm-acts .ntm-pgi{display:inline-flex;align-items:center;margin-inline-start:auto;padding:0 6px;min-height:44px;min-width:44px;font:inherit;font-size:13px;font-weight:800;color:var(--nt-primary);background:none;border:0;white-space:nowrap;font-variant-numeric:tabular-nums;cursor:pointer}.ntm-acts .ntm-pgi svg{margin-inline-start:1px;width:12px;height:12px}@media (max-width:899px){.ntm-acts{gap:6px}.ntm-acts .ntm-ic span{white-space:nowrap}.ntm-acts .ntm-pgi{padding:0 2px;font-size:12.5px}}@media (max-width:359px){.ntm-acts .ntm-ic.pri .ct{display:none}}',
    '.ntm-secm{position:fixed;z-index:99990;inset-inline-end:12px;width:min(300px,calc(100vw - 24px));max-height:70vh;overflow:auto;background:#fff;border-radius:16px;box-shadow:0 12px 32px rgba(0,0,0,.22);padding:6px;direction:rtl;font-family:Tajawal,Tahoma,Arial,sans-serif}.ntm-secm[hidden]{display:none}',
    '.ntm-secm button{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:44px;padding:0 12px;border:0;border-radius:10px;background:none;font:inherit;font-size:14.5px;font-weight:700;color:#13231A;cursor:pointer;text-align:right}.ntm-secm button.on{background:var(--nt-primary-tint,#E6F2EA);color:var(--nt-primary,#017230)}.ntm-secm em{font-style:normal;font-size:12.5px;color:#4A5A50}',
    '.ntm-secx{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:6px}.ntm-secx button{min-height:44px;padding:0 14px;border-radius:999px;border:1px solid #D7DED4;background:#fff;font:inherit;font-size:13.5px;font-weight:700;color:#017230;cursor:pointer}',
    '.ntm-pg{scroll-margin-top:calc(var(--ntm-top,0px) + var(--ntm-bar) + 8px)}',
    '.ntm-list{padding:4px 8px 1px;margin-top:0}.ntm-chips{padding:2px 2px 6px!important;gap:4px}.ntm-chip2{flex:1 1 0!important;width:auto!important;min-width:34px;max-width:46px}.ntm-chip2 em{display:none!important}.ntm-chip2 span{bottom:2px!important;font-size:9.5px;line-height:13px;padding:0 4px}',
    '}',
    '@media (max-width:359px){.ntm-acts .ntm-lst span{display:none}.ntm-acts .ntm-lst{width:44px;padding:0}.ntm-acts .ntm-ic{padding:0 10px}}',
    // ---- R4 ----
    '.ntm-stamp del{font-size:max(11px,.56em);opacity:1}.ntm-stamp.dk{text-shadow:none}.ntm-stamp:before{content:"";position:absolute;inset:-3px;border-radius:50%;border:1.5px solid rgba(1,114,48,.55);opacity:0;pointer-events:none}.ntm-pulse .ntm-stamp.pls:before{animation:ntmpls 1.2s var(--dl,.5s) 1 ease-out}',
    '@keyframes ntmpls{0%{transform:scale(.95);opacity:.9}100%{transform:scale(1.5);opacity:0}}',
    '.ntm-lb .ntm-hs.has-stamp .ntm-dot,.ntm .ntm-hs.has-stamp .ntm-dot{display:none}.ntm-dot:after{box-shadow:0 0 0 1.5px rgba(1,114,48,.5)}.ntm-pulse .ntm-dot:after{animation:none}.ntm-pulse .ntm-dot.pls:after{animation:ntmpls 1.2s var(--dl,.5s) 1 ease-out}',
    '@media (max-width:420px){.ntm .ntm-hs.ntm-k-store .ntm-dot,.ntm .ntm-hs.ntm-k-goto .ntm-dot{width:22px!important;height:22px!important}.ntm .ntm-hs.ntm-k-store .ntm-dot{margin-left:-11px}.ntm .ntm-hs.ntm-k-store .ntm-dot svg,.ntm .ntm-hs.ntm-k-goto .ntm-dot svg{width:13px!important;height:13px!important}}',
    '.ntm-sheet .vat .cx,.ntm-acts .ntm-pgi{gap:.3em}',
    '.ntm-pg .ntm-it .nm{-webkit-line-clamp:3;min-height:66px;font-size:14px;line-height:22px!important}',
    '.ntm-goals{padding:12px 12px 14px;border-top:1px solid var(--nt-line)}.ntm-goals h3{margin:0 0 10px;font-size:16px;font-weight:800;color:var(--nt-ink)}.ntm-goals .gl{display:flex;flex-direction:column;gap:8px}',
    '.ntm-goals .gc{display:flex;align-items:center;gap:10px;min-height:48px;width:100%;padding:6px 12px;border:1px solid var(--nt-line);border-radius:var(--nt-r-m);background:#fff;font:inherit;color:var(--nt-ink);text-align:right;cursor:pointer;-webkit-tap-highlight-color:transparent}.ntm-goals .gc:active{background:var(--nt-primary-tint)}.ntm-goals .gc:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(1,114,48,.35)}',
    '.ntm-goals .gc b{flex:none;width:26px;height:26px;border-radius:50%;background:var(--nt-primary-tint);color:var(--nt-primary);display:inline-flex;align-items:center;justify-content:center;font-size:13px}.ntm-goals .gc span{flex:1;min-width:0;font-size:14px;line-height:1.4;font-weight:700}.ntm-goals .gc em{flex:none;font-style:normal;font-size:12px;font-weight:700;color:var(--nt-primary);white-space:nowrap}',
    '@media (min-width:900px){.ntm-bar{flex-wrap:nowrap;margin:0 0 8px}.ntm-ttl{flex-direction:row;align-items:center;flex-wrap:wrap;gap:2px 12px}.ntm-ttl b{font-size:19px}',
    '.ntm-stage{padding:10px 54px}.ntm-arrow{width:44px;height:44px}.ntm-arrow.next{left:6px}.ntm-arrow.prev{right:6px}.ntm-thumbs{margin:12px 0 0;gap:6px;flex-wrap:nowrap}.ntm-th{width:40px}.ntm-dwrap{gap:12px}}',
    '@media (min-width:1280px){.ntm-dwrap{grid-template-columns:minmax(0,1fr) 288px}.ntm-side{padding:12px;max-height:var(--ntm-sh,calc(100vh - var(--ntm-top,90px) - 30px))}}',
    '@media (min-width:900px) and (max-height:959px){.ntm-desk .ntm-note{display:none}}',
    '.ntm-side .ntm-pr{flex-wrap:wrap;row-gap:2px}',
    '.ntm .ntm-hs.ntm-k-store .ntm-dot{top:-12px!important;bottom:auto!important}',   // above the QR, off the printed order / discount banners at the foot of the page
    '.ntm-sheet.over{z-index:100000}',
    '.ntm .ntm-hs.ntm-k-goto .ntm-dot,.ntm .ntm-hs.ntm-k-store .ntm-dot{display:none!important}',
    // ---- R5: list filters / sort, share-one-offer, bundle contents, offer deep-link highlight ----
    '.ntm-flt{display:flex;flex-wrap:wrap;gap:6px;padding:8px 16px 4px}.ntm-flt button{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:44px;min-width:44px;padding:0 12px;border-radius:999px;border:1px solid ' + C.line + ';background:#fff;color:' + C.ink + ';font-size:13px;font-weight:700;white-space:nowrap;cursor:pointer}.ntm-flt button[hidden]{display:none}.ntm-flt em{font-style:normal;font-weight:400;font-size:12px;color:' + C.mute + '}.ntm-flt button svg{flex:none}',
    '.ntm-flt button[aria-pressed=true]{background:var(--nt-primary);border-color:var(--nt-primary);color:#fff}.ntm-flt button[aria-pressed=true] em{color:#fff}.ntm-flt button:focus-visible,.ntm-qsh:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(1,114,48,.35)}',
    '.ntm-sheet .qfoot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 12px;margin-top:8px}.ntm-sheet .qfoot .qlink{margin:0;display:inline-flex;align-items:center;min-height:44px}.ntm-qsh{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;margin-inline-start:auto;border-radius:999px;border:1px solid ' + C.line + ';background:#fff;color:' + C.ink + ';font-size:13px;font-weight:700;cursor:pointer}.ntm-sheet .qfoot .qlink[style*="none"]+.ntm-qsh{flex:1;justify-content:center}',
    '.ntm-comps{margin-top:12px;border-top:1px solid ' + C.line + ';padding-top:12px}.ntm-comps h5{margin:0 0 8px;font-size:13.5px;color:' + C.ink + '}.ntm-comps ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}.ntm-comps li{display:flex;align-items:center;gap:10px;min-height:44px;font-size:13px;line-height:1.5}.ntm-comps img{width:44px!important;height:44px;object-fit:contain;flex:none;border-radius:8px;background:#fff;border:1px solid ' + C.line + '}.ntm-comps li span{flex:1;min-width:0}.ntm-comps li b{flex:none;font-size:13px;color:var(--nt-primary)}',
    '.ntm-hs.ntm-flash:before{border-color:var(--nt-primary)!important;background:rgba(1,114,48,.14)!important}.ntm-stamp.ntm-flash,.ntm-sheet .qv.ntm-flash .qi{box-shadow:0 0 0 4px var(--nt-primary),0 0 0 9px rgba(1,114,48,.28)}.ntm-sheet .qv .qi{transition:box-shadow .4s}',
    '@media (prefers-reduced-motion:no-preference){.ntm-hs.ntm-flash:before,.ntm-page .ntm-stamp.ntm-flash{animation:ntmflash .6s ease-in-out 3 alternate}.ntm-seen .ntm-stamp.ntm-flash{animation:ntmstamp .32s both,ntmflash .6s ease-in-out 3 alternate}}@keyframes ntmflash{50%{box-shadow:0 0 0 8px rgba(1,114,48,.45)}}',
    // ---- R6: a goal whose page is already open (outline + panel cards), first-visit hint inside the page art ----
    '.ntm-page.ntm-here:after{content:"";position:absolute;inset:0;z-index:6;pointer-events:none;box-shadow:inset 0 0 0 4px var(--nt-primary),inset 0 0 0 7px #fff}.ntm-side .ntm-it.ntm-here{border-color:var(--nt-primary)!important;background:var(--nt-primary-tint);box-shadow:inset 0 0 0 2px var(--nt-primary)!important}',
    '@media (prefers-reduced-motion:no-preference){.ntm-page.ntm-here:after{animation:ntmhere 1.6s ease-in-out both}}@keyframes ntmhere{0%{opacity:0}12%,35%{opacity:1}50%{opacity:.4}65%,85%{opacity:1}100%{opacity:0}}',
    '.ntm-stamp.long{font-size:max(10.5px,calc(var(--pw,360px)*var(--d,.12)*.36*var(--k,1)))}.ntm-stamp.long del{font-size:max(10px,.56em)}@media (max-width:340px){.ntm-stamp.long{font-size:max(8.8px,calc(var(--pw,360px)*var(--d,.12)*.36*var(--k,1)))}}',
    '.ntm-hint{position:absolute;left:12px;right:12px;margin:0 auto;width:fit-content;max-width:calc(100% - 24px);z-index:4;background:var(--nt-ink);color:#fff;border-radius:14px;padding:9px 14px;font-size:13.5px;line-height:1.5;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.25);pointer-events:none;animation:ntmfade .2s}',
    // ---- Natcho polish: nothing sits on top of the page art or of a product ----
    '.ntm-desk .ntm-stage{padding-top:10px;padding-bottom:34px}.ntm-desk .ntm-pno{bottom:6px}',
    '.ntm-side .ntm-it,.ntm-pg .ntm-it{grid-template-areas:"im nm" "im pz" "hv ac"!important}.ntm-side .ntm-it>.ntm-sv,.ntm-pg .ntm-it>.ntm-sv{position:relative!important;top:auto!important;right:auto!important;grid-area:hv;justify-self:center;align-self:center;width:40px!important;height:40px!important;box-shadow:none;border:1px solid var(--nt-line)}',
    '@media (max-width:360px){.ntm-pg .ntm-it{grid-template-areas:"im" "nm" "pz" "ac" "hv"!important}}',
    '.ntm-stamp del{text-decoration-thickness:max(1.3px,.09em)}.ntm-start{margin-top:12px}',
    '@media (max-width:420px){.ntm-flt{gap:4px;padding-left:12px;padding-right:12px}.ntm-flt button{padding:0 9px;font-size:12.5px}}',
    // ---- r1: «قريبًا», the offer date, print-sized stamps, tab order, phone / tablet widths, flip fallback ----
    '.ntm .ntm-hs.ntm-k-soon{background:transparent;border:0;margin:0;padding:0;font:inherit;appearance:none;-webkit-appearance:none}',
    '.ntm-tag{display:inline-flex;align-items:center;min-height:22px;padding:0 9px;border-radius:999px;border:1px solid #8A9C8F;color:#33463A;font-size:12px;font-weight:800;white-space:nowrap}.ntm-it .pz .ntm-tag{margin-top:4px}',
    '.ntm-from{display:block;font-size:11.5px;line-height:1.5;color:var(--nt-muted);font-weight:700}.ntm-from bdi{white-space:nowrap}',
    '.ntm-soonit{cursor:pointer}.ntm-it>span.im{flex:none;display:block}.ntm-it button.nm{background:none;border:0;padding:0;margin:0;text-align:right;font:inherit;font-weight:700;font-size:12.5px;line-height:1.45;color:var(--nt-ink);cursor:pointer}.ntm-pg .ntm-soonit button.nm{font-size:14px;line-height:22px}',
    '.ntm-na{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0 4px;padding:10px 12px;border-radius:12px;background:#F1F3EA;color:#33463A;font-size:14px;font-weight:700}.ntm-na b{display:inline-block;padding:1px 10px;border-radius:999px;border:1px solid #8A9C8F;background:#fff;font-size:12.5px}',
    '.ntm-stamp{font-size:max(16px,calc(var(--pw,360px)*.0471))!important;text-shadow:none!important}.ntm-stamp.long{font-size:max(15px,calc(var(--pw,360px)*.0471))!important}.ntm-stamp.long .n{flex-direction:row;gap:.08em;line-height:1}.ntm-stamp .n .c{font-size:.66em;letter-spacing:0}.ntm-stamp.long .n bdi{letter-spacing:-.03em}.ntm-stamp.long .ntm-sar{width:.5em;height:.56em}.ntm-stamp del{font-size:max(10px,.62em)!important}',
    '.ntm-dwrap{grid-template-areas:"stage" "thumbs" "side";row-gap:12px}.ntm-main{grid-area:stage}.ntm-side{grid-area:side}.ntm-thumbs{grid-area:thumbs;margin:0}',
    '@media (min-width:1280px){.ntm-dwrap{grid-template-areas:"stage side" "thumbs side";grid-template-rows:auto 1fr}.ntm-side{grid-row:1/span 2}}',
    '@media (max-width:899px){.ntm-pg,.ntm-chips,.ntm-note{max-width:560px;margin-left:auto;margin-right:auto}}',
    '.ntm-tipline{margin:0;padding:9px 12px;background:var(--nt-primary-tint);color:var(--nt-primary-strong);font-size:13.5px;font-weight:700;text-align:center;line-height:1.5}',
    'body.ntm-noflip .ntm-desk{display:none!important}.ntm.ntm-noflip .ntm-list{display:block!important;max-width:560px;margin:0 auto}body.ntm-noflip .ntm-fnav{display:flex!important}',
    // ---- r2: solid focus ring (>= 3:1), 44 px targets, the course term note ----
    '.ntm :focus-visible,.ntm-sheet :focus-visible,.ntm-drw :focus-visible,.ntm-lb :focus-visible,.ntm-tipbox :focus-visible{outline:3px solid #017230!important;outline-offset:2px!important;box-shadow:none!important}.ntm-fnav :focus-visible{outline:3px solid #F4EB08!important;outline-offset:1px!important}',
    '.ntm-hs:focus-visible{outline:3px solid #017230!important;outline-offset:2px!important}',
    '@media (max-width:899px){.ntm-chips{overflow-x:auto;scrollbar-width:none}.ntm-chip2{flex:0 0 auto!important;width:44px!important;min-width:44px!important;max-width:none!important;min-height:58px}.ntm-chip2 span{font-size:11.5px!important;line-height:15px!important;padding:0 5px!important;font-weight:800}}',
    '.ntm-sheet .acts{flex-wrap:wrap}.ntm-sheet .acts .tn{flex:1 0 100%;order:-1;margin:0;padding:6px 10px;border-radius:10px;background:#FFF7D6;color:#13231A;font-size:13px;font-weight:800;line-height:1.45}.ntm-term{margin:4px 0 10px;padding:8px 12px;border-radius:12px;background:#FFF7D6;color:#13231A;font-size:14px;font-weight:700;line-height:1.5}',
    // ---- r7: phone page turning (swipe + arrows, one page at a time), the reading-mode toggle, edge-to-edge pages, safe areas ----
    '.ntm-navrow{display:flex;align-items:stretch;gap:6px}.ntm-navrow .ntm-chips{flex:1;min-width:0}',
    '.ntm-mode{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;width:62px;min-height:58px;margin:2px 0 6px;padding:4px 2px;border-radius:10px;border:1px solid var(--nt-line-strong);background:#fff;color:var(--nt-primary);font:inherit;font-size:11px;font-weight:800;line-height:1.25;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent}.ntm-mode svg{flex:none}.ntm-mode:active{background:var(--nt-primary-tint)}',
    '.ntm-tnav{display:none}',
    '.ntm-secm .md{border-top:1px solid var(--nt-line)!important;margin-top:4px;color:var(--nt-primary)!important;font-weight:800}',
    '@media (max-width:899px){',
    '.ntm.ntm-turn .ntm-pg{display:none;margin-bottom:10px}.ntm.ntm-turn .ntm-pg.cur{display:block}.ntm.ntm-turn .ntm-list{overflow-x:hidden;overflow-x:clip;padding-bottom:calc(70px + var(--ntm-bb,0px) + env(safe-area-inset-bottom))}',
    '.ntm.ntm-turn .ntm-pg .ntm-page{touch-action:pan-y pinch-zoom;-webkit-user-select:none;user-select:none}.ntm.ntm-turn .ntm-pg.back{transition:transform .2s ease-out}',
    'body.ntm-turning .ntm-tnav{display:flex;position:fixed;left:0;right:0;bottom:var(--ntm-bb,0px);z-index:9990;align-items:center;justify-content:space-between;gap:8px;direction:rtl;background:rgba(255,255,255,.97);border-top:1px solid var(--nt-line);box-shadow:0 -4px 16px rgba(19,35,26,.08);padding:6px max(12px,env(safe-area-inset-right)) calc(6px + env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));font-family:Tajawal,Tahoma,Arial,sans-serif}',
    '.ntm-tnav button{flex:none;width:48px;height:48px;border-radius:50%;border:1.5px solid var(--nt-primary);background:#fff;color:var(--nt-primary);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0;-webkit-tap-highlight-color:transparent}.ntm-tnav button.nx{background:var(--nt-primary);color:#fff}.ntm-tnav button:disabled{opacity:.3;cursor:default}',
    '.ntm-tnav .mid{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:6px}.ntm-tnav .ct{font-size:14px;font-weight:800;color:var(--nt-ink);white-space:nowrap;font-variant-numeric:tabular-nums}.ntm-tnav .ht{font-size:12px;font-weight:700;color:var(--nt-muted);white-space:nowrap}',
    '.ntm-tnav .dots{display:flex;gap:4px;align-items:center}.ntm-tnav .dots[hidden]{display:none}.ntm-tnav .dots i{width:6px;height:6px;border-radius:3px;background:var(--nt-line-strong);transition:width .2s,background .2s}.ntm-tnav .dots i.on{width:16px;background:var(--nt-primary)}',
    'body.ntm-turning .ntm-toast:not(.top){bottom:calc(76px + var(--ntm-bb,0px) + env(safe-area-inset-bottom))}body.ntm-turning .ntm-fnav{display:none!important}',
    '}',
    '@media (max-width:899px) and (max-height:500px){body.ntm-turning .ntm-tnav{padding-top:3px;padding-bottom:calc(3px + env(safe-area-inset-bottom))}.ntm-tnav button{width:44px;height:44px}.ntm-tnav .mid{flex-direction:row;gap:10px}.ntm.ntm-turn .ntm-list{padding-bottom:calc(60px + var(--ntm-bb,0px) + env(safe-area-inset-bottom))}}',
    '@media (prefers-reduced-motion:no-preference){.ntm.ntm-turn .ntm-pg.in-next{animation:ntmInNext .28s ease-out both}.ntm.ntm-turn .ntm-pg.in-prev{animation:ntmInPrev .28s ease-out both}}',
    '@keyframes ntmInNext{from{transform:translateX(-42%);opacity:.15}to{transform:none;opacity:1}}@keyframes ntmInPrev{from{transform:translateX(42%);opacity:.15}to{transform:none;opacity:1}}',
    // phones: the page art edge to edge (largest legible print: 10 px text at 320 px), clear of the notch in landscape
    '@media (max-width:599px){.ntm{margin-left:calc(50% - 50vw);margin-right:calc(50% - 50vw)}.ntm-ttl,.ntm-acts{padding-left:16px!important;padding-right:16px!important}.ntm-list{border-radius:0;padding-left:0!important;padding-right:0!important}.ntm-list .ntm-pg{border-radius:0}.ntm-navrow{padding:0 10px}.ntm-list>.ntm-note{padding:0 12px}}',
    '.ntm-acts{padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)}'
  ].join('');

  function load(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }

  /* ---------- live product data (price, stock) from the Zid storefront; falls back to the printed offer ---------- */
  var LIVE = {}, Q = [], RUN = 0;
  function pump() {
    while (RUN < 3 && Q.length) {
      var job = Q.shift(); RUN++;
      zid.products.get(job.pid).then(function (r) { var p = r && (r.data || r.product || r); return p && p.id ? p : null; }).catch(function () { return null; })
        .then((function (j) { return function (p) { RUN--; j.done(p); pump(); }; })(job));
    }
  }
  function live(h) {   // the store's live product (price, stock); queued, at most 3 requests at a time
    if (!h.pid || !window.zid || !zid.products || !zid.products.get) return Promise.resolve(null);
    if (!LIVE[h.pid]) LIVE[h.pid] = new Promise(function (ok) { Q.push({ pid: h.pid, done: ok }); pump(); });
    return LIVE[h.pid];
  }
  var LAZY = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { LAZY.unobserve(e.target); e.target.__live && e.target.__live(); } }); }, { rootMargin: '300px' }) : null;
  function whenVisible(node, fn) { if (LAZY) { node.__live = fn; LAZY.observe(node); } else fn(); }
  function priceOf(h, p) {
        if (p && p.price != null) {
      var now = p.sale_price != null ? +p.sale_price : +p.price, old = p.sale_price != null ? +p.price : null;
      var stock = !!(p.is_infinite || p.in_stock !== false && (p.quantity == null || p.quantity > 0));
      h.__pr = { now: now, old: old, live: true, stock: stock, oos: !stock }; return h.__pr;
    }
    if (h.__pr) return h.__pr;
    return { now: h.price, old: h.old, live: false, stock: true, oos: false };
  }
  var OOS_TXT = 'غير متوفر حالياً';
  function money(v) { return '<bdi>' + sar(v) + '</bdi><i class="ntm-sar" aria-hidden="true"></i><span class="ntm-sr"> ريال</span>'; }   // digits + riyal symbol (screen readers get the word)
  function NOCART() { return !(window.zid && zid.cart && zid.cart.addProduct); }
  var FROM = '';   // «16 ديسمبر» until the offers start, then empty
  function priceHTML(pr, noFrom) {
    var off = pr.old && pr.now && pr.old > pr.now ? Math.round((1 - pr.now / pr.old) * 100) : 0;
    return '<span class="ntm-pr"><span class="ntm-now">' + money(pr.now) + '</span>' + (pr.old ? '<del class="ntm-was"><span class="ntm-sr">بدل </span><bdi>' + sar(pr.old) + '</bdi></del>' : '') + (off ? '<span class="ntm-off"><span class="l">وفّر </span><bdi>' + off + '%</bdi></span>' : '') + '</span>' + (pr.oos ? '<span class="ntm-br">' + OOS_TXT + '</span>' : '') + (FROM && !noFrom ? '<span class="ntm-from">العرض من <bdi>' + FROM + '</bdi></span>' : '');
  }

  function mount(box, data) {
    ED = data;   // R4: the reserved height stays (the phone list and the desktop stage are both taller than it), so nothing below the magazine moves when it mounts
    try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (x) {}
    // a «dup» hotspot repeats an offer on a second page (the biggest-savings page): same id for saving / links, listed once
    (data.hotspots || []).forEach(function (h) { if (h.dup) { h.id = h.dup; h.isDup = true; } });
    if (!ON_STORE) (data.hotspots || []).forEach(function (h) { if (h.url) h.url = utm(h.url, h.id); (h.variants || []).forEach(function (v) { if (v.url) v.url = utm(v.url, v.utm || h.id); }); });
    var srcs = data.pages;
    var end = new Date(data.valid_to + 'T23:59:59+03:00'), expired = new Date() > end;
    var isLive = !expired, N = srcs.length, byPage = {}, R = data.ratio || 1.369;
    if (isLive) data.hotspots.forEach(function (h) { (byPage[h.page] = byPage[h.page] || []).push(h); });
    var allProducts = isLive ? data.hotspots.filter(function (h) { return h.kind === 'product' && !h.isDup; }) : [];
    function isOffer(h) { return h.kind === 'product' || h.kind === 'soon'; }
    function liveFirst(a) { return a.filter(function (h) { return h.kind === 'product'; }).concat(a.filter(function (h) { return h.kind === 'soon'; })); }
    var allOffers = isLive ? data.hotspots.filter(function (h) { return isOffer(h) && !h.isDup; }) : [], ALL = {};
    allOffers.forEach(function (h) { ALL[h.id] = h; });
    var SOON_TXT = 'غير متاح في المتجر بعد';
    function said(h) {   // the offer as one spoken line: name, price, old price, availability
      var pr = priceOf(h, null);
      return h.title + '، السعر ' + sar(pr.now) + ' ريال' + (pr.old ? '، بدل ' + sar(pr.old) + ' ريال' : '') + (h.kind === 'soon' ? '، قريبًا: ' + SOON_TXT : pr.oos ? '، ' + OOS_TXT : '، متاح في المتجر' + (FROM ? '، العرض من ' + FROM : '')) + (h.sale_until ? '، السعر حتى ' + h.sale_until : '');
    }
    if (!document.getElementById('ntm-css')) { var st = el('style'); st.id = 'ntm-css'; st.textContent = CSS; document.head.appendChild(st); }
    document.body.classList.add('ntm-on'); if (ON_STORE) document.body.classList.add('ntm-onstore');
    var touch = window.matchMedia('(hover: none)').matches;
    var daysLeft = Math.ceil((end - new Date()) / 864e5);
    var until = end.toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { day: 'numeric', month: 'long' });
    var start = data.valid_from ? new Date(data.valid_from + 'T00:00:00+03:00') : null, notYet = start && new Date() < start;
    var startTxt = start ? start.toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { day: 'numeric', month: 'long' }) : '';
    FROM = isLive && notYet ? startTxt : '';
    var chipTxt = !isLive ? (expired ? 'انتهت عروض هذا العدد' : esc(data.note)) : notYet ? 'العروض تبدأ <bdi>' + esc(startTxt) + '</bdi>' : daysLeft <= 1 ? 'آخر يوم للعروض' : daysLeft === 2 ? 'تنتهي العروض بعد يومين' : daysLeft <= 8 ? 'تنتهي العروض خلال <bdi>' + daysLeft + '</bdi> أيام' : 'العروض سارية حتى <bdi>' + esc(until) + '</bdi>';
    var root = el('div', 'ntm');
    root.innerHTML = '<div class="ntm-bar"><div class="ntm-ttl">' + (ON_STORE ? '<small>مجلة ناتشو</small>' : '') + '<b>' + esc(data.name) + '</b><span class="ntm-chip' + (isLive && !notYet && daysLeft <= 8 ? ' urgent' : '') + '"><i></i>' + chipTxt + (isLive ? '<span class="nt"> · ' + esc(data.note) + '</span>' : '') + '</span></div>' +
      '<div class="ntm-acts">' + (allOffers.length ? '<button type="button" class="ntm-ic pri" data-a="all">' + I.list + '<span>كل المنتجات <bdi class="ct">(' + allOffers.length + ')</bdi></span></button>' : '') +
      '<button type="button" class="ntm-ic ntm-lst" data-a="list" aria-label="قائمتي">' + I.heart + '<span>قائمتي</span><em class="ntm-badge" hidden>0</em></button>' +
      '<button type="button" class="ntm-ic" data-a="share" aria-label="مشاركة">' + I.share + '<span>مشاركة</span></button><button type="button" class="ntm-ic full" data-a="full" aria-label="ملء الشاشة">' + I.full + '<span>ملء الشاشة</span></button><button type="button" class="ntm-pgi" aria-haspopup="true" aria-expanded="false" aria-label="الأقسام، الصفحة 1 من ' + N + '">ص <bdi dir="ltr">1/' + N + '</bdi><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div></div>';

    var toastT = null;
    var LIVE_RGN = el('div', 'ntm-sr'); LIVE_RGN.setAttribute('role', 'status'); LIVE_RGN.setAttribute('aria-live', 'polite'); document.body.appendChild(LIVE_RGN);
    function toast(html) { var t = document.querySelector('.ntm-toast'); if (t) t.remove(); t = el('div', 'ntm-toast', html); LIVE_RGN.textContent = ''; setTimeout(function () { LIVE_RGN.textContent = [].map.call(t.children, function (c) { return c.textContent.trim(); }).join('، '); }, 60); if (anyOpen()) t.classList.add('top'); document.body.appendChild(t); document.body.classList.add('ntm-toasting'); clearTimeout(toastT); toastT = setTimeout(function () { t.remove(); document.body.classList.remove('ntm-toasting'); }, 4500); return t; }
    function untoast() { var t = document.querySelector('.ntm-toast'); if (t) t.remove(); var n = document.querySelector('.ntm-hint'); if (n) n.remove(); document.body.classList.remove('ntm-toasting'); }
    function openCart() { try { if (typeof window.showShoppingCart === 'function') { window.showShoppingCart(); return; } } catch (x) {} location.href = '/cart/view'; }
    function addToCart(h, btn, view, qty) {
      if (!h.pid || !window.zid || !zid.cart || !zid.cart.addProduct) { goto(h.url); return; }
      btn.disabled = true; var old = btn.innerHTML; btn.innerHTML = '...';
      zid.cart.addProduct({ product_id: h.pid, quantity: qty || 1 }).then(function () {
        btn.disabled = false; btn.classList.add('ok'); btn.innerHTML = I.check + ' أضيف';
        setTimeout(function () { btn.classList.remove('ok'); btn.innerHTML = old; }, 2500);
        var t = toast('<span>أضيف «' + esc(h.title.slice(0, 38)) + '» إلى السلة</span><button type="button">عرض السلة</button>');
        t.querySelector('button').onclick = function () { t.remove(); closeAll(); setTimeout(openCart, 60); };
        try { if (typeof window.fetchCart === 'function') window.fetchCart(); } catch (x) {}
        track('magazine_add_to_cart', { item_id: h.pid, item_name: h.title, magazine_page: h.page, magazine_view: view });
      }).catch(function () { btn.disabled = false; btn.innerHTML = old; goto(h.url); });
    }
    var tip = el('div', 'ntm-tipbox'); tip.setAttribute('role', 'group'); tip.setAttribute('aria-label', 'معاينة المنتج'); document.body.appendChild(tip);
    function tipShow(h, a) {
      clearTimeout(tipT);
      if (tip.__h === h.id && tip.className.indexOf('on') > -1) return;
      tip.innerHTML = '<div class="tp">' + (h.img ? '<img src="' + esc(h.img) + '" alt="" width="56" height="56">' : '') + '<span><b>' + esc(h.title) + '</b><span class="pz">' + priceHTML(priceOf(h, null)) + '</span></span></div>' +
        '<div class="tb"><button type="button" class="ntm-add">' + I.cart + ' أضف إلى السلة</button><button type="button" class="ntm-sec">التفاصيل</button></div>';
      var tb = tip.querySelector('.ntm-add');
      function tstate(pr, final) { tb.classList.remove('view'); if (pr.oos) { tb.classList.add('view'); tb.innerHTML = I.bag + ' عرض المنتج'; } else if (final && !pr.live) { tb.classList.add('view'); tb.innerHTML = I.bag + ' تسوّق الآن'; } }
      tstate(priceOf(h, null), NOCART());
      var multi = h.variants && h.variants.length > 1;
      if (multi) { tb.className = 'ntm-add'; tb.innerHTML = 'اختر من <bdi>' + h.variants.length + '</bdi> أنواع'; tb.onclick = function () { openSheet(h, 'tooltip', tip.__a); }; }
      if (!multi) tb.onclick = function () { if (tb.classList.contains('view')) { track('select_promotion', { promotion_name: 'natcho-magazine', promotion_id: h.id, creative_slot: 'tooltip', item_name: h.title, magazine_page: h.page, _h: h }, true); goto(h.url); return; } addToCart(h, tb, 'tooltip'); };
      tip.querySelector('.ntm-sec').onclick = function () { openSheet(h, 'tooltip', tip.__a); };
      live(h).then(function (p) { if (tip.__h === h.id) { var pr = priceOf(h, p); tip.querySelector('.pz').innerHTML = priceHTML(pr); if (!multi) tstate(pr, true); } });
      tip.__h = h.id; tip.__a = a; tip.className = 'ntm-tipbox on';
      var r = a.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight, vw = window.innerWidth, gap = 10;
      var x = Math.max(8, Math.min(vw - tw - 8, r.left + r.width / 2 - tw / 2)), y = r.top - th + 4;
      if (y < (stickyTop() || 0) + 8) y = r.bottom - 4;   // overlap the product edge a little so the pointer can move onto the card   // no room above: show it under the product
      tip.style.left = Math.round(x) + 'px'; tip.style.top = Math.round(y) + 'px';
    }
    var tipT = null;
    function tipHide(now) { clearTimeout(tipT); tipT = setTimeout(function () { tip.className = 'ntm-tipbox'; tip.__h = null; }, now === true ? 0 : 220); }
    tip.addEventListener('mouseenter', function () { clearTimeout(tipT); }); tip.addEventListener('mouseleave', tipHide);
    window.addEventListener('scroll', function () { tipHide(true); }, { passive: true });
    function hl(id, on) { [].forEach.call(document.querySelectorAll('[data-h="' + id + '"]'), function (e) { e.classList.toggle('hl', on); }); }
    function soonItem(h, slot) {
      var d = el('div', 'ntm-it ntm-qv ntm-soonit'); d.setAttribute('data-h', h.id);
      d.innerHTML = '<span class="im">' + (h.img ? '<img src="' + esc(h.img) + '" alt="" width="88" height="88" loading="lazy">' : '') + '</span><div class="tx"><button type="button" class="nm" aria-haspopup="dialog">' + esc(h.title) + '</button><div class="pz">' + priceHTML(priceOf(h, null), true) + '<span class="ntm-tag">قريبًا</span></div></div>';
      d.addEventListener('click', function () { openSheet(h, slot, d.querySelector('.nm')); });
      return d;
    }
    function item(h, slot) {
      if (h.kind === 'soon') return soonItem(h, slot);
      var QV = slot === 'spread_panel' || slot === 'cover_top_offers' || /_strip$/.test(slot) || slot === 'drawer' || slot === 'list';   // side panel, phone strip, «كل المنتجات» (+ search) and «قائمتي»: the card body opens the quick view; its CTA is the exit to the store
      var d = el('div', 'ntm-it' + (QV ? ' ntm-qv' : '')); d.setAttribute('data-h', h.id);
      setTimeout(function () { var nm = d.querySelector('a.nm'); if (nm && d.querySelector('.ntm-add')) nm.tabIndex = -1; }, 0);
      d.innerHTML = '<a class="im" href="' + esc(h.url) + '" tabindex="-1" aria-hidden="true">' + (h.img ? '<img src="' + esc(h.img) + '" alt="" width="88" height="88" loading="lazy">' : '') + '</a><div class="tx"><a class="nm" href="' + esc(h.url) + '"' + (QV ? ' role="button" aria-haspopup="dialog"' : '') + '>' + esc(h.title) + '</a><div class="pz">' + priceHTML(priceOf(h, null)) + '</div></div>' +
        '<button type="button" class="ntm-sv' + (inList(h.id) ? ' on' : '') + '" aria-pressed="' + inList(h.id) + '" aria-label="' + (inList(h.id) ? 'احذف من قائمتي' : 'احفظ في قائمتي') + '">' + I.heart + '</button><button type="button" class="ntm-add">' + I.cart + ' أضف</button>';
      var b = d.querySelector('.ntm-add'), sv = d.querySelector('.ntm-sv');
      sv.onclick = function (ev) { ev.stopPropagation(); var on = toggleList(h, slot); sv.classList.toggle('on', on); sv.setAttribute('aria-pressed', on); sv.setAttribute('aria-label', on ? 'احذف من قائمتي' : 'احفظ في قائمتي'); };
      b.onclick = function () {
        if (b.classList.contains('view')) { track('select_promotion', { promotion_name: 'natcho-magazine', promotion_id: h.id, creative_slot: slot, item_name: h.title, magazine_page: h.page, _h: h }, true); goto(h.url); return; }
        addToCart(h, b, slot);
      };
      function state(pr, final) {   // button: add to cart / view (standalone, or not available)
        b.classList.remove('view');
        if (pr.oos) { b.classList.add('view'); b.innerHTML = I.bag + ' عرض'; b.setAttribute('aria-label', 'عرض ' + h.title); }
        else if (final && !pr.live) { b.classList.add('view'); b.innerHTML = I.bag + ' تسوّق'; b.setAttribute('aria-label', 'تسوّق ' + h.title); }
        else b.innerHTML = I.cart + ' أضف';
      }
      state(priceOf(h, null), NOCART());
      whenVisible(d, function () { live(h).then(function (p) { var pr = priceOf(h, p); d.querySelector('.pz').innerHTML = priceHTML(pr); state(pr, true); }); });
      [].forEach.call(d.querySelectorAll('a'), function (a) {
        a.addEventListener('click', function (ev) {
          if (QV && !(ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button)) { ev.preventDefault(); return; }   // plain click: the card handler opens the quick view (which tracks magazine_product_preview)
          track('select_promotion', { promotion_name: 'natcho-magazine', promotion_id: h.id, creative_slot: slot, item_name: h.title, magazine_page: h.page, _h: h }, true);
        });
      });
      if (QV) {
        d.addEventListener('click', function (ev) { if (ev.target.closest('.ntm-add,.ntm-sv') || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button) return; openSheet(h, slot, d.querySelector('.nm')); });
        var nm = d.querySelector('.nm'); nm.addEventListener('keydown', function (ev) { if (ev.key === ' ' || ev.key === 'Spacebar') { ev.preventDefault(); nm.click(); } });   // role=button: Space as well as Enter
      }
      d.addEventListener('mouseenter', function () { hl(h.id, true); }); d.addEventListener('mouseleave', function () { hl(h.id, false); });
      return d;
    }

    var sheet = el('div', 'ntm-sheet'); sheet.innerHTML = '<div class="ntm-bg"></div><div class="box" role="dialog" aria-modal="true" aria-label="المنتج"><div class="ntm-grab"></div><div class="body"></div></div>'; document.body.appendChild(sheet);
    function variantOf(base, i) { var v = base.variants[i], o = {}; for (var k in base) if (k !== '__pr') o[k] = base[k]; o.title = v.title; o.url = v.url; o.img = v.img; o.pid = v.pid; if (v.price != null) { o.price = v.price; o.old = v.old; } o.__base = base; o.__vi = i; if (v.comps) o.comps = v.comps; if (v.comps_title) o.comps_title = v.comps_title; o.vnote = v.note || null; return o; }
    function varName(base, t) {   // drop the words every kind shares ("سفن جرين … 120 جم") so the choices read short
      var all = base.variants.map(function (v) { return v.title.split(' '); }), w = t.split(' '), a = 0, z = 0;
      while (a < w.length - 1 && all.every(function (x) { return x[a] === w[a]; })) a++;
      while (z < w.length - a - 1 && all.every(function (x) { return x[x.length - 1 - z] === w[w.length - 1 - z]; })) z++;
      return w.slice(a, w.length - z).join(' ') || t;
    }
    function openSheet(h, view, opener, quiet) {   // quiet: choosing another kind inside the open quick view is a variant_select, not a new preview
      tipHide(true);
      var wasOpen = sheet.classList.contains('open'), over = wasOpen ? !!sheet.__over : (drw.classList.contains('open') || lst.classList.contains('open') || lb.classList.contains('open'));   // opened from «كل المنتجات» / «قائمتي»: it sits on top of the list, closing returns to the list
      sheet.__h = h.id; sheet.querySelector('.box').setAttribute('aria-label', h.title);
      var body = sheet.querySelector('.body'), qty = 1, cur = priceOf(h, null); if (NOCART()) cur.final = true;
      var soon = h.kind === 'soon', slot = view === 'stamp' ? 'stamp' : view + '_quickview';
      try { localStorage.setItem('ntm_hint', '1'); } catch (x) {}
      body.innerHTML = '<button type="button" class="ntm-x qx" aria-label="إغلاق">' + I.x + '</button>' +
        '<div class="qv"><div class="qi">' + (h.img ? '<img src="' + esc(h.img) + '" alt="' + esc(h.title) + '">' : '') + '</div><div class="qd">' +
        '<div class="pz">' + priceHTML(cur, true) + '</div><h4>' + esc(h.title) + '</h4><div class="vat"><span class="cx">' + esc(data.note) + '</span>' + (isLive && !soon ? (notYet ? '<span class="cx soon">العرض من <bdi>' + esc(startTxt) + '</bdi></span>' : '<span class="cx st">العرض ساري حتى <bdi>' + esc(h.sale_until || until) + '</bdi></span>') : '') + (isLive && !soon && notYet && h.sale_until ? '<span class="cx soon">السعر حتى <bdi>' + esc(h.sale_until) + '</bdi></span>' : '') + '</div>' +
        (soon ? '<p class="ntm-na"><b>قريبًا</b> ' + SOON_TXT + '</p>' :
        (h.vnote ? '<p class="ntm-term">' + esc(h.vnote) + '</p>' : '') + '<div class="acts">' + (h.vnote ? '<p class="tn">صفحة المنتج تفتح على شهر: اختر «' + esc(varName(h.__base || h, h.title)) + '» هناك</p>' : '') + '<div class="qty" role="group" aria-label="الكمية"><button type="button" data-q="+" aria-label="زيادة">+</button><span>1</span><button type="button" data-q="-" aria-label="إنقاص">−</button></div>' +
        '<button type="button" class="ntm-add"></button>' +
        '<button type="button" class="ntm-x qh' + (inList(h.id) ? ' on' : '') + '" aria-pressed="' + inList(h.id) + '" aria-label="احفظ في قائمتي">' + I.heart + '<span class="ntm-sr">' + (inList(h.id) ? 'محفوظ' : 'احفظ') + '</span></button></div>' +
        '<div class="qfoot"><a class="qlink" href="' + esc(h.url) + '">كل تفاصيل المنتج ←</a><button type="button" class="ntm-qsh">' + I.share + '<span>' + (navigator.share ? 'شارك العرض' : 'انسخ رابط العرض') + '</span></button></div>') +
        (h.comps && h.comps.length ? '<div class="ntm-comps"><h5>' + (h.comps_title || (h.__base && h.__base.comps_title) || 'محتويات الباقة') + '</h5><ul>' + h.comps.map(function (c) { return '<li>' + (c.img ? '<img src="' + esc(c.img) + '" alt="" width="44" height="44" loading="lazy">' : '') + '<span>' + esc(c.name) + '</span>' + (c.qty ? '<b><span class="ntm-sr">الكمية </span><bdi dir="ltr">×' + (+c.qty) + '</bdi></b>' : '') + '</li>'; }).join('') + '</ul></div>' : '') +
        '</div></div>';
      if (!soon) body.querySelector('.ntm-qsh').onclick = function () { shareOffer(h); };
      if (view === 'deeplink' && !wasOpen) { var qvEl = body.querySelector('.qv'); qvEl.classList.add('ntm-flash'); setTimeout(function () { qvEl.classList.remove('ntm-flash'); }, 1600); }
      if (!soon && parseOffer(location.hash)) setHash('#o=' + h.id);   // another product opened from a shared-offer view: the address bar follows
      var base = h.__base || h;
      if (base.variants && base.variants.length > 1) {   // one offer, several kinds (e.g. 4 soap bars): every kind sold online is a choice
        var vl = base.var_label || 'اختر النوع', vw = el('div', 'ntm-var', '<h5>' + esc(vl) + '</h5><div class="vr" role="group" aria-label="' + esc(vl) + '"></div>'), vr = vw.querySelector('.vr');
        base.variants.forEach(function (v, i) {
          var on = (h.__vi || 0) === i, c = el('button', 'vc' + (on ? ' on' : ''), (v.img ? '<img src="' + esc(v.img) + '" alt="" width="40" height="40" loading="lazy">' : '') + '<span>' + esc(varName(base, v.title)) + '</span>');
          c.type = 'button'; c.setAttribute('aria-pressed', on);
          c.onclick = function () { if (on) return; var vh = variantOf(base, i); track('magazine_variant_select', { magazine_page: base.page, item_name: v.title, _h: vh }); openSheet(vh, view, undefined, true); };
          vr.appendChild(c);
          if (!on) live({ pid: v.pid }).then(function (p) { if (p && !priceOf({ price: base.price, old: base.old }, p).stock) c.remove(); });
        });
        var h4 = body.querySelector('.qd h4'); h4.parentNode.insertBefore(vw, h4.nextSibling);
      }
      body.querySelector('.qx').onclick = function () { closeTop(); };
      if (!soon) {
      var b = body.querySelector('.ntm-add'), q = body.querySelector('.qty');
      function paint() {
        b.classList.remove('view'); q.style.display = '';
        if (cur.oos) { b.classList.add('view'); b.innerHTML = I.bag + ' عرض المنتج'; q.style.display = 'none'; }
        else if (cur.final && !cur.live) { b.classList.add('view'); b.innerHTML = I.bag + ' تسوّق الآن'; q.style.display = 'none'; var ql = body.querySelector('.qlink'); if (ql) ql.style.display = 'none'; }
        else b.innerHTML = I.cart + ' أضف للسلة · ' + money(cur.now * qty);
        q.querySelector('span').textContent = qty;
      }
      paint();
      q.querySelector('[data-q="+"]').onclick = function () { qty = Math.min(10, qty + 1); paint(); };
      q.querySelector('[data-q="-"]').onclick = function () { qty = Math.max(1, qty - 1); paint(); };
      b.onclick = function () { if (b.classList.contains('view')) { track('select_promotion', { promotion_name: 'natcho-magazine', promotion_id: h.id, creative_slot: slot, item_name: h.title, magazine_page: h.page, _h: h }, true); goto(h.url); return; } addToCart(h, b, slot, qty); setTimeout(paint, 2600); };
      var qh = body.querySelector('.qh'); qh.onclick = function () { var on = toggleList(h, slot); qh.classList.toggle('on', on); qh.setAttribute('aria-pressed', on); qh.querySelector('span').textContent = on ? 'محفوظ' : 'احفظ'; };
      body.querySelector('.qlink').addEventListener('click', function () { track('select_promotion', { promotion_name: 'natcho-magazine', promotion_id: h.id, creative_slot: 'quickview_details', item_name: h.title, magazine_page: h.page, magazine_view: view, _h: h }, true); });
      live(h).then(function (p) {
        if (!sheet.classList.contains('open')) return;
        cur = priceOf(h, p); cur.final = true; body.querySelector('.pz').innerHTML = priceHTML(cur, true); paint();
      });
      }
      var sib = liveFirst((byPage[h.page] || []).filter(function (x) { return isOffer(x) && x.id !== h.id; }));
      if (sib.length) {
        var sp = el('div', 'ntm-sib', '<h5>من نفس الصفحة</h5><div class="ntm-sibrow"></div>'), row = sp.querySelector('.ntm-sibrow');
        sib.forEach(function (x) { var t = el('button', 'it', (x.img ? '<img src="' + esc(x.img) + '" alt="" loading="lazy" width="64" height="64">' : '') + '<span>' + esc(x.title) + '</span><b>' + priceHTML(priceOf(x, null), true) + (x.kind === 'soon' ? '<span class="ntm-tag">قريبًا</span>' : '') + '</b>'); t.type = 'button'; t.onclick = function () { openSheet(x, 'same_page'); /* openSheet tracks the preview once */ }; row.appendChild(t); });
        var wrapS = el('div', 'ntm-sibwrap'); row.parentNode.insertBefore(wrapS, row); wrapS.appendChild(row);
        var bPrev = el('button', 'ntm-sibnav prev', I.r), bNext = el('button', 'ntm-sibnav next', I.l);
        bPrev.type = bNext.type = 'button'; bPrev.setAttribute('aria-label', 'المنتجات السابقة'); bNext.setAttribute('aria-label', 'المنتجات التالية');
        wrapS.appendChild(bPrev); wrapS.appendChild(bNext);
        var step = function (dir) { row.scrollBy({ left: dir * -Math.max(140, row.clientWidth * 0.8), behavior: RM ? 'auto' : 'smooth' }); };   // RTL: "next" moves left
        bNext.onclick = function () { step(1); }; bPrev.onclick = function () { step(-1); };
        var navState = function () { var max = row.scrollWidth - row.clientWidth, x = Math.abs(row.scrollLeft); wrapS.classList.toggle('scrolls', max > 4); wrapS.classList.toggle('end', x > max - 4); bPrev.disabled = x < 4; bNext.disabled = x > max - 4; };
        row.addEventListener('scroll', navState, { passive: true }); setTimeout(navState, 60); setTimeout(navState, 400); if (window.ResizeObserver) new ResizeObserver(navState).observe(row);
        body.querySelector('.qd').appendChild(sp);
      }
      body.parentNode.scrollTop = 0;
      sheet.classList.add('open'); sheet.classList.toggle('over', over); sheet.__over = over; fnav.classList.remove('show'); opened(opener, over, wasOpen);
      if (!quiet) track('magazine_product_preview', { magazine_page: h.page, item_name: h.title, magazine_view: view, availability: soon ? 'soon' : 'live', _h: h });
    }

    /* ---------- one offer: its own link («#o=<id>»), shared from the quick view ---------- */
    function setHash(h) { try { history.replaceState(history.state, '', location.pathname + location.search + h); } catch (x) {} }
    function parseOffer(h) { var m = /^#o=([\w-]+)$/.exec(h || ''); return m && HBY.hasOwnProperty(m[1]) ? m[1] : ''; }
    function offerURL(id) { return location.origin + location.pathname + '?utm_source=share&utm_medium=offer_share&utm_campaign=magazine_' + ((ED && ED.id) || 'edition') + '&utm_content=' + encodeURIComponent(id) + '#o=' + id; }
    function shareOffer(h) {
      var url = offerURL(h.id);
      track('magazine_offer_share', { magazine_page: h.page, promotion_id: h.id, item_name: h.title, method: navigator.share ? 'native' : 'copy', _h: h });
      if (navigator.share) { navigator.share({ title: h.title + ' - مجلة ناتشو', url: url }).catch(function () {}); return; }
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('<span>تم نسخ رابط العرض</span>'); }).catch(function () { window.prompt('انسخ الرابط', url); });
    }

    /* ---------- «قائمتي»: save for later, works without a cart (standalone), share on WhatsApp, add all to cart on the store ---------- */
    var LK = 'ntm_list_' + (data.id || 'ed'), LIST = [];
    try { LIST = JSON.parse(localStorage.getItem(LK) || '[]'); } catch (x) { LIST = []; }
    var HBY = {}; allProducts.forEach(function (h) { HBY[h.id] = h; }); LIST = LIST.filter(function (id) { return HBY[id]; });
    function inList(id) { return LIST.indexOf(id) > -1; }
    function syncHearts(id) { var on = inList(id); [].forEach.call(document.querySelectorAll('.ntm-it[data-h="' + id + '"] .ntm-sv'), function (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'احذف من قائمتي' : 'احفظ في قائمتي'); }); var q = sheet.querySelector('.qh'); if (q && sheet.__h === id) { q.classList.toggle('on', on); q.setAttribute('aria-pressed', on); var sp = q.querySelector('span'); if (sp) sp.textContent = on ? 'محفوظ' : 'احفظ'; } }
    function saveList() { try { localStorage.setItem(LK, JSON.stringify(LIST)); } catch (x) {} badge(); }
    function badge(bump) { [].forEach.call(document.querySelectorAll('.ntm-badge'), function (b) { b.textContent = LIST.length; b.hidden = !LIST.length; if (bump) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } }); }
    function toggleList(h, slot) {
      var on = !inList(h.id);
      if (on) LIST.push(h.id); else LIST.splice(LIST.indexOf(h.id), 1);
      saveList(); badge(on); syncHearts(h.id);
      track(on ? 'magazine_list_add' : 'magazine_list_remove', { item_name: h.title, promotion_id: h.id, magazine_page: h.page, creative_slot: slot, _h: h });
      if (on && !lst.classList.contains('open')) { var t = toast('<span style="white-space:nowrap;display:inline-flex;gap:6px;align-items:center">' + I.check + ' حُفظ في قائمتي</span><button type="button">عرض القائمة</button>'); t.querySelector('button').onclick = function () { t.remove(); closeAll(); setTimeout(openList, 60); }; }
      if (lst.classList.contains('open')) paintList();
      return on;
    }
    var lst = el('div', 'ntm-drw ntm-lstd'); lst.innerHTML = '<div class="ntm-bg"></div><div class="box" role="dialog" aria-modal="true" aria-label="قائمتي"><div class="hd"><b>قائمتي</b><button type="button" class="ntm-x" aria-label="إغلاق">' + I.x + '</button></div><div class="bd"></div><div class="ft"></div></div>';
    document.body.appendChild(lst);
    function paintList() {
      var bd = lst.querySelector('.bd'), ft = lst.querySelector('.ft'); bd.innerHTML = ''; ft.innerHTML = '';
      if (!LIST.length) { bd.innerHTML = '<div class="ntm-empty">' + lu(LU.heart, 40, 1.5) + '<b>قائمتك فارغة</b><span>اضغط ♡ على أي منتج لتجده هنا</span></div>'; return; }
      var tot = 0, sav = 0, wrap = el('div', 'ntm-items');
      LIST.forEach(function (id) {
        var h = HBY[id], d = item(h, 'list'), pr = priceOf(h, null); if (pr.now) tot += pr.now; if (pr.old && pr.now && pr.old > pr.now) sav += pr.old - pr.now;
        var rm = el('button', 'ntm-rm', lu(LU.x, 16, 2.2)); rm.type = 'button'; rm.setAttribute('aria-label', 'احذف من القائمة'); rm.onclick = function () { toggleList(h, 'list'); };
        wrap.appendChild(d);
      });
      bd.appendChild(wrap);
      ft.innerHTML = (sav > 0 ? '<div class="sv">توفيرك ' + money(sav) + ' مقارنة بالسعر قبل العرض</div>' : '') + '<div class="tt"><span>المجموع التقريبي (<bdi>' + LIST.length + '</bdi> ' + (LIST.length >= 3 && LIST.length <= 10 ? 'منتجات' : 'منتج') + ')</span><b class="ntm-now">' + money(tot) + '</b></div>' +
        (ON_STORE ? '<button type="button" class="ntm-add all">' + I.cart + ' أضف الكل للسلة</button>' : '') +
        '<button type="button" class="ntm-wa">' + '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.1-1.3A9.9 9.9 0 1 0 12.04 2zm5.8 14.1c-.25.7-1.45 1.33-2 1.37-.53.05-1.02.25-3.45-.72-2.9-1.15-4.76-4.13-4.9-4.32-.14-.2-1.17-1.56-1.17-2.98s.74-2.1 1-2.4c.27-.3.58-.37.78-.37h.56c.18 0 .42-.07.66.5.25.6.84 2.05.91 2.2.08.15.12.33.03.52-.1.2-.15.32-.3.5-.14.17-.3.38-.43.5-.14.15-.29.3-.12.6.17.29.75 1.24 1.6 2 1.1.98 2.04 1.29 2.33 1.43.29.15.46.12.63-.07.17-.2.73-.85.92-1.14.2-.3.39-.25.65-.15.27.1 1.7.8 1.99.95.29.15.48.22.56.34.07.12.07.7-.18 1.4z"/></svg>' + ' شارك قائمتك على واتساب</button>';
      var all = ft.querySelector('.all'); if (all) all.onclick = function () { addAll(all); };
      ft.querySelector('.ntm-wa').onclick = function () {
        var lines = LIST.map(function (id, i) { var h = HBY[id], pr = priceOf(h, null); return (i + 1) + '. ' + h.title + (pr.now ? ' — ' + sar(pr.now) + ' ر.س' : '') + (h.sale_until ? ' (السعر حتى ' + h.sale_until + ')' : '') + '\n' + shareUrl(h.url, h.id); });
        var tot2 = LIST.reduce(function (a, id) { var pr = priceOf(HBY[id], null); return a + (pr.now || 0); }, 0); var msg = 'قائمتي من مجلة عروض ناتشو 🛍️\n\n' + lines.join('\n\n') + '\n\nالمجموع التقريبي: ' + sar(tot2) + ' ر.س' + (isLive ? (notYet ? '\nالعرض من ' + startTxt + ' حتى ' + until : '\nالعروض سارية حتى ' + until) : '');
        track('magazine_list_share', { magazine_list_size: LIST.length, currency: 'SAR', value: tot2, items: LIST.map(function (id) { return ident(HBY[id]).items[0]; }) });
        window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
      };
    }
    function addAll(btn) {
      if (!window.zid || !zid.cart || !zid.cart.addProduct) return;
      btn.disabled = true; btn.innerHTML = '...';
      var ids = LIST.filter(function (id) { var pr = priceOf(HBY[id], null); return HBY[id].pid && !pr.oos; }), ok = 0;
      ids.reduce(function (p, id) { return p.then(function () { return zid.cart.addProduct({ product_id: HBY[id].pid, quantity: 1 }).then(function () { ok++; }).catch(function () {}); }); }, Promise.resolve()).then(function () {
        btn.disabled = false; btn.classList.add('ok'); btn.innerHTML = I.check + ' أضيف ' + ok + ' منتج للسلة';
        try { if (typeof window.fetchCart === 'function') window.fetchCart(); } catch (x) {}
        track('magazine_list_add_all', { magazine_list_size: ids.length, magazine_added: ok });
        var t = toast('<span>أضيفت منتجات قائمتك للسلة</span><button type="button">عرض السلة</button>'); t.querySelector('button').onclick = function () { t.remove(); closeAll(); setTimeout(openCart, 60); };
      });
    }
    function openList(ev) { paintList(); lst.classList.add('open'); fnav.classList.remove('show'); opened(ev && ev.currentTarget); track('magazine_list_open', { magazine_list_size: LIST.length }); }
    lst.querySelector('.hd .ntm-x').onclick = function () { closeAll(); }; lst.querySelector('.ntm-bg').onclick = function () { closeAll(); };

    var drw = el('div', 'ntm-drw'); drw.innerHTML = '<div class="ntm-bg"></div><div class="box" role="dialog" aria-modal="true" aria-label="كل المنتجات"><div class="hd"><b>كل منتجات المجلة (' + allOffers.length + ')</b><button type="button" class="ntm-x" aria-label="إغلاق">' + I.x + '</button></div>' +
      '<label class="sr">' + I.search + '<input type="search" placeholder="ابحث عن منتج في المجلة"></label><div class="ntm-flt" role="group" aria-label="تصفية وترتيب"></div><div class="bd"></div></div>';
    document.body.appendChild(drw);
    var drwBuilt = false;
    function openDrawer(ev) {
      if (!drwBuilt) {
        drwBuilt = true; var bd = drw.querySelector('.bd');
        for (var p = 1; p <= N; p++) {
          var items = liveFirst((byPage[p] || []).filter(function (h) { return isOffer(h) && !h.isDup; })); if (!items.length) continue;
          var sec = el('section'); sec.innerHTML = '<h5><span>صفحة ' + p + '</span><button type="button">افتح الصفحة</button></h5>';
          (function (pp) { sec.querySelector('h5 button').onclick = function () { closeAll(); setTimeout(function () { go(pp); }, 140); }; })(p);
          var wrap = el('div', 'ntm-items'); items.forEach(function (h) { wrap.appendChild(item(h, 'drawer')); }); sec.appendChild(wrap); bd.appendChild(sec);
        }
        var nrm = function (t) { return String(t || '').replace(/[\u0660-\u0669]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/[\u06F0-\u06F9]/g, function (d) { return d.charCodeAt(0) - 0x6F0; }).toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/\s+/g, ' ').split(' ').map(function (w) { return w.length > 3 ? w.replace(/^(وال|بال|فال|كال|لل|ال)/, '') : w; }).join(' '); };
        var SYN = { 'رجالي': ['رجال'], 'رجاليه': ['رجال'], 'رجل': ['رجال', 'رجل'], 'ريتنول': ['ريتينول', 'ريتنول'], 'ريتينول': ['ريتينول', 'ريتنول'], 'ريتنال': ['ريتينال', 'ريتنال'], 'سيرم': ['سيروم', 'سيرم'], 'سيروم': ['سيروم', 'سيرم'], 'كريمات': ['كريم'], 'شامبوهات': ['شامبو'], 'زيوت': ['زيت'], 'اجهزه': ['جهاز'], 'اوردينري': ['اورديناري', 'اوردينري'], 'اورديناري': ['اورديناري', 'اوردينري'], 'جنسنج': ['جينسنج', 'جنسنج'], 'جينسينج': ['جينسنج', 'جينسينج'], 'جنسنغ': ['جينسنج'], 'جينسنغ': ['جينسنج'], 'حنا': ['حنا', 'وسمه'], 'حناء': ['حنا', 'وسمه'], 'وسمه': ['وسمه'], 'تفتيح': ['تفتيح', 'وايت'], 'شعر': ['شعر', 'شامبو', 'وسمه'], 'كولاجن': ['كولاجين', 'كولاجن'], 'كولجين': ['كولاجين'], 'مكسا': ['ميكسا'], 'ميكسا': ['ميكسا'], 'دايزي': ['دازي'], 'ديزي': ['دازي'], 'جنسينغ': ['جينسنج'], 'جنسينج': ['جينسنج'], 'جينسينغ': ['جينسنج'], 'جينسنق': ['جينسنج'], 'جنسنق': ['جينسنج'], 'جينسينق': ['جينسنج'], 'جنسينق': ['جينسنج'], 'بيبي': ['bb', 'بي بي'], 'لاب': ['lab', 'لاب'] };   // r3: common spellings
        var STOP = { 'ماركه': 1, 'ماركة': 1, 'منتج': 1, 'منتجات': 1, 'عرض': 1, 'عروض': 1, 'من': 1 };
        var input = drw.querySelector('input'), flt = drw.querySelector('.ntm-flt');
        input.setAttribute('aria-label', 'ابحث في منتجات المجلة');
        var flat = el('div', 'ntm-items'); flat.style.display = 'none'; bd.appendChild(flat);   // sorted view: one list, no page headings
        var none = el('div', 'ntm-empty'); none.style.display = 'none'; bd.appendChild(none);
        // the rows in page order, each with the wrapper it belongs to
        var rows = [].map.call(bd.querySelectorAll('.ntm-it'), function (it, i) { return { el: it, home: it.parentNode, h: ALL[it.getAttribute('data-h')], i: i }; });
        // «متاح» only where stock can be known: the store's product data (embedded)
        var canStock = !!(window.zid && zid.products && zid.products.get);
        var F = { available: false, bundles: false, sort: '' };
        function avail(h) { return h.kind !== 'soon' && (h.__any != null ? h.__any : !priceOf(h, null).oos); }
        function offOf(h) { var q = priceOf(h, null); return q.old && q.now && q.old > q.now ? 1 - q.now / q.old : 0; }
        var SORTIC = lu('<path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/>', 15, 2);
        [['all', 'الكل'], ['available', 'متاح'], ['bundles', 'الباقات'], ['biggest_discount', 'أكبر خصم'], ['cheapest', 'الأرخص']].forEach(function (c) {
          var sort = c[0] === 'biggest_discount' || c[0] === 'cheapest', b = el('button', null, (sort ? SORTIC : '') + '<span>' + c[1] + '</span>' + (sort ? '' : ' <em></em>'));
          b.type = 'button'; b.setAttribute('data-f', c[0]); if (sort) b.setAttribute('aria-label', 'رتّب: ' + c[1]);
          if ((c[0] === 'available' && !canStock && allOffers.length === allProducts.length) || (c[0] === 'bundles' && !allOffers.some(function (h) { return h.bundle; }))) b.hidden = true;
          b.onclick = function () { chip(c[0]); }; flt.appendChild(b);
        });
        function apply() {   // search + filters + sort over the rows already built; returns the number shown
          var raw = input.value.trim(), words = nrm(raw).split(' ').filter(function (w) { return w && !STOP[w]; }), hits = 0, n = { all: 0, available: 0, bundles: 0 };
          rows.forEach(function (r) {
            var t = nrm(r.el.textContent + ' ' + ((r.h && SEC[r.h.page]) || '') + ' ' + ((r.h && r.h.kw) || '')), found = !words.length || words.every(function (w) { return (SYN[w] || [w]).some(function (x) { return t.indexOf(x) > -1; }); });
            var av = avail(r.h), bu = !!r.h.bundle, ok = found && (!F.available || av) && (!F.bundles || bu);
            if (found) { n.all++; if (av && (!F.bundles || bu)) n.available++; if (bu && (!F.available || av)) n.bundles++; }
            r.el.style.display = ok ? '' : 'none'; if (ok) hits++;
          });
          var order = rows.slice(); if (F.sort) order.sort(function (a, b) { return (a.h.kind === 'soon') - (b.h.kind === 'soon') || (F.sort === 'cheapest' ? priceOf(a.h, null).now - priceOf(b.h, null).now : offOf(b.h) - offOf(a.h)) || a.i - b.i; });
          order.forEach(function (r) { var to = F.sort ? flat : r.home; if (F.sort || r.el.parentNode !== to) to.appendChild(r.el); });
          flat.style.display = F.sort && hits ? '' : 'none';
          [].forEach.call(bd.querySelectorAll('section'), function (sc) { sc.style.display = !F.sort && [].some.call(sc.querySelectorAll('.ntm-it'), function (i) { return i.style.display !== 'none'; }) ? '' : 'none'; });
          var filtered = F.available || F.bundles;
          none.style.display = (words.length || filtered) && !hits ? '' : 'none';
          none.innerHTML = words.length ? '<b>لم نجد «' + esc(raw) + '»</b><span>' + (filtered ? 'اختر «الكل» أو جرّب كلمة أقصر' : 'جرّب اسم الماركة أو كلمة أقصر، أو تصفّح قسمًا:') + '</span>' : '<b>لا توجد منتجات بهذه التصفية</b><span>اختر «الكل» لعرض كل المنتجات</span>';
          if (words.length && !hits && !filtered) { var sx = el('div', 'ntm-secx'); Object.keys(SEC).map(Number).filter(function (q) { return q > 1 && q < N && (byPage[q] || []).some(isOffer); }).sort(function (a, b) { return a - b; }).forEach(function (q) { var sb = el('button', null, esc(SEC[q])); sb.type = 'button'; sb.onclick = function () { track('magazine_toc_click', { magazine_page: 0, target_page: q, creative_slot: 'search_empty' }); closeAll(); setTimeout(function () { go(q); }, 140); }; sx.appendChild(sb); }); none.appendChild(sx); }
          drw.querySelector('.hd b').textContent = words.length ? 'نتائج البحث (' + hits + ')' : filtered ? 'المعروض (' + hits + ' من ' + allOffers.length + ')' : 'كل منتجات المجلة (' + allOffers.length + ')';
          [].forEach.call(flt.children, function (b) {
            var k = b.getAttribute('data-f'), em = b.querySelector('em'); if (em) em.innerHTML = '<bdi>' + n[k] + '</bdi>';
            b.setAttribute('aria-pressed', k === 'all' ? !filtered : k === 'available' || k === 'bundles' ? F[k] : F.sort === k);
          });
          return hits;
        }
        var allAsked = false;
        function askAll() {   // store only: price and stock of every offer (3 at a time), then the filter / order is applied again
          if (allAsked || !(window.zid && zid.products && zid.products.get)) return; allAsked = true;
          Promise.all(allProducts.map(function (h) {
            var main = live(h).then(function (p) { return p ? priceOf(h, p) : null; });
            if (!h.variants || h.variants.length < 2) return main;
            return Promise.all([main].concat(h.variants.slice(1).map(function (v) { return live({ pid: v.pid }).then(function (p) { return p ? priceOf({ price: h.price, old: h.old }, p) : null; }); }))).then(function (all) { if (all.some(Boolean)) h.__any = all.some(function (q) { return q && q.stock; }); });
          })).then(function () { var y = bd.scrollTop; apply(); bd.scrollTop = y; });
        }
        function chip(k) {
          var on = true;
          if (k === 'all') F.available = F.bundles = false;
          else if (k === 'available' || k === 'bundles') on = F[k] = !F[k];
          else { on = F.sort !== k; F.sort = on ? k : ''; }
          if (k !== 'all' && k !== 'bundles') askAll();
          var hits = apply(); bd.scrollTop = 0;
          track('magazine_list_filter', { filter: k, filter_on: on, results_count: hits });
        }
        apply();
        var sT = null, sSeen = {};   // «magazine_search»: once per distinct term, 800 ms after the last keystroke, 2+ characters
        input.addEventListener('input', function () {
          var nHits = apply(), term = this.value.trim().replace(/\s+/g, ' '); clearTimeout(sT);
          if (term.length >= 2) sT = setTimeout(function () { var key = term.toLowerCase(); if (sSeen[key]) return; sSeen[key] = 1; track('magazine_search', { search_term: term, results_count: nHits }); }, 800);
        });
      }
      drw.classList.add('open'); drw.querySelector('.bd').scrollTop = drw.__y || 0; fnav.classList.remove('show'); opened(ev && ev.currentTarget); track('magazine_all_products', {});
    }

    var lb = el('div', 'ntm-lb'); lb.innerHTML = '<div class="ntm-bg" style="background:rgba(0,0,0,.88)"></div><div class="box" role="dialog" aria-modal="true" aria-label="تكبير الصفحة"><div class="hd"><b class="t"></b><div class="grp"><button type="button" data-z="-" aria-label="تصغير">−</button><button type="button" data-z="+" aria-label="تكبير">+</button><button type="button" data-z="x" aria-label="إغلاق">' + I.x + '</button></div></div><div class="sc"><div class="pg"></div></div></div>';
    document.body.appendChild(lb);
    var lbZ = 1;
    function lbSize() { var sc = lb.querySelector('.sc'), base = Math.min(sc.clientWidth, (sc.clientHeight - 10) / R); lb.querySelector('.pg').style.width = Math.round(base * lbZ) + 'px'; }
    function openZoom(n) {
      lbZ = touch ? 2 : 1.25; var pg = lb.querySelector('.pg'); pg.innerHTML = ''; pg.appendChild(pageNode(n, 'zoom', 1996));
      lb.querySelector('.t').textContent = 'صفحة ' + n + ' من ' + N; lb.classList.add('open'); fnav.classList.remove('show'); opened(); var sc = lb.querySelector('.sc'); if (touch) { lbZ = 1; var base0 = Math.min(sc.clientWidth, (sc.clientHeight - 10) / R); lbZ = Math.max(1, sc.clientWidth / base0); } lbSize(); var pw = sc.querySelector('.pg'); sc.scrollTop = 0; if (touch) sc.scrollLeft = (pw.offsetWidth - sc.clientWidth) / 2 * (getComputedStyle(sc).direction === 'rtl' ? -1 : 1);
      track('magazine_zoom', { magazine_page: n });
    }
    lb.querySelector('[data-z="+"]').onclick = function () { lbZ = Math.min(3, lbZ + 0.5); lbSize(); };
    lb.querySelector('[data-z="-"]').onclick = function () { lbZ = Math.max(1, lbZ - 0.5); lbSize(); };
    function anyOpen() { return sheet.classList.contains('open') || drw.classList.contains('open') || lb.classList.contains('open') || lst.classList.contains('open'); }
    var NOFLIP = false, LISTIN = false, STARTVIS = false, BASEFOCUS = null, OVERFOCUS = null, LAYERS = 0, HIST = 0, SKIPPOP = 0;
    function isOpen(x) { return x.classList.contains('open'); }
    function setInert(on) {   // everything outside the TOP overlay is inert (a quick view on top of the list makes the list inert too)
      var top = [sheet, drw, lb, lst].filter(isOpen)[0];
      [].forEach.call(document.body.children, function (e) {
        var skip = e === top || e === LIVE_RGN || e.tagName === 'SCRIPT' || e.tagName === 'STYLE';
        if (on && !skip) { if (!e.hasAttribute('inert')) { e.setAttribute('inert', ''); e.__ntmInert = 1; } }
        else if (e.__ntmInert) { e.removeAttribute('inert'); e.__ntmInert = 0; }
      });
    }
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Tab' || !anyOpen()) return;
      var o = [sheet, drw, lb, lst].filter(isOpen)[0], bx = o && o.querySelector('.box'); if (!bx) return;
      var f = [].filter.call(bx.querySelectorAll('a[href],button:not([disabled]),input,[tabindex]:not([tabindex="-1"])'), function (x) { return x.offsetParent !== null; }); if (!f.length) return;
      var a = f[0], z = f[f.length - 1];
      if (ev.shiftKey && (document.activeElement === a || document.activeElement === bx)) { ev.preventDefault(); z.focus(); }
      else if (!ev.shiftKey && document.activeElement === z) { ev.preventDefault(); a.focus(); }
    });
    function focusTopBox() { setTimeout(function () { var o = [sheet, drw, lb, lst].filter(isOpen)[0], bx = o && o.querySelector('.box'); if (bx) { bx.setAttribute('tabindex', '-1'); bx.focus({ preventScroll: true }); } }, 30); }
    // opener: the element that opened the overlay (focus returns to it). Moving inside an open quick view (same-page card, another kind) never replaces it;
    // a quick view opened over «كل المنتجات» / «قائمتي» is a second layer with its own opener (the row), the first layer keeps the toolbar button.
    function opened(opener, over, reopen) {
      untoast();
      if (!reopen) { if (over) OVERFOCUS = opener || document.activeElement; else if (!LAYERS) BASEFOCUS = opener || document.activeElement; }
      LAYERS = Math.max(LAYERS, over ? 2 : 1); document.documentElement.style.overflow = 'hidden'; setInert(true); focusTopBox();
      try { while (HIST < LAYERS) { history.pushState({ ntm: HIST + 1 }, ''); HIST++; } } catch (x) {}
    }
    function restoreFocus(el, fallback) { try { if (el && el.focus && document.documentElement.contains(el)) el.focus({ preventScroll: true }); else if (fallback) fallback.focus({ preventScroll: true }); } catch (x) {} }
    function closeSheetOnly(fromPop) {   // the quick view on top of a list closes; the list stays (scroll position and search kept)
      if (!RM) { sheet.classList.add('closing'); setTimeout(function () { sheet.classList.remove('closing'); sheet.classList.remove('over'); }, 200); } else sheet.classList.remove('over');
      sheet.classList.remove('open'); sheet.__over = false; untoast(); LAYERS = 1; setInert(true);
      var under = [drw, lst, lb].filter(isOpen)[0]; restoreFocus(OVERFOCUS, under && under.querySelector('.box')); OVERFOCUS = null;
      if (!fromPop && HIST > 1) { HIST--; SKIPPOP++; try { history.back(); } catch (x) { SKIPPOP--; } }
    }
    function closeTop() { if (sheet.classList.contains('open') && sheet.__over) closeSheetOnly(); else closeAll(); }
    function closeAll(fromPop) {
      var was = anyOpen(); if (isOpen(drw)) drw.__y = drw.querySelector('.bd').scrollTop; [sheet, drw, lst].forEach(function (o) { if (o.classList.contains('open') && !RM) { o.classList.add('closing'); setTimeout(function () { o.classList.remove('closing'); }, 200); } });
      sheet.classList.remove('open'); sheet.__over = false; drw.classList.remove('open'); lb.classList.remove('open'); lst.classList.remove('open'); untoast(); [].forEach.call(document.querySelectorAll('.ntm-hs.hl,.ntm-it.hl'), function (e) { e.classList.remove('hl'); });
      if (was) { document.documentElement.style.overflow = ''; setInert(false); if (!wide()) fnavShow(); restoreFocus(BASEFOCUS); }
      LAYERS = 0; BASEFOCUS = OVERFOCUS = null;
      if (HIST) { var n = HIST; HIST = 0; SKIPPOP++; try { history.go(-n); } catch (x) { SKIPPOP--; } }
    }
    window.addEventListener('popstate', function () {
      if (SKIPPOP) { SKIPPOP--; return; }
      if (HIST) HIST--;
      if (!anyOpen()) { var bq = parseHash(location.hash) || 1; if (bq !== readingPage()) go(bq, true); return; }   // r3: Back after a section jump
      if (HIST >= 1 && sheet.classList.contains('open') && sheet.__over) closeSheetOnly(true); else closeAll(true);
    });
    [sheet, drw, lb].forEach(function (o) { o.querySelector('.ntm-bg').addEventListener('click', function () { if (o === sheet) closeTop(); else closeAll(); }); });
    drw.querySelector('.ntm-x').onclick = function () { closeAll(); }; lb.querySelector('[data-z="x"]').onclick = function () { closeAll(); };

    /* ---------- price stamps: live price laid over each printed roundel (print is ~9 px on a phone) ---------- */
    var PWO = window.ResizeObserver ? new ResizeObserver(function (es) { es.forEach(function (e) { e.target.style.setProperty('--pw', e.target.clientWidth + 'px'); fitHits(e.target); }); }) : null;
    // every hotspot gets a tap area of at least 44x44 CSS px: the box is grown symmetrically (kept inside the page) through the --hx-* extents of its :after;
    // where two grown areas would overlap, the overlap is split down the middle, and a hotspot never takes over another one's visible box
    var MINHIT = 44;
    function fitHits(d) {
      var W = d.clientWidth, H = d.clientHeight; if (!W || !H) return;
      function grow(lo, hi, max) { var need = Math.max(0, MINHIT - (hi - lo)) / 2, a = lo - need, b = hi + need; if (a < 0) { b = Math.min(max, b - a); a = 0; } if (b > max) { a = Math.max(0, a - (b - max)); b = max; } return [a, b]; }
      var as = [].slice.call(d.querySelectorAll('.ntm-hs')), R = as.map(function (a) {
        var l = a.offsetLeft, t = a.offsetTop, r = l + a.offsetWidth, b = t + a.offsetHeight, gx = grow(l, r, W), gy = grow(t, b, H);
        return { l: l, t: t, r: r, b: b, L: gx[0], R: gx[1], T: gy[0], B: gy[1] };
      });
      for (var pass = 0; pass < 2; pass++) for (var i = 0; i < R.length; i++) for (var j = i + 1; j < R.length; j++) {
        var a = R[i], b = R[j], ox = Math.min(a.R, b.R) - Math.max(a.L, b.L), oy = Math.min(a.B, b.B) - Math.max(a.T, b.T);
        if (ox <= 0 || oy <= 0) continue;
        var u, v, mid;
        if (oy <= ox) { u = a.t + a.b <= b.t + b.b ? a : b; v = u === a ? b : a; mid = (v.T + u.B) / 2; u.B = Math.min(Math.max(mid, u.b), Math.max(v.t, u.b)); v.T = Math.max(Math.min(mid, v.t), Math.min(u.b, v.t)); }
        else { u = a.l + a.r <= b.l + b.r ? a : b; v = u === a ? b : a; mid = (v.L + u.R) / 2; u.R = Math.min(Math.max(mid, u.r), Math.max(v.l, u.r)); v.L = Math.max(Math.min(mid, v.l), Math.min(u.r, v.l)); }
      }
      R.forEach(function (q, k) {   // a hotspot that lost room on one side to a neighbour takes it back on its free side (e.g. the first and last of six stacked rows), never into another hotspot
        var need = MINHIT - (q.B - q.T), cy = q.t + q.b, cx = q.l + q.r;
        if (need > 0.5) {
          var up = 0, dn = H; R.forEach(function (o, m) { if (m === k || o.R <= q.L + 1.5 || o.L >= q.R - 1.5) return; if (o.t + o.b < cy) up = Math.max(up, Math.min(o.B, q.t)); else dn = Math.min(dn, Math.max(o.T, q.b)); });
          var t = Math.max(up, q.T - need); need -= q.T - t; q.T = t; q.B = Math.min(dn, q.B + Math.max(0, need));
        }
        need = MINHIT - (q.R - q.L);
        if (need > 0.5) {
          var lf = 0, rt = W; R.forEach(function (o, m) { if (m === k || o.B <= q.T + 1.5 || o.T >= q.B - 1.5) return; if (o.l + o.r < cx) lf = Math.max(lf, Math.min(o.R, q.l)); else rt = Math.min(rt, Math.max(o.L, q.r)); });
          var l = Math.max(lf, q.L - need); need -= q.L - l; q.L = l; q.R = Math.min(rt, q.R + Math.max(0, need));
        }
      });
      as.forEach(function (a, k) { var q = R[k], st = a.style; st.setProperty('--hx-l', Math.max(0, q.l - q.L).toFixed(1) + 'px'); st.setProperty('--hx-r', Math.max(0, q.R - q.r).toFixed(1) + 'px'); st.setProperty('--hx-t', Math.max(0, q.t - q.T).toFixed(1) + 'px'); st.setProperty('--hx-b', Math.max(0, q.B - q.b).toFixed(1) + 'px'); });
    }
    // WCAG contrast: white ink if it reaches 4.5:1 on the printed fill, else dark ink; if neither does (hot pink), the fill is darkened a touch until white does
    function lumOf(c) { return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); }
    function lin(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    function crOf(a, b) { return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }
    function hex3(x) { var m = /^#?([0-9a-f]{6})$/i.exec(String(x || '')); return m ? [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4), 16)] : [1, 114, 48]; }
    function stampInk(bgHex) {
      var c = hex3(bgHex), Lb = lumOf(c), dark = [19, 35, 26], Ld = lumOf(dark);
      if (crOf(1, Lb) >= 4.5) return { bg: c, fg: [255, 255, 255], dark: false };
      if (crOf(Ld, Lb) >= 4.5) return { bg: c, fg: dark, dark: true };
      for (var k = 0.97; k > 0.4; k -= 0.02) { var d = [c[0] * k, c[1] * k, c[2] * k].map(Math.round); if (crOf(1, lumOf(d)) >= 4.5) return { bg: d, fg: [255, 255, 255], dark: false }; }
      return { bg: c, fg: [255, 255, 255], dark: false };
    }
    function rgbs(c) { return 'rgb(' + c.join(',') + ')'; }
    function paintStamp(b, h, pr) {
      if (pr.now == null || isNaN(pr.now)) return;
      b.classList.toggle('long', sar(pr.now).length >= 5);
      var off = pr.old && pr.old > pr.now ? Math.round((1 - pr.now / pr.old) * 100) : 0;
      b.style.setProperty('--k', Math.min(1, 2.1 / (sar(pr.now).length * 0.5 + 0.84)).toFixed(3));   // long prices (1,499) shrink so they stay inside the circle
      b.innerHTML = (off ? '<del aria-hidden="true"><bdi>' + sar(pr.old) + '</bdi></del>' : '') + '<span class="n" aria-hidden="true"><bdi>' + sar(pr.now).replace(/\.(\d+)$/, '<small class="c">.$1</small>') + '</bdi><i class="ntm-sar"></i></span>' + (pr.oos ? '<span class="b" aria-hidden="true">نفد</span>' : '') + '<i class="pl" aria-hidden="true">+</i>';   // r3: El Hekma's small «+», not a pulsing ring
      b.setAttribute('aria-label', h.title + '، السعر ' + sar(pr.now) + ' ريال' + (off ? ' بدل ' + sar(pr.old) + '، وفّر ' + off + '%' : '') + (pr.oos ? '، غير متوفر حالياً' : ''));
    }
    function addStamp(d, h, view) {
      var c = h.price_circle, b = el('button', 'ntm-stamp'); b.type = 'button'; b.setAttribute('data-stamp', h.id); b.setAttribute('aria-haspopup', 'dialog');
      var ink = stampInk(h.price_bg || '#017230'); if (ink.dark) b.classList.add('dk');
      b.style.cssText = 'left:' + c[0] + '%;top:' + c[1] + '%;--d:' + (c[2] * 1.015 / 100).toFixed(4) + ';background:' + rgbs(ink.bg) + ';color:' + rgbs(ink.fg);
      paintStamp(b, h, priceOf(h, null));
      var hs = d.querySelector('.ntm-hs[data-h="' + h.id + '"]');
      if (hs) { b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); b.addEventListener('mousedown', function (ev) { ev.preventDefault(); }); }   // the product's one tab stop is its hotspot
      b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); openSheet(h, 'stamp', hs || b); });
      if (!touch) { b.addEventListener('mouseenter', function () { tipShow(h, b); }); b.addEventListener('mouseleave', tipHide); }
      d.appendChild(b);
      whenVisible(b, function () { live(h).then(function (p) { if (p) paintStamp(b, h, priceOf(h, p)); }); });   // the store's current price replaces the printed one
    }

    function goal(h, n, slot) { closeAll(); try { if (!HIST && h.target !== readingPage()) { syncHash(readingPage(), true); history.pushState({ ntmJump: 1 }, '', location.pathname + location.search + '#p=' + h.target); } } catch (x) {}   /* r3: Back returns to the page the jump started from */ var here = !!flip && wide() && spread(flip.getCurrentPageIndex()).indexOf(h.target) > -1; go(h.target); if (here) spot(h.target); track('magazine_toc_click', { magazine_page: n, target_page: h.target, creative_slot: slot }); }   // cover: a contents line (printed hotspot or chip) jumps to its section
    var spotT = null;
    function spot(p) {   // desktop: the goal's page is already open, so nothing would move: outline that page and light up its cards in the side panel
      var side = desk.querySelector('.ntm-side'), art = bookEl.querySelector('.ntm-page[data-page="' + p + '"]');
      var cards = [].filter.call(side.querySelectorAll('.ntm-it'), function (c) { var h = ALL[c.getAttribute('data-h')]; return h && (byPage[p] || []).some(function (x) { return x.id === h.id; }); });
      var off = function () { [].forEach.call(desk.querySelectorAll('.ntm-here'), function (e) { e.classList.remove('ntm-here'); }); };
      clearTimeout(spotT); off(); void bookEl.offsetWidth;   // a second click restarts the animation
      [art].concat(cards).forEach(function (e) { if (e) e.classList.add('ntm-here'); });
      side.scrollTop = 0; side.querySelector('.ntm-items').scrollLeft = 0;
      spotT = setTimeout(off, 1600);
    }
    function pageNode(n, view, w) {
      var d = el('div', 'ntm-page'); d.setAttribute('data-page', n);
      var im = el('img'); im.src = sized(srcs[n - 1], w); im.alt = 'صفحة ' + n + ' من مجلة ناتشو';
      // R4: the hidden twin (the phone list on desktop, never shown) stays lazy; the flip book loads the cover now and its neighbours when show() asks for them
      im.loading = view === 'zoom' ? 'eager' : view === 'flip' ? (n === 1 ? 'eager' : 'lazy') : (n <= 2 && !wide()) ? 'eager' : 'lazy';
      if (n === 1 && (view === 'flip' || (view === 'list' && !wide()))) try { im.fetchPriority = 'high'; } catch (x) {} im.decoding = 'async'; im.draggable = false;
      if (view !== 'zoom' && PAGE_RE.test(srcs[n - 1])) {   // srcset sized to the displayed width (same list as the <link rel=preload> in index.html, so the preloaded cover is the one used)
        im.srcset = SRCW.map(function (x) { return sized(srcs[n - 1], x) + ' ' + x + 'w'; }).join(', ');
        im.sizes = view === 'flip' ? (pw || 504) + 'px' : '(max-width: 599px) 100vw, 560px';   // r7: phones show the page edge to edge
      }
      im.width = w; im.height = Math.round(w * R); d.appendChild(im);
      if (view !== 'zoom') {   // text alternative of the printed page: headline and offers
        var offers = (byPage[n] || []).filter(isOffer);
        d.appendChild(el('div', 'ntm-sr ntm-alt', '<h2>' + esc((data.heads || [])[n - 1] || '') + '</h2>' + (offers.length ? '<ul>' + offers.map(function (h) { return '<li>' + esc(said(h)) + '</li>'; }).join('') + '</ul>' : '')));
      }
      if (view !== 'zoom') {   // tap/click the page itself (not a product) to zoom; on the flip book a drag turns the page instead
        var sx = 0, sy = 0;
        im.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; });
        im.addEventListener('click', function (e) { if (Math.abs(e.clientX - sx) < 6 && Math.abs(e.clientY - sy) < 6) openZoom(n); });
      }
      (byPage[n] || []).forEach(function (h) {
        var b = h.box, a = el(h.kind === 'soon' ? 'button' : 'a', 'ntm-hs ntm-k-' + h.kind  + (h.dot ? ' d-' + h.dot : '') + (h.kind === 'product' && h.price_circle ? ' has-stamp' : ''));   /* has-stamp: the price stamp is the tap affordance, no "+" dot */ a.setAttribute('data-h', h.id);
        a.style.cssText = 'left:' + b[0] + '%;top:' + b[1] + '%;width:' + (b[2] - b[0]) + '%;height:' + (b[3] - b[1]) + '%';
        a.setAttribute('aria-label', h.kind === 'goto' ? 'انتقل إلى صفحة ' + h.target + ': ' + h.title : isOffer(h) ? said(h) : h.title);
        var dotEl = el('span', 'ntm-dot', h.kind === 'goto' ? I.l : h.kind === 'store' ? I.bag : lu(LU.plus, 20, 3));
        if (h.kind === 'product' && h.dot_at && b[2] > b[0] && b[3] > b[1]) { dotEl.style.left = 'calc(' + ((h.dot_at[0] - b[0]) / (b[2] - b[0]) * 100).toFixed(2) + '% - 12px)'; dotEl.style.top = 'calc(' + ((h.dot_at[1] - b[1]) / (b[3] - b[1]) * 100).toFixed(2) + '% - 12px)'; dotEl.style.right = dotEl.style.bottom = 'auto'; }   // data picks the spot: a bottom corner, nudged off printed labels and away from the price stamps
        if (h.kind !== 'soon') a.appendChild(dotEl);
        if (h.kind === 'soon') {
          a.type = 'button'; a.setAttribute('aria-haspopup', 'dialog');
          a.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); openSheet(h, view === 'list' ? 'page' : view, a); });
        } else if (h.kind === 'product') {
          a.href = h.url; a.setAttribute('aria-haspopup', 'dialog');
          if (!touch) { a.addEventListener('mouseenter', function () { tipShow(h, a); }); a.addEventListener('mouseleave', tipHide); a.addEventListener('focus', function () { tipShow(h, a); }); a.addEventListener('blur', tipHide); }
          a.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); openSheet(h, view === 'list' ? 'page' : view, a); });
          a.addEventListener('mouseenter', function () { hl(h.id, true); }); a.addEventListener('mouseleave', function () { hl(h.id, false); });
        } else if (h.kind === 'goto') {
          a.href = '#p=' + h.target;
          a.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); goal(h, n, 'hotspot'); });
        } else if (h.kind === 'store') {
          a.href = utm(STORE_URL, 'back_cover'); a.addEventListener('click', function (ev) { ev.stopPropagation(); track('magazine_store_click', { magazine_page: n, creative_slot: 'back_cover' }, true); });
        }
        d.appendChild(a);
      });
      (byPage[n] || []).forEach(function (h) { if (h.kind === 'product' && h.price_circle) addStamp(d, h, view); });
      if (PWO) PWO.observe(d); else d.style.setProperty('--pw', w + 'px');
      return d;
    }

    /* -------- mobile / narrow -------- */
    var SEC = data.sections || {}, SECS = data.sections_short || {};
    var list = el('div', 'ntm-list'), chips = el('div', 'ntm-chips');
    // r7: phones turn pages like a magazine (default) or scroll one long column; the reader's choice is remembered
    var MK = 'ntm_mode', MODE = 'turn'; try { var mv0 = localStorage.getItem(MK); if (mv0 === 'scroll' || mv0 === 'turn') MODE = mv0; } catch (x) {}
    function phone() { return !window.matchMedia('(min-width: 900px)').matches; }
    function turnOn() { return MODE === 'turn' && phone(); }
    function modeName() { return wide() ? 'flip' : turnOn() ? 'turn' : NOFLIP && !phone() ? 'column' : 'scroll'; }
    var modeBtn = el('button', 'ntm-mode'); modeBtn.type = 'button';
    function paintModeBtn() {
      var t = MODE === 'turn';
      modeBtn.innerHTML = t ? lu('<path d="M12 3v18"/><path d="m8 7 4-4 4 4"/><path d="m8 17 4 4 4-4"/>', 18, 2.2) + '<span>تمرير<br>عمودي</span>' : lu('<path d="M3 12h18"/><path d="m7 8-4 4 4 4"/><path d="m17 8 4 4-4 4"/>', 18, 2.2) + '<span>تقليب<br>الصفحات</span>';
      modeBtn.setAttribute('aria-label', t ? 'طريقة العرض: تقليب الصفحات. بدّل إلى التمرير العمودي' : 'طريقة العرض: تمرير عمودي. بدّل إلى تقليب الصفحات');
    }
    paintModeBtn();
    /* R4: the phone list is built only when a narrow screen needs it (on desktop it is never shown: ~0.6 s of main-thread work saved at 4x CPU) */
    var listBuilt = false;
    function ensureList() {
      if (listBuilt) return; listBuilt = true;
    for (var c = 1; c <= N; c++) { (function (p) { var b = el('button', 'ntm-chip2', '<img src="' + esc(sized(srcs[p - 1], 240)) + '" alt="" loading="lazy"><span>' + p + '</span>' + (SECS[p] ? '<em>' + esc(SECS[p]) + '</em>' : '')); b.type = 'button'; b.setAttribute('aria-label', 'صفحة ' + p + (SEC[p] ? ' – ' + SEC[p] : '')); b.onclick = function () { go(p); }; chips.appendChild(b); })(c); }
      var navrow = el('div', 'ntm-navrow'); navrow.appendChild(modeBtn); navrow.appendChild(chips); list.appendChild(navrow);
      for (var n = 1; n <= N; n++) {
        var pg = el('article', 'ntm-pg'); pg.id = 'ntm-p' + n; pg.appendChild(pageNode(n, 'list', 900));
        if (n === 1 && N > 1) { var go1 = el('button', 'ntm-start', 'ابدأ التسوّق ' + I.l); go1.type = 'button'; go1.onclick = function () { track('magazine_start_click', {}); go(2); }; pg.appendChild(go1); }
        if (n === 2) { var seenTip = false; try { seenTip = !!localStorage.getItem('ntm_hint'); } catch (x) {} if (!seenTip) pg.insertBefore(el('p', 'ntm-tipline', 'اضغط على أي منتج لتعرض تفاصيله'), pg.firstChild); }
        var its = liveFirst((byPage[n] || []).filter(isOffer));
        if (its.length) {
          var shop = el('div', 'ntm-shop', '<h3>منتجات الصفحة (' + its.length + ')</h3>'), wrap = el('div', 'ntm-items');
          its.forEach(function (h) { wrap.appendChild(item(h, 'page_' + h.page + '_strip')); });
          shop.appendChild(wrap); pg.appendChild(shop);
        }
        var gl = (byPage[n] || []).some(function (h) { return h.kind === 'goto'; }) ? Object.keys(SEC).map(Number).filter(function (q) { return q > 1 && q < N; }).sort(function (a, b) { return a - b; }).map(function (q) { return { id: 'toc' + q, kind: 'goto', target: q, title: SEC[q], page: n }; }) : [];   // r3: one row per section page, no repeats, page 11 included
        if (gl.length) {   // R4: the printed goal lines are 19-24 px tall on a phone; the same six jumps as 44 px+ chips under the page
          var gw = el('div', 'ntm-goals', '<h3>في هذا العدد</h3>'), gx = el('div', 'gl');
          gl.forEach(function (h, i) { var tp = h.target, bt = el('button', 'gc', '<b>' + (i + 1) + '</b><span>' + esc(h.title) + '</span><em>ص <bdi>' + tp + '</bdi></em>'); bt.type = 'button'; bt.onclick = function () { goal(h, h.page, 'toc_chip'); }; gx.appendChild(bt); });
          gw.appendChild(gx); pg.appendChild(gw);
        }
        list.appendChild(pg);
      }
      list.appendChild(el('p', 'ntm-note', esc(data.note) + ' · اضغط على الصفحة للتكبير' + (ON_STORE ? ' · السعر النهائي في السلة' : ' · السعر المعتمد هو سعر المتجر وقت الطلب')));
      var c0 = document.getElementById('ntm-p' + curList) || list.querySelector('.ntm-pg'); if (c0) c0.classList.add('cur');
      watchList();
    }
    var fnav = el('nav', 'ntm-fnav', '<button type="button" aria-label="الصفحة السابقة">' + I.r + '</button><span aria-live="polite">صفحة 1 من ' + N + '</span><button type="button" aria-label="الصفحة التالية">' + I.l + '</button>'); fnav.setAttribute('aria-label', 'تصفّح الصفحات');
    document.body.appendChild(fnav);
    var curList = 1, userMoved = false, hashT = null, PGI = root.querySelector('.ntm-pgi'), SK = 'ntm_last_' + (data.id || 'ed');
    function parseHash(h) { var m = /^#(?:p=?|ntm-p)(\d+)$/.exec(h || ''); var n = m ? +m[1] : 0; return n >= 1 && n <= N ? n : 0; }
    var INITO = parseOffer(location.hash), INITP = INITO ? HBY[INITO].page : parseHash(location.hash), HASHLOCK = !!INITO || INITP > 1;   // a deep link is pending: leave the URL alone until we have gone there
    if (!INITP) { try { var nv = performance.getEntriesByType && performance.getEntriesByType('navigation')[0]; if (nv && nv.type === 'back_forward') { INITP = +sessionStorage.getItem(SK) || 0; HASHLOCK = INITP > 1; } } catch (x) {} }   // back from the store (no bfcache): reopen the last page read
    try { if (history.state && history.state.ntm) history.replaceState(null, ''); } catch (x) {}
    function syncHash(p, now) {   // keep «#p=N» in the address bar (replaceState: no history entries) so back / reload / share return to the page being read
      if (HASHLOCK || anyOpen()) return; clearTimeout(hashT);
      var run = function () { try { var h = p > 1 ? '#p=' + p : ''; if (h !== location.hash) history.replaceState(history.state, '', location.pathname + location.search + h); } catch (x) {} try { sessionStorage.setItem(SK, String(p)); } catch (x) {} };
      if (now) run(); else hashT = setTimeout(run, 180);
    }
    function barH() { var a = root.querySelector('.ntm-acts'); return wide() || !a ? 0 : a.offsetHeight; }
    function curFromScroll() {   // the page under a line just below the sticky bar
      if (turnOn()) return curList;   // r7: page turning: the page on screen is the current one
      var probe = (parseFloat(root.style.getPropertyValue('--ntm-top')) || 0) + barH() + 110, cur = 1;
      [].forEach.call(list.querySelectorAll('.ntm-pg'), function (a, i) { if (a.getBoundingClientRect().top <= probe) cur = i + 1; });
      return cur;
    }
    function updateCur(p) {
      if (wide() || anyOpen()) return; p = p || curFromScroll();
      if (PGI && PGI.__p === p) return;
      curList = p; if (PGI) { PGI.__p = p; PGI.firstChild.nodeValue = 'ص '; PGI.querySelector('bdi').textContent = p + '/' + N; PGI.setAttribute('aria-label', 'الأقسام، الصفحة ' + p + ' من ' + N); }
      fnav.children[1].textContent = 'صفحة ' + p + ' من ' + N + (SEC[p] ? ' · ' + SEC[p] : ''); [].forEach.call(chips.children, function (b, i) { b.classList.toggle('on', i + 1 === p); });
      fnavShow(); syncHash(p); tnavPaint();
    }
    function readingPage() { return flip && wide() ? spread(flip.getCurrentPageIndex())[0] : curList; }
    ['touchstart', 'wheel', 'mousedown', 'keydown'].forEach(function (t) { window.addEventListener(t, function () { userMoved = true; }, { passive: true, capture: true }); });
    var scRaf = 0, lastSt = 0;
    window.addEventListener('scroll', function () { if (scRaf || wide()) return; scRaf = requestAnimationFrame(function () { scRaf = 0; var n = Date.now(); if (n - lastSt > 400) { lastSt = n; stickyTop(); } updateCur(); }); }, { passive: true });
    var secm = el('div', 'ntm-secm'); secm.setAttribute('role', 'menu'); secm.hidden = true; document.body.appendChild(secm);   // r4: the toolbar's page counter opens the section index (the floating pill shows only between sections)
    function secClose() { if (secm.hidden) return; secm.hidden = true; if (PGI) PGI.setAttribute('aria-expanded', 'false'); }
    function secOpen() {
      secm.innerHTML = '';
      [1].concat(Object.keys(SEC).map(Number).filter(function (q) { return q > 1 && q < N; }).sort(function (a, b) { return a - b; })).forEach(function (q) {
        var b = el('button', q === curList ? 'on' : null, '<span>' + esc(q === 1 ? 'الغلاف' : SEC[q]) + '</span><em>ص <bdi>' + q + '</bdi></em>'); b.type = 'button'; b.setAttribute('role', 'menuitem');
        b.onclick = function () { secClose(); track('magazine_toc_click', { magazine_page: curList, target_page: q, creative_slot: 'toolbar_sections' }); go(q); }; secm.appendChild(b);
      });
      if (phone()) { var md = el('button', 'md', '<span>' + (MODE === 'turn' ? 'تمرير عمودي' : 'تقليب الصفحات') + '</span><em>' + (MODE === 'turn' ? '↕' : '↔') + '</em>'); md.type = 'button'; md.setAttribute('role', 'menuitem');   // r7: the reading mode, reachable from anywhere in the column
        md.onclick = function () { secClose(); modeBtn.click(); }; secm.appendChild(md); }
      var r = PGI.getBoundingClientRect(); secm.style.top = Math.round(r.bottom + 6) + 'px'; secm.hidden = false; PGI.setAttribute('aria-expanded', 'true'); var f = secm.querySelector('.on') || secm.firstChild; if (f) f.focus();
    }
    if (PGI) PGI.onclick = function (ev) { ev.stopPropagation(); if (secm.hidden) secOpen(); else secClose(); };
    document.addEventListener('click', function (ev) { if (!secm.contains(ev.target)) secClose(); });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !secm.hidden) { secClose(); if (PGI) PGI.focus(); } });
    window.addEventListener('scroll', function () { if (!secm.hidden && document.activeElement && !secm.contains(document.activeElement)) secClose(); }, { passive: true });
    fnav.children[0].onclick = function () { go(Math.max(1, curList - 1)); };
    fnav.children[2].onclick = function () { go(Math.min(N, curList + 1)); };

    /* -------- r7: phone page turning -------- */
    var tnav = el('nav', 'ntm-tnav', '<button type="button" class="pv" aria-label="الصفحة السابقة">' + I.r + '</button><div class="mid"><span class="ct" aria-live="polite">صفحة 1 من ' + N + '</span><span class="dots" aria-hidden="true">' + new Array(N + 1).join('<i></i>') + '</span></div><button type="button" class="nx" aria-label="الصفحة التالية">' + I.l + '</button>');
    tnav.setAttribute('aria-label', 'تقليب الصفحات'); document.body.appendChild(tnav);
    var HK = 'ntm_swipe_hint', swHint = true; try { swHint = !localStorage.getItem(HK); } catch (x) {}
    function tnavPaint() {
      var p = curList; tnav.querySelector('.ct').textContent = 'صفحة ' + p + ' من ' + N;
      [].forEach.call(tnav.querySelectorAll('.dots i'), function (d, i) { d.classList.toggle('on', i + 1 === p); });
      var ht = tnav.querySelector('.ht'); if (swHint && !ht) tnav.querySelector('.dots').insertAdjacentHTML('beforebegin', '<span class="ht">اسحب الصفحة لتقليبها</span>'); else if (!swHint && ht) ht.remove();
      tnav.querySelector('.dots').hidden = swHint;
      tnav.querySelector('.pv').disabled = p <= 1; tnav.querySelector('.nx').disabled = p >= N;
    }
    function turnTo(p, o) {   // o: {anim, method}: show page p alone; method = swipe / arrow / key (a reader's turn, tracked)
      o = o || {}; ensureList(); p = Math.max(1, Math.min(N, p));
      var from = curList, nx = document.getElementById('ntm-p' + p); if (!nx) return;
      [].forEach.call(list.querySelectorAll('.ntm-pg'), function (a) { if (a !== nx) a.classList.remove('cur', 'in-next', 'in-prev'); a.style.transform = ''; });
      nx.classList.add('cur');
      if (o.anim && !RM && from !== p) { nx.classList.remove('in-next', 'in-prev'); void nx.offsetWidth; nx.classList.add(p > from ? 'in-next' : 'in-prev'); setTimeout(function () { nx.classList.remove('in-next', 'in-prev'); }, 400); }
      curList = p; if (PGI) PGI.__p = 0; updateCur(p); tnavPaint();
      if (!o.stay) { var top = stickyTop() + barH(), r = nx.getBoundingClientRect(); if (Math.abs(r.top - top) > 1) window.scrollTo(0, window.pageYOffset + r.top - top); }   // the whole new page in view: its top right under the toolbar (the page header scrolls away)
      [p - 1, p + 1, p + 2].forEach(function (q) { var im = list.querySelector('#ntm-p' + q + ' .ntm-page>img'); if (im && im.loading === 'lazy') im.loading = 'eager'; });   // the neighbours are ready before the next turn
      if (o.method && from !== p) {
        track('magazine_page_turn', { magazine_page: p, from_page: from, magazine_view: 'turn', creative_slot: o.method });
        if (swHint && o.method === 'swipe') { swHint = false; try { localStorage.setItem(HK, '1'); } catch (x) {} tnavPaint(); }
      }
    }
    tnav.querySelector('.pv').onclick = function () { turnTo(curList - 1, { anim: true, method: 'arrow' }); };
    tnav.querySelector('.nx').onclick = function () { turnTo(curList + 1, { anim: true, method: 'arrow' }); };
    // swipe on the page art. Arabic reading order: the next page lies to the LEFT, so dragging the page to the RIGHT turns forward (like an Arabic book)
    var sw = null, SWIPED = 0;
    list.addEventListener('pointerdown', function (e) {
      if (!turnOn() || anyOpen() || (e.pointerType === 'mouse' && e.button)) return;
      var art = e.target.closest && e.target.closest('.ntm-pg.cur .ntm-page'); if (!art) { sw = null; return; }
      sw = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId, pg: art.parentNode, dx: 0, on: false };
    });
    list.addEventListener('pointermove', function (e) {
      if (!sw || e.pointerId !== sw.id) return;
      var dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      if (!sw.on) { if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) { sw.on = true; sw.pg.classList.remove('back'); } else if (Math.abs(dy) > 14) { sw = null; return; } else return; }
      var edge = (dx > 0 && curList >= N) || (dx < 0 && curList <= 1);
      sw.dx = edge ? dx * 0.25 : dx;
      if (!RM) sw.pg.style.transform = 'translateX(' + sw.dx.toFixed(1) + 'px)';
    });
    function swEnd(e) {
      if (!sw || e.pointerId !== sw.id) return; var s = sw; sw = null; if (!s.on) return;
      var dx = e.clientX - s.x, v = Math.abs(dx) / Math.max(1, Date.now() - s.t), to = curList + (dx > 0 ? 1 : -1);
      SWIPED = Date.now();
      if (e.type !== 'pointercancel' && (Math.abs(dx) > s.pg.clientWidth * 0.2 || (Math.abs(dx) > 40 && v > 0.3)) && to >= 1 && to <= N) { s.pg.style.transform = ''; turnTo(to, { anim: true, method: 'swipe' }); }
      else { s.pg.classList.add('back'); s.pg.style.transform = ''; setTimeout(function () { s.pg.classList.remove('back'); }, 260); }
    }
    list.addEventListener('pointerup', swEnd); list.addEventListener('pointercancel', swEnd);
    list.addEventListener('click', function (e) { if (Date.now() - SWIPED < 350) { e.preventDefault(); e.stopPropagation(); } }, true);   // the end of a swipe is not a tap on a product
    function applyMode(how) {
      var on = turnOn(); MODEG = modeName();
      root.classList.toggle('ntm-turn', MODE === 'turn'); document.body.classList.toggle('ntm-turning', on); paintModeBtn();
      box.style.minHeight = on ? '0px' : '';   // one page at a time: the 3000 px reserved for the long column would leave an empty screen under the page
      if (!listBuilt) return;
      if (on) { fnav.classList.remove('show'); turnTo(curList, { stay: !how }); }
      else { [].forEach.call(list.querySelectorAll('.ntm-pg'), function (a) { a.classList.remove('in-next', 'in-prev'); a.style.transform = ''; }); if (how) { var p = curList; setTimeout(function () { go(p, true); updateCur(p); }, 30); } }
    }
    modeBtn.onclick = function () {
      var p = curList; MODE = MODE === 'turn' ? 'scroll' : 'turn'; try { localStorage.setItem(MK, MODE); } catch (x) {}
      applyMode('toggle'); curList = p;
      track('magazine_mode_change', { magazine_page: p, magazine_view: MODE });
      try { modeBtn.focus({ preventScroll: true }); } catch (x) {}
    };

    /* -------- desktop -------- */
    var desk = el('div', 'ntm-desk');
    desk.innerHTML = '<div class="ntm-dwrap"><div class="ntm-main"><div class="ntm-stage"><button type="button" class="ntm-arrow prev" aria-label="الصفحة السابقة">' + I.r + '</button><div class="ntm-book"></div><button type="button" class="ntm-arrow next" aria-label="الصفحة التالية">' + I.l + '</button><span class="ntm-pno" aria-live="polite"></span></div></div>' +
      '<aside class="ntm-side"><h3></h3><p></p><div class="ntm-items"></div></aside><div class="ntm-thumbs"></div></div><p class="ntm-note">' + esc(data.note) + ' · قلّب بالأسهم أو اسحب طرف الصفحة' + (ON_STORE ? ' · السعر النهائي في السلة' : ' · السعر المعتمد هو سعر المتجر وقت الطلب') + '</p>';
    var thumbs = desk.querySelector('.ntm-thumbs');
    for (var t = 1; t <= N; t++) { (function (p) { var b = el('button', 'ntm-th'); b.type = 'button'; b.setAttribute('aria-label', 'اذهب إلى صفحة ' + p); b.innerHTML = '<img src="' + esc(sized(srcs[p - 1], 240)) + '" alt="" width="40" height="55">'; b.onclick = function () { go(p); }; thumbs.appendChild(b); })(t); }

    if (wide()) desk.querySelector('.ntm-stage').style.height = (Math.max(480, Math.min(window.innerHeight - 234, 1000)) + 44) + 'px';   // provisional height before the first layout, so measuring does not paint a short stage; refined right after
    root.appendChild(desk); root.appendChild(list);
    box.innerHTML = ''; box.appendChild(root);

    function bottomBar() { try { var y = innerHeight - 4, els = document.elementsFromPoint(innerWidth / 2, y), h = 0; els.forEach(function (e) { if (e.closest && e.closest('.ntm-fnav,.ntm-toast,.ntm-sheet,.ntm-drw,.ntm-lb')) return; for (var n = e; n && n !== document.body; n = n.parentElement) { var cs = getComputedStyle(n); if (cs.position === 'fixed' || cs.position === 'sticky') { var r = n.getBoundingClientRect(); if (r.bottom >= innerHeight - 2 && r.height < innerHeight / 3) h = Math.max(h, innerHeight - r.top); break; } } }); document.documentElement.style.setProperty('--ntm-bb', h + 'px'); } catch (x) {} }
    function stickyTop() {
      var top = 0, vw = window.innerWidth;
      // any element pinned to the top edge across most of the width (the store's header, announcement bar...), whatever its class name
      [].forEach.call(document.elementsFromPoint ? document.elementsFromPoint(vw / 2, 2).concat(document.elementsFromPoint(vw / 2, 40), document.elementsFromPoint(vw / 2, 90)) : [], function (h) {
        for (var e = h; e && e !== document.body; e = e.parentElement) {
          if (root.contains(e) || /ntm-/.test(e.className)) return;
          var cs = getComputedStyle(e);
          if (cs.position === 'fixed' || cs.position === 'sticky') {
            var r = e.getBoundingClientRect();
            if (r.top <= 1 && r.width > vw * 0.6 && r.height < window.innerHeight / 2 && r.bottom > top) top = r.bottom;
            return;
          }
        }
      });
      root.style.setProperty('--ntm-top', Math.round(top) + 'px'); return Math.round(top);
    }

    var seen = {}, OFFERLINK = false;
    function pulse(node) {   // R4: once, the 3 stamps (or, on a page without prices, dots) nearest the middle of the screen, staggered
      if (RM) return;
      var c = [].slice.call(node.querySelectorAll('.ntm-stamp')); if (!c.length) c = [].slice.call(node.querySelectorAll('.ntm-hs:not(.has-stamp) .ntm-dot'));
      var my = window.innerHeight / 2, mx = window.innerWidth / 2;
      c.map(function (e) { var r = e.getBoundingClientRect(); return { e: e, d: Math.abs(r.top + r.height / 2 - my) + Math.abs(r.left + r.width / 2 - mx) * .3 }; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 3).forEach(function (x, i) { x.e.style.setProperty('--dl', (0.5 + i * 0.12).toFixed(2) + 's'); x.e.classList.add('pls'); });
    }
    function seenPage(p, v) {
      [].forEach.call(root.querySelectorAll('.ntm-page[data-page="' + p + '"]'), function (x) { x.classList.add('ntm-seen'); if (!seen[p]) { x.classList.add('ntm-pulse'); if (x.offsetParent) pulse(x); } });   // one ring pulse on a few stamps the first time a page is seen
      if (seen[p]) return; seen[p] = 1; track('magazine_page_view', { magazine_page: p, magazine_view: v });
      var offs = (byPage[p] || []).filter(isOffer);   // r2: per-product impressions (view_item_list), so tap rate per product can be computed
      if (offs.length) { var ln = 'صفحة ' + p + (SEC[p] ? ' · ' + SEC[p] : ''), its = offs.map(function (h, i) { return { item_id: h.pid || h.id, item_name: h.title, price: h.price, index: i, item_category: h.cat || '', item_list_id: 'magazine_p' + p, item_list_name: ln, promotion_id: h.id, item_variant: h.kind === 'soon' ? 'soon' : 'live' }; });
        var ev = { item_list_id: 'magazine_p' + p, item_list_name: ln, magazine_page: p, magazine_view: v, items: its }; if (ON_STORE) ev.ecommerce = { item_list_id: ev.item_list_id, item_list_name: ln, items: its }; track('view_item_list', ev); }
    }
    var io = null;
    function watchList() {   // page-view / current-page observers for the phone list (called when the list is built)
      if (!io) return;
      [].forEach.call(list.querySelectorAll('.ntm-pg'), function (x) { io.observe(x.querySelector('.ntm-page') || x); });   // r3: the art (a 1500 px section never reached 45 % on a 320 px phone)
      var stb = list.querySelector('.ntm-start'); if (stb) new IntersectionObserver(function (es) { STARTVIS = es[0].isIntersecting; if (!anyOpen()) fnavShow(); }).observe(stb);
    }
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var p = +(e.target.getAttribute('data-page') || e.target.id.replace('ntm-p', '')); updateCur(); if (!anyOpen()) fnavShow(); seenPage(p, turnOn() ? 'turn' : 'list'); } }); }, { threshold: 0.45 });
      new IntersectionObserver(function (es) { LISTIN = es[0].isIntersecting; if (!anyOpen()) fnavShow(); }, { rootMargin: '-140px 0px -45% 0px' }).observe(list);
    }

    if (!wide()) ensureList();
    applyMode();   // r7: turn / scroll classes and the tracked mode, before the first page view
    var flip = null, bookEl = desk.querySelector('.ntm-book'), pw = 0, DIMS = null;
    function wide() { return !NOFLIP && window.matchMedia('(min-width: 900px)').matches; }
    var FCLEAR = true, fT = 0;
    function fnavClear() {
      var r = fnav.getBoundingClientRect(), dy = fnav.classList.contains('show') ? 0 : 20, bad = false;
      var xs = []; for (var sx = r.left - 6; sx <= r.right + 6; sx += 14) xs.push(sx);
      xs.forEach(function (x) { [r.top - dy - 6, r.top - dy + 4, (r.top + r.bottom) / 2 - dy, r.bottom - dy - 4, r.bottom - dy + 6].forEach(function (y) {
        if (bad || y < 0 || y > innerHeight) return; (document.elementsFromPoint(x, y) || []).forEach(function (e) { if (!bad && e.closest && !e.closest('.ntm-fnav') && e.closest('.ntm-hs,.ntm-stamp,.ntm-it,.ntm-pg a,.ntm-pg button,.ntm-tipline,.ntm-start')) bad = true; }); }); });
      return !bad;
    }
    window.addEventListener('scroll', function () { if (wide()) return; if (fnav.classList.contains('show')) fnav.classList.remove('show'); clearTimeout(fT); fT = setTimeout(function () { FCLEAR = fnavClear(); fnavShow(); }, 260); }, { passive: true });
    function fnavShow() { var ok = LISTIN && !STARTVIS && curList >= 2 && !wide() && !anyOpen() && !turnOn(); if (ok) FCLEAR = fnavClear(); fnav.classList.toggle('show', ok && FCLEAR); }
    function spread(idx) { var left = N - idx, ps = [left - 1, left].filter(function (p) { return p >= 1 && p <= N; }); if (idx === N - 1) ps = [1]; if (idx === 0) ps = [N]; return ps; }
    // R4: the book's size is decided once, at mount, from the room under the header; the stage gets its final height right away, so StPageFlip loading later moves nothing
    function deskDims() {
      var stage = desk.querySelector('.ntm-stage'), top = stickyTop(), bar = root.querySelector('.ntm-bar'), thumbsH = 12 + 59;
      var rt = root.getBoundingClientRect().top + window.pageYOffset, start = Math.min(rt, top + 10);   // on the store the page is scrolled to the magazine (go() does it), so its top sits under the sticky header
      var avail = stage.clientWidth - 108, h = Math.max(480, Math.min(window.innerHeight - start - (bar.offsetHeight + 8) - thumbsH - 44 - 4, 1000)), w = Math.round(h / R);
      if (w * 2 > avail) { w = Math.floor(avail / 2); h = Math.round(w * R); }
      return { w: w, h: h };
    }
    function paintSide(ps) {
      var side = desk.querySelector('.ntm-side'), wrap = side.querySelector('.ntm-items'), pr = [];
      var had = {}; ps.slice().sort(function (a, b) { return a - b; }).forEach(function (p) { liveFirst(byPage[p] || []).forEach(function (h) { if (!had[h.id]) { had[h.id] = 1; pr.push(h); } }); });
      var cover = ps.length === 1 && ps[0] === 1 && isLive;
      if (cover) {   // cover: the four biggest savings in the magazine (by % off), tappable cards
        var off = function (h) { var q = priceOf(h, null); return q.old && q.now && q.old > q.now ? 1 - q.now / q.old : 0; };
        var top4 = allProducts.slice().sort(function (a, b) { return off(b) - off(a); }).slice(0, 4);
        side.querySelector('h3').textContent = 'أكبر الخصومات'; side.querySelector('p').textContent = 'اضغط على أي منتج لعرض تفاصيله · قلّب لمشاهدة بقية العروض'; side.querySelector('p').style.display = '';
        wrap.innerHTML = ''; top4.forEach(function (h) { wrap.appendChild(item(h, 'cover_top_offers')); }); return;
      }
      side.querySelector('h3').textContent = pr.length ? 'في ' + (ps.length > 1 ? 'هاتين الصفحتين' : 'هذه الصفحة') + ' (' + pr.length + ')' : 'تصفّح الصفحات';
      side.querySelector('p').textContent = 'مرّر المؤشر على المنتج لترى مكانه · اضغط على الصفحة للتكبير'; side.querySelector('p').style.display = pr.length ? '' : 'none';
      wrap.innerHTML = ''; pr.forEach(function (h) { wrap.appendChild(item(h, 'spread_panel')); });
      if (!pr.length) wrap.innerHTML = '<p style="color:' + C.mute + ';font-size:13px;margin:0">قلّب الصفحات لتظهر منتجاتها هنا، أو افتح «كل المنتجات».</p>';
    }
    function show(idx) {
      var ps = spread(idx);
      bookEl.style.transform = idx === N - 1 ? 'translateX(' + (pw / 2) + 'px)' : idx === 0 ? 'translateX(' + (-pw / 2) + 'px)' : 'none';
      desk.querySelector('.prev').disabled = idx >= N - 1; desk.querySelector('.next').disabled = idx <= 0;
      desk.querySelector('.ntm-pno').textContent = (ps.length > 1 ? 'صفحة ' + ps[0] + '–' + ps[1] : 'صفحة ' + ps[0]) + ' من ' + N;
      [].forEach.call(thumbs.children, function (b, i) { b.classList.toggle('on', ps.indexOf(i + 1) > -1); });
      paintSide(ps);
      if (ps.length > 1) { var pr0 = bookEl.querySelector('.ntm-page[data-page="' + ps[0] + '"]'), pl1 = bookEl.querySelector('.ntm-page[data-page="' + ps[1] + '"]');
        if (pr0 && pl1 && pr0.parentNode === pl1.parentNode && (pl1.compareDocumentPosition(pr0) & Node.DOCUMENT_POSITION_PRECEDING) === 0) pr0.parentNode.insertBefore(pr0, pl1); }   // r2: RTL reading order
      ps.forEach(function (p) { seenPage(p, 'flip'); }); syncHash(ps[0]);
      var nx = Math.max.apply(null, ps);   // R4: this spread and the NEXT one only; everything else stays lazy
      ps.concat([nx + 1, nx + 2]).forEach(function (p) {
        var im = bookEl.querySelector('.ntm-page[data-page="' + p + '"]>img'); if (im && im.loading === 'lazy') im.loading = 'eager';
      });
    }
    var pendingGo = 0;
    function go(p, instant) {
      if (turnOn()) { turnTo(p, { anim: !instant }); return; }
      if (wide() && !flip) { pendingGo = p; return; }
      if (flip && wide()) { var i = Math.max(0, Math.min(N - 1, N - p)); HASHLOCK = false; flip.turnToPage(i); show(flip.getCurrentPageIndex()); window.scrollTo({ top: root.getBoundingClientRect().top + window.scrollY - stickyTop() - 10, behavior: RM || instant ? 'auto' : 'smooth' }); }
      else { var tEl = document.getElementById('ntm-p' + p); if (tEl) { stickyTop(); tEl.scrollIntoView({ behavior: RM || instant ? 'auto' : 'smooth', block: 'start', inline: 'nearest' }); } }
    }
    function buildFlip() {
      if (flip || !wide() || !window.St) return;
      var dm = DIMS || deskDims(), w = dm.w, h = dm.h;
      pw = w;
      for (var i = N; i >= 1; i--) { var pn = pageNode(i, 'flip', 1996); pn.setAttribute('data-density', (i === 1 || i === N) ? 'hard' : 'soft'); bookEl.appendChild(pn); }
      flip = new St.PageFlip(bookEl, { width: w, height: h, size: 'fixed', showCover: true, mobileScrollSupport: false, maxShadowOpacity: 0.3, usePortrait: false, startPage: N - 1, clickEventForward: true, disableFlipByClick: true, flippingTime: RM ? 1 : 420 });
      flip.loadFromHTML(bookEl.querySelectorAll('.ntm-page'));
      flip.on('flip', function (e) { show(e.data); });
      show(N - 1);
      if (pendingGo) { var pg0 = pendingGo; pendingGo = 0; setTimeout(function () { go(pg0); }, 50); }
      desk.querySelector('.next').onclick = function () { flip.flipPrev(); };   // reading order is right-to-left
      desk.querySelector('.prev').onclick = function () { flip.flipNext(); };
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeTop(); return; }
      if (turnOn() && !anyOpen() && !/input|textarea|select/i.test((e.target || {}).tagName || '') && !e.altKey && !e.ctrlKey && !e.metaKey) {   // r7: RTL, as the desktop book: left = next
        if (e.key === 'ArrowLeft') { e.preventDefault(); turnTo(curList + 1, { anim: true, method: 'key' }); } else if (e.key === 'ArrowRight') { e.preventDefault(); turnTo(curList - 1, { anim: true, method: 'key' }); }
        return;
      }
      if (!flip || !wide() || /input|textarea/i.test((e.target || {}).tagName || '')) return;
      if (e.key === 'ArrowLeft') flip.flipPrev(); if (e.key === 'ArrowRight') flip.flipNext();
    });
    function noFlip(e) {   // the page-flip library did not load or failed: the same pages as one scrolling column
      try { console.warn('[magazine] page flip unavailable', e && e.type || e); } catch (x) {}
      var want = pendingGo; NOFLIP = true; flip = null; pendingGo = 0; document.body.classList.add('ntm-noflip'); root.classList.add('ntm-noflip'); ensureList(); updateCur();
      if (want) setTimeout(function () { go(want, true); }, 100);   // a deep link was waiting for the book
    }
    function startFlip() { if (!wide() || flip) return; (window.St ? Promise.resolve() : load(FLIP_JS)).then(function () { if (!window.St) throw new Error('no St'); buildFlip(); }).catch(noFlip); }
    if (wide()) { DIMS = deskDims(); desk.querySelector('.ntm-stage').style.height = (DIMS.h + 44) + 'px'; desk.style.setProperty('--ntm-sh', (DIMS.h + 44 + 71) + 'px'); paintSide([1]); }   // reserve the stage and fill the cover panel before the flip library arrives
    startFlip(); var wasPhone = phone(); window.addEventListener('resize', function () { if (!wide()) ensureList(); startFlip(); if (lb.classList.contains('open')) lbSize(); if (phone() !== wasPhone) { wasPhone = phone(); applyMode(); } else MODEG = modeName(); });
    setTimeout(stickyTop, 300); setTimeout(stickyTop, 2000); setTimeout(bottomBar, 400); setTimeout(bottomBar, 2200); window.addEventListener('resize', bottomBar);

    root.querySelector('[data-a="share"]').onclick = function () {
      var p = readingPage(), url = location.origin + location.pathname + '?utm_source=share&utm_medium=magazine_share&utm_campaign=magazine_' + ((ED && ED.id) || 'edition') + (p > 1 ? '#p=' + p : '');
      track('magazine_share', { magazine_page: p });
      if (navigator.share) { navigator.share({ title: 'مجلة ناتشو - ' + data.name, url: url }).catch(function () {}); return; }
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('<span>تم نسخ رابط الصفحة ' + p + '</span>'); }).catch(function () { window.prompt('انسخ الرابط', url); });
    };
    var fb = root.querySelector('[data-a="full"]');
    if (!document.documentElement.requestFullscreen) fb.style.display = 'none';
    fb.onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () {}); };
    var storeLink = !ON_STORE && document.querySelector('header.top a'); if (storeLink) { storeLink.href = utm(storeLink.href, 'header'); storeLink.addEventListener('click', function () { track('magazine_store_click', { magazine_page: readingPage() }, true); }); }
    var ab = root.querySelector('[data-a="all"]'); if (ab) ab.onclick = openDrawer;
    root.querySelector('[data-a="list"]').onclick = openList; badge();
    var opened1 = 'ntm_open_' + (data.id || 'ed'), again = false;
    try { again = !!sessionStorage.getItem(opened1); sessionStorage.setItem(opened1, '1'); } catch (x) {}
    if (!again) track('magazine_open', { magazine_view: wide() ? 'flip' : turnOn() ? 'turn' : 'list', magazine_live: isLive, entry: (new URLSearchParams(location.search)).get('utm_source') || 'direct' });
    function restore(p) {   // deep link «#p=N» / «#ntm-pN», or the last page read before leaving for the store
      go(p, true);
      if (!wide() && !turnOn()) [700, 1800].forEach(function (ms) { setTimeout(function () { if (userMoved) return; var t = document.getElementById('ntm-p' + p); if (t && Math.abs(t.getBoundingClientRect().top - (stickyTop() + barH() + 8)) > 6) go(p, true); }, ms); });   // images / fonts settle: land exactly
      setTimeout(function () { HASHLOCK = false; updateCur(); syncHash(readingPage(), true); }, 2300);
    }
    function openOffer(id) {   // «#o=<hotspot id>»: go to the offer's page, light it up, then open its quick view
      var h = HBY[id], tries = 0; if (!h || anyOpen()) return;
      HASHLOCK = OFFERLINK = true;
      (function ready() {
        if (wide() && !flip && ++tries < 60) { setTimeout(ready, 150); return; }   // the page-flip library is still loading
        go(h.page, true);
        setTimeout(function () {
          var scope = wide() ? bookEl : list, marks = [].slice.call(scope.querySelectorAll('.ntm-page[data-page="' + h.page + '"] [data-h="' + id + '"], .ntm-page[data-page="' + h.page + '"] [data-stamp="' + id + '"]'));
          var target = scope.querySelector('.ntm-page[data-page="' + h.page + '"] [data-stamp="' + id + '"]') || marks[0];
          if (target && !wide()) { var tr = target.getBoundingClientRect(); if (tr.top < stickyTop() + barH() || tr.bottom > window.innerHeight - 90) target.scrollIntoView({ block: 'center' }); }   // page top first; scroll further only if the offer is below the fold
          marks.forEach(function (m) { m.classList.add('ntm-flash'); setTimeout(function () { m.classList.remove('ntm-flash'); }, 2600); });
          setTimeout(function () {
            HASHLOCK = OFFERLINK = false;
            if (anyOpen()) return;
            var rp = readingPage(); setHash(rp > 1 ? '#p=' + rp : '');   // the entry under the quick view is the page being read: closing / back lands on it, no scroll
            openSheet(h, 'deeplink', target);
            setHash('#o=' + id);
          }, 900);
        }, 350);
      })();
    }
    window.addEventListener('hashchange', function () { var o = parseOffer(location.hash); if (o) { openOffer(o); return; } var q = parseHash(location.hash); if (q && q !== readingPage() && !anyOpen()) go(q); });
    if (INITO) openOffer(INITO); else if (INITP > 1) restore(INITP); else updateCur();
  }

  function start() {
    try {
      var box = document.querySelector('[data-ntm-magazine]');
      if (!box || box.getAttribute('data-ntm')) return;
      box.setAttribute('data-ntm', '1'); var wv = window.innerWidth || 390; box.style.minHeight = (wv < 900 ? 3000 : 840) + 'px';   // R4: reserve the space the magazine will take (phone: the list is far taller, so the footer is never in view while it mounts)
      var durl = window.NTM_DATA_URL || BASE + 'data/current.json', pre = window.__ntmPre; window.__ntmPre = null;   // index.html starts the data request in <head>; fall back to a normal fetch
      (pre ? pre.then(function (r) { return r || fetch(durl, { cache: 'no-cache' }); }) : fetch(durl, { cache: 'no-cache' })).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (d) { mount(box, d); })
        .catch(function (e) { box.removeAttribute('data-ntm'); box.style.minHeight = ''; try { console.warn('[magazine]', e); } catch (x) {} if (window.ntmFail) window.ntmFail(); });
    } catch (e) { try { console.warn('[magazine]', e); } catch (x) {} if (window.ntmFail) window.ntmFail(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
