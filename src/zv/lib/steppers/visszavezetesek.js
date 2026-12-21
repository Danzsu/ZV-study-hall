import { util as U } from './engine.js';

var chip = U.chip;
var esc = U.esc;
var SUBD = '₀₁₂₃₄₅₆₇₈₉';

function subs(name) { // x12 -> x₁₂
  return String(name).replace(/\d+$/, function (d) { return d.split('').map(function (c) { return SUBD.charAt(+c); }).join(''); });
}

function deSub(s) { return String(s).replace(/[₀-₉]/g, function (c) { return String(SUBD.indexOf(c)); }); }

function tv(b) { return b ? 'I' : 'H'; }

function litS(l) { return (l.neg ? '¬' : '') + subs(l.v); }

function litVal(l, A) { return l.neg ? !A[l.v] : !!A[l.v]; }

function natCmp(a, b) {
  var ma = /^(\D*)(\d+)$/.exec(a), mb = /^(\D*)(\d+)$/.exec(b);
  if (ma && mb && ma[1] === mb[1]) return (+ma[2]) - (+mb[2]);
  return a < b ? -1 : a > b ? 1 : 0;
}
var CL_SPLIT = /\s*(?:;|∧|&&|&|\^|\/\\|\n)\s*|\s+(?:és|ÉS|and|AND)\s+/;
var LIT_SPLIT = /\s*(?:∨|,|\|\||\||\\\/)\s*|\s+(?:v|V|vagy|or|OR)\s+/;

function parseCNF(str, lim) {
  lim = lim || {};
  var s = deSub(str === undefined || str === null ? '' : str).trim();
  if (!s) throw new Error('Adj meg egy CNF-formulát, pl.: x1 ∨ ¬x2 ∨ x3; ¬x1 ∨ x2');
  var clauses = [];
  s.split(CL_SPLIT).forEach(function (part) {
    if (part === undefined || part === null) return;
    var p = part.replace(/[()\[\]{}]/g, ' ').trim();
    if (!p) return;
    var cl = [];
    p.split(LIT_SPLIT).forEach(function (t0) {
      var t = (t0 || '').trim(), neg = false, m;
      if (!t) throw new Error('Üres literál ebben a klózban: „' + part.trim() + '”.');
      for (;;) {
        m = /^(?:¬|-|−|!|~|not\s+|nem\s+)/i.exec(t);
        if (!m) break;
        neg = !neg; t = t.slice(m[0].length).trim();
      }
      if (/[\u0304\u0305]/.test(t)) { neg = !neg; t = t.replace(/[\u0304\u0305]/g, ''); }
      while (/'$/.test(t)) { neg = !neg; t = t.slice(0, -1); }
      t = t.replace(/_/g, '');
      if (!/^[A-Za-z][A-Za-z0-9]*$/.test(t)) throw new Error('Érvénytelen literál: „' + String(t0).trim() + '” (a változónév betűvel kezdődjön, pl. x1; negáció: ¬x1, -x1 vagy !x1).');
      cl.push({ v: t, neg: neg });
    });
    clauses.push(cl);
  });
  if (!clauses.length) throw new Error('A formula nem tartalmaz klózt.');
  if (lim.maxClauses && clauses.length > lim.maxClauses) throw new Error('Legfeljebb ' + lim.maxClauses + ' klóz legyen (most ' + clauses.length + ').');
  clauses.forEach(function (c, j) {
    if (lim.maxLits && c.length > lim.maxLits) throw new Error('A(z) ' + (j + 1) + '. klózban legfeljebb ' + lim.maxLits + ' literál legyen (most ' + c.length + ').');
  });
  var tot = 0; clauses.forEach(function (c) { tot += c.length; });
  if (lim.maxTotal && tot > lim.maxTotal) throw new Error('Összesen legfeljebb ' + lim.maxTotal + ' literál legyen (most ' + tot + ').');
  var nv = varsOf(clauses).length;
  if (lim.maxVars && nv > lim.maxVars) throw new Error('Legfeljebb ' + lim.maxVars + ' különböző változó legyen (most ' + nv + ').');
  return clauses;
}

function varsOf(cls) {
  var seen = {}, out = [];
  cls.forEach(function (c) { c.forEach(function (l) { if (!seen[l.v]) { seen[l.v] = 1; out.push(l.v); } }); });
  return out.sort(natCmp);
}

/* értékadás: „x1=I, x2=H” (I/H, 1/0, igaz/hamis, true/false) */
function parseAssign(str, vars) {
  var a = {};
  var rest = deSub(str === undefined || str === null ? '' : str).replace(/([A-Za-z][A-Za-z0-9_]*)\s*(?::=|=|:|←)\s*([A-Za-z0-9]+)/g, function (m, name, val) {
    name = name.replace(/_/g, '');
    var v = String(val).toLowerCase();
    if (/^(1|i|igaz|t|true|igen)$/.test(v)) a[name] = true;
    else if (/^(0|h|hamis|f|false|nem)$/.test(v)) a[name] = false;
    else throw new Error('Ismeretlen igazságérték: „' + val + '” (használd: I / H vagy 1 / 0).');
    return ' ';
  });
  if (rest.replace(/[\s,;]+/g, '') !== '') throw new Error('Nem értelmezhető rész az értékadásban: „' + rest.trim() + '” (minta: x1=I, x2=H).');
  (vars || []).forEach(function (v) { if (!(v in a)) throw new Error('Hiányzik a(z) ' + v + ' változó értéke az értékadásból (minta: x1=I, x2=H).'); });
  return a;
}

function satisfies(cls, A) { return cls.every(function (c) { return c.some(function (l) { return litVal(l, A); }); }); }

function findSat(cls, vars) {
  var n = vars.length;
  for (var mask = 0; mask < (1 << n); mask++) {
    var A = {};
    vars.forEach(function (v, i) { A[v] = !!(mask & (1 << (n - 1 - i))); });
    if (satisfies(cls, A)) return A;
  }
  return null;
}

function formulaHTML(cls, stFn) {
  return cls.map(function (c, j) {
    return '(' + c.map(function (l, t) { var s = stFn ? stFn(j, t, l) : null; return s ? chip(litS(l), s) : esc(litS(l)); }).join(' ∨ ') + ')';
  }).join(' ∧ ');
}

function assignHTML(A, vars) {
  return vars.map(function (v) { return v in A ? chip(subs(v) + ' = ' + tv(A[v]), A[v] ? 'ok' : 'bad') : chip(subs(v) + ' = ?', null); }).join(' ');
}

function parseGraph(str, maxN, minN) {
  var nodes = [], seen = {}, edges = [], es = {};
  var add = function (x) { if (!seen[x]) { seen[x] = 1; nodes.push(x); } };
  String(str === undefined || str === null ? '' : str).split(/[,;\n]+/).forEach(function (tok) {
    tok = tok.trim(); if (!tok) return;
    var m = /^([A-Za-z0-9_]+)\s*(?:-|–|—|−)\s*([A-Za-z0-9_]+)$/.exec(tok);
    if (m) {
      if (m[1] === m[2]) throw new Error('Hurokél nem lehet: „' + tok + '”.');
      add(m[1]); add(m[2]);
      var key = ek(m[1], m[2]);
      if (!es[key]) { es[key] = 1; edges.push({ u: m[1], v: m[2] }); }
    } else if (/^[A-Za-z0-9_]+$/.test(tok)) add(tok);
    else throw new Error('Nem értelmezhető: „' + tok + '” (minta: a-b, b-c, d – az önálló „d” izolált csúcs).');
  });
  if (!nodes.length) throw new Error('Adj meg legalább egy élt (pl. a-b, b-c).');
  if (maxN && nodes.length > maxN) throw new Error('Legfeljebb ' + maxN + ' csúcs legyen (most ' + nodes.length + ').');
  if (minN && nodes.length < minN) throw new Error('Legalább ' + minN + ' csúcs legyen (most ' + nodes.length + ').');
  var adj = {};
  nodes.forEach(function (v) { adj[v] = {}; });
  edges.forEach(function (e) { adj[e.u][e.v] = true; adj[e.v][e.u] = true; });
  return { nodes: nodes, edges: edges, adj: adj };
}

function ek(u, v) { return u < v ? u + '_' + v : v + '_' + u; }

function parseSeq(str) { return String(str === undefined || str === null ? '' : str).split(/[\s,;→>\-–]+/).filter(function (x) { return x.length; }); }

function radiusFor(n) { return n <= 3 ? 75 : n <= 5 ? 105 : n <= 7 ? 125 : 145; }

function circPos(ids, R) { return U.circle(ids, 0, 0, R || radiusFor(ids.length)); }

/* gráf-panel: ns[id] = {s, sub, subPos, bold, label}, es[ek] = {s, label, dashed} */
function gpanel(id, title, g, pos, ns, es, extra, more) {
  var P = {
    type: 'graph', id: id, title: title,
    nodes: g.nodes.map(function (v) {
      var o = (ns && ns[v]) || {};
      return { id: v, label: o.label !== undefined ? o.label : v, x: pos[v].x, y: pos[v].y, s: o.s || null, sub: o.sub, subPos: o.subPos, bold: !!o.bold };
    }),
    edges: g.edges.map(function (e) {
      var k = ek(e.u, e.v), o = (es && es[k]) || {};
      return { u: e.u, v: e.v, k: k, s: o.s || null, label: o.label, dashed: !!o.dashed, bend: o.bend };
    }).concat(extra || [])
  };
  if (more) Object.keys(more).forEach(function (k) { P[k] = more[k]; });
  return P;
}

function hamCycle(g, start) {
  var V = g.nodes, n = V.length; if (n < 3) return null;
  var s0 = start || V[0], path = [s0], used = {}, res = null;
  used[s0] = true;
  (function dfs() {
    if (res) return;
    var last = path[path.length - 1];
    if (path.length === n) { if (g.adj[last][s0]) res = path.slice(); return; }
    for (var i = 0; i < n && !res; i++) {
      var w = V[i];
      if (!used[w] && g.adj[last][w]) { used[w] = true; path.push(w); dfs(); path.pop(); used[w] = false; }
    }
  })();
  return res;
}

function seqStr(a) { return a.join('–'); }
var PHI_HAROM = 'x1 ∨ ¬x2 ∨ x3; ¬x1 ∨ x2; ¬x3';
var LIMF = { maxClauses: 5, maxLits: 3, maxVars: 6 };

function subPosFor(ang) { var c = Math.cos(ang), s = Math.sin(ang); return Math.abs(s) >= Math.abs(c) ? (s < 0 ? 't' : 'b') : (c < 0 ? 'l' : 'r'); }

function autoBend(edges, pos, r) {
  var ids = Object.keys(pos);
  edges.forEach(function (e) {
    var A = pos[e.u], B = pos[e.v], dx = B.x - A.x, dy = B.y - A.y, L = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / L, ny = dx / L;
    var hit = function (bend) {
      var cx = (A.x + B.x) / 2 + nx * bend * L, cy = (A.y + B.y) / 2 + ny * bend * L;
      for (var t = 0.05; t <= 0.95; t += 0.02) {
        var x = (1 - t) * (1 - t) * A.x + 2 * (1 - t) * t * cx + t * t * B.x, y = (1 - t) * (1 - t) * A.y + 2 * (1 - t) * t * cy + t * t * B.y;
        for (var i = 0; i < ids.length; i++) {
          var id = ids[i]; if (id === e.u || id === e.v) continue;
          var P = pos[id], ddx = P.x - x, ddy = P.y - y;
          if (ddx * ddx + ddy * ddy < (r + 5) * (r + 5)) return true;
        }
      }
      return false;
    };
    var cands = [0, 0.15, -0.15, 0.25, -0.25, 0.35, -0.35, 0.5, -0.5];
    for (var c = 0; c < cands.length; c++) if (!hit(cands[c])) { e.bend = cands[c]; return; }
    e.bend = 0;
  });
}

function ftlBuild(cls) {
  var m = cls.length, pos = {}, nodes = [], tri = [], conf = [], sp = [];
  var Rx = [0, 0, 125, 175, 205, 215][m], Ry = [0, 0, 0, 100, 108, 118][m], rt = 46;
  cls.forEach(function (c, j) {
    var ang = -Math.PI / 2 + 2 * Math.PI * j / m;
    if (m === 2) ang = j === 0 ? Math.PI : 0;
    var cx = Rx * Math.cos(ang), cy = Ry * Math.sin(ang), k = c.length;
    sp.push(subPosFor(ang));
    c.forEach(function (l, t) {
      var a2 = k === 1 ? ang : k === 2 ? ang + (t === 0 ? -Math.PI / 2 : Math.PI / 2) : ang + 2 * Math.PI * t / 3;
      var rr = k === 1 ? 0 : k === 2 ? 34 : rt, id = 'n' + j + '_' + t;
      pos[id] = { x: Math.round(cx + rr * Math.cos(a2)), y: Math.round(cy + rr * Math.sin(a2)) };
      nodes.push({ id: id, j: j, t: t, lit: l });
    });
    for (var t1 = 0; t1 < k; t1++) for (var t2 = t1 + 1; t2 < k; t2++) tri.push({ u: 'n' + j + '_' + t1, v: 'n' + j + '_' + t2, j: j });
  });
  nodes.forEach(function (A) {
    nodes.forEach(function (B) { if (A.j < B.j && A.lit.v === B.lit.v && A.lit.neg !== B.lit.neg) conf.push({ u: A.id, v: B.id, v0: A.lit.v }); });
  });
  autoBend(conf, pos, 20);
  return { pos: pos, nodes: nodes, tri: tri, conf: conf, sp: sp };
}
var G_KL = 'a-b, b-c, c-d, d-e, e-f, f-a, a-d';

function tours(V) { // (n−1)!/2 különböző körút, az első csúcs rögzített
  var out = [], rest = V.slice(1), n = V.length;
  if (n < 3) return out;
  var perm = function (arr, pre) {
    if (!arr.length) { if (V.indexOf(pre[0]) < V.indexOf(pre[pre.length - 1])) out.push([V[0]].concat(pre)); return; }
    arr.forEach(function (x, i) { perm(arr.slice(0, i).concat(arr.slice(i + 1)), pre.concat([x])); });
  };
  perm(rest, []);
  return out;
}

function subsetWithSum(a, target) {
  var n = a.length, best = null;
  for (var mask = 1; mask < (1 << n) && !best; mask++) {
    var s = 0; for (var i = 0; i < n; i++) if (mask & (1 << i)) s += a[i];
    if (Math.abs(s - target) < 1e-9) { best = []; for (i = 0; i < n; i++) if (mask & (1 << i)) best.push(i); }
  }
  return best;
}

function subsetSums(a) {
  var seen = {}, out = [];
  for (var mask = 0; mask < (1 << a.length); mask++) {
    var s = 0; for (var i = 0; i < a.length; i++) if (mask & (1 << i)) s += a[i];
    if (!seen[s]) { seen[s] = 1; out.push(s); }
  }
  return out.sort(function (x, y) { return x - y; });
}

function posInts(a, max) {
  if (!Array.isArray(a) || !a.length) throw new Error('Adj meg legalább egy számot.');
  a.forEach(function (x) { if (typeof x !== 'number' || x <= 0 || Math.floor(x) !== x) throw new Error('Minden szám pozitív egész legyen (most: ' + x + ').'); if (x > 999) throw new Error('A számok legfeljebb 999-ek legyenek.'); });
  if (a.length > max) throw new Error('Legfeljebb ' + max + ' szám legyen.');
}

export const satTanu = {
  title: 'Tanúellenőrzés: SAT (értékadás behelyettesítése)',
  intro: '<p>A SAT NP-ben van: a <b>tanú egy kielégítő értékadás</b>. Ellenőrzés: klózonként keresünk egy igaz literált (behelyettesítés). ' +
    'Ha egy klózban minden literál hamis, az értékadás nem elégíti ki a formulát.</p>',
  code: [
    'függvény SATEllenőr(φ = C₁ ∧ … ∧ Cₘ, α értékadás)',
    '  ciklus j ← 1 to m :',
    '    igaz_e ← hamis',
    '    minden ℓ ∈ Cⱼ literálra :',
    '      ha α(ℓ) = igaz akkor igaz_e ← igaz; kilép',
    '    ha nem igaz_e akkor vissza NEM   ▷ Cⱼ minden literálja hamis',
    '  vissza IGEN'
  ],
  scenarios: [
    { name: 'Három klóz: kielégít', params: { phi: PHI_HAROM, a: 'x1=I, x2=I, x3=H' } },
    { name: 'Három klóz: nem elégít ki', params: { phi: PHI_HAROM, a: 'x1=I, x2=H, x3=H' } },
    { name: '3-CNF, 4 változó: kielégít', params: { phi: 'x1 ∨ x2 ∨ ¬x3; ¬x1 ∨ x3 ∨ x4; ¬x2 ∨ ¬x4 ∨ x3; x1 ∨ ¬x2 ∨ ¬x4', a: 'x1=H, x2=I, x3=I, x4=H' } },
    { name: 'Kielégíthetetlen formula', params: { phi: 'x1 ∨ x2; ¬x1 ∨ x2; x1 ∨ ¬x2; ¬x1 ∨ ¬x2', a: 'x1=I, x2=I' } }
  ],
  inputs: [
    { key: 'phi', label: 'CNF-formula', type: 'text', wide: true, format: function (v) { return v; } },
    { key: 'a', label: 'Tanú: értékadás', type: 'text', wide: true }
  ],
  inputHelp: 'Formula: a klózokat „;” vagy „∧”, a literálokat „∨” vagy „,” választja el; negáció: ¬, - vagy !. Példa: „x1 ∨ ¬x2 ∨ x3; ¬x1 ∨ x2; ¬x3” vagy „(x1, -x2, x3) ∧ (!x1, x2)”. Legfeljebb 8 klóz, 6 változó. Értékadás: „x1=I, x2=H, x3=I” (I/H vagy 1/0) – minden változónak adj értéket.',
  validate: function (p) { var c = parseCNF(p.phi, { maxClauses: 8, maxLits: 6, maxVars: 6 }); parseAssign(p.a, varsOf(c)); },
  legend: [{ s: 'cmp', label: 'vizsgált literál' }, { s: 'ok', label: 'igaz literál / teljesülő klóz' }, { s: 'bad', label: 'hamis literál / hamis klóz' }],
  notes: '<p><b>Lépésszám:</b> minden literált legfeljebb egyszer nézünk meg, így az ellenőrzés O(|φ|) – lineáris a formula hosszában. A tanú hossza n bit (változónként egy).</p>' +
    '<p>Kielégíthetetlen formulára (pl. az utolsó eset: mind a 4 értékadás elbukik valamelyik klózon) <b>nincs</b> elfogadott tanú. ' +
    'Hogy egy formula kielégíthetetlen, arra általában nem ismerünk rövid tanút – ez a coNP-beli „tautológia/kielégíthetetlenség” kérdés.</p>',
  run: function (p, R) {
    var cls = parseCNF(p.phi, { maxClauses: 8, maxLits: 6, maxVars: 6 }), vars = varsOf(cls), A = parseAssign(p.a, vars), m = cls.length;
    var maxL = 0; cls.forEach(function (c) { maxL = Math.max(maxL, c.length); });
    var cell = cls.map(function (c) { return c.map(function (l) { return litS(l); }); });
    var cst = {}, cval = cls.map(function () { return '?'; }), rs = {}, colS = {}, nlit = 0;
    var sc = function () {
      var rows = cls.map(function (c, j) { var r = []; for (var t = 0; t < maxL; t++) r.push(t < c.length ? cell[j][t] : ''); r.push(cval[j]); return r; });
      var ch = []; for (var t = 0; t < maxL; t++) ch.push((t + 1) + '. lit.'); ch.push('klóz');
      return [
        { type: 'table', id: 'F', title: 'φ klózai', colHead: ch, rowHead: cls.map(function (c, j) { return 'C' + subs(j + 1); }), rows: rows, states: U.clone(cst), rowStates: U.clone(rs) },
        { type: 'table', id: 'A', title: 'α (tanú)', colHead: vars.map(subs), rows: [vars.map(function (v) { return tv(A[v]); })], states: (function () { var o = {}; vars.forEach(function (v, i) { o['0,' + i] = A[v] ? 'ok' : 'bad'; }); return o; })(), colStates: U.clone(colS), br: true }
      ];
    };
    var st = function (j) { return { 'kiértékelt literál': nlit, 'kész klóz': j }; };
    R.frame({ scene: sc(), line: 1, msg: 'Bemenet: φ = ' + formulaHTML(cls) + ' (m = ' + m + ' klóz) és az α értékadás (tanú): ' + assignHTML(A, vars) + '.', vars: { m: m }, stats: st(0) });
    for (var j = 0; j < m; j++) {
      rs = {}; rs[j] = 'active';
      R.frame({ scene: sc(), line: [2, 3], msg: 'C' + subs(j + 1) + ' = ' + formulaHTML([cls[j]]) + ' következik; igaz_e ← hamis.', vars: { m: m, j: j + 1, 'igaz_e': 'hamis' }, stats: st(j) });
      var ok = false;
      for (var t = 0; t < cls[j].length; t++) {
        var l = cls[j][t], val = litVal(l, A); nlit++;
        colS = {}; colS[vars.indexOf(l.v)] = 'cmp';
        cell[j][t] = litS(l) + ' = ' + tv(val);
        cst[j + ',' + t] = val ? 'ok' : 'bad';
        var why = l.neg ? 'α(' + subs(l.v) + ') = ' + tv(A[l.v]) + ', ezért ¬' + subs(l.v) + ' = ' + tv(val) : 'α(' + subs(l.v) + ') = ' + tv(val);
        if (val) {
          ok = true; cval[j] = 'I'; cst[j + ',' + maxL] = 'ok';
          R.frame({ scene: sc(), line: 5, msg: chip(litS(l), 'ok') + ': ' + why + '. <span class="ok">Találtunk igaz literált, C' + subs(j + 1) + ' teljesül</span> – a klóz többi literálját nem kell megnézni.', vars: { m: m, j: j + 1, 'ℓ': litS(l), 'igaz_e': 'igaz' }, stats: st(j) });
          break;
        }
        R.frame({ scene: sc(), line: [4, 5], msg: chip(litS(l), 'bad') + ': ' + why + ' – hamis, megyünk a következő literálra.', vars: { m: m, j: j + 1, 'ℓ': litS(l), 'igaz_e': 'hamis' }, stats: st(j) });
      }
      colS = {};
      if (!ok) {
        cval[j] = 'H'; cst[j + ',' + maxL] = 'bad'; rs = {}; rs[j] = 'bad';
        R.frame({ scene: sc(), line: 6, msg: '<span class="bad">C' + subs(j + 1) + ' minden literálja hamis, a klóz hamis, így az egész konjunkció is.</span> <b>E(φ, α) = NEM.</b>' +
          (findSat(cls, vars) ? ' (A formula ettől még lehet kielégíthető – csak ez a tanú rossz.)' : ' (Ez a formula kielégíthetetlen: az összes 2<sup>' + vars.length + '</sup> értékadás elbukna valamelyik klózon.)'), vars: { m: m, j: j + 1, 'igaz_e': 'hamis' }, stats: st(j) });
        return;
      }
    }
    rs = {};
    R.frame({ scene: sc(), line: 7, msg: '<span class="ok">Mind az ' + m + ' klózban találtunk igaz literált: α kielégíti φ-t. E(φ, α) = IGEN.</span> ' + nlit + ' literált értékeltünk ki – legfeljebb a formula hossza, O(|φ|) lépés.', vars: { m: m }, stats: st(m) });
  }
};

export const satFuggetlenHalmaz = {
  title: '3-SAT ≤p FTL',
  layout: 'wide',
  intro: '<p>Klózonként egy háromszög (a csúcsok a literálok), szaggatott élek az ellentétes literálok között, k := m. Utána: (⇒) kielégítő értékadásból m elemű független halmaz, ' +
    '(⇐) független halmazból kielégítő értékadás; illetve visszalépéses keresés a gráfban, ahol a rossz választásokat elvetjük.</p>',
  code: [
    '▷ bemenet: φ = C₁ ∧ … ∧ Cₘ, klózonként ≤ 3 literál',
    'minden Cⱼ klózra : háromszög Cⱼ literáljaiból',
    'minden x változóra : él minden (x, ¬x) csúcspár közé (különböző háromszögekben)',
    'k ← m;   vissza (G, k)',
    '▷ ⇒  φ kielégíthető ⇒ van m elemű független halmaz',
    'legyen α kielégítő értékadás',
    'minden Cⱼ-ből válasszunk egy α szerint igaz literált',
    '▷ m csúcs, háromszögenként egy, nincs ellentétes pár ⇒ független',
    '▷ ⇐  van m elemű független S ⇒ φ kielégíthető',
    'S-ben minden háromszögből pontosan egy csúcs van',
    'minden ℓ ∈ S : ℓ ← igaz   (a többi változó tetszőleges)',
    '▷ nincs ellentétes pár S-ben ⇒ az értékadás ellentmondásmentes',
    '▷ minden klózban van S-beli, tehát igaz literál',
    '▷ keresés: háromszögenként egy csúcs, ütközésnél vissza'
  ],
  scenarios: [
    { name: '3 klóz, értékadásból (⇒, ⇐)', params: { phi: 'x1 ∨ x2 ∨ ¬x3; ¬x1 ∨ x2 ∨ x3; x1 ∨ ¬x2 ∨ x3', a: 'x1=I, x2=I, x3=H', mode: 'ertek' } },
    { name: '4 klóz, értékadásból (⇒, ⇐)', params: { phi: 'x1 ∨ ¬x2 ∨ x3; ¬x1 ∨ x2 ∨ x4; ¬x3 ∨ ¬x4 ∨ x2; x1 ∨ ¬x3 ∨ ¬x4', a: 'x1=I, x2=I, x3=H, x4=H', mode: 'ertek' } },
    { name: 'Rossz választások, visszalépés', params: { phi: 'x1 ∨ x2 ∨ x3; ¬x1 ∨ ¬x2; ¬x1 ∨ x3; ¬x3 ∨ x2', a: '', mode: 'kereses' } },
    { name: 'Kielégíthetetlen: NEM ↦ NEM', params: { phi: 'x1 ∨ x2 ∨ x3; ¬x1; ¬x2; ¬x3', a: '', mode: 'kereses' } }
  ],
  inputs: [
    { key: 'phi', label: 'Formula (≤ 5 klóz, ≤ 3 literál/klóz)', type: 'text', wide: true },
    { key: 'a', label: 'Értékadás (üresen hagyható)', type: 'text' },
    { key: 'mode', label: 'Mód', type: 'select', options: [{ value: 'ertek', label: 'értékadásból (⇒), majd vissza (⇐)' }, { value: 'kereses', label: 'visszalépéses keresés a gráfban' }] }
  ],
  inputHelp: 'Formula: klózok „;” vagy „∧”, literálok „∨” vagy „,” jellel; negáció: ¬, - vagy !. Példa: „x1 ∨ ¬x2 ∨ x3; ¬x1 ∨ x2; x2 ∨ ¬x3”. Legfeljebb 5 klóz, 6 változó. ' +
    'Értékadásból módban az értékadás („x1=I, x2=H, …”) elhagyható: ekkor a program az összes értékadás kipróbálásával keres egy kielégítőt, kielégíthetetlen formulánál pedig a gráfbeli keresésre vált.',
  validate: function (p) { var c = parseCNF(p.phi, LIMF); if (String(p.a || '').trim()) parseAssign(p.a, varsOf(c)); },
  legend: [{ s: 'new', label: 'új csúcs / él' }, { s: 'visit', label: 'α szerint igaz literál' }, { s: 'cmp', label: 'próbált csúcs' }, { s: 'found', label: 'S (kiválasztott)' }, { s: 'bad', label: 'ütközés' }],
  notes: '<p><b>Méret:</b> 3m csúcs, legfeljebb 3m háromszögél és O(m²) ütközési él, tehát f(φ) = (G, m) polinom időben elkészül. ' +
    'A visszalépéses keresés <b>nem</b> része a redukciónak (az exponenciális lehet) – csak azt szemlélteti, hogy a gráf független halmazai pontosan a kielégítő értékadásoknak felelnek meg.</p>' +
    '<p>Ugyanaz a literál több háromszögben is választható (pl. x₁ két klózból is): azonos literálok között nincs él. A kiolvasott értékadás eltérhet az eredetitől azokon a változókon, amelyek nem szerepelnek S-ben.</p>',
  run: function (p, R) {
    var cls = parseCNF(p.phi, LIMF), vars = varsOf(cls), m = cls.length;
    var B = ftlBuild(cls), pos = B.pos, byId = {};
    B.nodes.forEach(function (nd) { byId[nd.id] = nd; });
    var shN = {}, shT = {}, shC = {}, nst = {}, nb = {}, est = {}, fst = {}, kShown = false, curA = null, aLabel = 'α', S = [];
    var gp = function () {
      return { type: 'graph', id: 'G', title: 'G' + (kShown ? ', k = m = ' + m : ''), r: 20, scale: m >= 4 ? 0.92 : 1,
        nodes: B.nodes.filter(function (nd) { return shN[nd.id]; }).map(function (nd) {
          return { id: nd.id, label: litS(nd.lit), x: pos[nd.id].x, y: pos[nd.id].y, s: nst[nd.id] || null, bold: !!nb[nd.id], sub: nd.t === 0 ? 'C' + subs(nd.j + 1) : '', subPos: B.sp[nd.j] };
        }),
        edges: B.tri.filter(function (e) { return shT[ek(e.u, e.v)]; }).map(function (e) { var k2 = 't' + ek(e.u, e.v); return { u: e.u, v: e.v, k: k2, s: est[k2] || null }; })
          .concat(B.conf.filter(function (e) { return shC[ek(e.u, e.v)]; }).map(function (e) { var k2 = 'c' + ek(e.u, e.v); return { u: e.u, v: e.v, k: k2, s: est[k2] || null, dashed: true, bend: e.bend }; })) };
    };
    var tp = function () {
      var h = '<p><b>φ</b> = ' + formulaHTML(cls, function (j, t) { return fst[j + '_' + t] || null; }) + '</p>';
      h += '<p>m = ' + m + (kShown ? ', <b>k = m = ' + m + '</b>' : '') + '</p>';
      if (curA) h += '<p>' + aLabel + ': ' + assignHTML(curA, vars) + '</p>';
      if (S.length) h += '<p>S = {' + S.map(function (id) { return chip(litS(byId[id].lit) + ' (C' + subs(byId[id].j + 1) + ')', 'found'); }).join(', ') + '}, |S| = ' + S.length + '</p>';
      return { type: 'text', id: 'F', title: 'φ, k, értékadás, S', html: h };
    };
    var sc = function () { var o = []; if (Object.keys(shN).length) o.push(gp()); o.push(tp()); return o; };
    var cntE = function () { return Object.keys(shT).length + Object.keys(shC).length; };
    var stats = function () { return { 'csúcs': Object.keys(shN).length, 'él': cntE(), '|S|': S.length }; };
    var vv = function () { return { m: m, k: kShown ? m : '?' }; };
    var F = function (line, msg) { R.frame({ scene: sc(), line: line, msg: msg, vars: vv(), stats: stats() }); };
    F(1, 'Bemenet: φ = ' + formulaHTML(cls) + ', m = ' + m + ' klóz. A G gráfot klózonként építjük fel.');
    cls.forEach(function (c, j) {
      B.nodes.forEach(function (nd) { if (nd.j === j) { shN[nd.id] = 1; nst[nd.id] = 'new'; fst[j + '_' + nd.t] = 'new'; } });
      B.tri.forEach(function (e) { if (e.j === j) { shT[ek(e.u, e.v)] = 1; est['t' + ek(e.u, e.v)] = 'new'; } });
      var kk = c.length;
      F(2, 'C' + subs(j + 1) + ' = ' + formulaHTML([c]) + ': ' + (kk === 3 ? 'háromszöget veszünk fel a három literálból.' : kk === 2 ? 'két literál: két csúcs és köztük egy él.' : 'egyetlen literál: egy csúcs.') +
        (kk > 1 ? ' A klóz csúcsai páronként szomszédosak, ezért egy független halmazban <b>legfeljebb egy</b> lehet közülük.' : ''));
      B.nodes.forEach(function (nd) { if (nd.j === j) { delete nst[nd.id]; delete fst[j + '_' + nd.t]; } });
      B.tri.forEach(function (e) { if (e.j === j) delete est['t' + ek(e.u, e.v)]; });
    });
    vars.forEach(function (v) {
      var es = B.conf.filter(function (e) { return e.v0 === v; });
      if (!es.length) return;
      es.forEach(function (e) { shC[ek(e.u, e.v)] = 1; est['c' + ek(e.u, e.v)] = 'new'; nst[e.u] = 'cmp'; nst[e.v] = 'cmp'; });
      F(3, subs(v) + ' és ¬' + subs(v) + ' ellentétes literálok: a különböző klózokban lévő ilyen csúcspárokat összekötjük (' + es.length + ' szaggatott él). ' +
        'Így egy független halmaz nem tartalmazhatja egyszerre ' + subs(v) + '-et és ¬' + subs(v) + '-et.');
      es.forEach(function (e) { delete est['c' + ek(e.u, e.v)]; delete nst[e.u]; delete nst[e.v]; });
    });
    var noC = vars.filter(function (v) { return !B.conf.some(function (e) { return e.v0 === v; }); });
    kShown = true;
    F(4, '<b>k := m = ' + m + '.</b> ' + (noC.length ? noC.map(subs).join(', ') + ': nincs ütközési él (csak egyféle előjellel szerepel). ' : '') +
      'G-nek ' + B.nodes.length + ' csúcsa és ' + cntE() + ' éle van: polinom méretű, polinom időben elkészíthető. Kérdés: van-e G-ben ' + m + ' elemű független halmaz?');
    var sat = findSat(cls, vars), A0 = null, given = String(p.a || '').trim() ? parseAssign(p.a, vars) : null;
    var resetVis = function () { nst = {}; nb = {}; est = {}; fst = {}; };
    var backward = function () {
      resetVis(); S.forEach(function (id) { nst[id] = 'found'; nb[id] = true; fst[byId[id].j + '_' + byId[id].t] = 'found'; });
      curA = {}; aLabel = 'kiolvasott értékadás';
      F(9, '<b>(⇐)</b> Fordítva: tegyük fel, hogy S egy m = ' + m + ' elemű független halmaz G-ben (zöld csúcsok). Olvassunk ki belőle egy kielégítő értékadást!');
      F(10, 'Egy klóz csúcsai páronként szomszédosak, így mindegyikből legfeljebb egy lehet S-ben. Mivel |S| = m és m klóz van, <b>mindegyikből pontosan egy</b> csúcs van S-ben.');
      S.forEach(function (id) {
        var nd = byId[id], v = nd.lit.v, val = !nd.lit.neg, had = (v in curA);
        curA[v] = val;
        F(11, chip(litS(nd.lit), 'found') + ' ∈ S (C' + subs(nd.j + 1) + '): legyen ez a literál igaz, azaz ' + subs(v) + ' ← ' + tv(val) + (had ? ' (már ennyi – ugyanaz a literál egy másik klózból).' : '.'));
      });
      var free = vars.filter(function (v) { return !(v in curA); });
      free.forEach(function (v) { curA[v] = false; });
      if (free.length) F(11, free.map(subs).join(', ') + ' nem szerepel S-ben: értéke tetszőleges, legyen H.');
      F(12, 'Ellentmondás nem keletkezhetett: ha valamely x-re x és ¬x is S-ben volna, a köztük húzott él miatt S nem lenne független.');
      S.forEach(function (id) {
        var nd = byId[id]; fst[nd.j + '_' + nd.t] = 'ok';
        F(13, 'C' + subs(nd.j + 1) + ' = ' + formulaHTML([cls[nd.j]], function (jj, t) { return t === nd.t ? 'ok' : null; }) + ' igaz, mert S-beli literálja, ' + chip(litS(nd.lit), 'ok') + ' igaz.');
      });
      F(13, '<span class="ok">A kiolvasott értékadás minden klózt kielégít: φ kielégíthető.</span> Összefoglalva: φ ∈ 3-SAT ⟺ (G, m) ∈ FTL, és a megoldások egymásnak megfeleltethetők.');
    };
    var search = function () {
      resetVis(); curA = null; S = [];
      F(14, '<b>Keresés a gráfban:</b> klózonként (háromszögenként) választunk egy csúcsot. Ha a jelölt éllel kapcsolódik egy már kiválasztotthoz (ellentétes literál), elvetjük; ha egy klózból semmi sem választható, visszalépünk.');
      var found = false;
      var dfs = function (j) {
        if (j === m) { found = true; return; }
        var c = cls[j];
        for (var t = 0; t < c.length && !found; t++) {
          var id = 'n' + j + '_' + t, nd = byId[id];
          var conf = S.filter(function (cid) { var o = byId[cid]; return o.lit.v === nd.lit.v && o.lit.neg !== nd.lit.neg; });
          if (conf.length) {
            nst[id] = 'bad'; nb[id] = true;
            conf.forEach(function (cid) { est['c' + ek(cid, id)] = 'bad'; });
            F(14, 'C' + subs(j + 1) + ': ' + chip(litS(nd.lit), 'bad') + ' ütközik a már kiválasztott ' + conf.map(function (cid) { return chip(litS(byId[cid].lit), 'found'); }).join(', ') + ' csúccsal (él köti össze őket) – <b>elvetjük</b>.');
            conf.forEach(function (cid) { delete est['c' + ek(cid, id)]; });
            delete nst[id]; delete nb[id];
            continue;
          }
          S.push(id); nst[id] = 'found'; nb[id] = true; fst[j + '_' + t] = 'found';
          F(14, 'C' + subs(j + 1) + ': ' + chip(litS(nd.lit), 'found') + ' nem ütközik a kiválasztottakkal – <b>kiválasztjuk</b>.');
          dfs(j + 1);
          if (found) return;
          S.pop(); delete nst[id]; delete nb[id]; delete fst[j + '_' + t];
          F(14, '<b>Visszalépés:</b> ' + chip(litS(nd.lit), 'cmp') + ' választásával nem lehetett befejezni, kivesszük, és C' + subs(j + 1) + ' következő csúcsát próbáljuk.');
        }
        if (!found && j > 0) F(14, 'C' + subs(j + 1) + ' egyik csúcsa sem választható (mind ütközik) – visszalépünk C' + subs(j) + '-hez.');
      };
      dfs(0);
      return found;
    };
    if (p.mode === 'ertek') {
      if (given && !satisfies(cls, given)) {
        curA = given; aLabel = 'megadott értékadás';
        var bj = -1; cls.forEach(function (c, j) { if (bj < 0 && !c.some(function (l) { return litVal(l, given); })) bj = j; });
        B.nodes.forEach(function (nd) { if (nd.j === bj) nst[nd.id] = 'bad'; });
        F(7, '<span class="bad">A megadott értékadás nem elégíti ki φ-t:</span> C' + subs(bj + 1) + ' minden literálja hamis, ebből a klózból nem választhatunk igaz literált. ' +
          (sat ? 'Helyette egy kielégítő értékadást keresünk (a 2<sup>' + vars.length + '</sup> eset kipróbálásával).' : 'Ráadásul φ kielégíthetetlen – a gráfban keresünk.'));
        resetVis(); A0 = sat;
      } else {
        A0 = given || sat;
        if (!A0) F(6, '<b>(⇒)</b> irányhoz kielégítő értékadás kellene, de <span class="bad">φ kielégíthetetlen</span>: a 2<sup>' + vars.length + '</sup> értékadás egyike sem elégíti ki. Ezért a gráfban keresünk m elemű független halmazt (várhatóan hiába).');
      }
      if (A0) {
        curA = A0; aLabel = given && satisfies(cls, given) ? 'α' : 'α (kimerítő kereséssel talált)';
        B.nodes.forEach(function (nd) { if (litVal(nd.lit, A0)) { nst[nd.id] = 'visit'; fst[nd.j + '_' + nd.t] = 'visit'; } });
        F(6, '<b>(⇒)</b> Legyen α = ' + assignHTML(A0, vars) + ' egy kielégítő értékadás. Kékkel jelöltük az α szerint igaz literálok csúcsait.');
        cls.forEach(function (c, j) {
          var t = -1, more = 0;
          c.forEach(function (l, tt) { if (litVal(l, A0)) { if (t < 0) t = tt; else more++; } });
          var id = 'n' + j + '_' + t, l = c[t];
          S.push(id); nst[id] = 'found'; nb[id] = true; fst[j + '_' + t] = 'found';
          F(7, 'C' + subs(j + 1) + '-ben ' + chip(litS(l), 'found') + ' igaz (α(' + subs(l.v) + ') = ' + tv(A0[l.v]) + '): ezt a csúcsot választjuk.' + (more ? ' (Más igaz literál is választható volna.)' : ''));
        });
        F(8, 'S = {' + S.map(function (id) { return litS(byId[id].lit); }).join(', ') + '}: m = ' + m + ' csúcs, klózonként egy, és nincs köztük ellentétes pár (x és ¬x nem lehet egyszerre igaz), tehát nincs köztük él: ' +
          '<span class="ok">S független, |S| = m = k.</span> (⇒ kész)');
        backward();
        return;
      }
    }
    var ok = search();
    if (ok) {
      F(14, '<span class="ok">Találtunk ' + m + ' elemű független halmazt:</span> S = {' + S.map(function (id) { return litS(byId[id].lit); }).join(', ') + '}. Ebből kiolvasható egy kielégítő értékadás.');
      backward();
    } else {
      resetVis();
      F(14, '<span class="bad">Minden lehetőséget kipróbáltunk: G-ben nincs ' + m + ' elemű független halmaz.</span> A redukció szerint ekkor φ sem kielégíthető – és valóban: a 2<sup>' + vars.length + '</sup> = ' + (1 << vars.length) + ' értékadás egyike sem elégíti ki φ-t. <b>NEM ↦ NEM.</b>');
    }
  }
};

export const klikkLefogo = {
  title: 'FTL ↔ Klikk ↔ Lefogó csúcshalmaz',
  layout: 'wide',
  intro: '<p>Ugyanazon a gráfon: <b>FTL ≤<sub>p</sub> Klikk</b>: f(G, k) = (Ḡ, k), a komplementer gráfban a független halmaz klikk lesz; ' +
    '<b>FTL ≤<sub>p</sub> Lefogó</b>: f(G, k) = (G, n − k), S pontosan akkor független, ha V \\ S lefogó. Mindhárom probléma kölcsönösen visszavezethető egymásra.</p>',
  code: [
    '▷ FTL ≤p Klikk:  f(G, k) = (Ḡ, k)',
    'Ḡ ← (V, {uv : u ≠ v és uv ∉ E})',
    'minden {u, v} ⊆ S :  uv ∉ E(G) ⟺ uv ∈ E(Ḡ)',
    '▷ S független G-ben ⟺ S klikk Ḡ-ben',
    '▷ FTL ≤p Lefogó:  f(G, k) = (G, n − k)',
    'T ← V \\ S',
    'minden uv ∈ E :  u ∈ T vagy v ∈ T ?',
    '▷ S független G-ben ⟺ V \\ S lefogó G-ben'
  ],
  scenarios: [
    { name: 'S független (IGEN)', params: { G: G_KL, S: 'a, c, e' } },
    { name: 'S nem független (NEM)', params: { G: G_KL, S: 'a, c, d' } },
    { name: 'Ház-gráf, k = 2', params: { G: 'a-b, a-e, b-c, c-d, d-e, b-e', S: 'a, c' } }
  ],
  inputs: [
    { key: 'G', label: 'A G gráf élei', type: 'text', wide: true },
    { key: 'S', label: 'S csúcsai', type: 'text' }
  ],
  inputHelp: 'Élek: „a-b, b-c, …” (egy önálló név izolált csúcs), 2–8 csúcs. S: csúcsnevek vesszővel, pl. „a, c, e”.',
  validate: function (p) {
    var g = parseGraph(p.G, 8, 2), S = parseSeq(p.S), seen = {};
    if (!S.length) throw new Error('S-nek legyen legalább egy csúcsa.');
    S.forEach(function (v) { if (!g.adj[v]) throw new Error('„' + v + '” nem csúcsa G-nek.'); if (seen[v]) throw new Error(v + ' kétszer szerepel S-ben.'); seen[v] = 1; });
  },
  legend: [{ s: 'visit', label: 'S' }, { s: 'pivot', label: 'T = V \\ S' }, { s: 'new', label: 'Ḡ új élei' }, { s: 'ok', label: 'rendben' }, { s: 'bad', label: 'sérül' }, { s: 'found', label: 'klikk Ḡ-ben' }],
  notes: '<p><b>FTL ≤<sub>p</sub> Klikk:</b> Ḡ elkészítése O(n²). Egy halmaz G-ben pontosan akkor független, ha Ḡ-ben klikk. Ugyanez visszafelé is működik (Ḡ komplementere G), így Klikk ≤<sub>p</sub> FTL is.</p>' +
    '<p><b>FTL ≤<sub>p</sub> Lefogó:</b> egy S halmaz pontosan akkor független, ha V \\ S lefogó. Ha volna egy él, amelynek egyik végpontja sincs V \\ S-ben, akkor mindkét végpontja S-ben volna, tehát S nem volna független. És megfordítva. ' +
    'Így „van k elemű független halmaz” ⟺ „van n − k elemű lefogó halmaz”.</p>',
  run: function (p, R) {
    var g = parseGraph(p.G, 8, 2), V = g.nodes, n = V.length, S = parseSeq(p.S), k = S.length, inS = {};
    S.forEach(function (v) { inS[v] = 1; });
    var T = V.filter(function (v) { return !inS[v]; });
    var pos = circPos(V, n <= 5 ? 85 : 100);
    var gc = { nodes: V, edges: [], adj: {} };
    V.forEach(function (v) { gc.adj[v] = {}; });
    for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) if (!g.adj[V[i]][V[j]]) { gc.edges.push({ u: V[i], v: V[j] }); gc.adj[V[i]][V[j]] = gc.adj[V[j]][V[i]] = true; }
    var nsG = {}, esG = {}, exG = [], nsC = {}, esC = {}, exC = [], showC = false;
    var st3 = { ftl: '?', kl: '?', lf: '?' };
    S.forEach(function (v) { nsG[v] = { s: 'visit' }; });
    var mark = function (x) { return x === '?' ? '?' : x ? '<span class="ok">IGEN ✓</span>' : '<span class="bad">NEM ✗</span>'; };
    var tp = function () {
      return { type: 'text', id: 'X', title: 'A három példány', html:
        '<table class="tbl"><tr><th>probléma</th><th>példány</th><th>tanú</th><th></th></tr>' +
        '<tr><td>FTL</td><td>(G, k = ' + k + ')</td><td>S = {' + esc(S.join(', ')) + '}</td><td>' + mark(st3.ftl) + '</td></tr>' +
        '<tr><td>Klikk</td><td>(Ḡ, k = ' + k + ')</td><td>S = {' + esc(S.join(', ')) + '}</td><td>' + mark(st3.kl) + '</td></tr>' +
        '<tr><td>Lefogó</td><td>(G, n − k = ' + (n - k) + ')</td><td>T = {' + esc(T.join(', ')) + '}</td><td>' + mark(st3.lf) + '</td></tr></table>' };
    };
    var sc = function () {
      var o = [gpanel('G', 'G (n = ' + n + ')', g, pos, nsG, esG, exG)];
      if (showC) o.push(gpanel('C', 'Ḡ (komplementer)', gc, pos, nsC, esC, exC));
      o.push(tp());
      return o;
    };
    var F = function (line, msg, vars) { R.frame({ scene: sc(), line: line, msg: msg, vars: vars || { n: n, k: k }, stats: { 'G élei': g.edges.length, 'Ḡ élei': gc.edges.length } }); };
    F(1, 'FTL-példány: (G, k = ' + k + '), és egy jelölt S = {' + esc(S.join(', ')) + '} (kék). Először Klikk-példányt készítünk belőle.');
    showC = true;
    V.forEach(function (v) { nsC[v] = { s: inS[v] ? 'visit' : null }; });
    gc.edges.forEach(function (e) { esC[ek(e.u, e.v)] = { s: 'new' }; });
    F(2, 'Ḡ: ugyanazok a csúcsok, és uv pontosan akkor él Ḡ-ben, ha G-ben <b>nem</b> él. G-nek ' + g.edges.length + ', Ḡ-nek ' + gc.edges.length + ' éle van (összesen n(n − 1)/2 = ' + (n * (n - 1) / 2) + ' pár). f(G, k) = (Ḡ, k): O(n²) idő.');
    esC = {};
    var indep = true;
    for (i = 0; i < k; i++) for (j = i + 1; j < k; j++) {
      var u = S[i], v = S[j];
      nsG[u] = { s: 'cmp' }; nsG[v] = { s: 'cmp' }; nsC[u] = { s: 'cmp' }; nsC[v] = { s: 'cmp' };
      if (g.adj[u][v]) {
        indep = false;
        esG[ek(u, v)] = { s: 'bad' };
        exC.push({ u: u, v: v, k: 'x' + ek(u, v), s: 'bad', dashed: true, label: 'nincs él' });
        F(3, '{' + esc(u) + ', ' + esc(v) + '}: <span class="bad">G-ben él</span> ⟺ Ḡ-ben <span class="bad">nem él</span>. Ez a pár elrontja a függetlenséget G-ben, és a klikket Ḡ-ben.', { n: n, k: k, u: u, v: v });
      } else {
        esC[ek(u, v)] = { s: 'ok' };
        F(3, '{' + esc(u) + ', ' + esc(v) + '}: G-ben nem él ⟺ Ḡ-ben él ✓', { n: n, k: k, u: u, v: v });
      }
      nsG[u] = { s: 'visit' }; nsG[v] = { s: 'visit' }; nsC[u] = { s: 'visit' }; nsC[v] = { s: 'visit' };
    }
    st3.ftl = indep; st3.kl = indep;
    if (indep) { S.forEach(function (v) { nsC[v] = { s: 'found', bold: true }; }); }
    F(4, indep ? '<span class="ok">S minden párja független G-ben, tehát S klikk Ḡ-ben (zöld élek).</span> Az FTL-példány tanúja egyben a Klikk-példány tanúja: (G, k) ∈ FTL ⟺ (Ḡ, k) ∈ Klikk.' :
      '<span class="bad">S nem független G-ben, és pontosan ugyanezért nem klikk Ḡ-ben.</span> A válasz a redukció mentén nem változik (ehhez a tanúhoz mindkettő NEM).');
    showC = false; exC = []; esC = {};
    T.forEach(function (v) { nsG[v] = { s: 'pivot' }; });
    esG = {};
    F([5, 6], 'Most a <b>Lefogó</b>-példány: f(G, k) = (G, n − k) = (G, ' + (n - k) + '). A tanú T = V \\ S = {' + esc(T.join(', ')) + '} (lila).');
    var cover = true;
    g.edges.forEach(function (e) {
      var a = !inS[e.u] ? e.u : !inS[e.v] ? e.v : null;
      if (a) {
        esG[ek(e.u, e.v)] = { s: 'ok' };
        F(7, 'Az {' + esc(e.u) + ', ' + esc(e.v) + '} élt lefogja ' + esc(a) + ' ∈ T ✓', { n: n, 'n − k': n - k, 'él': e.u + e.v });
      } else {
        cover = false;
        esG[ek(e.u, e.v)] = { s: 'bad', label: 'nincs lefogva' };
        F(7, '<span class="bad">Az {' + esc(e.u) + ', ' + esc(e.v) + '} élnek egyik végpontja sincs T-ben</span> – tehát mindkét végpontja S-ben van, így S nem független. Ugyanaz az él a hiba oka mindkét feladatban.', { n: n, 'n − k': n - k, 'él': e.u + e.v });
      }
    });
    st3.lf = cover;
    F(8, cover ? '<span class="ok">T = V \\ S minden élt lefog, |T| = n − k = ' + (n - k) + '.</span> S független ⟺ V \\ S lefogó, így (G, k) ∈ FTL ⟺ (G, n − k) ∈ Lefogó.' :
      '<span class="bad">T nem lefogó</span> – és S sem független: a két állítás egyszerre igaz vagy hamis. A redukció a megoldásokat (S ↔ V \\ S) is egymásnak felelteti meg.');
  }
};

export const hamiltonTsp = {
  title: 'Hamilton-kör ≤p TSP',
  layout: 'wide',
  intro: '<p>A G gráfból elkészítjük a K<sub>n</sub> teljes gráfot: G élei 1, a nem-élek 2 súlyúak (szaggatott), K = n. Egy G-beli Hamilton-kör n súlyú körút; ' +
    'ha G-ben nincs Hamilton-kör, minden körút használ legalább egy 2 súlyú élt, így a súlya legalább n + 1. A hibás változat (K = n + 1) a 4. pont fontosságát mutatja.</p>',
  code: [
    'függvény f(G = (V, E)), n = |V|',
    '  minden u ≠ v párra : w(uv) ← 1, ha uv ∈ E;  különben w(uv) ← 2',
    '  K ← n;   vissza (Kₙ, w, K)',
    '▷ ⇒  G Hamilton-köre: n él, mind 1 súlyú ⇒ összsúly n ≤ K',
    '▷ ⇐  körút súlya ≤ n: n él, mind ≥ 1 ⇒ mind = 1 ⇒ mind G-beli',
    '▷ NEM-példány: minden körút ≥ n + 1 > K'
  ],
  scenarios: [
    { name: 'IGEN: van Hamilton-kör (n = 5)', params: { G: 'a-b, a-c, c-e, e-b, b-d, d-a, c-d', K: 'n' } },
    { name: 'NEM: nincs Hamilton-kör (n = 5)', params: { G: 'a-b, b-c, c-d, d-a, a-e', K: 'n' } },
    { name: 'Hibás konstrukció: K = n + 1', params: { G: 'a-b, b-c, c-d, d-a, a-e', K: 'n1' } },
    { name: 'IGEN: n = 6', params: { G: 'a-b, b-c, c-d, d-e, e-f, f-a, a-d, b-e', K: 'n' } }
  ],
  inputs: [
    { key: 'G', label: 'A G gráf élei (3–6 csúcs)', type: 'text', wide: true },
    { key: 'K', label: 'Korlát', type: 'select', options: [{ value: 'n', label: 'K = n (helyes)' }, { value: 'n1', label: 'K = n + 1 (hibás)' }] }
  ],
  inputHelp: 'Élek: „a-b, b-c, …” (irányítatlan; egy önálló név izolált csúcs). 3–6 csúcs. Ha nincs Hamilton-kör, az animáció mind az (n − 1)!/2 körutat végigpróbálja.',
  validate: function (p) { parseGraph(p.G, 6, 3); },
  legend: [{ s: 'ok', label: 'G éle (súly 1)' }, { s: 'path', label: 'körút éle, súly 1' }, { s: 'bad', label: 'körút éle, súly 2' }, { s: 'new', label: 'új él' }],
  notes: '<p><b>Polinomiális:</b> K<sub>n</sub>-nek n(n − 1)/2 éle van, mindegyik súlya O(1) idő alatt megadható. A súlyok kicsik (1 és 2), így a számok mérete sem okoz gondot.</p>' +
    '<p><b>(⇐) részletesen:</b> egy körút pontosan n élből áll, minden súly legalább 1, ezért a súly legalább n, és pontosan akkor n, ha minden él súlya 1, vagyis G-beli. ' +
    'Ha K = n + 1 volna, egyetlen 2 súlyú él is beleférne, és egy Hamilton-út + egy nem-él is IGEN-t adna – ez sérti a 4. pontot.</p>' +
    '<p>A TSP itt a döntési változat: „van-e legfeljebb K összsúlyú Hamilton-kör a teljes gráfban?”</p>',
  run: function (p, R) {
    var g = parseGraph(p.G, 6, 3), V = g.nodes, n = V.length, K = p.K === 'n1' ? n + 1 : n;
    var pos = circPos(V, n <= 4 ? 80 : n === 5 ? 95 : 105);
    var pairs = [];
    for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) pairs.push({ u: V[i], v: V[j], w: g.adj[V[i]][V[j]] ? 1 : 2, opp: n === 6 && j - i === 3 });
    var shown = 0, ksh = false, nsG = {}, esG = {}, kst = {}, nsK = {}, tbl = [], tst = {}, info = '';
    var kp = function () {
      var vis = pairs.slice(0, shown);
      return { type: 'graph', id: 'K', title: 'Kₙ súlyokkal' + (ksh ? ', K = ' + K : ''),
        nodes: V.map(function (v) { var o = nsK[v] || {}; return { id: v, x: pos[v].x, y: pos[v].y, s: o.s || null }; }),
        edges: vis.map(function (e) {
          var k2 = ek(e.u, e.v), o = { u: e.u, v: e.v, k: k2, w: e.w, s: kst[k2] || null, dashed: e.w === 2 };
          if (e.opp) { o.lx = (pos[e.u].x - pos[e.v].x) * 0.3; o.ly = (pos[e.u].y - pos[e.v].y) * 0.3 + 5; }
          return o;
        }) };
    };
    var sc = function () {
      var o = [gpanel('G', 'G (n = ' + n + ')', g, pos, nsG, esG)];
      if (shown) o.push(kp());
      if (tbl.length && tbl.length <= 12) o.push({ type: 'table', id: 'T', title: 'körutak', colHead: ['körút', 'súly'], rows: tbl.map(function (r) { return [r[0], r[1]]; }), states: U.clone(tst), fontSize: 14, cellH: 26 });
      else if (info) o.push({ type: 'text', id: 'I', title: 'körutak', html: info });
      return o;
    };
    var F = function (line, msg, vars) { R.frame({ scene: sc(), line: line, msg: msg, vars: vars || { n: n, K: ksh ? K : '?' }, stats: { 'Kₙ élei': shown, '1 súlyú': pairs.slice(0, shown).filter(function (e) { return e.w === 1; }).length } }); };
    F(1, 'Bemenet: a G gráf, n = ' + n + ' csúcs, ' + g.edges.length + ' él. Kérdés: van-e G-ben Hamilton-kör? Ebből TSP-példányt készítünk.');
    pairs.forEach(function (e) {
      shown++; var k2 = ek(e.u, e.v);
      kst[k2] = 'new'; esG[k2] = e.w === 1 ? { s: 'ok' } : undefined;
      F(2, '{' + esc(e.u) + ', ' + esc(e.v) + '}: ' + (e.w === 1 ? 'G-ben él ⇒ <b>w = 1</b>.' : 'G-ben nem él ⇒ <b>w = 2</b> (szaggatott).'), { n: n, 'pár': e.u + e.v, w: e.w });
      delete kst[k2]; delete esG[k2];
    });
    ksh = true;
    F(3, 'K ← ' + (K === n ? 'n = ' + n : 'n + 1 = ' + K + ' <span class="bad">(hibás választás!)</span>') + '. A TSP-kérdés: van-e K<sub>n</sub>-ben legfeljebb ' + K + ' összsúlyú körút? A konstrukció n(n − 1)/2 = ' + pairs.length + ' él: polinom idő.');
    var hc = hamCycle(g);
    if (hc) {
      hc.forEach(function (v, i2) { var w2 = hc[(i2 + 1) % n]; esG[ek(v, w2)] = { s: 'path' }; nsG[v] = { s: 'found' }; });
      F(4, '<b>(⇒)</b> G-ben van Hamilton-kör: ' + esc(seqStr(hc.concat([hc[0]]))) + '.', { n: n, K: K });
      hc.forEach(function (v, i2) { var w2 = hc[(i2 + 1) % n]; kst[ek(v, w2)] = 'path'; nsK[v] = { s: 'found' }; });
      F(4, 'Ugyanez a sorrend K<sub>n</sub>-ben körút, minden éle G-beli, tehát 1 súlyú: összsúly <b>' + n + ' ≤ K = ' + K + '</b>. <span class="ok">A TSP-példány IGEN.</span>', { n: n, K: K, 'súly': n });
      F(5, '<b>(⇐)</b> Megfordítva: ha egy körút súlya legfeljebb n, akkor – mivel n éle van és minden súly legalább 1 – minden éle 1 súlyú, azaz G-beli. Tehát a körút G Hamilton-köre. Ezért: G-ben van Hamilton-kör ⟺ (K<sub>n</sub>, w, n) ∈ TSP.', { n: n, K: K });
      return;
    }
    var T = tours(V), best = Infinity, bestT = null;
    F(6, 'G-ben nincs Hamilton-kör. Nézzük meg az összes körutat K<sub>n</sub>-ben: (n − 1)!/2 = ' + T.length + ' darab (az első csúcsot rögzítjük, és egy kört mindkét irányban egyszer számolunk).', { n: n, K: K });
    T.forEach(function (t, ti) {
      kst = {}; var wsum = 0, bad = 0;
      t.forEach(function (v, i2) { var w2 = t[(i2 + 1) % n], w = g.adj[v][w2] ? 1 : 2; wsum += w; if (w === 2) bad++; kst[ek(v, w2)] = w === 1 ? 'path' : 'bad'; });
      if (wsum < best) { best = wsum; bestT = t; }
      tbl.push([seqStr(t.concat([t[0]])), wsum]);
      tst = {}; tst[(tbl.length - 1) + ',0'] = 'active'; tst[(tbl.length - 1) + ',1'] = wsum <= K ? 'ok' : 'bad';
      info = '<p>kipróbált körutak: <b>' + (ti + 1) + ' / ' + T.length + '</b></p><p>eddigi legkisebb súly: <b>' + best + '</b></p><p>K = ' + K + '</p>';
      F(6, (ti + 1) + '. körút: ' + esc(seqStr(t.concat([t[0]]))) + ', ' + bad + ' darab 2 súlyú él (piros) ⇒ súly = ' + n + ' + ' + bad + ' = <b>' + wsum + '</b>' + (wsum <= K ? ' ≤ K' : ' &gt; K') + '.', { n: n, K: K, 'súly': wsum, 'legjobb': best });
    });
    kst = {}; tst = {};
    if (bestT) bestT.forEach(function (v, i2) { var w2 = bestT[(i2 + 1) % n]; kst[ek(v, w2)] = g.adj[v][w2] ? 'path' : 'bad'; });
    tbl.forEach(function (r, ri) { if (r[1] === best) tst[ri + ',1'] = best <= K ? 'ok' : 'bad'; });
    if (best > K) F(6, '<span class="ok">A legkisebb körút-súly ' + best + ' &gt; K = ' + K + ': a TSP-példány NEM, ahogy az eredeti is (NEM ↦ NEM).</span> Minden körút tartalmaz legalább egy nem-élt, mert különben Hamilton-kör volna G-ben.', { n: n, K: K, 'legjobb': best });
    else F(6, '<span class="bad">A legkisebb súly ' + best + ' ≤ K = ' + K + ': a TSP-példány IGEN, pedig G-nek nincs Hamilton-köre!</span> f(x) ∈ B, de x ∉ A: a <b>4. pont sérül</b>, ez nem visszavezetés. ' +
      'A kiemelt körút egy Hamilton-út + egy 2 súlyú „ugrás”. Helyesen K = n.', { n: n, K: K, 'legjobb': best });
  }
};

export const reszletosszegParticio = {
  title: 'Részletösszeg ≤p Partíció',
  intro: '<p>Felül a Részletösszeg-példány, alatta a belőle készített Partíció-példány (két új számmal). Az elemek a két oldalra „átúsznak”: így látszik, hogyan felel meg egy b összegű részhalmaz egy partíciónak, és fordítva.</p>',
  code: [
    'függvény f(a₁, …, aₙ, b)',
    '  S ← a₁ + … + aₙ',
    '  aₙ₊₁ ← 2S − b;   aₙ₊₂ ← S + b',
    '  vissza (a₁, …, aₙ₊₂)     ▷ összeg 4S, egy oldal 2S',
    '▷ (2S − b) + (S + b) = 3S > 2S ⇒ a két új szám külön oldalra kerül',
    '▷ ⇒  ∑ᵢ∈I aᵢ = b :  {2S − b} ∪ I  |  {S + b} ∪ (többi)',
    '▷     oldalösszegek: (2S − b) + b = 2S,   (S + b) + (S − b) = 2S',
    '▷ ⇐  a 2S − b melletti eredeti elemek összege 2S − (2S − b) = b',
    '▷ NEM-példány: nincs b összegű részhalmaz ⇒ nincs partíció'
  ],
  scenarios: [
    { name: 'IGEN: a = 3, 5, 7, 9; b = 8', params: { a: [3, 5, 7, 9], b: 8 } },
    { name: 'IGEN: a = 4, 1, 6, 2, 7; b = 13', params: { a: [4, 1, 6, 2, 7], b: 13 } },
    { name: 'NEM: a = 2, 4, 6, 10; b = 9', params: { a: [2, 4, 6, 10], b: 9 } }
  ],
  inputs: [
    { key: 'a', label: 'Számok a₁, …, aₙ (pozitív egészek)', type: 'array' },
    { key: 'b', label: 'Célösszeg b', type: 'number' }
  ],
  inputHelp: 'Legfeljebb 8 pozitív egész (≤ 999), vesszővel elválasztva; 1 ≤ b ≤ S. (Ha b > S, a válasz triviálisan NEM.)',
  validate: function (p) {
    posInts(p.a, 8);
    var S = p.a.reduce(function (x, y) { return x + y; }, 0);
    if (!(p.b >= 1 && p.b <= S && Math.floor(p.b) === p.b)) throw new Error('b egész legyen, 1 ≤ b ≤ S = ' + S + '.');
  },
  legend: [{ s: 'new', label: 'új szám' }, { s: 'ok', label: 'I elemei (összeg b)' }, { s: 'cmp', label: 'vizsgált' }, { s: 'bad', label: 'ellentmondás' }],
  notes: '<p><b>Polinomiális:</b> S kiszámolása n összeadás, a két új szám O(log S) bites: a kimenet hossza lineáris. ' +
    '<b>(⇒)</b> I mellé 2S − b, a többi mellé S + b: mindkét oldal 2S. <b>(⇐)</b> Egy partícióban a két új szám külön oldalon van (3S &gt; 2S), így a 2S − b melletti eredeti elemek összege pontosan b.</p>' +
    '<p>b = S esetén 2S − b = S és S + b = 2S: az egyik oldalon egyedül S + b áll, a másikon minden eredeti elem – ez is helyes.</p>',
  run: function (p, R) {
    var a = p.a.slice(), b = p.b, n = a.length, S = a.reduce(function (x, y) { return x + y; }, 0), N1 = 2 * S - b, N2 = S + b;
    var aSt = {}, pSt = {}, P = null, gaps = [], ranges = [], info = '';
    var orig = a.map(function (x, i) { return { v: x, k: 'a' + i, sub: 'a' + subs(i + 1) }; });
    var it1 = { v: N1, k: 'n1', sub: '2S − b' }, it2 = { v: N2, k: 'n2', sub: 'S + b' };
    var sc = function () {
      var o = [{ type: 'array', id: 'A', title: 'Részletösszeg: a₁, …, aₙ;  b = ' + b, items: a.map(function (x, i) { return { v: x, k: 'q' + i, s: aSt[i] || null }; }) },
        { type: 'text', id: 'X', title: 'számolás', html: info || '<p>S = ?</p>' }];
      if (P) o.push({ type: 'array', id: 'P', title: 'Partíció-példány: f(a, b)', br: true, showIdx: false, items: P.map(function (it) { return { v: it.v, k: it.k, sub: it.sub, s: pSt[it.k] || null }; }), gaps: gaps.slice(), ranges: U.clone(ranges) });
      return o;
    };
    var F = function (line, msg, v) { R.frame({ scene: sc(), line: line, msg: msg, vars: v || { n: n, b: b, S: S }, stats: { 'Partíció-elemek': P ? P.length : 0 } }); };
    F(1, 'Részletösszeg-példány: a = (' + a.join(', ') + '), b = ' + b + '. Kérdés: van-e olyan részhalmaz, amelynek összege pontosan b?', { n: n, b: b });
    info = '<p>S = ' + a.join(' + ') + ' = <b>' + S + '</b></p>';
    F(2, 'S = ∑ aᵢ = ' + S + '.');
    info += '<p>2S − b = ' + (2 * S) + ' − ' + b + ' = <b>' + N1 + '</b><br>S + b = ' + S + ' + ' + b + ' = <b>' + N2 + '</b></p>';
    P = orig.concat([it1, it2]); pSt.n1 = 'new'; pSt.n2 = 'new';
    F(3, 'Két új számot veszünk fel: 2S − b = ' + N1 + ' és S + b = ' + N2 + '. A Partíció-példány ' + (n + 2) + ' számból áll.');
    info += '<p>összeg: S + (2S − b) + (S + b) = <b>4S = ' + (4 * S) + '</b><br>egy oldal: <b>2S = ' + (2 * S) + '</b></p>';
    F(4, 'Az összes szám összege S + (2S − b) + (S + b) = 4S = ' + (4 * S) + ', tehát egy partícióban mindkét oldal összege 2S = ' + (2 * S) + '.');
    pSt.n1 = 'cmp'; pSt.n2 = 'cmp';
    P = [it1].concat(orig).concat([it2]); gaps = [1, n + 1];
    ranges = [{ from: 1, to: 1, label: '1. oldal', k: 's1' }, { from: 2, to: n + 1, label: 'még nincs eldöntve', k: 'mid' }, { from: n + 2, to: n + 2, label: '2. oldal', k: 's2' }];
    F(5, 'A két új szám összege (2S − b) + (S + b) = 3S = ' + (3 * S) + ' &gt; 2S = ' + (2 * S) + ', ezért <b>nem kerülhetnek egy oldalra</b>. Az egyik oldalon 2S − b, a másikon S + b áll, mellettük eredeti elemek.');
    pSt.n1 = 'new'; pSt.n2 = 'new';
    var I = subsetWithSum(a, b);
    if (I) {
      I.forEach(function (i) { aSt[i] = 'ok'; });
      F(6, '<b>(⇒)</b> A Részletösszeg-példány IGEN: például I = {' + I.map(function (i) { return i + 1; }).join(', ') + '}, ' + I.map(function (i) { return a[i]; }).join(' + ') + ' = ' + b + ' = b.', { n: n, b: b, S: S, I: I.map(function (i) { return i + 1; }) });
      var rest = U.range(0, n - 1).filter(function (i) { return I.indexOf(i) < 0; });
      P = [it1].concat(I.map(function (i) { return orig[i]; })).concat([it2]).concat(rest.map(function (i) { return orig[i]; }));
      I.forEach(function (i) { pSt['a' + i] = 'ok'; });
      gaps = [I.length + 1];
      var sumR = rest.reduce(function (x, i) { return x + a[i]; }, 0);
      ranges = [{ from: 1, to: I.length + 1, label: 'Σ = ' + N1 + ' + ' + b + ' = ' + (2 * S), s: 'ok', k: 's1' }, { from: I.length + 2, to: n + 2, label: 'Σ = ' + N2 + ' + ' + sumR + ' = ' + (N2 + sumR), s: 'ok', k: 's2' }];
      F([6, 7], 'I elemei a 2S − b = ' + N1 + ' mellé, a többi az S + b = ' + N2 + ' mellé kerül. Oldalösszegek: (2S − b) + b = ' + (2 * S) + ' és (S + b) + (S − b) = ' + N2 + ' + ' + sumR + ' = ' + (N2 + sumR) + '. <span class="ok">Ez partíció: IGEN ↦ IGEN.</span>', { n: n, b: b, S: S, I: I.map(function (i) { return i + 1; }) });
      Object.keys(pSt).forEach(function (k) { if (k !== 'n1' && k !== 'n2') pSt[k] = I.indexOf(+k.slice(1)) >= 0 ? 'cmp' : null; });
      aSt = {};
      F(8, '<b>(⇐)</b> Fordítva: vegyünk egy tetszőleges partíciót. A két új szám külön oldalon van, és a 2S − b oldalán lévő eredeti elemek (sárga) összege 2S − (2S − b) = <b>b</b> – ez egy megoldás a Részletösszeg-példányra.', { n: n, b: b, S: S });
      return;
    }
    var sums = subsetSums(a);
    info += '<p>a részhalmazok összegei (2<sup>' + n + '</sup> részhalmaz):<br>' + sums.map(function (x) { return x === b ? chip(x, 'ok') : String(x); }).join(', ') + '</p>';
    F(9, 'Az összes részhalmaz összegét felsoroltuk: <span class="bad">b = ' + b + ' nincs köztük</span>, tehát a Részletösszeg-példány NEM.', { n: n, b: b, S: S });
    pSt = { n1: 'bad', n2: 'new' };
    F(9, 'Ha a Partíció-példánynak volna megoldása, a 2S − b = ' + N1 + ' oldalán lévő eredeti elemek összege pontosan b = ' + b + ' volna (⇐ irány) – ilyen részhalmaz nincs. <span class="ok">Tehát a Partíció-példány is NEM: NEM ↦ NEM.</span>', { n: n, b: b, S: S });
  }
};
