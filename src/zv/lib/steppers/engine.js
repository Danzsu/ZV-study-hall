// Drawing engine of the algorithm steppers. A stepper is a plain object: `run(params, R)` records
// frames with R.frame({ scene, line, msg, vars, stats }); a scene is a list of panels.
// layoutPanel() turns a panel into virtual SVG nodes, scene.js puts those into the page.

/* ------------------------------ segédek ------------------------------ */
export var util = {};
var U = util;
U.clone = function (o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); };
U.esc = function (s) {
  return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
};
U.chip = function (v, s) { return '<span class="chip' + (s ? ' s-' + s : '') + '">' + U.esc(v) + '</span>'; };
U.range = function (a, b) { var r = []; for (var i = a; i <= b; i++) r.push(i); return r; };
U.parseNums = function (str) {
  if (Array.isArray(str)) return str.slice();
  var parts = String(str).trim().split(/[\s,;]+/).filter(function (x) { return x.length; });
  var nums = parts.map(Number);
  if (parts.length && nums.every(function (x) { return isFinite(x); })) return nums;
  return parts;
};
U.parseList = function (str) {
  if (Array.isArray(str)) return str.slice();
  return String(str).trim().split(/[\s,;]+/).filter(function (x) { return x.length; });
};
U.int = function (str, name) {
  var n = Number(String(str).trim());
  if (!isFinite(n) || Math.floor(n) !== n) throw new Error((name || 'Az érték') + ' egész szám legyen.');
  return n;
};
U.num = function (str, name) {
  var n = Number(String(str).trim().replace(',', '.'));
  if (!isFinite(n)) throw new Error((name || 'Az érték') + ' szám legyen.');
  return n;
};
/* csúcsok körben: ids -> {id:{x,y}} */
U.circle = function (ids, cx, cy, r, start) {
  var pos = {}, n = ids.length;
  start = (start === undefined) ? -Math.PI / 2 : start;
  ids.forEach(function (id, i) {
    var a = start + 2 * Math.PI * i / n;
    pos[id] = { x: Math.round(cx + r * Math.cos(a)), y: Math.round(cy + r * Math.sin(a)) };
  });
  return pos;
};
/* élek szövegből: "A-B:4, B>C:2" ('-' irányítatlan, '>' irányított), súly elhagyható */
U.parseEdges = function (str) {
  var edges = [], nodes = [], seen = {};
  String(str).split(/[,;\n]+/).forEach(function (tok) {
    tok = tok.trim(); if (!tok) return;
    var m = tok.match(/^([^\s:>\-]+)\s*(-|>|->)\s*([^\s:>\-]+)\s*(?::\s*(-?[\d.]+))?$/);
    if (!m) throw new Error('Nem értelmezhető él: „' + tok + '” (minta: A-B:4 vagy A>B:4)');
    var u = m[1], v = m[3];
    [u, v].forEach(function (x) { if (!seen[x]) { seen[x] = 1; nodes.push(x); } });
    edges.push({ u: u, v: v, w: m[4] === undefined ? null : Number(m[4]), dir: m[2] !== '-' });
  });
  return { nodes: nodes, edges: edges };
};

/* ------------------------------ felvevő ------------------------------ */
function Recorder() { this.frames = []; }
Recorder.prototype.frame = function (f) {
  f = f || {};
  this.frames.push(U.clone({
    scene: f.scene || [], line: f.line === undefined ? null : f.line, msg: f.msg || '',
    vars: f.vars || null, stats: f.stats || null
  }));
  if (this.frames.length > 4000) throw new Error('Túl sok lépés (több mint 4000) – válassz kisebb bemenetet.');
};
export function runStepper(def, params) {
  var R = new Recorder();
  def.run(U.clone(params || {}), R);
  if (!R.frames.length) throw new Error('Az animáció nem adott egyetlen lépést sem.');
  return R.frames;
};

/* ------------------------------ vnode ------------------------------ */
function h(t, a, c, k) {
  var vn = { t: t, a: a || {}, k: k };
  if (Array.isArray(c)) vn.c = c; else if (c !== undefined && c !== null) vn.x = String(c);
  return vn;
}
function tw(s, size) { // becsült szövegszélesség
  s = String(s === null || s === undefined ? '' : s);
  var w = 0;
  for (var i = 0; i < s.length; i++) {
    var ch = s[i];
    w += /[il.,:;|!'1]/.test(ch) ? 0.36 : /[mwMW]/.test(ch) ? 0.9 : /[A-ZÁÉÍÓÖŐÚÜŰ]/.test(ch) ? 0.68 : /[0-9]/.test(ch) ? 0.6 : 0.56;
  }
  return w * (size || 15);
}
U.textW = tw;
function bbox() { return { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }; }
function grow(b, x0, y0, x1, y1) {
  if (x0 < b.x0) b.x0 = x0; if (y0 < b.y0) b.y0 = y0; if (x1 > b.x1) b.x1 = x1; if (y1 > b.y1) b.y1 = y1;
}
function sc(s) { return s ? ' s-' + s : ''; }
function txtCls(s) { return (s === 'dim' || s === 'del') ? 't-dim' : (s === 'red' || s === 'black') ? 't-w' : ''; }
function str(v) { return (v === null || v === undefined) ? '' : String(v); }

var R = {};

/* ------------------------------ tömb ------------------------------ */
R.array = function (p) {
  var items = (p.items || []).map(function (it, i) {
    if (it !== null && typeof it === 'object' && !Array.isArray(it)) return { v: it.v, k: it.k, s: it.s, sub: it.sub, sup: it.sup };
    return { v: it };
  });
  var n = items.length, base = (p.base === undefined) ? 1 : p.base;
  var st = p.states || {};
  items.forEach(function (it, i) { if (!it.s && st[i + base]) it.s = st[i + base]; });
  var fs = p.fontSize || 16;
  var maxL = 0; items.forEach(function (it) { maxL = Math.max(maxL, tw(it.v, fs)); });
  var W = p.cellW || Math.max(38, Math.ceil(maxL + 16)), H = p.cellH || 38, gap = (p.gap === undefined) ? 4 : p.gap;
  var gaps = {}; (p.gaps || []).forEach(function (g) { gaps[g] = (gaps[g] || 0) + 14; });
  var xs = [], x = 0;
  for (var i = 0; i < n; i++) { xs.push(x); x += W + gap + (gaps[i + base] || 0); }
  var xAt = function (idx) { // idx bázis szerint, lehet n+base is (a tömb mögött)
    var j = idx - base;
    if (j < 0) return -(W + gap) * (-j);
    if (j >= n) return (n ? xs[n - 1] : 0) + (W + gap) * (j - n + 1);
    return xs[j];
  };
  var bars = !!p.bars, BH = p.barH || 130, vmax = 1, vmin = 0;
  if (bars) items.forEach(function (it) { var v = Number(it.v); if (isFinite(v)) { vmax = Math.max(vmax, v); vmin = Math.min(vmin, v); } });
  var top = 0, cellTop = 0;
  var vn = [], b = bbox();
  // pointerek sorai
  var ptrs = (p.ptrs || []).slice();
  var topRows = {}, botRows = {};
  var hasSub = items.some(function (it) { return it.sub !== undefined && it.sub !== null && it.sub !== ''; });
  var showIdx = p.showIdx !== false;
  var idxY = (bars ? BH : H) + (hasSub ? 32 : 16);
  var ranges = p.ranges || [];
  var bodyBottom = idxY + (showIdx ? 4 : -10);
  // cellák
  items.forEach(function (it, i) {
    var k = (it.k !== undefined && it.k !== null) ? 'i' + it.k : 'p' + i;
    var cls = 'sh-n' + sc(it.v === null || it.v === undefined || it.v === '' ? (it.s || 'empty') : it.s);
    var kids = [];
    if (bars) {
      var v = Number(it.v), hh = isFinite(v) ? 10 + (v - vmin) / ((vmax - vmin) || 1) * (BH - 26) : 0;
      kids.push(h('rect', { x: 0, y: BH - hh, width: W, height: hh, rx: 4, 'class': cls }, null, 'r'));
      kids.push(h('text', { x: W / 2, y: BH - hh - 5, 'text-anchor': 'middle', 'font-size': fs - 1, 'font-weight': 600, 'class': txtCls(it.s) === 't-w' ? '' : txtCls(it.s) }, str(it.v), 't'));
    } else {
      kids.push(h('rect', { x: 0, y: 0, width: W, height: H, rx: 5, 'class': cls }, null, 'r'));
      kids.push(h('text', { x: W / 2, y: H / 2 + fs * 0.36, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 600, 'class': txtCls(it.s) }, str(it.v), 't'));
    }
    if (hasSub) kids.push(h('text', { x: W / 2, y: (bars ? BH : H) + 15, 'text-anchor': 'middle', 'font-size': 12, 'class': 't-acc' }, str(it.sub), 's'));
    vn.push(h('g', { tx: xs[i], ty: cellTop }, kids, k));
    grow(b, xs[i], bars ? 0 : 0, xs[i] + W, bars ? BH : H);
  });
  if (!n) { vn.push(h('text', { x: 0, y: H / 2 + 5, 'font-size': 14, 'class': 't-mut' }, p.empty || '(üres)', 'empty')); grow(b, 0, 0, 120, H); }
  // indexek
  if (showIdx) items.forEach(function (it, i) {
    vn.push(h('text', { x: xs[i] + W / 2, y: idxY, 'text-anchor': 'middle', 'font-size': 12, 'class': 't-mut' }, String(i + (p.indexFrom === undefined ? base : p.indexFrom)), 'ix' + i));
  });
  grow(b, 0, 0, 1, bodyBottom);
  // tartományok (zárójelek alul)
  ranges.forEach(function (rg, ri) {
    var x0 = xAt(rg.from), x1 = xAt(rg.to) + W, y = bodyBottom + 6 + (rg.row || 0) * 22;
    var cls = 'rng' + sc(rg.s);
    var key = 'rg' + (rg.k !== undefined ? rg.k : ri);
    vn.push(h('g', {}, [
      h('path', { d: 'M' + (x0 + 2) + ' ' + y + ' v6 H' + (x1 - 2) + ' v-6', 'class': cls }, null, 'p'),
      rg.label ? h('text', { x: (x0 + x1) / 2, y: y + 20, 'text-anchor': 'middle', 'font-size': 13, 'class': 't-mut' }, rg.label, 't') : null
    ].filter(Boolean), key));
    grow(b, x0, y, x1, y + 24);
    if (rg.label) { var lw = tw(rg.label, 13); grow(b, (x0 + x1) / 2 - lw / 2, y, (x0 + x1) / 2 + lw / 2, y + 24); }
  });
  // mutatók
  ptrs.forEach(function (pt, pi) {
    var side = pt.side === 'bottom' ? 'bottom' : 'top';
    var rows = side === 'top' ? topRows : botRows;
    var row = rows[pt.i] || 0; rows[pt.i] = row + 1;
    var cx = xAt(pt.i) + W / 2;
    var key = 'pt' + (pt.k !== undefined ? pt.k : pt.label);
    var kids;
    if (side === 'top') {
      var ty = -10 - row * 18 - (bars ? 8 : 0);
      kids = [h('text', { x: 0, y: ty - 4, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, 'class': 't-acc' }, pt.label, 't'),
              row === 0 ? h('path', { d: 'M0 ' + (ty + 1) + ' L0 ' + (bars ? -11 : -3), 'class': 'ptr' }, null, 'l') : null,
              row === 0 ? h('path', { d: bars ? 'M-4 -14 L0 -9 L4 -14 Z' : 'M-4 -6 L0 -1 L4 -6 Z', 'class': 'ptrh' }, null, 'h') : null].filter(Boolean);
      grow(b, cx - 20, ty - 18, cx + 20, 0);
    } else {
      var rrows = 0; ranges.forEach(function (rg) { rrows = Math.max(rrows, (rg.row || 0) + 1); });
      var by = bodyBottom + 16 + row * 18 + (rrows ? rrows * 22 + 8 : 0);
      kids = [h('text', { x: 0, y: by, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, 'class': 't-acc' }, '↑' + pt.label, 't')];
      grow(b, cx - 20, by - 14, cx + 20, by + 4);
    }
    vn.push(h('g', { tx: cx, ty: 0 }, kids, key));
  });
  return { vn: vn, bb: b };
};

/* ------------------------------ lista (sor, verem) ------------------------------ */
R.list = function (p) {
  var items = (p.items || []).map(function (it) {
    if (it !== null && typeof it === 'object') return { v: it.v, k: it.k, s: it.s };
    return { v: it };
  });
  var fs = p.fontSize || 16, vert = p.dir === 'v';
  var maxL = 0; items.forEach(function (it) { maxL = Math.max(maxL, tw(it.v, fs)); });
  var W = p.cellW || Math.max(36, Math.ceil(maxL + 16)), H = p.cellH || 34, gap = 5;
  var occ = {}, vn = [], b = bbox();
  items.forEach(function (it, i) {
    var base = (it.k !== undefined && it.k !== null) ? 'k' + it.k : 'v' + str(it.v);
    occ[base] = (occ[base] || 0) + 1;
    var key = base + '#' + occ[base];
    var x = vert ? 0 : i * (W + gap), y = vert ? i * (H + gap) : 0;
    vn.push(h('g', { tx: x, ty: y }, [
      h('rect', { x: 0, y: 0, width: W, height: H, rx: 5, 'class': 'sh-n' + sc(it.s) }, null, 'r'),
      h('text', { x: W / 2, y: H / 2 + fs * 0.36, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 600, 'class': txtCls(it.s) }, str(it.v), 't')
    ], key));
    grow(b, x, y, x + W, y + H);
  });
  if (!items.length) {
    vn.push(h('text', { x: 0, y: H / 2 + 5, 'font-size': 14, 'class': 't-mut' }, p.empty || '(üres)', 'empty'));
    grow(b, 0, 0, 70, H);
  }
  if (p.style === 'queue' && items.length) {
    if (vert) {
      vn.push(h('text', { x: W + 8, y: H / 2 + 5, 'font-size': 12, 'class': 't-mut' }, '← eleje', 'qf'));
      grow(b, 0, 0, W + 56, 1);
    } else {
      var qx1 = (items.length - 1) * (W + gap) + W;
      vn.push(h('text', { x: -6, y: H / 2 + 4, 'text-anchor': 'end', 'font-size': 12, 'class': 't-mut' }, 'eleje', 'qf'));
      vn.push(h('text', { x: qx1 + 6, y: H / 2 + 4, 'font-size': 12, 'class': 't-mut' }, 'vége', 'qb'));
      grow(b, -40, 0, qx1 + 38, H);
    }
  }
  if (p.style === 'stack' && items.length) {
    // a verem teteje: vízszintesen a jobb szél, függőlegesen a felső elem
    if (vert) { vn.push(h('text', { x: W + 8, y: H / 2 + 5, 'font-size': 12, 'class': 't-mut' }, '← teteje', 'st')); grow(b, 0, 0, W + 62, 1); }
    else { vn.push(h('text', { x: (items.length - 1) * (W + gap) + W / 2, y: H + 15, 'text-anchor': 'middle', 'font-size': 12, 'class': 't-mut' }, '↑ teteje', 'st')); grow(b, 0, 0, 1, H + 18); }
  }
  return { vn: vn, bb: b };
};

/* ------------------------------ közös: csúcs-jelölők ------------------------------ */
function markVN(marks, pos, r) {
  var out = [], cnt = {};
  (marks || []).forEach(function (m, i) {
    var P = pos[m.node]; if (!P) return;
    var ck = m.node + '|' + (m.pos || 'l');
    var c = cnt[ck] || 0; cnt[ck] = c + 1;
    var pos2 = m.pos || 'l', dx, dy, anc, lx, ly;
    if (pos2 === 'r') { dx = r + 8; dy = -(r + 6) - c * 16; anc = 'start'; lx = r * 0.62; ly = -r * 0.62; }
    else if (pos2 === 'b') { dx = 0; dy = r + 30 + c * 16; anc = 'middle'; lx = 0; ly = r; }
    else { dx = -(r + 8); dy = -(r + 6) - c * 16; anc = 'end'; lx = -r * 0.62; ly = -r * 0.62; }
    out.push(h('g', { tx: P.x, ty: P.y }, [
      h('text', { x: dx, y: dy, 'text-anchor': anc, 'font-size': 14, 'font-weight': 700, 'class': 'halo ' + (m.s === 'bad' ? 't-bad' : 't-acc') }, m.label, 't'),
      c === 0 ? h('path', { d: 'M' + (dx + (anc === 'end' ? 1 : anc === 'start' ? -1 : 0)) + ' ' + (pos2 === 'b' ? dy - 13 : dy + 2) + ' L' + lx + ' ' + ly, 'class': 'ptr' }, null, 'l') : null
    ].filter(Boolean), 'mk' + (m.k !== undefined ? m.k : m.label)));
  });
  return out;
}

/* ------------------------------ fa ------------------------------ */
R.tree = function (p) {
  var N = p.nodes || {}, root = p.root, vn = [], b = bbox(), pos = {};
  var multi = p.kind === 'multi';
  var fs = p.fontSize || 15;
  var edgesVN = [], nodesVN = [];
  if (!multi) {
    var r = p.r || 19, dx = p.dx || Math.max(44, 2 * r + 8), dy = p.dy || 62, slot = 0;
    // csúcsszélesség hosszú címkéhez
    var nodeW = function (nd) { var w = tw(nd.label, fs) + 14; return Math.max(2 * r, w); };
    var maxW = 2 * r; Object.keys(N).forEach(function (id) { maxW = Math.max(maxW, nodeW(N[id])); });
    if (maxW > 2 * r) dx = Math.max(dx, maxW + 8);
    var depthMax = 0;
    var walk = function (id, d) {
      if (id === null || id === undefined || !N[id]) {
        if (p.nil) { slot++; }
        return;
      }
      var nd = N[id];
      walk(nd.l, d + 1);
      pos[id] = { x: slot * dx, y: d * dy, d: d };
      slot++;
      walk(nd.r, d + 1);
      if (d > depthMax) depthMax = d;
    };
    if (p.nil) {
      // NIL-ekkel: a levelek is kapnak helyet
      slot = 0;
      var walkN = function (id, d, par, side) {
        if (id === null || id === undefined || !N[id]) {
          var key = 'nil' + par + side;
          pos[key] = { x: slot * dx * 0.62, y: d * dy, d: d, nil: true, par: par }; slot++;
          return;
        }
        var nd = N[id];
        walkN(nd.l, d + 1, id, 'L');
        pos[id] = { x: slot * dx * 0.62, y: d * dy, d: d }; slot++;
        walkN(nd.r, d + 1, id, 'R');
      };
      if (root !== null && root !== undefined && N[root]) walkN(root, 0, 'root', '');
    } else if (p.compact && root !== null && root !== undefined && N[root]) {
      // kompakt elrendezés: a részfákat kontúrjaik alapján toljuk egymáshoz
      var rel = {};
      var tidy = function (id, d) {
        var nd = N[id], L = (nd.l !== null && nd.l !== undefined && N[nd.l]) ? tidy(nd.l, d + 1) : null, Rr = (nd.r !== null && nd.r !== undefined && N[nd.r]) ? tidy(nd.r, d + 1) : null;
        if (d > depthMax) depthMax = d;
        var lc = [0], rc = [0], i2;
        if (L && Rr) {
          var sh = dx;
          for (i2 = 0; i2 < Math.min(L.rc.length, Rr.lc.length); i2++) sh = Math.max(sh, dx + L.rc[i2] - Rr.lc[i2]);
          rel[nd.l] = -sh / 2; rel[nd.r] = sh / 2;
          for (i2 = 0; i2 < Math.max(L.lc.length, Rr.lc.length); i2++) {
            var a1 = i2 < L.lc.length ? L.lc[i2] - sh / 2 : Infinity, a2 = i2 < Rr.lc.length ? Rr.lc[i2] + sh / 2 : Infinity;
            var b1 = i2 < L.rc.length ? L.rc[i2] - sh / 2 : -Infinity, b2 = i2 < Rr.rc.length ? Rr.rc[i2] + sh / 2 : -Infinity;
            lc.push(Math.min(a1, a2)); rc.push(Math.max(b1, b2));
          }
        } else if (L || Rr) {
          var C = L || Rr, off = (L ? -1 : 1) * dx / 2;
          rel[L ? nd.l : nd.r] = off;
          for (i2 = 0; i2 < C.lc.length; i2++) { lc.push(C.lc[i2] + off); rc.push(C.rc[i2] + off); }
        }
        return { lc: lc, rc: rc };
      };
      tidy(root, 0);
      var place2 = function (id, x, d) {
        pos[id] = { x: x, y: d * dy, d: d };
        var nd = N[id];
        if (nd.l !== null && nd.l !== undefined && N[nd.l]) place2(nd.l, x + rel[nd.l], d + 1);
        if (nd.r !== null && nd.r !== undefined && N[nd.r]) place2(nd.r, x + rel[nd.r], d + 1);
      };
      place2(root, 0, 0);
    } else if (root !== null && root !== undefined && N[root]) walk(root, 0);
    // élek
    Object.keys(pos).forEach(function (id) {
      var P = pos[id];
      if (P.nil) {
        var Q = pos[P.par];
        edgesVN.push(h('line', { x1: Q.x, y1: Q.y, x2: P.x, y2: P.y - 7, 'class': 'ed s-dim' }, null, 'e' + id));
        nodesVN.push(h('g', { tx: P.x, ty: P.y }, [
          h('rect', { x: -9, y: -7, width: 18, height: 14, rx: 2, 'class': 'sh-n s-black' }, null, 'r'),
          h('text', { x: 0, y: 3.5, 'text-anchor': 'middle', 'font-size': 8, 'class': 't-w' }, 'NIL', 't')], id));
        grow(b, P.x - 10, P.y - 8, P.x + 10, P.y + 8);
        return;
      }
      var nd = N[id];
      ['l', 'r'].forEach(function (side) {
        var c = nd[side];
        if (c !== null && c !== undefined && pos[c]) {
          var C = pos[c];
          edgesVN.push(h('line', { x1: P.x, y1: P.y, x2: C.x, y2: C.y, 'class': 'ed' + sc(N[c].es) }, null, 'e' + c));
          if (N[c].el) edgesVN.push(h('text', { x: (P.x + C.x) / 2 + (side === 'l' ? -8 : 8), y: (P.y + C.y) / 2, 'text-anchor': side === 'l' ? 'end' : 'start', 'font-size': 12, 'class': 't-mut halo' }, N[c].el, 'el' + c));
        }
      });
    });
    Object.keys(N).forEach(function (id) {
      var P = pos[id]; if (!P) return;
      var nd = N[id], w = nodeW(nd), circ = w <= 2 * r + 0.5;
      var col = nd.c === 'red' || nd.c === 'black' ? nd.c : null;
      var cls = 'sh-n' + sc(col || nd.s) + (nd.bold ? ' bold' : '');
      var kids = [];
      if (col && nd.s) kids.push(circ ? h('circle', { cx: 0, cy: 0, r: r + 5, 'class': 'ed s-' + nd.s }, null, 'ring') : h('rect', { x: -w / 2 - 5, y: -r - 5, width: w + 10, height: 2 * r + 10, rx: 8, 'class': 'ed s-' + nd.s }, null, 'ring'));
      kids.push(circ ? h('circle', { cx: 0, cy: 0, r: r, 'class': cls }, null, 'c') : h('rect', { x: -w / 2, y: -r, width: w, height: 2 * r, rx: 8, 'class': cls }, null, 'c'));
      kids.push(h('text', { x: 0, y: fs * 0.36, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 600, 'class': col ? 't-w' : txtCls(nd.s) }, str(nd.label), 't'));
      if (nd.sub !== undefined && nd.sub !== null && nd.sub !== '') kids.push(h('text', { x: 0, y: r + 15, 'text-anchor': 'middle', 'font-size': 12, 'class': 't-acc halo' }, str(nd.sub), 's'));
      if (nd.tag !== undefined && nd.tag !== null && nd.tag !== '') kids.push(h('text', { x: w / 2 + 5, y: -r + 4, 'font-size': 12, 'class': 't-mut halo' }, str(nd.tag), 'g'));
      nodesVN.push(h('g', { tx: P.x, ty: P.y }, kids, 'n' + id));
      grow(b, P.x - w / 2 - 6, P.y - r - 6, P.x + w / 2 + 6, P.y + r + (nd.sub !== undefined && nd.sub !== '' && nd.sub !== null ? 20 : 6));
      if (nd.tag) grow(b, P.x, P.y, P.x + w / 2 + 10 + tw(nd.tag, 12), P.y);
    });
    var R0 = r;
    // lebegő (még be nem szúrt) csúcsok
    (p.float || []).forEach(function (f, i) {
      var A = (f.at !== undefined && f.at !== null && pos[f.at]) ? pos[f.at] : null;
      var x = A ? A.x + (f.dx === undefined ? 46 : f.dx) : (f.x === undefined ? -60 : f.x);
      var y = A ? A.y + (f.dy === undefined ? -34 : f.dy) : (f.y === undefined ? 0 : f.y);
      var col = f.c === 'red' || f.c === 'black' ? f.c : null;
      nodesVN.push(h('g', { tx: x, ty: y }, [
        h('circle', { cx: 0, cy: 0, r: R0, 'class': 'sh-n' + sc(col || f.s || 'new') + ' bold' }, null, 'c'),
        h('text', { x: 0, y: fs * 0.36, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 600, 'class': col ? 't-w' : '' }, str(f.label), 't')
      ], 'n' + f.id));
      pos[f.id] = { x: x, y: y };
      grow(b, x - R0 - 4, y - R0 - 4, x + R0 + 4, y + R0 + 4);
    });
    vn = edgesVN.concat(nodesVN).concat(markVN(p.marks, pos, r));
    (p.marks || []).forEach(function (m) { var P = pos[m.node]; if (!P) return; var lw = tw(m.label, 14); if (m.pos === 'r') grow(b, P.x, P.y - r - 24, P.x + r + 12 + lw, P.y); else if (m.pos === 'b') grow(b, P.x - lw / 2, P.y, P.x + lw / 2, P.y + r + 36); else grow(b, P.x - r - 12 - lw, P.y - r - 24, P.x, P.y); });
  } else {
    // többkulcsos csúcsok (2-3 fa, B-fa)
    var cw0 = p.cellW || 0;
    var maxKL = 0;
    Object.keys(N).forEach(function (id) { (N[id].keys || [N[id].label]).forEach(function (k) { maxKL = Math.max(maxKL, tw(k, fs)); }); });
    var cw = cw0 || Math.max(30, Math.ceil(maxKL + 14)), hh = 32, ddy = p.dy || 70, hg = p.hgap || 14;
    var boxW = function (nd) { var k = nd.keys ? nd.keys.length : 1; return Math.max(cw, k * cw); };
    var subW = {};
    var measure = function (id) {
      var nd = N[id]; if (!nd) return 0;
      var ch = (nd.ch || []).filter(function (c) { return N[c]; });
      var cwid = 0;
      ch.forEach(function (c, i) { cwid += measure(c) + (i ? hg : 0); });
      subW[id] = Math.max(boxW(nd), cwid);
      return subW[id];
    };
    var place = function (id, x0, d) {
      var nd = N[id]; if (!nd) return;
      var w = subW[id], bw = boxW(nd);
      pos[id] = { x: x0 + w / 2, y: d * ddy, w: bw };
      var ch = (nd.ch || []).filter(function (c) { return N[c]; });
      var cwid = 0; ch.forEach(function (c, i) { cwid += subW[c] + (i ? hg : 0); });
      var x = x0 + (w - cwid) / 2;
      ch.forEach(function (c) { place(c, x, d + 1); x += subW[c] + hg; });
    };
    var roots = Array.isArray(root) ? root : (root !== null && root !== undefined ? [root] : []);
    var xr = 0;
    roots.forEach(function (rt) { if (!N[rt]) return; measure(rt); place(rt, xr, 0); xr += subW[rt] + 30; });
    Object.keys(pos).forEach(function (id) {
      var nd = N[id], P = pos[id], bw = P.w;
      var ch = (nd.ch || []).filter(function (c) { return pos[c]; });
      var nk = nd.keys ? nd.keys.length : 1;
      ch.forEach(function (c, i) {
        var ox = (ch.length === nk + 1) ? (P.x - bw / 2 + i * (bw / nk)) : (ch.length > 1 ? P.x - bw / 2 + 6 + i * (bw - 12) / (ch.length - 1) : P.x);
        if (ch.length === nk + 1) ox = P.x - bw / 2 + i * cw;
        var C = pos[c];
        edgesVN.push(h('line', { x1: ox, y1: P.y + hh / 2, x2: C.x, y2: C.y - hh / 2, 'class': 'ed' + sc(N[c].es) }, null, 'e' + c));
      });
      var keys = nd.keys || [nd.label];
      var kids = [h('rect', { x: -bw / 2, y: -hh / 2, width: bw, height: hh, rx: 6, 'class': 'sh-n' + sc(nd.s) + (nd.bold ? ' bold' : '') }, null, 'box')];
      keys.forEach(function (k, j) {
        var ks = nd.ks && nd.ks[j];
        var x0 = -bw / 2 + j * (bw / keys.length);
        if (ks) kids.push(h('rect', { x: x0 + 2, y: -hh / 2 + 2, width: bw / keys.length - 4, height: hh - 4, rx: 4, 'class': 'sh-n s-' + ks }, null, 'kb' + j));
        if (j > 0) kids.push(h('line', { x1: x0, y1: -hh / 2, x2: x0, y2: hh / 2, 'class': 'ed' }, null, 'sep' + j));
        kids.push(h('text', { x: x0 + bw / keys.length / 2, y: fs * 0.36, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 600, 'class': txtCls(ks || nd.s) }, str(k), 'k' + j));
      });
      if (nd.sub !== undefined && nd.sub !== null && nd.sub !== '') kids.push(h('text', { x: 0, y: hh / 2 + 14, 'text-anchor': 'middle', 'font-size': 12, 'class': 't-acc halo' }, str(nd.sub), 's'));
      nodesVN.push(h('g', { tx: P.x, ty: P.y }, kids, 'n' + id));
      grow(b, P.x - bw / 2 - 4, P.y - hh / 2 - 4, P.x + bw / 2 + 4, P.y + hh / 2 + (nd.sub ? 18 : 4));
    });
    (p.float || []).forEach(function (f) {
      var A = (f.at !== undefined && f.at !== null && pos[f.at]) ? pos[f.at] : null;
      var keys = f.keys || [f.label];
      var bw = Math.max(cw, keys.length * cw);
      var x = A ? A.x + (f.dx === undefined ? A.w / 2 + bw / 2 + 16 : f.dx) : (f.x === undefined ? -bw : f.x);
      var y = A ? A.y + (f.dy === undefined ? -hh - 8 : f.dy) : (f.y === undefined ? 0 : f.y);
      var kids = [h('rect', { x: -bw / 2, y: -hh / 2, width: bw, height: hh, rx: 6, 'class': 'sh-n' + sc(f.s || 'new') + ' bold' }, null, 'box')];
      keys.forEach(function (k, j) {
        var x0 = -bw / 2 + j * (bw / keys.length);
        if (j > 0) kids.push(h('line', { x1: x0, y1: -hh / 2, x2: x0, y2: hh / 2, 'class': 'ed' }, null, 'sep' + j));
        kids.push(h('text', { x: x0 + bw / keys.length / 2, y: fs * 0.36, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 600 }, str(k), 'k' + j));
      });
      nodesVN.push(h('g', { tx: x, ty: y }, kids, 'n' + f.id));
      pos[f.id] = { x: x, y: y, w: bw };
      grow(b, x - bw / 2 - 4, y - hh / 2 - 4, x + bw / 2 + 4, y + hh / 2 + 4);
    });
    vn = edgesVN.concat(nodesVN).concat(markVN(p.marks, pos, hh / 2 + 4));
    (p.marks || []).forEach(function (m) { var P = pos[m.node]; if (P) grow(b, P.x - 60 - tw(m.label, 14), P.y - hh - 20, P.x, P.y); });
  }
  if (!Object.keys(pos).length) { vn.push(h('text', { x: 0, y: 0, 'font-size': 14, 'class': 't-mut' }, p.empty || '(üres fa)', 'empty')); grow(b, 0, -14, 100, 6); }
  return { vn: vn, bb: b };
};

/* ------------------------------ gráf ------------------------------ */
var EDGE_STATES = ['normal', 'active', 'tree', 'ok', 'cmp', 'hl', 'dim', 'back', 'bad', 'fwd', 'cross', 'match', 'path', 'new', 'visit', 'red', 'done', 'swap', 'pivot'];
R.graph = function (p) {
  var nodes = p.nodes || [], edges = p.edges || [], vn = [], b = bbox();
  var r0 = p.r || 19, fs = p.fontSize || 15, pos = {};
  nodes.forEach(function (n) { pos[n.id] = { x: n.x, y: n.y, r: n.r || r0 }; });
  var uid = 'g' + (p.id || 'x').replace(/[^a-zA-Z0-9]/g, '');
  var used = {};
  var edVN = [], lbVN = [], ndVN = [], labelSpots = [];
  var keyCnt = {};
  edges.forEach(function (e, i) {
    var A = pos[e.u], B = pos[e.v]; if (!A || !B) return;
    var dir = e.dir !== undefined ? e.dir : !!p.directed;
    var s = e.s || 'normal'; used[s] = 1;
    var dx = B.x - A.x, dy = B.y - A.y, L = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / L, uy = dy / L;
    var nx = -uy, ny = ux;
    var base = 'e' + (e.k !== undefined ? e.k : e.u + '_' + e.v);
    keyCnt[base] = (keyCnt[base] || 0) + 1; var key = keyCnt[base] > 1 ? base + '_' + keyCnt[base] : base;
    var cls = 'ed' + sc(e.s) + (e.dashed ? ' dash' : '');
    var attrs = { 'class': cls };
    if (dir) attrs['marker-end'] = 'url(#' + uid + '-' + s + ')';
    if (e.dashed) attrs['stroke-dasharray'] = '6 4';
    var mx, my;
    if (e.bend) {
      var bend = e.bend * L;
      var cx = (A.x + B.x) / 2 + nx * bend, cy = (A.y + B.y) / 2 + ny * bend;
      // a végpontokat a csúcsok peremére húzzuk
      var a1x = cx - A.x, a1y = cy - A.y, l1 = Math.sqrt(a1x * a1x + a1y * a1y) || 1;
      var b1x = cx - B.x, b1y = cy - B.y, l2 = Math.sqrt(b1x * b1x + b1y * b1y) || 1;
      var sx = A.x + a1x / l1 * A.r, sy = A.y + a1y / l1 * A.r;
      var ex = B.x + b1x / l2 * (B.r + (dir ? 3 : 0)), ey = B.y + b1y / l2 * (B.r + (dir ? 3 : 0));
      attrs.d = 'M' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1);
      edVN.push(h('path', attrs, null, key));
      mx = 0.25 * sx + 0.5 * cx + 0.25 * ex; my = 0.25 * sy + 0.5 * cy + 0.25 * ey;
      grow(b, cx - 5, cy - 5, cx + 5, cy + 5);
    } else {
      attrs.x1 = A.x + ux * A.r; attrs.y1 = A.y + uy * A.r;
      attrs.x2 = B.x - ux * (B.r + (dir ? 3 : 0)); attrs.y2 = B.y - uy * (B.r + (dir ? 3 : 0));
      edVN.push(h('line', attrs, null, key));
      mx = (A.x + B.x) / 2; my = (A.y + B.y) / 2;
    }
    var lab = [];
    if (e.w !== undefined && e.w !== null) lab.push(String(e.w));
    if (e.label) lab.push(e.label);
    if (lab.length) {
      var off = e.lo !== undefined ? e.lo : 11;
      var lx = mx + nx * off * (e.bend && e.bend < 0 ? -1 : 1), ly = my + ny * off * (e.bend && e.bend < 0 ? -1 : 1) + 5;
      if (e.lx !== undefined) { lx = mx + e.lx; ly = my + e.ly; }
      // Keresztező átlók feliratai a közös felezőpontnál egymásra kerülnének: a későbbit az éle mentén eltoljuk.
      if (labelSpots.some(function (spot) { return Math.abs(spot.x - lx) < 18 && Math.abs(spot.y - ly) < 16; })) { lx += ux * L / 5; ly += uy * L / 5; }
      labelSpots.push({ x: lx, y: ly });
      lbVN.push(h('text', { x: lx, y: ly, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 600, 'class': 'halo' + (e.s === 'dim' ? ' t-dim' : '') }, lab.join(' '), 'l' + key));
      grow(b, lx - tw(lab.join(' '), 14) / 2, ly - 14, lx + tw(lab.join(' '), 14) / 2, ly + 4);
    }
  });
  nodes.forEach(function (n) {
    var r = n.r || r0, col = (n.c === 'red' || n.c === 'black') ? n.c : null;
    var kids = [];
    if (col && n.s) kids.push(h('circle', { cx: 0, cy: 0, r: r + 5, 'class': 'ed s-' + n.s }, null, 'ring'));
    if (n.shape === 'rect') {
      var w = Math.max(2 * r, tw(n.label, fs) + 16);
      kids.push(h('rect', { x: -w / 2, y: -r, width: w, height: 2 * r, rx: 7, 'class': 'sh-n' + sc(col || n.s) + (n.bold ? ' bold' : '') }, null, 'c'));
      grow(b, n.x - w / 2, n.y - r, n.x + w / 2, n.y + r);
    } else {
      kids.push(h('circle', { cx: 0, cy: 0, r: r, 'class': 'sh-n' + sc(col || n.s) + (n.bold ? ' bold' : '') }, null, 'c'));
    }
    kids.push(h('text', { x: 0, y: fs * 0.36, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 600, 'class': col ? 't-w' : txtCls(n.s) }, str(n.label === undefined ? n.id : n.label), 't'));
    if (n.sub !== undefined && n.sub !== null && n.sub !== '') {
      var sp = n.subPos || 't', sx = 0, sy = -r - 7, anc = 'middle';
      if (sp === 'b') sy = r + 16; else if (sp === 'r') { sx = r + 5; sy = 5; anc = 'start'; } else if (sp === 'l') { sx = -r - 5; sy = 5; anc = 'end'; }
      kids.push(h('text', { x: sx, y: sy, 'text-anchor': anc, 'font-size': 13, 'font-weight': 600, 'class': 't-acc halo' }, str(n.sub), 's'));
      var sw = tw(n.sub, 13);
      grow(b, n.x + sx - (anc === 'middle' ? sw / 2 : anc === 'end' ? sw : 0), n.y + sy - 13, n.x + sx + (anc === 'middle' ? sw / 2 : anc === 'start' ? sw : 0), n.y + sy + 3);
    }
    ndVN.push(h('g', { tx: n.x, ty: n.y }, kids, 'n' + n.id));
    grow(b, n.x - r - 6, n.y - r - 6, n.x + r + 6, n.y + r + 6);
  });
  var defs = [];
  if (edges.some(function (e) { return e.dir !== undefined ? e.dir : p.directed; })) {
    EDGE_STATES.forEach(function (s) {
      defs.push(h('marker', { id: uid + '-' + s, viewBox: '0 0 10 10', refX: 8.5, refY: 5, markerWidth: 7, markerHeight: 7, markerUnits: 'userSpaceOnUse', orient: 'auto-start-reverse' },
        [h('path', { d: 'M0 0 L10 5 L0 10 z', 'class': 'ah' + (s === 'normal' ? '' : ' s-' + s) }, null, 'p')], 'm' + s));
    });
  }
  // a nyílhegy mérete legyen arányos
  defs.forEach(function (d) { d.a.markerWidth = 11; d.a.markerHeight = 11; });
  vn = [h('defs', {}, defs, 'defs')].concat(edVN, lbVN, ndVN, markVN(p.marks, pos, r0));
  (p.marks || []).forEach(function (m) { var P = pos[m.node]; if (P) grow(b, P.x - r0 - 30 - tw(m.label, 14), P.y - r0 - 24, P.x, P.y); });
  return { vn: vn, bb: b };
};

/* ------------------------------ táblázat ------------------------------ */
R.table = function (p) {
  var rows = p.rows || [], colHead = p.colHead, rowHead = p.rowHead, fs = p.fontSize || 15;
  var nr = rows.length, nc = 0; rows.forEach(function (r) { nc = Math.max(nc, r.length); });
  if (colHead) nc = Math.max(nc, colHead.length);
  var cw = [], i, j;
  for (j = 0; j < nc; j++) {
    var m = colHead ? tw(colHead[j], fs - 1) : 0;
    for (i = 0; i < nr; i++) m = Math.max(m, tw(rows[i][j], fs));
    cw.push(Math.max(p.minW || 34, Math.ceil(m + 16)));
  }
  var rhW = 0;
  if (rowHead) { rowHead.forEach(function (x) { rhW = Math.max(rhW, tw(x, fs - 1)); }); rhW = Math.max(30, Math.ceil(rhW + 16)); }
  if (p.corner) rhW = Math.max(rhW, tw(p.corner, 13) + 14);
  var H = p.cellH || 30, x0 = rhW, y0 = colHead ? H : 0;
  var xs = [x0]; for (j = 0; j < nc; j++) xs.push(xs[j] + cw[j]);
  var vn = [], b = bbox();
  var st = p.states || {}, rs = p.rowStates || {}, cs = p.colStates || {};
  if (colHead) colHead.forEach(function (c, j2) {
    vn.push(h('g', {}, [
      h('rect', { x: xs[j2], y: 0, width: cw[j2], height: H, 'class': 'sh-n' + sc(cs[j2] ? cs[j2] : 'dim') }, null, 'r'),
      h('text', { x: xs[j2] + cw[j2] / 2, y: H / 2 + 5, 'text-anchor': 'middle', 'font-size': fs - 1, 'font-weight': 600, 'class': cs[j2] ? '' : 't-mut' }, str(c), 't')
    ], 'ch' + j2));
  });
  if (rowHead) rowHead.forEach(function (c, i2) {
    vn.push(h('g', {}, [
      h('rect', { x: 0, y: y0 + i2 * H, width: rhW, height: H, 'class': 'sh-n' + sc(rs[i2] ? rs[i2] : 'dim') }, null, 'r'),
      h('text', { x: rhW / 2, y: y0 + i2 * H + H / 2 + 5, 'text-anchor': 'middle', 'font-size': fs - 1, 'font-weight': 600, 'class': rs[i2] ? '' : 't-mut' }, str(c), 't')
    ], 'rh' + i2));
  });
  if (p.corner && (rowHead || colHead)) vn.push(h('text', { x: rhW / 2, y: H / 2 + 5, 'text-anchor': 'middle', 'font-size': 13, 'class': 't-mut' }, p.corner, 'cor'));
  for (i = 0; i < nr; i++) for (j = 0; j < nc; j++) {
    var v = rows[i][j];
    var s = st[i + ',' + j] || null;
    var cls = 'sh-n' + sc(s || (v === undefined ? 'dim' : null));
    vn.push(h('g', {}, [
      h('rect', { x: xs[j], y: y0 + i * H, width: cw[j], height: H, 'class': cls }, null, 'r'),
      h('text', { x: xs[j] + cw[j] / 2, y: y0 + i * H + H / 2 + fs * 0.36, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': s ? 700 : 500, 'class': txtCls(s) }, str(v), 't')
    ], 'c' + i + '_' + j));
  }
  // nyilak (pl. DP-visszafejtés)
  var cc = function (rc) { return { x: xs[rc[1]] + cw[rc[1]] / 2, y: y0 + rc[0] * H + H / 2 }; };
  var aid = 'ta' + (p.id || 'x').replace(/[^a-zA-Z0-9]/g, '');
  var defs = [];
  if ((p.arrows || []).length) defs.push(h('marker', { id: aid, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 9, markerHeight: 9, markerUnits: 'userSpaceOnUse', orient: 'auto' }, [h('path', { d: 'M0 0 L10 5 L0 10 z', 'class': 'ah s-path' }, null, 'p')], 'm'));
  (p.arrows || []).forEach(function (a, k) {
    var A = cc(a.from), B = cc(a.to);
    var dx = B.x - A.x, dy = B.y - A.y, L = Math.sqrt(dx * dx + dy * dy) || 1;
    vn.push(h('line', { x1: A.x + dx / L * 9, y1: A.y + dy / L * 9, x2: B.x - dx / L * 9, y2: B.y - dy / L * 9, 'class': 'ed' + sc(a.s || 'path'), 'marker-end': 'url(#' + aid + ')' }, null, 'ar' + k));
  });
  vn = [h('defs', {}, defs, 'defs')].concat(vn);
  grow(b, 0, 0, xs[nc], y0 + nr * H);
  return { vn: vn, bb: b };
};

/* ------------------------------ hasítótábla ------------------------------ */
R.hash = function (p) {
  var slots = p.slots || [], base = p.base === undefined ? 0 : p.base, fs = p.fontSize || 15;
  var maxL = 0, maxC = 0;
  slots.forEach(function (s) {
    maxL = Math.max(maxL, tw((s.del || s.s === 'del') ? 'TÖRÖLT' : s.v, fs));
    (s.chain || []).forEach(function (c) { maxC = Math.max(maxC, tw(c.v !== undefined ? c.v : c, fs)); });
  });
  var maxIx = 0; slots.forEach(function (s, i) { maxIx = Math.max(maxIx, tw(s.label !== undefined ? s.label : i + base, 13)); });
  var SW = Math.max(p.slotW || 0, 56, Math.ceil(maxL + 18)), CW = Math.max(40, Math.ceil(maxC + 16)), H = 30, gap = 6, ix = Math.max(34, Math.ceil(maxIx + 14));
  var vn = [], b = bbox();
  slots.forEach(function (s, i) {
    var y = i * (H + gap);
    var empty = (s.v === null || s.v === undefined || s.v === '') && !(s.chain && s.chain.length) && !p.chaining;
    var cls = 'sh-n' + sc(s.s || (s.del ? 'del' : (empty ? 'empty' : null)));
    vn.push(h('text', { x: ix - 8, y: y + H / 2 + 5, 'text-anchor': 'end', 'font-size': 13, 'class': 't-mut' }, s.label !== undefined ? String(s.label) : String(i + base), 'ix' + i));
    vn.push(h('g', {}, [
      h('rect', { x: ix, y: y, width: p.chaining ? 22 : SW, height: H, rx: 4, 'class': cls }, null, 'r'),
      p.chaining ? null : h('text', { x: ix + SW / 2, y: y + H / 2 + fs * 0.36, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 600, 'class': (s.del || s.s === 'del') ? 't-dim' : txtCls(s.s) }, s.del ? 'TÖRÖLT' : str(s.v), 't')
    ].filter(Boolean), 's' + i));
    var cx = ix + (p.chaining ? 22 : SW);
    grow(b, 0, y, cx, y + H);
    if (p.chaining) {
      var ch = s.chain || [];
      if (!ch.length) vn.push(h('text', { x: cx + 10, y: y + H / 2 + 5, 'font-size': 13, 'class': 't-mut' }, '∅', 'nil' + i));
      ch.forEach(function (c, j) {
        var v = (c !== null && typeof c === 'object') ? c.v : c, cs = (c !== null && typeof c === 'object') ? c.s : null;
        var k = (c !== null && typeof c === 'object' && c.k !== undefined) ? c.k : v;
        var x = cx + 26 + j * (CW + 26);
        vn.push(h('g', { tx: x, ty: y }, [
          h('path', { d: 'M-24 ' + (H / 2) + ' H-4', 'class': 'ed' }, null, 'a'),
          h('path', { d: 'M-9 ' + (H / 2 - 4) + ' L-3 ' + (H / 2) + ' L-9 ' + (H / 2 + 4) + ' Z', 'class': 'ah' }, null, 'ah'),
          h('rect', { x: 0, y: 0, width: CW, height: H, rx: 5, 'class': 'sh-n' + sc(cs) }, null, 'r'),
          h('text', { x: CW / 2, y: H / 2 + fs * 0.36, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 600, 'class': txtCls(cs) }, str(v), 't')
        ], 'c' + k));
        grow(b, x, y, x + CW, y + H);
      });
      grow(b, cx, y, cx + 30, y + H);
    }
    if (s.note) {
      var nx2 = p.chaining ? cx + 26 + (s.chain || []).length * (CW + 26) + 6 : cx + 10;
      vn.push(h('text', { x: nx2, y: y + H / 2 + 5, 'font-size': 13, 'class': 't-acc' }, s.note, 'nt' + i));
      grow(b, nx2, y, nx2 + tw(s.note, 13), y + H);
    }
  });
  (p.marks || []).forEach(function (m) {
    var y = (m.i - base) * (H + gap);
    vn.push(h('g', { tx: 0, ty: y }, [h('text', { x: -2, y: H / 2 + 5, 'text-anchor': 'end', 'font-size': 14, 'font-weight': 700, 'class': 't-acc' }, m.label + ' →', 't')], 'mk' + m.label));
    grow(b, -tw(m.label + ' →', 14) - 6, y, 0, y + H);
  });
  return { vn: vn, bb: b };
};

/* ------------------------------ ládák (ládapakolás) ------------------------------ */
R.bins = function (p) {
  var cap = p.cap || 1, BH = p.binH || 170, BW = p.binW || 66, gap = 18, vn = [], b = bbox();
  var x = 0;
  if (p.pending && p.pending.length) {
    var y = BH;
    p.pending.forEach(function (it, i) {
      var hh = Math.max(6, it.size / cap * BH);
      y -= hh;
      vn.push(binItem(it, 0, y, BW, hh));
    });
    vn.push(h('text', { x: BW / 2, y: BH + 18, 'text-anchor': 'middle', 'font-size': 12, 'class': 't-mut' }, p.pendingLabel || 'következő', 'pl'));
    grow(b, 0, Math.min(0, y), BW, BH + 22);
    x = BW + 34;
  }
  (p.bins || []).forEach(function (bn, i) {
    var bx = x + i * (BW + gap);
    vn.push(h('rect', { x: bx - 3, y: -3, width: BW + 6, height: BH + 6, rx: 3, 'class': 'bin' + (bn.s ? ' ed s-' + bn.s : '') }, null, 'bx' + i));
    var y = BH, sum = 0;
    (bn.items || []).forEach(function (it) {
      var hh = Math.max(6, it.size / cap * BH); y -= hh; sum += it.size;
      vn.push(binItem(it, bx, y, BW, hh));
    });
    vn.push(h('text', { x: bx + BW / 2, y: BH + 18, 'text-anchor': 'middle', 'font-size': 12, 'class': 't-mut' }, (bn.label || (i + 1) + '. láda'), 'bl' + i));
    vn.push(h('text', { x: bx + BW / 2, y: BH + 33, 'text-anchor': 'middle', 'font-size': 12, 'class': 't-acc' }, 'Σ = ' + String(Math.round(sum * 1000) / 1000).replace('.', ','), 'bs' + i));
    grow(b, bx - 4, -4, bx + BW + 4, BH + 38);
  });
  if (!(p.bins || []).length) grow(b, x, 0, x + BW, BH);
  return { vn: vn, bb: b };
};
function binItem(it, x, y, w, hh) {
  return h('g', { tx: x, ty: y }, [
    h('rect', { x: 1, y: 0.5, width: w - 2, height: hh - 1, rx: 3, 'class': 'sh-n' + sc(it.s || 'active') }, null, 'r'),
    hh >= 15 ? h('text', { x: w / 2, y: hh / 2 + 5, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 600 }, str(it.label !== undefined ? it.label : it.size), 't') : null
  ].filter(Boolean), 'it' + (it.k !== undefined ? it.k : it.label));
}

/* ------------------------------ nyers SVG ------------------------------ */
R.svg = function (p) {
  var w = p.w || 300, hh = p.h || 150;
  return { vn: [{ t: 'g', a: {}, k: 'raw', raw: p.html || '' }], bb: { x0: 0, y0: 0, x1: w, y1: hh } };
};
/* szöveges panel: HTML, nem SVG */
R.text = function (p) { return { html: p.html || '' }; };

export function layoutPanel(p) {
  var fn = R[p.type];
  if (!fn) throw new Error('Ismeretlen paneltípus: ' + p.type);
  return fn(p);
};
export function panelKey(p, i) { return p.id !== undefined ? String(p.id) : (p.type + i); };

