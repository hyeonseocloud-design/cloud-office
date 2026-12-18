/* Cloud Office - 2.5D office scene (SVG). No build step, no dependencies. */
(function () {
  'use strict';
  var CO = window.CO = window.CO || {};

  /* ---------- small helpers shared by every file ---------- */
  var U = CO.u = {};
  U.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  U.hash = function (s) { s = String(s); var h = 0; for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return Math.abs(h); };
  U.uid = function () { return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4); };
  U.mix = function (a, b, t) {
    function p(h) { h = String(h).replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
    var x = p(a), y = p(b);
    return '#' + x.map(function (v, i) { return ('0' + Math.round(v * (1 - t) + y[i] * t).toString(16)).slice(-2); }).join('');
  };
  var WIDE = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af\u3040-\u30ff\u4e00-\u9fff]/;
  U.cw = function (c) { return WIDE.test(c) ? 1 : 0.58; };
  U.vw = function (s) { s = String(s); var w = 0; for (var i = 0; i < s.length; i++) w += U.cw(s[i]); return w; };
  U.cut = function (s, n) {
    s = String(s); if (U.vw(s) <= n) return s;
    var o = '', w = 0;
    for (var i = 0; i < s.length; i++) { var c = U.cw(s[i]); if (w + c > n - 0.7) break; o += s[i]; w += c; }
    return o + '…';
  };
  U.reduced = function () { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; };

  /* ---------- geometry ---------- */
  var ROOM_W = 420, PT = 10, WALL_H = 66, CELL_W = 124, CELL_H = 128, PER_ROW = 3, PAD = 26, DOOR = 58, SIDE = 24;
  var MASCOT = ['#FFFFFF', '#EAF1FB', '#FDEEEA', '#EDF7E6', '#F5EDFB', '#FFF6DC'];
  var SKY = { dawn: ['#F5C6A5', '#CFE1F3'], day: ['#8EC3EE', '#DDEFFC'], dusk: ['#EE8D6B', '#F6D29E'], night: ['#16223D', '#34486F'] };

  var svg, stage, layout = { staff: {}, rooms: {} }, full = { x: 0, y: 0, w: 1000, h: 600 }, cam = null;
  var handlers = {}, opts = {}, busy = {}, bubbles = {}, camAnim = null, drag = null, suppressClick = false;

  function timeOfDay(d) {
    var h = d.getHours() + d.getMinutes() / 60;
    if (h >= 5.5 && h < 8.5) return 'dawn';
    if (h >= 8.5 && h < 17) return 'day';
    if (h >= 17 && h < 19.5) return 'dusk';
    return 'night';
  }

  /* ---------- pieces ---------- */
  function cloudShape(cx, cy, s, fill) {
    return '<g fill="' + fill + '"><circle cx="' + (cx - 7 * s) + '" cy="' + cy + '" r="' + (6 * s) + '"/><circle cx="' + (cx + 7 * s) + '" cy="' + cy + '" r="' + (6 * s) + '"/><circle cx="' + cx + '" cy="' + (cy - 4 * s) + '" r="' + (8 * s) + '"/><rect x="' + (cx - 13 * s) + '" y="' + cy + '" width="' + (26 * s) + '" height="' + (6 * s) + '" rx="' + (3 * s) + '"/></g>';
  }
  function windowSky(x, y, w, h, key, defs) {
    var id = 'wc' + key;
    defs.push('<clipPath id="' + id + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3"/></clipPath>');
    var hs = U.hash(key), d1 = 38 + (hs % 30), d2 = 55 + (hs % 25);
    var s = '<g class="win">';
    s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3" fill="url(#skyG)"/>';
    s += '<g clip-path="url(#' + id + ')">';
    s += '<g class="stars">';
    for (var i = 0; i < 5; i++) { s += '<circle cx="' + (x + 6 + ((hs >> i) % (w - 12))) + '" cy="' + (y + 5 + ((hs >> (i + 3)) % (h - 12))) + '" r="' + (i % 2 ? 0.9 : 1.3) + '" fill="#fff"/>'; }
    s += '</g>';
    s += '<g class="drift" style="animation-duration:' + d1 + 's;animation-delay:-' + (hs % d1) + 's">' + cloudShape(x - 18, y + h * 0.45, 0.8, '#FFFFFF') + '</g>';
    s += '<g class="drift" style="animation-duration:' + d2 + 's;animation-delay:-' + ((hs >> 2) % d2) + 's">' + cloudShape(x - 18, y + h * 0.78, 0.55, '#FFFFFF') + '</g>';
    s += '</g>';
    s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3" fill="none" stroke="#FFFFFF" stroke-width="3"/>';
    s += '<path d="M' + (x + w / 2) + ' ' + y + 'v' + h + 'M' + x + ' ' + (y + h / 2) + 'h' + w + '" stroke="#FFFFFF" stroke-width="2"/>';
    s += '<rect x="' + (x - 3) + '" y="' + (y + h + 1) + '" width="' + (w + 6) + '" height="4" rx="1.5" fill="#D7DEE8"/>';
    return s + '</g>';
  }
  function whiteboard(x, y, color) {
    return '<rect x="' + x + '" y="' + y + '" width="66" height="38" rx="3" fill="#FFFFFF" stroke="#B8C2D2"/>' +
      '<path d="M' + (x + 8) + ' ' + (y + 11) + 'h30M' + (x + 8) + ' ' + (y + 19) + 'h44M' + (x + 8) + ' ' + (y + 27) + 'h22" stroke="' + color + '" stroke-width="2" stroke-linecap="round" opacity=".75"/>' +
      '<rect x="' + (x + 46) + '" y="' + (y + 24) + '" width="12" height="8" rx="1.5" fill="#FFE29A"/>' +
      '<rect x="' + (x + 2) + '" y="' + (y + 38) + '" width="62" height="3" rx="1" fill="#C9D1DE"/>';
  }
  function shelf(x, y, color) {
    var s = '<rect x="' + x + '" y="' + y + '" width="66" height="42" rx="2" fill="#D9BC92" stroke="#B9976C"/>';
    s += '<rect x="' + (x + 3) + '" y="' + (y + 19) + '" width="60" height="3" fill="#B9976C"/>';
    var cols = ['#5A7394', color, '#C98F5B', '#7D9A6A', '#E2C46B', '#9B86B9'];
    for (var i = 0; i < 6; i++) { s += '<rect x="' + (x + 6 + i * 9) + '" y="' + (y + 4 + (i % 2) * 2) + '" width="7" height="' + (14 - (i % 2) * 2) + '" rx="1" fill="' + cols[i] + '"/>'; }
    for (var j = 0; j < 4; j++) { s += '<rect x="' + (x + 8 + j * 13) + '" y="' + (y + 25) + '" width="10" height="13" rx="1" fill="' + cols[(j + 2) % 6] + '"/>'; }
    return s;
  }
  function door(x, y) {
    return '<rect x="' + x + '" y="' + y + '" width="42" height="' + (WALL_H - 10) + '" rx="2" fill="#C9A77C" stroke="#A9865B"/>' +
      '<rect x="' + (x + 6) + '" y="' + (y + 6) + '" width="30" height="20" rx="1.5" fill="url(#skyG)" opacity=".55"/>' +
      '<circle cx="' + (x + 34) + '" cy="' + (y + 34) + '" r="2.2" fill="#7A5D3A"/>';
  }
  function clock(cx, cy) {
    return '<g class="clock" data-cx="' + cx + '" data-cy="' + cy + '">' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="17" fill="#FFFFFF" stroke="#1E2A3B" stroke-width="2.5"/>' +
      '<path d="M' + cx + ' ' + (cy - 13) + 'v3M' + cx + ' ' + (cy + 10) + 'v3M' + (cx - 13) + ' ' + cy + 'h3M' + (cx + 10) + ' ' + cy + 'h3" stroke="#1E2A3B" stroke-width="1.6"/>' +
      '<line class="hh" x1="' + cx + '" y1="' + cy + '" x2="' + cx + '" y2="' + (cy - 8) + '" stroke="#1E2A3B" stroke-width="2.6" stroke-linecap="round"/>' +
      '<line class="mh" x1="' + cx + '" y1="' + cy + '" x2="' + cx + '" y2="' + (cy - 12) + '" stroke="#FF8A5B" stroke-width="1.8" stroke-linecap="round"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="2" fill="#1E2A3B"/></g>';
  }
  function poster(x, y) {
    return '<rect x="' + x + '" y="' + y + '" width="50" height="42" rx="2" fill="#FFFFFF" stroke="#B8C2D2"/>' +
      '<circle cx="' + (x + 25) + '" cy="' + (y + 21) + '" r="13" fill="none" stroke="#D9534F" stroke-width="2.4" transform="rotate(-12 ' + (x + 25) + ' ' + (y + 21) + ')"/>' +
      '<text x="' + (x + 25) + '" y="' + (y + 25) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#D9534F" transform="rotate(-12 ' + (x + 25) + ' ' + (y + 21) + ')">OK</text>';
  }
  function plant(x, y) {
    return '<g class="plant"><ellipse cx="' + (x + 9) + '" cy="' + (y + 16) + '" rx="11" ry="3.5" fill="#000" opacity=".12"/>' +
      '<path d="M' + x + ' ' + y + 'h18l-2.5 16h-13z" fill="#E3D3BC" stroke="#BFA888"/>' +
      '<g fill="#6E9D6A"><ellipse cx="' + (x + 4) + '" cy="' + (y - 8) + '" rx="5" ry="10" transform="rotate(-25 ' + (x + 4) + ' ' + (y - 8) + ')"/><ellipse cx="' + (x + 14) + '" cy="' + (y - 8) + '" rx="5" ry="10" transform="rotate(25 ' + (x + 14) + ' ' + (y - 8) + ')"/></g>' +
      '<ellipse cx="' + (x + 9) + '" cy="' + (y - 13) + '" rx="5" ry="11" fill="#82B27D"/></g>';
  }
  function box(x, y, w, d, h, top, front) {
    // a 2.5D box: top face (depth d), front face (height h)
    return '<rect x="' + x + '" y="' + (y + d + h - 3) + '" width="' + w + '" height="7" rx="3" fill="#000" opacity=".10"/>' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + d + '" rx="3" fill="' + top + '"/>' +
      '<rect x="' + x + '" y="' + (y + d - 2) + '" width="' + w + '" height="' + (h + 2) + '" rx="2" fill="' + front + '"/>';
  }
  function printer(x, y) {
    layout.printer = { x: x + 22, y: y };
    return '<g class="printer">' + box(x, y, 44, 16, 18, '#F2F4F8', '#C9D1DE') +
      '<rect class="paper" x="' + (x + 10) + '" y="' + (y - 6) + '" width="24" height="14" rx="1" fill="#FFFFFF" stroke="#C3CCDA"/>' +
      '<rect x="' + (x + 6) + '" y="' + (y + 5) + '" width="32" height="4" rx="2" fill="#5B6B82"/>' +
      '<circle cx="' + (x + 37) + '" cy="' + (y + 24) + '" r="2" fill="#2FA67C"/></g>';
  }

  /* ---------- the staff desk + cloud mascot ---------- */
  function mascot(cx, cy, fill, st, accessory, isBoss) {
    var sleep = st === 'rest';
    var s = '<g class="body">';
    s += '<g fill="' + fill + '" stroke="#B9C4D8" stroke-width="1.4"><circle cx="' + (cx - 15) + '" cy="' + (cy + 3) + '" r="13"/><circle cx="' + (cx + 15) + '" cy="' + (cy + 3) + '" r="13"/><circle cx="' + cx + '" cy="' + (cy - 6) + '" r="17"/><rect x="' + (cx - 27) + '" y="' + (cy + 2) + '" width="54" height="15" rx="7.5"/></g>';
    s += '<g fill="' + fill + '"><rect x="' + (cx - 22) + '" y="' + (cy + 3) + '" width="44" height="12" rx="6"/><circle cx="' + cx + '" cy="' + (cy - 5) + '" r="15.5"/><circle cx="' + (cx - 14) + '" cy="' + (cy + 3) + '" r="11.5"/><circle cx="' + (cx + 14) + '" cy="' + (cy + 3) + '" r="11.5"/></g>';
    s += '<ellipse cx="' + (cx - 6) + '" cy="' + (cy - 14) + '" rx="7" ry="3.2" fill="#FFFFFF" opacity=".8"/>';
    s += '<circle cx="' + (cx - 14) + '" cy="' + (cy + 10) + '" r="3.4" fill="#F4A6A6" opacity=".55"/><circle cx="' + (cx + 14) + '" cy="' + (cy + 10) + '" r="3.4" fill="#F4A6A6" opacity=".55"/>';
    if (sleep) {
      s += '<path d="M' + (cx - 13) + ' ' + (cy + 4) + ' q4.5 4 9 0 M' + (cx + 4) + ' ' + (cy + 4) + ' q4.5 4 9 0" fill="none" stroke="#2B3545" stroke-width="1.8" stroke-linecap="round"/>';
    } else {
      s += '<g class="eyes"><circle cx="' + (cx - 8) + '" cy="' + (cy + 4) + '" r="2.8" fill="#2B3545"/><circle cx="' + (cx + 8) + '" cy="' + (cy + 4) + '" r="2.8" fill="#2B3545"/>';
      s += '<circle cx="' + (cx - 7) + '" cy="' + (cy + 3) + '" r="1" fill="#fff"/><circle cx="' + (cx + 9) + '" cy="' + (cy + 3) + '" r="1" fill="#fff"/></g>';
      s += '<path d="M' + (cx - 3) + ' ' + (cy + 10) + ' q3 3 6 0" fill="none" stroke="#2B3545" stroke-width="1.5" stroke-linecap="round"/>';
    }
    if (accessory === 1) s += '<g fill="none" stroke="#2B3545" stroke-width="1.6"><circle cx="' + (cx - 8) + '" cy="' + (cy + 4) + '" r="5.6"/><circle cx="' + (cx + 8) + '" cy="' + (cy + 4) + '" r="5.6"/><path d="M' + (cx - 2.4) + ' ' + (cy + 4) + ' h4.8"/></g>';
    if (accessory === 2) s += '<path d="M' + (cx - 17) + ' ' + (cy - 3) + ' a17 17 0 0 1 34 0" fill="none" stroke="#4A5568" stroke-width="3" stroke-linecap="round"/><rect x="' + (cx - 21) + '" y="' + (cy - 4) + '" width="6" height="10" rx="3" fill="#4A5568"/><rect x="' + (cx + 15) + '" y="' + (cy - 4) + '" width="6" height="10" rx="3" fill="#4A5568"/>';
    if (isBoss) s += '<path d="M' + (cx - 7) + ' ' + (cy + 15) + 'l7 3.5 7-3.5v7l-7-3.5-7 3.5z" fill="#1E2A3B"/><circle cx="' + cx + '" cy="' + (cy + 18.5) + '" r="2" fill="#FF8A5B"/>';
    if (sleep) s += '<g class="zzz"><text x="' + (cx + 20) + '" y="' + (cy - 16) + '" font-size="11" font-weight="700" fill="#7A869C">z</text><text x="' + (cx + 27) + '" y="' + (cy - 24) + '" font-size="9" font-weight="700" fill="#9AA5B8">z</text></g>';
    return s + '</g>';
  }
  function monitor(x, y, st, flip) {
    var on = st === 'work';
    var s = '<rect x="' + x + '" y="' + y + '" width="30" height="23" rx="3" fill="#E9EDF4" stroke="#AAB4C6"/>';
    s += '<rect class="scr" x="' + (x + 2.5) + '" y="' + (y + 2.5) + '" width="25" height="16" rx="1.5" fill="' + (on ? '#1B2535' : st === 'rest' ? '#2C3340' : '#3A404C') + '"/>';
    if (on) {
      s += '<g class="lines" stroke-width="1.6" stroke-linecap="round">' +
        '<path class="ln l1" d="M' + (x + 5) + ' ' + (y + 7) + 'h' + (flip ? 13 : 17) + '" stroke="#7DD3A8"/>' +
        '<path class="ln l2" d="M' + (x + 5) + ' ' + (y + 11) + 'h' + (flip ? 17 : 10) + '" stroke="#8EC3EE"/>' +
        '<path class="ln l3" d="M' + (x + 5) + ' ' + (y + 15) + 'h' + (flip ? 8 : 14) + '" stroke="#FFCF7A"/></g>';
    }
    s += '<rect x="' + (x + 12) + '" y="' + (y + 23) + '" width="6" height="4" fill="#9AA5B8"/>';
    return s;
  }
  function staffSprite(st, cx, top, color, selected, role) {
    var stat = st.status, h = U.hash(st.id), fill = MASCOT[h % MASCOT.length];
    var acc = role === 'review' ? 1 : (h >> 3) % 3;
    var s = '<g class="staff st-' + stat + '" data-sid="' + U.esc(st.id) + '" tabindex="0" role="button" aria-label="' + U.esc(st.name + ', ' + (opts.statusLabel ? opts.statusLabel(stat) : stat)) + '">';
    s += '<rect class="hit" x="' + (cx - 60) + '" y="' + top + '" width="120" height="124" rx="14" fill="transparent"/>';
    if (selected) s += '<rect class="ring" x="' + (cx - 59) + '" y="' + (top + 1) + '" width="118" height="122" rx="14" fill="' + U.mix(color, '#ffffff', 0.78) + '" stroke="' + U.mix(color, '#000000', 0.2) + '" stroke-width="2" stroke-dasharray="6 4"/>';
    s += '<ellipse cx="' + cx + '" cy="' + (top + 104) + '" rx="54" ry="8" fill="#1E2A3B" opacity=".10"/>';
    if (stat === 'off') {
      s += '<g transform="translate(14 8)"><rect x="' + (cx - 18) + '" y="' + (top + 26) + '" width="36" height="34" rx="11" fill="#7B879B"/><rect x="' + (cx - 14) + '" y="' + (top + 52) + '" width="28" height="9" rx="4" fill="#667388"/></g>';
    } else {
      s += '<rect x="' + (cx - 22) + '" y="' + (top + 16) + '" width="44" height="48" rx="13" fill="#4B5A70"/>';
      s += '<rect x="' + (cx - 18) + '" y="' + (top + 19) + '" width="36" height="6" rx="3" fill="#5D6D85"/>';
      s += mascot(cx, top + 44, fill, stat, acc, role === 'boss');
    }
    s += '<rect x="' + (cx - 55) + '" y="' + (top + 64) + '" width="110" height="26" rx="6" fill="#E9D2AA"/>';
    s += '<rect x="' + (cx - 55) + '" y="' + (top + 64) + '" width="110" height="3" rx="1.5" fill="#F4E4C6"/>';
    s += '<rect x="' + (cx - 55) + '" y="' + (top + 87) + '" width="110" height="12" rx="3" fill="#C29C6C"/>';
    s += '<rect x="' + (cx - 49) + '" y="' + (top + 99) + '" width="6" height="6" fill="#9A7C55"/><rect x="' + (cx + 43) + '" y="' + (top + 99) + '" width="6" height="6" fill="#9A7C55"/>';
    s += monitor(cx - 51, top + 41, stat, false) + monitor(cx + 21, top + 41, stat, true);
    s += '<rect x="' + (cx - 16) + '" y="' + (top + 72) + '" width="32" height="8" rx="2.5" fill="#F3F5F9" stroke="#C3CCDA" stroke-width=".8"/>';
    if (h % 3 === 0) s += '<rect x="' + (cx + 34) + '" y="' + (top + 71) + '" width="9" height="10" rx="2" fill="#FFFFFF" stroke="#C3CCDA"/><path d="M' + (cx + 43) + ' ' + (top + 73) + 'q4 2 0 5" fill="none" stroke="#C3CCDA" stroke-width="1.4"/>';
    var en = opts.lang === 'en', fs = en ? 11.5 : 12.5, nm = U.cut(st.name, en ? 9.2 : 7.2), w = Math.max(66, Math.min(120, 30 + U.vw(nm) * fs));
    s += '<g class="tag"><rect x="' + (cx - w / 2) + '" y="' + (top + 104) + '" width="' + w + '" height="21" rx="10.5" fill="#FFFFFF" stroke="#CBD3E1"/>';
    s += '<circle class="sdot" cx="' + (cx - w / 2 + 11) + '" cy="' + (top + 114.5) + '" r="4"/>';
    s += '<text x="' + (cx + 5) + '" y="' + (top + 119) + '" font-size="' + fs + '" font-weight="700" fill="#1E2A3B" text-anchor="middle">' + U.esc(nm) + '</text></g>';
    return s + '</g>';
  }

  /* ---------- rooms ---------- */
  function plate(x, y, w, name, sub, color, did) {
    var label = U.cut(name, 10.5);
    var pw = Math.min(236, Math.max(118, 42 + U.vw(label) * 14.5 + U.vw(sub) * 11.5));
    var px = x + w / 2 - pw / 2;
    return '<g class="plate"' + (did ? ' data-did="' + U.esc(did) + '" tabindex="0" role="button"' : '') + '>' +
      '<rect x="' + px + '" y="' + (y + 17) + '" width="' + pw + '" height="30" rx="15" fill="#1E2A3B"/>' +
      '<circle cx="' + (px + 16) + '" cy="' + (y + 32) + '" r="5" fill="' + color + '" stroke="#FFFFFF" stroke-width="1.5"/>' +
      '<text x="' + (px + 28) + '" y="' + (y + 37) + '" font-size="14.5" font-weight="700" fill="#FFFFFF">' + U.esc(label) +
      '<tspan font-size="11.5" font-weight="400" fill="#AEB9CE">' + U.esc(sub) + '</tspan></text></g>';
  }
  function roomFloor(x, y, w, h, color, rows) {
    var base = U.mix(color, '#ffffff', 0.84), line = U.mix(color, '#ffffff', 0.68);
    var s = '<rect x="' + x + '" y="' + (y + WALL_H) + '" width="' + w + '" height="' + (h - WALL_H) + '" fill="' + base + '"/>';
    for (var k = y + WALL_H + 22, i = 0; k < y + h; k += 22, i++) {
      s += '<line x1="' + x + '" y1="' + k + '" x2="' + (x + w) + '" y2="' + k + '" stroke="' + line + '" stroke-width=".8" opacity=".55"/>';
      var off = (i % 2) ? 70 : 150;
      for (var j = x + off; j < x + w; j += 160) s += '<line x1="' + j + '" y1="' + (k - 22) + '" x2="' + j + '" y2="' + k + '" stroke="' + line + '" stroke-width=".8" opacity=".45"/>';
    }
    if (rows > 0) s += '<rect x="' + (x + 14) + '" y="' + (y + WALL_H + 10) + '" width="' + (w - 28) + '" height="' + (rows * CELL_H + 6) + '" rx="16" fill="' + U.mix(color, '#ffffff', 0.7) + '" opacity=".7" stroke="' + U.mix(color, '#ffffff', 0.45) + '" stroke-width="1.2"/>';
    return s;
  }
  function wallFace(x, y, w, color) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + WALL_H + '" fill="url(#faceG)"/>' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="3.5" fill="' + color + '" opacity=".85"/>' +
      '<rect x="' + x + '" y="' + (y + WALL_H - 6) + '" width="' + w + '" height="6" fill="#C6CEDB"/>' +
      '<rect x="' + x + '" y="' + (y + WALL_H) + '" width="' + w + '" height="18" fill="url(#shTop)"/>';
  }
  function deptRoom(d, x, y, w, h, rowIdx, i, defs) {
    var role = d.type || 'work', rows = Math.max(1, Math.ceil(d.staff.length / PER_ROW));
    var s = roomFloor(x, y, w, h, d.color, d.staff.length ? rows : 0);
    s += wallFace(x, y, w, d.color);
    var ext = rowIdx === 0;
    // left wall item
    if (role === 'boss') s += clock(x + 54, y + 31);
    else if (role === 'review') s += poster(x + 28, y + 9);
    else if (ext) s += windowSky(x + 22, y + 10, 64, 32, d.id + 'L', defs);
    else s += (U.hash(d.id) % 2 ? whiteboard(x + 22, y + 9, d.color) : shelf(x + 22, y + 9, d.color));
    // right wall item
    if (ext) s += windowSky(x + w - 86, y + 10, 64, 32, d.id + 'R', defs);
    else s += door(x + w - 66, y + 10);
    s += plate(x, y, w, d.name, '  ' + (opts.people ? opts.people(d.staff.length) : d.staff.length), d.color, d.id);
    s += plant(x + 6, y + WALL_H - 4);
    if (role === 'boss') s += printer(x + w - 56, y + WALL_H - 16);
    if (!d.staff.length) s += '<text x="' + (x + w / 2) + '" y="' + (y + WALL_H + 70) + '" text-anchor="middle" font-size="13" fill="#7A869C">' + U.esc(opts.emptyRoom || '') + '</text>';
    layout.rooms[d.id] = { x: x, y: y, w: w, h: h };
    return s;
  }
  function lounge(x, y, w, h, rowIdx, key, defs) {
    var c = '#B9A58C';
    var s = roomFloor(x, y, w, h, c, 0);
    s += wallFace(x, y, w, '#B9A58C');
    if (rowIdx === 0) s += windowSky(x + 22, y + 10, 64, 32, key + 'L', defs) + windowSky(x + w - 86, y + 10, 64, 32, key + 'R', defs);
    else s += shelf(x + 22, y + 9, '#8FAFC8') + door(x + w - 66, y + 10);
    s += plate(x, y, w, opts.lounge || 'Lounge', '', '#B9A58C', null);
    var fy = y + WALL_H;
    // rug + sofa + table
    s += '<ellipse cx="' + (x + 150) + '" cy="' + (fy + 92) + '" rx="112" ry="44" fill="#E9DFD0" stroke="#D6C7B1"/>';
    s += '<rect x="' + (x + 62) + '" y="' + (fy + 22) + '" width="176" height="20" rx="8" fill="#5F7FA3"/>';
    s += box(x + 56, fy + 38, 188, 22, 16, '#7393B6', '#58779A');
    s += '<rect x="' + (x + 50) + '" y="' + (fy + 30) + '" width="16" height="44" rx="7" fill="#58779A"/><rect x="' + (x + 234) + '" y="' + (fy + 30) + '" width="16" height="44" rx="7" fill="#58779A"/>';
    s += '<ellipse cx="' + (x + 150) + '" cy="' + (fy + 110) + '" rx="40" ry="13" fill="#D9BC92" stroke="#B9976C"/><rect x="' + (x + 146) + '" y="' + (fy + 112) + '" width="8" height="14" fill="#B9976C"/>';
    s += '<rect x="' + (x + 136) + '" y="' + (fy + 102) + '" width="12" height="9" rx="2" fill="#FFFFFF" stroke="#C3CCDA"/><rect x="' + (x + 154) + '" y="' + (fy + 104) + '" width="14" height="5" rx="1" fill="#8FAFC8"/>';
    // coffee counter
    s += box(x + w - 128, fy + 6, 104, 20, 26, '#EDEFF3', '#C7CEDA');
    s += '<rect x="' + (x + w - 116) + '" y="' + (fy - 14) + '" width="30" height="28" rx="4" fill="#2E3A4E"/><rect x="' + (x + w - 110) + '" y="' + (fy - 8) + '" width="18" height="6" rx="1" fill="#7DD3A8"/><rect x="' + (x + w - 106) + '" y="' + (fy + 4) + '" width="10" height="8" rx="1.5" fill="#FFFFFF"/>';
    s += '<rect x="' + (x + w - 76) + '" y="' + (fy + 2) + '" width="10" height="11" rx="2" fill="#FF8A5B"/><rect x="' + (x + w - 62) + '" y="' + (fy + 2) + '" width="10" height="11" rx="2" fill="#FFFFFF" stroke="#C3CCDA"/>';
    // bean bag + plant
    s += '<ellipse cx="' + (x + w - 70) + '" cy="' + (fy + 112) + '" rx="30" ry="18" fill="#E7B76E"/><ellipse cx="' + (x + w - 74) + '" cy="' + (fy + 104) + '" rx="18" ry="8" fill="#F0C988"/>';
    s += plant(x + 6, fy - 4) + plant(x + w - 30, fy + 130 > y + h - 20 ? y + h - 24 : fy + 130);
    return s;
  }
  function vPartition(vx, y, h) {
    var capTop = y - PT, capBottom = y + h - DOOR - WALL_H;
    return '<rect x="' + (vx + PT) + '" y="' + (y + WALL_H) + '" width="16" height="' + (h - WALL_H - DOOR) + '" fill="url(#shSide)"/>' +
      '<rect x="' + vx + '" y="' + capTop + '" width="' + PT + '" height="' + (capBottom - capTop) + '" fill="#FFFFFF" stroke="#AEB8C9" stroke-width=".8"/>' +
      '<rect x="' + vx + '" y="' + capBottom + '" width="' + PT + '" height="' + WALL_H + '" fill="url(#faceG)" stroke="#AEB8C9" stroke-width=".8"/>';
  }

  /* ---------- render ---------- */
  function render(S, sel, o) {
    opts = o || {};
    layout = { staff: {}, rooms: {}, printer: null };
    var depts = S.depts, n = depts.length;
    if (!n) {
      full = { x: 0, y: 0, w: 900, h: 300 };
      svg.innerHTML = '<rect width="900" height="300" fill="transparent"/><text x="450" y="150" text-anchor="middle" font-size="17" fill="#7A869C">' + U.esc(opts.emptyOffice || '') + '</text>';
      cam = null; applyCam(full); sizeSvg(); return;
    }
    var cols = n <= 1 ? 1 : (n === 2 || n === 4) ? 2 : 3;
    var rowsN = Math.ceil(n / cols), slots = rowsN * cols;
    var hs = [];
    for (var i = 0; i < slots; i++) {
      hs.push(i < n ? WALL_H + Math.max(1, Math.ceil(depts[i].staff.length / PER_ROW)) * CELL_H + 30 : WALL_H + CELL_H + 30);
    }
    var rowH = [], rowY = [], x0 = PAD + PT, y0 = PAD + PT, acc = y0;
    for (var r = 0; r < rowsN; r++) { var m = 0; for (var c = 0; c < cols; c++) m = Math.max(m, hs[r * cols + c]); rowH.push(m); rowY.push(acc); acc += m + PT; }
    var yEnd = acc - PT, Wb = cols * ROOM_W + (cols - 1) * PT, W = x0 + Wb + PT + PAD, H = yEnd + 42 + PAD;
    var defs = [];
    var out = '';
    out += '<rect x="' + (PAD - 4) + '" y="' + (PAD + 20) + '" width="' + (Wb + PT * 2 + 8) + '" height="' + (yEnd - PAD + 30) + '" rx="14" fill="#1E2A3B" opacity=".16" filter="url(#blurF)"/>';
    out += '<rect x="' + PAD + '" y="' + PAD + '" width="' + (Wb + PT * 2) + '" height="' + (yEnd - PAD) + '" fill="#D5DCE7"/>';
    for (var rr = 0; rr < rowsN; rr++) {
      var y = rowY[rr], h = rowH[rr];
      for (var cc = 0; cc < cols; cc++) {
        var idx = rr * cols + cc, x = x0 + cc * (ROOM_W + PT);
        out += idx < n ? deptRoom(depts[idx], x, y, ROOM_W, h, rr, idx, defs) : lounge(x, y, ROOM_W, h, rr, 'lg' + idx, defs);
      }
      out += '<rect x="' + PAD + '" y="' + (y - PT) + '" width="' + (Wb + PT * 2) + '" height="' + PT + '" fill="#FFFFFF" stroke="#AEB8C9" stroke-width=".8"/>';
      for (var c2 = 1; c2 < cols; c2++) out += vPartition(x0 + c2 * ROOM_W + (c2 - 1) * PT, y, h);
      for (var c3 = 0; c3 < cols; c3++) {
        var id3 = rr * cols + c3; if (id3 >= n) continue;
        var d = depts[id3], rx = x0 + c3 * (ROOM_W + PT);
        d.staff.forEach(function (st, k) {
          var cx = rx + SIDE + (k % PER_ROW) * CELL_W + CELL_W / 2, top = y + WALL_H + 12 + Math.floor(k / PER_ROW) * CELL_H;
          var role = (d.type === 'boss' && k === 0) ? 'boss' : (d.type === 'review' ? 'review' : 'work');
          out += staffSprite(st, cx, top, d.color, st.id === sel, role);
          layout.staff[st.id] = { cx: cx, top: top, did: d.id };
        });
      }
    }
    // outer side walls (caps + end faces) and the low glass front rail
    out += '<rect x="' + PAD + '" y="' + PAD + '" width="' + PT + '" height="' + (yEnd - WALL_H - PAD) + '" fill="#FFFFFF" stroke="#AEB8C9" stroke-width=".8"/>';
    out += '<rect x="' + PAD + '" y="' + (yEnd - WALL_H) + '" width="' + PT + '" height="' + WALL_H + '" fill="url(#faceG)" stroke="#AEB8C9" stroke-width=".8"/>';
    out += '<rect x="' + (x0 + Wb) + '" y="' + PAD + '" width="' + PT + '" height="' + (yEnd - WALL_H - PAD) + '" fill="#FFFFFF" stroke="#AEB8C9" stroke-width=".8"/>';
    out += '<rect x="' + (x0 + Wb) + '" y="' + (yEnd - WALL_H) + '" width="' + PT + '" height="' + WALL_H + '" fill="url(#faceG)" stroke="#AEB8C9" stroke-width=".8"/>';
    out += '<rect x="' + PAD + '" y="' + yEnd + '" width="' + (Wb + PT * 2) + '" height="5" fill="#FFFFFF" stroke="#AEB8C9" stroke-width=".8"/>';
    out += '<rect x="' + PAD + '" y="' + (yEnd + 5) + '" width="' + (Wb + PT * 2) + '" height="18" fill="url(#glassG)" stroke="#AEB8C9" stroke-width=".8"/>';
    for (var px = PAD + 140; px < PAD + Wb + PT * 2 - 20; px += 140) out += '<rect x="' + px + '" y="' + (yEnd + 5) + '" width="3" height="18" fill="#C5CEDB"/>';
    out += '<rect x="' + PAD + '" y="' + (yEnd + 23) + '" width="' + (Wb + PT * 2) + '" height="16" rx="2" fill="url(#slabG)"/>';
    out += '<text x="' + (PAD + Wb + PT * 2 - 8) + '" y="' + (yEnd + 35) + '" text-anchor="end" font-size="10" font-weight="700" fill="#E6EBF2" letter-spacing="2">' + U.esc(opts.floorLabel || '1F') + '</text>';
    out += '<g id="fx"></g>';

    var head = '<defs>' +
      '<linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop id="sky0" offset="0" stop-color="#8EC3EE"/><stop id="sky1" offset="1" stop-color="#DDEFFC"/></linearGradient>' +
      '<linearGradient id="faceG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDFEFF"/><stop offset="1" stop-color="#E1E7F0"/></linearGradient>' +
      '<linearGradient id="shTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1E2A3B" stop-opacity=".16"/><stop offset="1" stop-color="#1E2A3B" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="shSide" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1E2A3B" stop-opacity=".13"/><stop offset="1" stop-color="#1E2A3B" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="glassG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCEBFA" stop-opacity=".9"/><stop offset="1" stop-color="#B8D3EE" stop-opacity=".75"/></linearGradient>' +
      '<linearGradient id="slabG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9AA6B9"/><stop offset="1" stop-color="#7C889C"/></linearGradient>' +
      '<filter id="blurF" x="-10%" y="-10%" width="120%" height="130%"><feGaussianBlur stdDeviation="12"/></filter>' +
      defs.join('') + '</defs>';
    svg.innerHTML = head + out;
    var nf = { x: 0, y: 0, w: W, h: H };
    var changed = !cam || Math.abs(full.w - W) > 1 || Math.abs(full.h - H) > 1;
    full = nf;
    if (changed) { cam = { x: 0, y: 0, w: W, h: H }; }
    applyCam(cam);
    sizeSvg();
    tick();
    Object.keys(busy).forEach(function (id) { markBusy(id, busy[id]); });
    drawBubbles();
  }

  /* ---------- camera ---------- */
  function sizeSvg() {
    if (!svg) return;
    var w = svg.getBoundingClientRect().width || (svg.parentNode.clientWidth - 16) || 800;
    svg.style.height = Math.round(w * full.h / full.w) + 'px';
  }
  function applyCam(c) { svg.setAttribute('viewBox', c.x.toFixed(1) + ' ' + c.y.toFixed(1) + ' ' + c.w.toFixed(1) + ' ' + c.h.toFixed(1)); }
  function clampCam(c) {
    var w = Math.min(full.w, Math.max(full.w / 5, c.w)), h = w * full.h / full.w;
    var x = Math.min(full.w - w, Math.max(0, c.x)), y = Math.min(full.h - h, Math.max(0, c.y));
    return { x: x, y: y, w: w, h: h };
  }
  function tweenCam(to, ms) {
    to = clampCam(to);
    if (camAnim) cancelAnimationFrame(camAnim);
    var from = cam || full, t0 = performance.now();
    if (U.reduced() || ms === 0) { cam = to; applyCam(cam); emitCam(); return; }
    ms = ms || 520;
    function step(now) {
      var k = Math.min(1, (now - t0) / ms), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      cam = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, w: from.w + (to.w - from.w) * e, h: from.h + (to.h - from.h) * e };
      applyCam(cam);
      if (k < 1) camAnim = requestAnimationFrame(step); else { camAnim = null; emitCam(); }
    }
    camAnim = requestAnimationFrame(step);
  }
  function emitCam() { if (handlers.onCamera) handlers.onCamera(cam && cam.w < full.w - 1); }
  function focusBox(b, pad) {
    pad = pad == null ? 40 : pad;
    var w = b.w + pad * 2, h = b.h + pad * 2, aspect = full.w / full.h;
    if (w / h < aspect) w = h * aspect; else h = w / aspect;
    tweenCam({ x: b.x + b.w / 2 - w / 2, y: b.y + b.h / 2 - h / 2, w: w, h: h });
  }
  function focusRoom(did) { var r = layout.rooms[did]; if (r) focusBox({ x: r.x, y: r.y - PT, w: r.w, h: r.h + PT }, 36); }
  function focusStaff(id) {
    var p = layout.staff[id]; if (!p) return;
    var r = layout.rooms[p.did];
    if (r) focusBox({ x: r.x, y: r.y - PT, w: r.w, h: r.h + PT }, 60); else focusBox({ x: p.cx - 150, y: p.top - 80, w: 300, h: 260 }, 20);
  }
  function fitAll() { tweenCam({ x: 0, y: 0, w: full.w, h: full.h }); }
  function zoom(f) {
    var c = cam || full, w = c.w * f, h = c.h * f;
    tweenCam({ x: c.x + (c.w - w) / 2, y: c.y + (c.h - h) / 2, w: w, h: h }, 260);
  }
  function isZoomed() { return cam && cam.w < full.w - 1; }

  /* ---------- live effects ---------- */
  function fxLayer() { return svg.querySelector('#fx'); }
  function markBusy(id, mode) {
    var g = svg.querySelector('.staff[data-sid="' + cssEsc(id) + '"]');
    if (!g) return;
    g.classList.remove('busy-work', 'busy-review');
    if (mode) g.classList.add('busy-' + mode);
  }
  function cssEsc(s) { return window.CSS && CSS.escape ? CSS.escape(s) : String(s).replace(/["\\]/g, '\\$&'); }
  function setBusy(id, mode) { if (mode) busy[id] = mode; else delete busy[id]; markBusy(id, mode); }
  function bubble(id, text, kind) {
    if (text) bubbles[id] = { text: text, kind: kind || '' }; else delete bubbles[id];
    drawBubbles();
  }
  function clearBubbles() { bubbles = {}; drawBubbles(); }
  function drawBubbles() {
    var fx = fxLayer(); if (!fx) return;
    var old = fx.querySelectorAll('.bubble'); for (var i = 0; i < old.length; i++) old[i].remove();
    Object.keys(bubbles).forEach(function (id) {
      var p = layout.staff[id], b = bubbles[id]; if (!p) return;
      var txt = U.cut(b.text, 13), typing = b.kind === 'typing';
      var w = Math.max(48, 24 + U.vw(txt) * 12.2 + (typing ? 24 : 0)), x = p.cx - w / 2, y = p.top - 14;
      var fill = b.kind === 'ok' ? '#2FA67C' : b.kind === 'warn' ? '#E58A3A' : b.kind === 'err' ? '#D9534F' : '#FFFFFF';
      var ink = fill === '#FFFFFF' ? '#1E2A3B' : '#FFFFFF';
      var g = '<g class="bubble pop">' +
        '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="26" rx="13" fill="' + fill + '" stroke="' + (fill === '#FFFFFF' ? '#C3CCDA' : fill) + '"/>' +
        '<path d="M' + (p.cx - 6) + ' ' + (y + 25) + 'l6 7 6-7z" fill="' + fill + '"/>' +
        '<text x="' + (x + 13) + '" y="' + (y + 17.5) + '" font-size="12" font-weight="700" fill="' + ink + '">' + U.esc(txt) + '</text>';
      if (typing) {
        var dx = x + w - 30;
        g += '<g class="dots"><circle cx="' + dx + '" cy="' + (y + 13) + '" r="2.4" fill="' + ink + '"/><circle cx="' + (dx + 7) + '" cy="' + (y + 13) + '" r="2.4" fill="' + ink + '"/><circle cx="' + (dx + 14) + '" cy="' + (y + 13) + '" r="2.4" fill="' + ink + '"/></g>';
      }
      fx.insertAdjacentHTML('beforeend', g + '</g>');
    });
  }
  function point(id) {
    var p = layout.staff[id];
    return p ? { x: p.cx, y: p.top + 66 } : null;
  }
  function flyBetween(a, b) {
    return new Promise(function (resolve) {
      var fx = fxLayer();
      if (!a || !b || !fx || U.reduced()) { setTimeout(resolve, 150); return; }
      fx.insertAdjacentHTML('beforeend', '<g class="mail"><ellipse cx="0" cy="16" rx="9" ry="2.5" fill="#000" opacity=".15"/><rect x="-10" y="-7" width="20" height="14" rx="2" fill="#FFFFFF" stroke="#1E2A3B" stroke-width="1.2"/><path d="M-10 -7l10 8 10-8" fill="#FF8A5B" stroke="#1E2A3B" stroke-width="1.2" stroke-linejoin="round"/></g>');
      var g = fx.lastElementChild, dist = Math.hypot(b.x - a.x, b.y - a.y), lift = Math.min(160, 40 + dist * 0.3);
      var ms = Math.min(1500, 600 + dist * 0.9), t0 = performance.now();
      function step(now) {
        var k = Math.min(1, (now - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        var mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - lift;
        var x = (1 - e) * (1 - e) * a.x + 2 * (1 - e) * e * mx + e * e * b.x;
        var y = (1 - e) * (1 - e) * a.y + 2 * (1 - e) * e * my + e * e * b.y;
        g.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + ((1 - e) * -12 + e * 8).toFixed(1) + ')');
        if (k < 1) requestAnimationFrame(step); else { g.remove(); resolve(); }
      }
      requestAnimationFrame(step);
    });
  }
  function fly(fromId, toId) { return flyBetween(point(fromId), point(toId)); }
  function flyToPrinter(fromId) {
    var p = layout.printer;
    return flyBetween(point(fromId), p ? { x: p.x, y: p.y + 4 } : null).then(function () {
      var el = svg.querySelector('.printer'); if (!el) return;
      el.classList.remove('printing'); void el.getBBox(); el.classList.add('printing');
      setTimeout(function () { el.classList.remove('printing'); }, 1600);
    });
  }

  /* ---------- clock + sky ---------- */
  function tick() {
    if (!svg) return;
    var now = new Date(), tod = timeOfDay(now), sky = SKY[tod];
    if (stage) stage.setAttribute('data-tod', tod);
    var s0 = svg.querySelector('#sky0'), s1 = svg.querySelector('#sky1');
    if (s0) s0.setAttribute('stop-color', sky[0]);
    if (s1) s1.setAttribute('stop-color', sky[1]);
    var hours = now.getHours() % 12 + now.getMinutes() / 60, mins = now.getMinutes();
    var clocks = svg.querySelectorAll('.clock');
    for (var i = 0; i < clocks.length; i++) {
      var c = clocks[i], cx = c.getAttribute('data-cx'), cy = c.getAttribute('data-cy');
      c.querySelector('.hh').setAttribute('transform', 'rotate(' + (hours * 30) + ' ' + cx + ' ' + cy + ')');
      c.querySelector('.mh').setAttribute('transform', 'rotate(' + (mins * 6) + ' ' + cx + ' ' + cy + ')');
    }
  }

  /* ---------- input ---------- */
  function init(svgEl, stageEl, h) {
    svg = svgEl; stage = stageEl; handlers = h || {};
    svg.addEventListener('click', function (e) {
      if (suppressClick) { suppressClick = false; return; }
      var g = e.target.closest('[data-sid]');
      if (g) { handlers.onStaff && handlers.onStaff(g.getAttribute('data-sid')); return; }
      var p = e.target.closest('[data-did]');
      if (p) { handlers.onRoom && handlers.onRoom(p.getAttribute('data-did')); return; }
      handlers.onBlank && handlers.onBlank();
    });
    svg.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var g = e.target.closest('[data-sid]'), p = e.target.closest('[data-did]');
      if (g) { e.preventDefault(); handlers.onStaff && handlers.onStaff(g.getAttribute('data-sid')); }
      else if (p) { e.preventDefault(); handlers.onRoom && handlers.onRoom(p.getAttribute('data-did')); }
    });
    svg.addEventListener('pointerdown', function (e) {
      if (!isZoomed() || e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, cam: { x: cam.x, y: cam.y, w: cam.w, h: cam.h }, moved: false, id: e.pointerId };
    });
    svg.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      if (!drag.moved) { drag.moved = true; try { svg.setPointerCapture(drag.id); } catch (err) { } stage.classList.add('dragging'); if (handlers.onDrag) handlers.onDrag(); }
      var k = drag.cam.w / (svg.getBoundingClientRect().width || 1);
      cam = clampCam({ x: drag.cam.x - dx * k, y: drag.cam.y - dy * k, w: drag.cam.w, h: drag.cam.h });
      applyCam(cam);
    });
    function end() { if (drag && drag.moved) suppressClick = true; drag = null; stage.classList.remove('dragging'); }
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
    if (window.ResizeObserver) new ResizeObserver(sizeSvg).observe(svg.parentNode); else window.addEventListener('resize', sizeSvg);
    svg.parentNode.addEventListener('scroll', function () { if (handlers.onScroll) handlers.onScroll(); }, { passive: true });
    setInterval(tick, 30000);
  }
  function clientPoint(id) {
    var p = layout.staff[id]; if (!p || !svg.getScreenCTM) return null;
    var pt = svg.createSVGPoint(); pt.x = p.cx; pt.y = p.top + 8;
    var m = svg.getScreenCTM(); if (!m) return null;
    var r = pt.matrixTransform(m);
    return { x: r.x, y: r.y };
  }

  CO.scene = {
    init: init, render: render, setBusy: setBusy, bubble: bubble, clearBubbles: clearBubbles,
    fly: fly, flyToPrinter: flyToPrinter, focusStaff: focusStaff, focusRoom: focusRoom, fitAll: fitAll,
    zoom: zoom, isZoomed: isZoomed, clientPoint: clientPoint, has: function (id) { return !!layout.staff[id]; },
    tick: tick, scale: function () { return svg.getBoundingClientRect().width / ((cam || full).w || 1); }
  };
})();
