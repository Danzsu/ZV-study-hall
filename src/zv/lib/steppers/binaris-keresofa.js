import { util as U } from './engine.js';

var chip = U.chip;
var esc = U.esc;
var MAIN = [50, 30, 70, 20, 40, 60, 80, 10, 35, 45, 65, 85];   // a fő példafa beszúrási sorrendje
var NOTES = ['F', 'B', 'A', 'D', 'C', 'E', 'G', 'I', 'H'];       // beszúrási sorrend = preorder
var NOTES_IN = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
var NOTES_POST = ['A', 'C', 'E', 'D', 'B', 'H', 'I', 'G', 'F'];
var MAXN = 15;

function K(k, s) { return chip(String(k), s); }

function sideW(s) { return s === 'l' ? 'bal' : 'jobb'; }

function fx(v, d) { return v.toFixed(d === undefined ? 1 : d).replace('.', ','); }

function joinK(a) { return a.map(String).join(', '); }

/* bináris keresőfa állandó csúcsazonosítókkal (n0, n1, …) és szülőmutatókkal */
function BST() { this.root = null; this.N = {}; this.cnt = 0; }
BST.prototype.node = function (k) { var id = 'n' + (this.cnt++); this.N[id] = { k: k, l: null, r: null, p: null }; return id; };
BST.prototype.link = function (par, side, id) {
  if (par === null) this.root = id; else this.N[par][side] = id;
  if (id !== null) this.N[id].p = par;
};
BST.prototype.insert = function (k) {
  if (this.root === null) { this.root = this.node(k); return this.root; }
  var v = this.root;
  for (;;) {
    var n = this.N[v];
    if (k === n.k) return null;
    var sd = k < n.k ? 'l' : 'r';
    if (n[sd] === null) { var id = this.node(k); this.link(v, sd, id); return id; }
    v = n[sd];
  }
};
BST.prototype.find = function (k) { var v = this.root; while (v !== null) { var n = this.N[v]; if (k === n.k) return v; v = k < n.k ? n.l : n.r; } return null; };
BST.prototype.h = function (v) { if (v === undefined) v = this.root; if (v === null) return -1; return 1 + Math.max(this.h(this.N[v].l), this.h(this.N[v].r)); };
BST.prototype.depth = function (v) { var d = 0; while (this.N[v].p !== null) { v = this.N[v].p; d++; } return d; };
BST.prototype.ino = function (v, out) { out = out || []; if (v === undefined) v = this.root; if (v === null) return out; this.ino(this.N[v].l, out); out.push(v); this.ino(this.N[v].r, out); return out; };
BST.prototype.pre = function (v, out) { out = out || []; if (v === undefined) v = this.root; if (v === null) return out; out.push(v); this.pre(this.N[v].l, out); this.pre(this.N[v].r, out); return out; };
BST.prototype.post = function (v, out) { out = out || []; if (v === undefined) v = this.root; if (v === null) return out; this.post(this.N[v].l, out); this.post(this.N[v].r, out); out.push(v); return out; };
BST.prototype.sub = function (v) { return v === null || v === undefined ? [] : this.pre(v); };
BST.prototype.size = function () { return Object.keys(this.N).length; };
BST.prototype.sideOf = function (v) { var p = this.N[v].p; return p === null ? null : (this.N[p].l === v ? 'l' : 'r'); };
BST.prototype.remove = function (v) { // v-nek legfeljebb egy gyereke van: kivágás
  var n = this.N[v], c = n.l !== null ? n.l : n.r, p = n.p, sd = this.sideOf(v);
  this.link(p, sd, c);
  delete this.N[v];
  return c;
};
BST.prototype.keys = function (ids) { var T = this; return ids.map(function (id) { return T.N[id].k; }); };

function buildBST(keys) { var T = new BST(); (keys || []).forEach(function (k) { T.insert(k); }); return T; }

function avgDepth(T) { var ids = Object.keys(T.N), s = 0; ids.forEach(function (id) { s += T.depth(id); }); return ids.length ? s / ids.length : 0; }

function dyFor(h) { return h <= 3 ? 62 : Math.max(42, Math.floor(210 / h)); }  // függőleges csúcstávolság a fa magasságához

function minH(n) { return n ? Math.ceil(Math.log(n + 1) / Math.LN2) - 1 : -1; }

/* fa-panel egy BST-ből */
function tp(T, o) {
  o = o || {};
  var nodes = {};
  Object.keys(T.N).forEach(function (id) {
    var n = T.N[id], nd = { label: n.k, l: n.l, r: n.r };
    if (o.st && o.st[id]) nd.s = o.st[id];
    if (o.es && o.es[id]) nd.es = o.es[id];
    if (o.sub && o.sub[id] !== undefined && o.sub[id] !== null) nd.sub = String(o.sub[id]);
    if (o.tag && o.tag[id]) nd.tag = o.tag[id];
    nodes[id] = nd;
  });
  var p = { type: 'tree', id: o.id || 'T', title: o.title || '', root: T.root, nodes: nodes, marks: o.marks || [], float: o.float || [] };
  if (o.dy) p.dy = o.dy;
  if (o.dx) p.dx = o.dx;
  if (o.br) p.br = true;
  if (o.scale) p.scale = o.scale;
  return p;
}

/* inorder-lista panel */
function inoPanel(T, o) {
  o = o || {};
  return { type: 'list', id: o.id || 'L', title: o.title || 'Inorder sorrend', br: o.br !== false,
    items: T.ino().map(function (id) { return { v: String(T.N[id].k), s: (o.st && o.st[id]) || null }; }), empty: '(üres fa)', cellH: 30, fontSize: 15 };
}

/* bemenetek */
function parseKey(s) {
  s = String(s === undefined || s === null ? '' : s).trim();
  if (!s) throw new Error('Add meg a kulcsot.');
  var n = Number(s);
  return isFinite(n) ? n : s;
}

function parseKeysOpt(s) { return String(s === undefined || s === null ? '' : s).trim() ? U.parseNums(s) : []; }

function checkKeys(keys, o) {
  o = o || {};
  var max = o.max || MAXN;
  if (!Array.isArray(keys)) throw new Error('Hibás kulcslista.');
  if (!o.allowEmpty && !keys.length) throw new Error('Adj meg legalább egy kulcsot.');
  var seen = {}, distinct = 0;
  keys.forEach(function (k) {
    if (String(k).length > 5) throw new Error('Túl hosszú kulcs: „' + k + '” (legfeljebb 5 karakter legyen).');
    if (seen['_' + k]) { if (!o.allowDup) throw new Error('A kulcsok legyenek különbözők (ismétlődik: ' + k + ').'); }
    else { seen['_' + k] = 1; distinct++; }
  });
  if (distinct > max) throw new Error('Legfeljebb ' + max + ' különböző kulcs legyen, hogy a fa olvasható maradjon.');
}

function checkX(keys, x) {
  if (keys.length && typeof keys[0] === 'number' && typeof x !== 'number') throw new Error('A fa kulcsai számok, ezért x is szám legyen.');
}

function normX(keys, x) { return (keys.length && typeof keys[0] === 'string') ? String(x) : x; }
var IN_KEYS = { key: 'keys', label: 'A fa kulcsai beszúrási sorrendben (ebből épül a fa)', type: 'array' };
var IN_X = { key: 'x', label: 'x (kulcs)', type: 'text', parse: parseKey };
var KEYS_HELP = 'A kulcsokat vesszővel vagy szóközzel válaszd el; lehetnek számok vagy rövid szövegek (pl. betűk). Legfeljebb ' + MAXN + ' kulcs. A fa ebben a sorrendben, sima BST-beszúrásokkal épül fel.';
var TRAV_NAME = { pre: 'Preorder', 'in': 'Inorder', post: 'Postorder', level: 'Szintfolytonos' };

function reconPure(P, I, pre) {
  var pos = {};
  I.forEach(function (v, i) { pos[String(v)] = i; });
  var T = { root: null, N: {} };
  function b(p1, p2, i1, i2) {
    if (p1 > p2) return null;
    var g = pre ? P[p1] : P[p2], k = pos[String(g)];
    if (k === undefined || k < i1 || k > i2) throw new Error('Ellentmondás: ' + g + ' nincs benne a neki megfelelő inorder-szakaszban (I[' + (i1 + 1) + '..' + (i2 + 1) + ']), tehát a két sorozat nem ugyanannak a fának a bejárása.');
    var id = 'x' + k, bb = k - i1, lp1 = pre ? p1 + 1 : p1;
    T.N[id] = { k: g, l: null, r: null, p: null };
    T.N[id].l = b(lp1, lp1 + bb - 1, i1, k - 1);
    T.N[id].r = b(lp1 + bb, pre ? p2 : p2 - 1, k + 1, i2);
    return id;
  }
  T.root = b(0, P.length - 1, 0, I.length - 1);
  return T;
}

function travIds(N, root, kind) {
  var out = [];
  (function w(v) {
    if (v === null) return;
    if (kind === 'pre') out.push(v);
    w(N[v].l);
    if (kind === 'in') out.push(v);
    w(N[v].r);
    if (kind === 'post') out.push(v);
  })(root);
  return out.map(function (id) { return N[id].k; });
}

export const bejarasok = {
  title: 'Bejárások',
  intro: '<p>A három rekurzív bejárás csak abban tér el, hogy a gyökeret <b>mikor</b> dolgozzuk fel (a részfái előtt, között vagy után). Jobbra a <b>hívási verem</b> látszik, szintfolytonos bejárásnál alul a <b>sor</b>; a csúcsok alatti szám a feldolgozás sorszáma.</p>',
  code: [
    'eljárás Bejár(v)',
    '  ha v = nil akkor vissza',
    '  Feldolgoz(v) ▷ csak preorder',
    '  Bejár(bal(v))',
    '  Feldolgoz(v) ▷ csak inorder',
    '  Bejár(jobb(v))',
    '  Feldolgoz(v) ▷ csak postorder',
    '  vissza ▷ v részfája kész',
    'eljárás Szintfolytonos(gyökér)',
    '  Q ← üres sor; Sorba(Q, gyökér)',
    '  amíg Q nem üres :',
    '    v ← Sorból(Q); Feldolgoz(v)',
    '    ha bal(v) ≠ nil akkor Sorba(Q, bal(v))',
    '    ha jobb(v) ≠ nil akkor Sorba(Q, jobb(v))'
  ],
  scenarios: [
    { name: 'Preorder', params: { keys: NOTES, type: 'pre' } },
    { name: 'Inorder', params: { keys: NOTES, type: 'in' } },
    { name: 'Postorder', params: { keys: NOTES, type: 'post' } },
    { name: 'Szintfolytonos', params: { keys: NOTES, type: 'level' } },
    { name: 'Inorder egy számokat tartalmazó BST-n', params: { keys: [50, 30, 70, 20, 40, 60, 80], type: 'in' } }
  ],
  inputs: [
    { key: 'keys', label: 'Kulcsok beszúrási sorrendben (ebből épül a keresőfa)', type: 'array' },
    { key: 'type', label: 'Bejárás', type: 'select', options: [{ value: 'pre', label: 'Preorder' }, { value: 'in', label: 'Inorder' }, { value: 'post', label: 'Postorder' }, { value: 'level', label: 'Szintfolytonos' }] }
  ],
  inputHelp: KEYS_HELP + '',
  validate: function (p) { checkKeys(p.keys); if (!TRAV_NAME[p.type]) throw new Error('Válassz bejárást.'); },
  legend: [{ s: 'active', label: 'aktuális csúcs (v)' }, { s: 'visit', label: 'hívása a veremben / a sorban vár' }, { s: 'found', label: 'most feldolgozott' }, { s: 'done', label: 'már feldolgozott' }, { s: 'empty', label: 'üres részfa (nil)' }],
  notes:
    '<table class="tbl"><tr><th>Név</th><th>Sorrend</th><th>Tipikus használat</th></tr>' +
    '<tr><td><b>Preorder</b> (gyökér–bal–jobb)</td><td>v, bal részfa, jobb részfa</td><td>fa másolása, prefix kifejezés</td></tr>' +
    '<tr><td><b>Inorder</b> (bal–gyökér–jobb)</td><td>bal részfa, v, jobb részfa</td><td>BST elemei <i>rendezve</i></td></tr>' +
    '<tr><td><b>Postorder</b> (bal–jobb–gyökér)</td><td>bal részfa, jobb részfa, v</td><td>fa törlése, kifejezés kiértékelése</td></tr>' +
    '<tr><td><b>Szintfolytonos</b></td><td>szintenként, balról jobbra</td><td>sorral (BFS-szel)</td></tr></table>' +
    '<p>Mindegyik bejárás <b>O(n)</b> idejű, hiszen minden csúcsot konstans munkával egyszer kezel. A rekurzív változat pontosan 2n + 1 hívást végez (n valódi csúcsra és n + 1 üres részfára), a verem mélysége legfeljebb h + 2. A szintfolytonos bejárásnál minden csúcs pontosan egyszer kerül be a sorba és egyszer ki.</p>' +
    '<p>A betűs példa: Preorder F, B, A, D, C, E, G, I, H; Inorder A, …, I; Postorder A, C, E, D, B, H, I, G, F; Szintfolytonos F, B, G, A, D, I, C, E, H.</p>',
  run: function (p, R) {
    var T = buildBST(p.keys), type = p.type, n = T.size(), name = TRAV_NAME[type], rec = type !== 'level';
    var out = [], stack = [], Q = [], calls = 0, nils = 0, qin = 0, fresh = null, nilF = null, maxSt = 0;
    var L = function (id) { return String(T.N[id].k); };
    var C = function (id, s) { return K(T.N[id].k, s); };
    var done = function (id) { return out.indexOf(id) >= 0; };
    function scene(cur) {
      var st = {}, es = {}, sub = {}, marks = [], fl = [];
      if (rec) stack.forEach(function (id) { st[id] = 'visit'; if (id !== T.root) es[id] = 'active'; });
      else Q.forEach(function (id) { st[id] = 'visit'; });
      out.forEach(function (id, i) { st[id] = 'done'; sub[id] = (i + 1) + '.'; });
      if (cur && !done(cur)) st[cur] = 'active';
      if (fresh) st[fresh] = 'found';
      if (cur) marks.push({ node: cur, label: 'v' });
      if (nilF) {
        var nid = 'nil' + nilF.at + nilF.side;
        fl.push({ id: nid, label: 'nil', at: nilF.at, dx: nilF.side === 'l' ? -23 : 23, dy: 56, s: 'empty' });
        marks.push({ node: nid, label: 'v' });
      }
      var panels = [tp(T, { id: 'T', title: name + ' bejárás', st: st, es: es, sub: sub, marks: marks, float: fl, dy: 56, scale: rec ? 0.75 : 0.85 })];
      if (rec) {
        var items = stack.map(function (id) { return 'Bejár(' + L(id) + ')'; });
        if (nilF) items.push('Bejár(nil)');
        items.reverse();
        panels.push({ type: 'list', id: 'S', title: 'Hívási verem', dir: 'v', style: 'stack', fontSize: 14, cellH: 28, items: items.map(function (s, i) { return { v: s, s: i === 0 ? 'active' : 'visit' }; }), empty: 'üres' });
      } else {
        panels.push({ type: 'list', id: 'Q', title: 'Sor (Q)', style: 'queue', br: true, cellH: 30, items: Q.map(function (id) { return { v: L(id), s: 'visit' }; }), empty: 'üres' });
      }
      panels.push({ type: 'list', id: 'O', title: 'Kimenet (' + name.toLowerCase() + ')', br: true, cellH: 30, items: out.map(function (id) { return { v: L(id), s: id === fresh ? 'found' : 'done' }; }), empty: '(még üres)' });
      return panels;
    }
    function V(cur) {
      var o = { v: cur === null ? 'nil' : L(cur) };
      if (rec) o['hívási mélység'] = stack.length + (nilF ? 1 : 0); else o['sor hossza'] = Q.length;
      o['kimenet'] = out.length ? joinK(T.keys(out)) : '–';
      return o;
    }
    function S() { var o = { 'feldolgozva': out.length + ' / ' + n }; if (rec) o['hívások'] = calls; else o['sorba tett'] = qin; return o; }
    function fr(cur, line, msg) { maxSt = Math.max(maxSt, stack.length + (nilF ? 1 : 0)); R.frame({ scene: scene(cur), line: line, msg: msg, vars: V(cur), stats: S() }); }

    function process(id, line, why) {
      out.push(id); fresh = id;
      fr(id, line, why + ' Feldolgozzuk: ' + C(id, 'found') + ' a kimenet ' + out.length + '. eleme.');
      fresh = null;
    }
    function child(id, sd) {
      var c = T.N[id][sd];
      if (c !== null) { recur(c, id, sd); return; }
      calls++; nils++;
      nilF = { at: id, side: sd };
      fr(null, [sd === 'l' ? 4 : 6, 2], sideW(sd) + '(' + C(id) + ') = nil, ezért a Bejár(nil) hívás a 2. sorban azonnal visszatér: üres részfa, nincs mit feldolgozni.');
      nilF = null;
    }
    function recur(id, par, sd) {
      calls++; stack.push(id);
      var where = par === null ? 'A bejárás a gyökérrel indul.' : 'Lemegyünk ' + L(par) + ' ' + sideW(sd) + ' részfájába (' + (sd === 'l' ? 4 : 6) + '. sor).';
      fr(id, 2, 'Bejár(' + C(id, 'active') + ') hívás. ' + where + ' v ≠ nil, ezért a 2. sor nem tér vissza.');
      if (type === 'pre') process(id, 3, 'Preorder: a gyökeret a részfái <b>előtt</b> dolgozzuk fel.');
      child(id, 'l');
      if (type === 'in') process(id, 5, 'Inorder: ' + L(id) + ' bal részfája kész, most jön maga a csúcs, utána a jobb részfa.');
      child(id, 'r');
      if (type === 'post') process(id, 7, 'Postorder: ' + L(id) + ' mindkét részfája kész, a csúcs az <b>utolsó</b>.');
      stack.pop();
      var back = stack.length ? stack[stack.length - 1] : null;
      fr(back, 8, L(id) + ' részfája kész, Bejár(' + C(id, 'done') + ') visszatér' + (back !== null ? ' a hívójához, Bejár(' + L(back) + ')-hez.' : '. Ez volt a legkülső hívás, a bejárás véget ért.'));
    }

    if (rec) recur(T.root, null, null);
    else {
      Q.push(T.root); qin++;
      fr(null, 10, 'Létrehozzuk az üres Q sort, és betesszük a gyökeret: ' + C(T.root, 'visit') + '.');
      while (Q.length) {
        var v = Q.shift();
        out.push(v); fresh = v;
        fr(v, [11, 12], 'Q nem üres. Kivesszük az elejét: v = ' + C(v, 'found') + ', és feldolgozzuk (a kimenet ' + out.length + '. eleme). A sor miatt a csúcsok szintenként, balról jobbra jönnek.');
        fresh = null;
        ['l', 'r'].forEach(function (sd) {
          var c = T.N[v][sd], line = sd === 'l' ? 13 : 14;
          if (c !== null) { Q.push(c); qin++; fr(v, line, sideW(sd) + '(' + L(v) + ') = ' + C(c, 'visit') + ' ≠ nil: a sor végére tesszük.'); }
          else fr(v, line, sideW(sd) + '(' + L(v) + ') = nil: nincs mit betenni.');
        });
      }
      fr(null, 11, 'A sor üres: minden csúcsot feldolgoztunk.');
    }
    var seq = joinK(T.keys(out));
    var msg = '<span class="ok">Kész.</span> ' + name + ': ' + seq + '. ';
    if (type === 'in') msg += 'Mivel a fa bináris keresőfa, az inorder bejárás a kulcsokat növekvő sorrendben adja. ';
    if (rec) msg += 'n = ' + n + ' csúcs, 2n + 1 = ' + calls + ' hívás (' + n + ' valódi csúcsra és ' + nils + ' üres részfára), a verem legfeljebb ' + maxSt + ' mély volt (h + 2 = ' + (T.h() + 2) + '). Lépésszám: O(n).';
    else msg += 'Minden csúcs egyszer került be a sorba és egyszer ki: ' + qin + ' sorba tétel, a lépésszám O(n).';
    fr(null, null, msg);
  }
};

export const visszaepites = {
  title: 'Fa rekonstrukciója két bejárásból',
  intro: '<p>A preorder első (postorder utolsó) eleme a gyökér. Megkeressük az inorderben: ami tőle balra van, az a bal részfa, ami jobbra, az a jobb részfa. A bal részfa méretéből (b) a másik sorozatban is kiolvassuk a két részt, és rekurzívan folytatjuk.</p>',
  code: [
    'függvény Épít(P[p1..p2], I[i1..i2])',
    '  ha p1 > p2 akkor vissza nil ▷ üres szakasz: üres részfa',
    '  ha preorder: gy ← P[p1]; P′ ← P[p1+1..p2]',
    '  ha postorder: gy ← P[p2]; P′ ← P[p1..p2−1]',
    '  k ← gy helye az I[i1..i2] szakaszban',
    '  b ← k − i1 ▷ a bal részfa mérete',
    '  bal(gy) ← Épít(P′ első b eleme, I[i1..k−1])',
    '  jobb(gy) ← Épít(P′ többi eleme, I[k+1..i2])',
    '  vissza gy'
  ],
  scenarios: [
    { name: 'Preorder + inorder: betűk', params: { mode: 'pre', P: NOTES, I: NOTES_IN } },
    { name: 'Preorder + inorder: másik fa', params: { mode: 'pre', P: [1, 2, 4, 5, 7, 3, 6], I: [4, 2, 7, 5, 1, 3, 6] } },
    { name: 'Postorder + inorder: betűk', params: { mode: 'post', P: NOTES_POST, I: NOTES_IN } },
    { name: 'Postorder + inorder: másik fa', params: { mode: 'post', P: [4, 7, 5, 2, 6, 3, 1], I: [4, 2, 7, 5, 1, 3, 6] } }
  ],
  inputs: [
    { key: 'mode', label: 'Melyik két bejárás?', type: 'select', options: [{ value: 'pre', label: 'preorder + inorder' }, { value: 'post', label: 'postorder + inorder' }] },
    { key: 'P', label: 'Preorder, ill. postorder sorozat (P)', type: 'array' },
    { key: 'I', label: 'Inorder sorozat (I)', type: 'array' }
  ],
  inputHelp: 'A két sorozat ugyanazokat a különböző címkéket tartalmazza (legfeljebb 15 elem). Ha nem ugyanannak a fának a bejárásai, a futtatás kiírja, hol akad el az eljárás.',
  validate: function (p) {
    if (p.mode !== 'pre' && p.mode !== 'post') throw new Error('Válaszd ki a bejárás-párt.');
    if (p.P.length !== p.I.length) throw new Error('A két sorozat legyen egyforma hosszú (most ' + p.P.length + ' és ' + p.I.length + ').');
    checkKeys(p.P); checkKeys(p.I);
    var s = {};
    p.I.forEach(function (v) { s['_' + v] = 1; });
    p.P.forEach(function (v) { if (!s['_' + v]) throw new Error('A(z) „' + v + '” elem nincs benne az inorder sorozatban: a két sorozat elemei legyenek ugyanazok.'); });
    reconPure(p.P, p.I, p.mode === 'pre');
  },
  legend: [{ s: 'cmp', label: 'aktuális szakasz' }, { s: 'pivot', label: 'gyökér (gy)' }, { s: 'active', label: 'bal részfa' }, { s: 'swap', label: 'jobb részfa' }, { s: 'visit', label: 'hívása folyamatban' }, { s: 'done', label: 'kész részfa' }],
  notes:
    '<p><b>Miért működik?</b> Preorderben (gyökér–bal–jobb) a gyökér a szakasz első eleme, postorderben (bal–jobb–gyökér) az utolsó. Az inorder (bal–gyökér–jobb) a gyökérnél pontosan két részre vágódik, és a bal rész mérete (b) megmondja, hogy a másik sorozatban hol a határ: mindkét sorozatban a bal részfa elemei összefüggő blokkot alkotnak, ugyanannyi elemmel. Különböző kulcsok kellenek, különben a gyökér helye nem egyértelmű az inorderben.</p>' +
    '<p><b>Lépésszám:</b> ha a gyökeret lineárisan keressük az inorderben, legrosszabb esetben (lánc) O(n²); ha előre eltároljuk minden elem inorder-indexét (pl. hasítótáblában), O(n).</p>' +
    '<p>A preorder és a postorder együtt viszont <b>nem</b> elég : a gyökér egyetlen gyerekéről nem derül ki, hogy bal vagy jobb.</p>',
  run: function (p, R) {
    var P = p.P, I = p.I, n = P.length, pre = p.mode === 'pre';
    var pos = {};
    I.forEach(function (v, i) { pos[String(v)] = i; });
    var T = { root: null, N: {} };
    var doneN = {}, prog = [], calls = 0, built = 0, cur = null;
    var seg = function (a, b) { return a > b ? 'üres' : (a + 1) + '..' + (b + 1); };
    var vals = function (A, a, b) { return a > b ? '∅' : '{' + joinK(A.slice(a, b + 1)) + '}'; };
    var L = function (id) { return String(T.N[id].k); };
    function parts(c) {
      var lp1 = pre ? c.p1 + 1 : c.p1;
      return { P: [lp1, lp1 + c.b - 1, lp1 + c.b, pre ? c.p2 : c.p2 - 1], I: [c.i1, c.k - 1, c.k + 1, c.i2] };
    }
    function arr(which) {
      var A = which === 'P' ? P : I, c = cur, pr = (c && c.b !== undefined && !c.ret) ? parts(c)[which] : null;
      var lo = c ? (which === 'P' ? c.p1 : c.i1) : 0, hi = c ? (which === 'P' ? c.p2 : c.i2) : -1;
      var ri = c ? (which === 'P' ? c.rp : c.k) : undefined;
      var items = A.map(function (v, i) {
        var id = 'x' + pos[String(v)], s = null;
        if (doneN[id]) s = 'done'; else if (T.N[id]) s = 'visit';
        if (c && i >= lo && i <= hi && !c.ret) {
          s = 'cmp';
          if (pr) { if (i >= pr[0] && i <= pr[1]) s = 'active'; else if (i >= pr[2] && i <= pr[3]) s = 'swap'; }
          if (ri !== undefined && i === ri) s = 'pivot';
        } else if (c && !s) s = 'dim';
        return { v: v, k: i, s: s };
      });
      var ranges = [];
      if (c && c.ret) ranges.push({ from: lo + 1, to: hi + 1, label: 'kész', s: 'ok', k: 'S' });
      else if (pr) {
        if (pr[1] >= pr[0]) ranges.push({ from: pr[0] + 1, to: pr[1] + 1, label: 'bal', s: 'active', k: 'L' });
        if (pr[3] >= pr[2]) ranges.push({ from: pr[2] + 1, to: pr[3] + 1, label: 'jobb', s: 'swap', k: 'R' });
      } else if (c && hi >= lo) ranges.push({ from: lo + 1, to: hi + 1, label: 'szakasz', s: 'cmp', k: 'S' });
      return { type: 'array', id: which, title: which === 'P' ? (pre ? 'Preorder (P)' : 'Postorder (P)') : 'Inorder (I)', items: items, ranges: ranges, cellW: 30, cellH: 30, scale: 0.85 };
    }
    function scene(gy) {
      var st = {}, es = {};
      Object.keys(T.N).forEach(function (id) { st[id] = doneN[id] ? 'done' : 'visit'; });
      prog.forEach(function (id) { if (id !== T.root) es[id] = 'active'; });
      if (gy && !doneN[gy]) st[gy] = 'active';
      return [arr('P'), arr('I'), tp(T, { id: 'T', title: 'A felépülő fa', st: st, es: es, marks: gy ? [{ node: gy, label: 'gy' }] : [], br: true, dy: 52, scale: 0.9 })];
    }
    function V() {
      var o = {};
      if (cur && !cur.ret) {
        o['P-szakasz'] = 'P[' + seg(cur.p1, cur.p2) + ']';
        o['I-szakasz'] = 'I[' + seg(cur.i1, cur.i2) + ']';
        o.gy = cur.rp !== undefined ? String(P[cur.rp]) : '–';
        o.k = cur.k !== undefined ? cur.k + 1 : '–';
        o.b = cur.b !== undefined ? cur.b : '–';
      }
      o['hívási lánc'] = prog.length ? prog.map(L).join(' → ') : '–';
      return o;
    }
    function S() { return { 'kész csúcs': built + ' / ' + n, 'hívások': calls }; }
    function fr(gy, line, msg) { R.frame({ scene: scene(gy), line: line, msg: msg, vars: V(), stats: S() }); }

    function call(p1, p2, i1, i2, par, sd, parentCur) {
      calls++;
      if (p1 > p2) {
        cur = parentCur;
        fr(par, 2, 'Épít(üres, üres): ' + L(par) + ' ' + sideW(sd) + ' része üres (' + (sd === 'l' ? 'b = 0' : 'a gyökértől jobbra nincs elem') + '), ezért ' + sideW(sd) + '(' + L(par) + ') = nil.');
        return null;
      }
      var c = { p1: p1, p2: p2, i1: i1, i2: i2 };
      cur = c;
      fr(par, 1, 'Épít(P[' + seg(p1, p2) + '], I[' + seg(i1, i2) + ']): ' + (par === null ? 'a teljes sorozatokból indulunk (' + n + ' elem).' : L(par) + ' ' + sideW(sd) + ' részfáját építjük ebből a két szakaszból (' + (p2 - p1 + 1) + ' elem).'));
      c.rp = pre ? p1 : p2;
      var g = P[c.rp], id = 'x' + pos[String(g)];
      T.N[id] = { k: g, l: null, r: null };
      if (par === null) T.root = id; else T.N[par][sd] = id;
      prog.push(id);
      fr(id, pre ? 3 : 4, (pre ? 'Preorderben (gyökér–bal–jobb) a gyökér a szakasz <b>első</b> eleme' : 'Postorderben (bal–jobb–gyökér) a gyökér a szakasz <b>utolsó</b> eleme') + ': gy = P[' + (c.rp + 1) + '] = ' + K(g, 'pivot') + '. ' + (par === null ? 'Ez az egész fa gyökere.' : 'Ő lesz ' + L(par) + ' ' + sideW(sd) + ' gyereke.'));
      c.k = pos[String(g)];
      fr(id, 5, K(g, 'pivot') + ' helye az inorder szakaszban: k = ' + (c.k + 1) + '. Inorderben a bal részfa elemei a gyökér <b>előtt</b>, a jobb részfa elemei <b>utána</b> állnak: bal = ' + vals(I, i1, c.k - 1) + ', jobb = ' + vals(I, c.k + 1, i2) + '.');
      c.b = c.k - i1;
      var pr = parts(c);
      fr(id, 6, 'b = k − i1 = ' + (c.k + 1) + ' − ' + (i1 + 1) + ' = ' + c.b + ' (a bal részfa mérete). A P-szakaszból a gyökeret elhagyva az első b elem a bal részfa (P[' + seg(pr.P[0], pr.P[1]) + '] = ' + vals(P, pr.P[0], pr.P[1]) + '), a többi a jobb részfa (P[' + seg(pr.P[2], pr.P[3]) + '] = ' + vals(P, pr.P[2], pr.P[3]) + '). Mindkét sorozatban ugyanazok az elemek kerültek egy-egy oldalra.');
      call(pr.P[0], pr.P[1], pr.I[0], pr.I[1], id, 'l', c);
      call(pr.P[2], pr.P[3], pr.I[2], pr.I[3], id, 'r', c);
      prog.pop(); doneN[id] = true; built++;
      cur = { p1: p1, p2: p2, i1: i1, i2: i2, ret: true };
      var size = p2 - p1 + 1;
      fr(id, 9, L(id) + ' részfája kész (' + size + ' csúcs), Épít visszaadja ' + K(g, 'done') + '-t' + (par === null ? '. Ez volt a legkülső hívás.' : ' a hívónak (' + L(par) + ').'));
      return id;
    }
    call(0, n - 1, 0, n - 1, null, null, null);
    cur = null;
    var gotPre = travIds(T.N, T.root, 'pre'), gotIn = travIds(T.N, T.root, 'in'), gotPost = travIds(T.N, T.root, 'post');
    var okP = joinK(pre ? gotPre : gotPost) === joinK(P), okI = joinK(gotIn) === joinK(I);
    var msg = '<span class="ok">Kész: ' + calls + ' hívás (' + n + ' csúcs + ' + (n + 1) + ' üres részfa).</span> ' +
      'Ellenőrzés: a kapott fa ' + (pre ? 'preorderje' : 'postorderje') + ' ' + joinK(pre ? gotPre : gotPost) + (okP ? ' = P' : ' ≠ P') + ', inorderje ' + joinK(gotIn) + (okI ? ' = I' : ' ≠ I') + '. ' +
      'A harmadik bejárás is kiolvasható: ' + (pre ? 'postorder = ' + joinK(gotPost) : 'preorder = ' + joinK(gotPre)) + '. ';
    fr(null, null, msg);
  }
};

export const beszuras = {
  title: 'Beszúrás bináris keresőfába',
  intro: '<p>Megkeressük x-et; a keresés egy üres helyen áll meg, oda kerül x <b>új levélként</b>. A rózsaszín, lebegő csúcs a beszúrandó kulcs: a keresési úton halad lefelé, majd beül a helyére.</p>',
  code: [
    'eljárás Beszúr(x)',
    '  ha a fa üres akkor gyökér ← ÚjCsúcs(x); vissza',
    '  v ← gyökér',
    '  amíg igaz :',
    '    ha x = kulcs(v) akkor vissza ▷ már benne van',
    '    ha x < kulcs(v) akkor',
    '      ha bal(v) = nil akkor bal(v) ← ÚjCsúcs(x); vissza',
    '      v ← bal(v)',
    '    különben',
    '      ha jobb(v) = nil akkor jobb(v) ← ÚjCsúcs(x); vissza',
    '      v ← jobb(v)'
  ],
  scenarios: [
    { name: 'Egy beszúrás (x = 42)', params: { base: MAIN, ins: [42] } },
    { name: 'Fa építése véletlen sorrendből', params: { base: [], ins: [52, 17, 80, 33, 66, 9, 41, 95, 25, 37, 60] } },
    { name: 'Fa építése rendezett sorrendből (lánc)', params: { base: [], ins: [10, 20, 30, 40, 50, 60, 70] } },
    { name: 'Már létező kulcs (x = 40)', params: { base: MAIN, ins: [40] } }
  ],
  inputs: [
    { key: 'base', label: 'Kiinduló fa (beszúrási sorrend; üresen hagyható)', type: 'array', parse: parseKeysOpt },
    { key: 'ins', label: 'Beszúrandó kulcsok (sorban, animálva)', type: 'array' }
  ],
  inputHelp: 'A kiinduló fa animáció nélkül épül fel, a második mező kulcsait egyenként, animálva szúrjuk be. Ismétlődő kulcs is megadható (ilyenkor a fa nem változik). Összesen legfeljebb ' + MAXN + ' különböző kulcs.',
  validate: function (p) {
    checkKeys(p.base, { allowEmpty: true, allowDup: true });
    checkKeys(p.ins, { allowDup: true });
    if (p.ins.length > 20) throw new Error('Legfeljebb 20 beszúrás legyen.');
    checkKeys(p.base.concat(p.ins), { allowDup: true, allowEmpty: true });
    if (p.base.length && (typeof p.base[0]) !== (typeof p.ins[0])) throw new Error('A két mező kulcsai legyenek azonos típusúak (mind szám vagy mind szöveg).');
  },
  legend: [{ s: 'new', label: 'beszúrandó / új levél' }, { s: 'cmp', label: 'v (összehasonlítás)' }, { s: 'visit', label: 'keresési út' }, { s: 'bad', label: 'már létező kulcs' }],
  notes: '<p>A beszúrás egy sikertelen keresés + egy új levél felfűzése, ezért <b>O(h)</b>; az összehasonlítások száma = az új levél mélysége (meglévő kulcsnál a megtalált csúcs mélysége + 1). Az új csúcs mindig <b>levél</b> lesz, a fa többi része nem változik.</p>' +
    '<p>A fa alakja a beszúrások <b>sorrendjétől</b> függ: rendezett sorrendből „lánc” lesz (h = n − 1, a műveletek Θ(n) idejűek), véletlen sorrendből várhatóan O(log n) magas fa.</p>',
  run: function (p, R) {
    var T = buildBST(p.base), seq = p.ins.map(function (k) { return normX(p.base.length ? p.base : p.ins, k); });
    var cmpAll = 0, multi = seq.length > 1, curI = -1, status = {}, lastNew = null;
    var hF = buildBST(p.base.concat(seq)).h(), DY = hF > 0 ? Math.max(42, Math.min(56, Math.floor(260 / hF))) : 56;
    function scene(o) {
      o = o || {};
      var st = {}, es = {}, marks = [], fl = [];
      if (lastNew && T.N[lastNew]) st[lastNew] = 'new';
      (o.path || []).forEach(function (id) { st[id] = 'visit'; if (id !== T.root) es[id] = 'active'; });
      if (o.v) { st[o.v] = o.vs || 'cmp'; if (o.v !== T.root) es[o.v] = 'active'; marks.push({ node: o.v, label: 'v' }); }
      if (o.fl) fl.push(o.fl);
      var ps = [tp(T, { id: 'T', title: 'Bináris keresőfa (n = ' + T.size() + ', h = ' + T.h() + ')', st: st, es: es, marks: marks, float: fl, dy: DY, scale: hF >= 4 ? 0.9 : 1 })];
      if (multi) ps.push({ type: 'list', id: 'Q', title: 'Beszúrási sorrend', br: true, cellH: 30, fontSize: 15, items: seq.map(function (k, i) { return { v: String(k), k: i, s: i === curI ? 'active' : (status[i] || null) }; }) });
      return ps;
    }
    function V(x, v) { return { x: x === undefined ? '–' : String(x), v: v ? String(T.N[v].k) : '–', h: T.h() }; }
    function S(c) { var o = { 'összehasonlítás (most)': c }; if (multi) o['összesen'] = cmpAll; return o; }
    R.frame({ scene: scene(), line: null, msg: T.size() ? 'A kiinduló fa ' + T.size() + ' csúcsú, magassága ' + T.h() + '. ' + (multi ? 'Sorban beszúrjuk a kulcsokat: ' + joinK(seq) + '.' : 'Beszúrjuk: x = ' + K(seq[0], 'new') + '.') : 'Üres fából indulunk; sorban beszúrjuk: ' + joinK(seq) + '.', vars: V(), stats: S(0) });
    seq.forEach(function (x, i) {
      curI = i;
      var fid = 'n' + T.cnt, c = 0, path = [];
      if (T.root === null) {
        R.frame({ scene: scene({ fl: { id: fid, label: x, x: -60, y: 0 } }), line: 2, msg: 'Beszúr(' + K(x, 'new') + '): a fa üres, ezért x lesz a gyökér.', vars: V(x), stats: S(c) });
        T.insert(x); lastNew = fid; status[i] = 'done';
        R.frame({ scene: scene(), line: 2, msg: K(x, 'new') + ' a fa gyökere (és egyetlen levele). h = 0.', vars: V(x), stats: S(c) });
        return;
      }
      var v = T.root;
      R.frame({ scene: scene({ v: v, fl: { id: fid, label: x, at: v, dx: -46, dy: 0 } }), line: 3, msg: 'Beszúr(' + K(x, 'new') + '): megkeressük x helyét, a gyökérből indulunk: v ← gyökér (kulcsa ' + K(T.N[v].k) + ').', vars: V(x, v), stats: S(c) });
      for (;;) {
        var nd = T.N[v];
        c++; cmpAll++;
        if (x === nd.k) {
          status[i] = 'bad';
          R.frame({ scene: scene({ v: v, vs: 'bad', path: path, fl: { id: fid, label: x, at: v, dx: 46, dy: 0, s: 'bad' } }), line: 5, msg: '<span class="bad">x = ' + esc(x) + ' = kulcs(v): x már benne van a fában.</span> A szótárban minden kulcs legfeljebb egyszer szerepel, ezért nem csinálunk semmit; a fa nem változik.', vars: V(x, v), stats: S(c) });
          break;
        }
        var sd = x < nd.k ? 'l' : 'r', rel = sd === 'l' ? '&lt;' : '&gt;', ln = sd === 'l' ? 6 : 9;
        var fl = { id: fid, label: x, at: v, dx: sd === 'l' ? -46 : 46, dy: 0 };
        if (nd[sd] !== null) {
          R.frame({ scene: scene({ v: v, path: path, fl: fl }), line: [ln, ln + 2], msg: 'x = ' + esc(x) + ' ' + rel + ' ' + esc(nd.k) + ' = kulcs(v), ezért ' + sideW(sd) + 'ra megyünk. ' + sideW(sd) + '(v) = ' + K(T.N[nd[sd]].k) + ' létezik: v ← ' + sideW(sd) + '(v).', vars: V(x, v), stats: S(c) });
          path.push(v); v = nd[sd];
        } else {
          R.frame({ scene: scene({ v: v, path: path, fl: fl }), line: [ln, ln + 1], msg: 'x = ' + esc(x) + ' ' + rel + ' ' + esc(nd.k) + ' = kulcs(v), és ' + sideW(sd) + '(v) = nil: megtaláltuk az üres helyet. Ide kerül x új levélként.', vars: V(x, v), stats: S(c) });
          path.push(v);
          var id = T.insert(x); lastNew = id; status[i] = 'done';
          R.frame({ scene: scene({ path: path }), line: ln + 1, msg: K(x, 'new') + ' új levél lett (' + esc(nd.k) + ' ' + sideW(sd) + ' gyereke), mélysége ' + T.depth(id) + '. ' + c + ' összehasonlítás kellett. A fa magassága most h = ' + T.h() + '.', vars: V(x), stats: S(c) });
          break;
        }
      }
    });
    curI = -1;
    var n = T.size(), h = T.h(), msg;
    if (multi) msg = '<span class="ok">Kész.</span> ' + seq.length + ' beszúrás, összesen ' + cmpAll + ' összehasonlítás. n = ' + n + ', h = ' + h + ' (a lehető legkisebb ⌈log₂(n + 1)⌉ − 1 = ' + minH(n) + ', a legnagyobb n − 1 = ' + (n - 1) + '). ' + (h === n - 1 && n > 2 ? '<span class="bad">A rendezett sorrend „láncot” adott: minden csúcsnak legfeljebb egy gyereke van, a műveletek Θ(n) idejűek.</span>' : 'Átlagos csúcsmélység: ' + fx(avgDepth(T), 2) + '.');
    else msg = 'Kész. Az inorder sorrend: ' + joinK(T.keys(T.ino())) + ' – továbbra is rendezett, a keresőfa-tulajdonság megmaradt. Lépésszám: O(h).';
    R.frame({ scene: scene(), line: null, msg: msg, vars: V(), stats: S(0) });
  }
};

export const torles = {
  title: 'Törlés bináris keresőfából',
  intro: '<p>Megkeressük az x-et tartalmazó v csúcsot, majd a gyerekei száma szerint három eset van: <b>levél</b> (töröljük), <b>egy gyerek</b> (kivágjuk, a gyereke lép a helyére), <b>két gyerek</b> (az inorder rákövetkező, w kulcsát másoljuk v-be, majd w-t töröljük).</p>',
  code: [
    'eljárás Töröl(x)',
    '  v ← Keres(x); ha v = nil akkor vissza ▷ x nincs a fában',
    '  ha v levél akkor',
    '    töröljük v-t (szülőjében a mutató nil lesz) ▷ 1. eset',
    '  különben ha v-nek egy gyereke van akkor',
    '    v helyére a gyereke lép (kivágjuk v-t) ▷ 2. eset',
    '  különben ▷ 3. eset: két gyerek',
    '    w ← Min(jobb(v)) ▷ inorder rákövetkező, nincs bal gyereke',
    '    kulcs(v) ← kulcs(w)',
    '    töröljük w-t (ez már az 1. vagy a 2. eset)'
  ],
  scenarios: [
    { name: 'Levél (45)', params: { keys: MAIN, x: 45 } },
    { name: 'Csak bal gyerek (20)', params: { keys: MAIN, x: 20 } },
    { name: 'Csak jobb gyerek (60)', params: { keys: MAIN, x: 60 } },
    { name: 'Két gyerek, w levél (30)', params: { keys: MAIN, x: 30 } },
    { name: 'Két gyerek, w-nek jobb gyereke van (70)', params: { keys: MAIN, x: 70 } },
    { name: 'Gyökér, két gyerek (50)', params: { keys: MAIN, x: 50 } },
    { name: 'Gyökér, egy gyerek (50)', params: { keys: [50, 70, 60, 80, 65], x: 50 } },
    { name: 'Nem létező kulcs (55)', params: { keys: MAIN, x: 55 } }
  ],
  inputs: [IN_KEYS, IN_X],
  inputHelp: KEYS_HELP,
  validate: function (p) { checkKeys(p.keys); checkX(p.keys, p.x); },
  legend: [{ s: 'cmp', label: 'v (keresés)' }, { s: 'visit', label: 'keresési út' }, { s: 'found', label: 'a törlendő csúcs' }, { s: 'min', label: 'w (rákövetkező)' }, { s: 'swap', label: 'mozgó részfa / új kulcs' }, { s: 'bad', label: 'kivágandó csúcs' }],
  notes: '<p>A keresés és (3. esetben) a rákövetkező megkeresése együtt is egyetlen gyökértől induló úton halad, a kivágás O(1), ezért a törlés <b>O(h)</b>.</p>' +
    '<p><b>Miért marad keresőfa?</b> 2. eset: v gyerekének részfája v szülőjéhez képest ugyanazon az oldalon marad, ahol v volt. 3. eset: w a jobb részfa legkisebb kulcsa, így v új kulcsa (w kulcsa) nagyobb a bal részfa minden kulcsánál és kisebb a (megmaradt) jobb részfa minden kulcsánál. w-nek nincs bal gyereke (különben az kisebb lenne nála), ezért w törlése az 1. vagy a 2. eset.</p>' +
    '<p>A rákövetkező helyett az inorder <b>megelőző</b> (a bal részfa maximuma) is használható, szimmetrikusan.</p>',
  run: function (p, R) {
    var keys = p.keys, x = normX(keys, p.x), T = buildBST(keys), h0 = T.h(), DY = dyFor(h0);
    var path = [], excl = {}, cmp = 0, v = T.root, last = null, lastSide = null;
    function scene(o) {
      o = o || {};
      var st = {}, es = {}, marks = [], lst = {};
      Object.keys(excl).forEach(function (id) { if (T.N[id]) st[id] = 'dim'; });
      path.forEach(function (id) { if (T.N[id]) { st[id] = 'visit'; if (id !== T.root) es[id] = 'active'; } });
      if (o.st) Object.keys(o.st).forEach(function (id) { if (T.N[id]) st[id] = o.st[id]; });
      if (o.es) Object.keys(o.es).forEach(function (id) { if (T.N[id]) es[id] = o.es[id]; });
      (o.marks || []).forEach(function (m) { marks.push(m); });
      if (o.ls) lst = o.ls;
      return [tp(T, { id: 'T', title: 'Töröl(' + x + ')', st: st, es: es, marks: marks, float: o.fl || [], dy: DY }), inoPanel(T, { id: 'L', title: 'Inorder sorrend', st: lst })];
    }
    function V(o) { o = o || {}; return { x: String(x), v: o.v ? String(T.N[o.v].k) : (o.vnil ? 'nil' : '–'), w: o.w ? String(T.N[o.w].k) : '–' }; }
    function S() { return { 'összehasonlítás': cmp, 'h (előtte)': h0, 'h (most)': T.h() }; }
    function fr(o, line, msg) { R.frame({ scene: scene(o), line: line, msg: msg, vars: V(o), stats: S() }); }
    function sub(id, s) { var o = {}; T.sub(id).forEach(function (q) { o[q] = s; }); return o; }
    function merge(a, b) { var o = {}; Object.keys(a || {}).forEach(function (k) { o[k] = a[k]; }); Object.keys(b || {}).forEach(function (k) { o[k] = b[k]; }); return o; }

    // 1) keresés
    fr({ v: v, st: (function () { var o = {}; o[v] = 'cmp'; return o; })(), marks: [{ node: v, label: 'v' }] }, 2, 'Töröl(' + K(x, 'cmp') + '): először megkeressük x-et. v ← gyökér (kulcsa ' + K(T.N[v].k) + ').');
    while (v !== null) {
      var nd = T.N[v];
      cmp++;
      if (x === nd.k) break;
      var sd = x < nd.k ? 'l' : 'r';
      T.sub(sd === 'l' ? nd.r : nd.l).forEach(function (id) { excl[id] = 1; });
      var o1 = { v: v, st: {}, marks: [{ node: v, label: 'v' }] }; o1.st[v] = 'cmp';
      fr(o1, 2, 'Keresés: x = ' + esc(x) + ' ' + (sd === 'l' ? '&lt;' : '&gt;') + ' ' + esc(nd.k) + ' = kulcs(v), ezért ' + sideW(sd) + 'ra megyünk' + (nd[sd] !== null ? ': v ← ' + K(T.N[nd[sd]].k) + '.' : ', de ' + sideW(sd) + '(v) = nil.'));
      path.push(v); last = v; lastSide = sd; v = nd[sd];
    }
    if (v === null) {
      fr({ vnil: true, fl: [{ id: 'nil', label: 'nil', at: last, dx: lastSide === 'l' ? -23 : 23, dy: Math.round(DY * 0.9), s: 'empty' }], marks: [{ node: 'nil', label: 'v', s: 'bad' }] }, 2, '<span class="bad">v = nil: x = ' + esc(x) + ' nincs a fában</span>, ezért nincs mit törölni; az eljárás visszatér, a fa nem változik.');
      fr({ vnil: true }, null, 'Sikertelen törlés: ' + cmp + ' összehasonlítás (egy sikertelen keresés), O(h). A fa változatlan.');
      return;
    }
    excl = {};
    var vk = T.N[v].k;
    var fv = {}; fv[v] = 'found';
    var lsV = {}; lsV[v] = 'found';
    fr({ v: v, st: fv, ls: lsV, marks: [{ node: v, label: 'v' }] }, 2, 'Megtaláltuk: v kulcsa ' + K(vk, 'found') + ' (' + cmp + ' összehasonlítás). Most a gyerekei száma dönt.');
    var n = T.N[v], kids = (n.l !== null ? 1 : 0) + (n.r !== null ? 1 : 0), par = n.p, mk = [{ node: v, label: 'v' }];
    var parTxt = par === null ? 'v a gyökér' : 'v szülője ' + esc(T.N[par].k);
    var bv = {}; bv[v] = 'bad';
    if (kids === 0) {
      fr({ v: v, st: bv, ls: (function () { var o = {}; o[v] = 'bad'; return o; })(), marks: mk }, 3, 'v-nek nincs gyereke, tehát <b>levél</b> → <b>1. eset</b>: egyszerűen töröljük. ' + (par === null ? 'v a gyökér volt, a fa üres lesz.' : parTxt + ', abban a ' + sideW(T.sideOf(v)) + ' mutató nil lesz.'));
      T.remove(v);
      fr({}, 4, K(vk, 'bad') + ' törölve. A fa többi része nem változott.');
    } else if (kids === 1) {
      var c = n.l !== null ? n.l : n.r, cs = n.l !== null ? 'l' : 'r';
      fr({ v: v, st: merge(sub(c, 'swap'), bv), es: (function () { var o = {}; o[c] = 'swap'; return o; })(), ls: (function () { var o = {}; o[v] = 'bad'; return o; })(), marks: mk }, 5, 'v-nek egy gyereke van (csak ' + sideW(cs) + ': ' + K(T.N[c].k, 'swap') + ') → <b>2. eset</b>: kivágjuk v-t, és a helyére a gyereke lép a teljes részfájával együtt. ' + (par === null ? 'Mivel v a gyökér, a gyereke lesz az új gyökér.' : 'A részfa ' + esc(T.N[par].k) + ' ' + sideW(T.sideOf(v)) + ' oldalán marad, ezért a keresőfa-tulajdonság nem sérül.'));
      var subC = sub(c, 'swap');
      T.remove(v);
      fr({ st: subC }, 6, K(vk, 'bad') + ' kivágva: ' + K(T.N[c].k, 'swap') + ' részfája egy szinttel feljebb került' + (par === null ? ', ' + esc(T.N[c].k) + ' az új gyökér.' : ', most ' + esc(T.N[par].k) + ' ' + sideW(T.sideOf(c)) + ' gyereke.'));
    } else {
      fr({ v: v, st: fv, ls: lsV, marks: mk }, 7, 'v-nek <b>két gyereke</b> van (' + K(T.N[n.l].k) + ' és ' + K(T.N[n.r].k) + ') → <b>3. eset</b>. v-t nem vághatjuk ki, mert két részfáját nem tudnánk egyetlen mutatóval a szülőhöz kötni. Helyette v inorder rákövetkezőjét, w-t használjuk.');
      var w = n.r, wpath = [];
      var stW = function (extra) { var o = merge(fv, {}); wpath.forEach(function (q) { o[q] = 'visit'; }); o[w] = 'min'; return merge(o, extra); };
      var esW = function () { var o = {}; o[n.r] = 'cmp'; wpath.forEach(function (q) { var l = T.N[q].l; if (l) o[l] = 'cmp'; }); return o; };
      fr({ v: v, w: w, st: stW(), es: esW(), ls: lsV, marks: [{ node: v, label: 'v' }, { node: w, label: 'w' }] }, 8, 'w ← jobb(v) = ' + K(T.N[w].k, 'min') + '; innen a jobb részfa minimumát keressük: amíg van bal gyerek, balra lépünk.');
      while (T.N[w].l !== null) {
        var wl = T.N[w].l;
        fr({ v: v, w: w, st: stW(), es: esW(), ls: lsV, marks: [{ node: v, label: 'v' }, { node: w, label: 'w' }] }, 8, 'bal(w) = ' + K(T.N[wl].k) + ' ≠ nil, van kisebb kulcs a jobb részfában: w ← bal(w).');
        wpath.push(w); w = wl;
      }
      var wk = T.N[w].k, lsW = merge(lsV, {}); lsW[w] = 'min';
      fr({ v: v, w: w, st: stW(), es: esW(), ls: lsW, marks: [{ node: v, label: 'v' }, { node: w, label: 'w' }] }, 8, 'bal(w) = nil: w = ' + K(wk, 'min') + ' a jobb részfa minimuma, vagyis v inorder rákövetkezője (az inorder listában közvetlenül ' + esc(vk) + ' után áll). w-nek nincs bal gyereke' + (T.N[w].r !== null ? ', de van jobb gyereke (' + esc(T.N[T.N[w].r].k) + ').' : ', és jobb gyereke sincs: levél.'));
      fr({ v: v, w: w, st: stW(), es: esW(), ls: lsW, marks: [{ node: v, label: 'v' }, { node: w, label: 'w' }], fl: [{ id: 'cp', label: wk, at: w, dx: 0, dy: 0, s: 'swap' }] }, 9, 'kulcs(v) ← kulcs(w): ' + K(wk, 'swap') + ' átmásolódik v-be (' + esc(vk) + ' helyére).');
      T.N[v].k = wk;
      var sv = {}; sv[v] = 'swap';
      var lsC = {}; lsC[v] = 'swap'; lsC[w] = 'min';
      fr({ v: v, w: w, st: merge(stW(), sv), es: esW(), ls: lsC, marks: [{ node: v, label: 'v' }, { node: w, label: 'w' }], fl: [{ id: 'cp', label: wk, at: v, dx: 0, dy: 0, s: 'swap' }] }, 9, 'v kulcsa most ' + K(wk, 'swap') + ': ' + esc(vk) + ' eltűnt a fából, ' + esc(wk) + ' pedig átmenetileg kétszer szerepel (v-ben és w-ben, lásd az inorder listát). v bal részfájában minden kulcs kisebb v új kulcsánál, a jobb részfájában pedig (w-t kivéve) minden kulcs nagyobb nála – már csak w-t kell eltávolítani.');
      var wc = T.N[w].r, wpar = T.N[w].p;
      var bw = {}; bw[w] = 'bad';
      if (wc === null) {
        fr({ v: v, w: w, st: merge(sv, bw), ls: (function () { var o = {}; o[v] = 'swap'; o[w] = 'bad'; return o; })(), marks: [{ node: v, label: 'v' }, { node: w, label: 'w' }] }, 10, 'w törlése: w <b>levél</b>, ez az <b>1. eset</b>; ' + (wpar === v ? 'v' : esc(T.N[wpar].k)) + ' ' + sideW(T.sideOf(w)) + ' mutatója nil lesz.');
        T.remove(w);
        fr({ st: sv, ls: (function () { var o = {}; o[v] = 'swap'; return o; })() }, 10, 'w törölve. A fában újra minden kulcs egyszer szerepel.');
      } else {
        var subWc = sub(wc, 'swap');
        fr({ v: v, w: w, st: merge(merge(sv, subWc), bw), es: (function () { var o = {}; o[wc] = 'swap'; return o; })(), ls: (function () { var o = {}; o[v] = 'swap'; o[w] = 'bad'; return o; })(), marks: [{ node: v, label: 'v' }, { node: w, label: 'w' }] }, 10, 'w törlése: w-nek egy (jobb) gyereke van, ' + K(T.N[wc].k, 'swap') + ', ez a <b>2. eset</b>: kivágjuk w-t, a helyére a jobb gyereke lép' + (wpar === v ? ' (w maga volt v jobb gyereke, így ' + esc(T.N[wc].k) + ' v új jobb gyereke lesz).' : ' (' + esc(T.N[wpar].k) + ' bal gyereke lesz).'));
        T.remove(w);
        fr({ st: merge(sv, subWc) }, 10, 'w kivágva, ' + K(T.N[wc].k, 'swap') + ' részfája egy szinttel feljebb került. A fában újra minden kulcs egyszer szerepel.');
      }
    }
    var inoK = T.keys(T.ino()), sorted = true;
    for (var i = 1; i < inoK.length; i++) if (!(inoK[i - 1] < inoK[i])) sorted = false;
    fr({}, null, '<span class="ok">' + esc(x) + ' törölve.</span> Az inorder sorrend: ' + (inoK.length ? joinK(inoK) : '(üres)') + (sorted ? ' – továbbra is rendezett, tehát a keresőfa-tulajdonság megmaradt.' : ' – <span class="bad">nem rendezett!</span>') + ' Magasság: ' + h0 + ' → ' + T.h() + '. Lépésszám: egyetlen gyökértől induló út, O(h).');
  }
};
