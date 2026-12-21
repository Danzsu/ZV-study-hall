import { util as U } from './engine.js';

var chip = U.chip;
var esc = U.esc;
var SUBD = '₀₁₂₃₄₅₆₇₈₉';
var SUPD = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function sb(n) { return String(n).replace(/[0-9]/g, function (c) { return SUBD.charAt(+c); }); }

function sp(n) { return String(n).replace(/[0-9]/g, function (c) { return SUPD.charAt(+c); }); }

function grp(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }

function hun(x) { return String(x).replace('.', ','); }

function isInt(x) { return typeof x === 'number' && isFinite(x) && Math.floor(x) === x; }

function obj(k, v) { var o = {}; o[k] = v; return o; }

/* névelő számok elé: az 1., az 5., az 50., az 1000., de a 2., a 10., a 100. */
function az(n) { var s = String(n); return (s.charAt(0) === '5' || (s.charAt(0) === '1' && (s.length === 1 || s.length === 4))) ? 'az' : 'a'; }

function Az(n) { var a = az(n); return a.charAt(0).toUpperCase() + a.slice(1); }
var LET = 'abcdefghijklmnopqrstuvwxyz';
var SZR = { 2: 'kettes', 3: 'hármas', 4: 'négyes', 5: 'ötös', 6: 'hatos', 7: 'hetes', 8: 'nyolcas', 9: 'kilences', 10: 'tízes' };

/* azonos kulcsú elemek sorrendje a kimenetben (a betű az eredeti sorrendet jelzi) */
function stabText(out) {
  var g = {}, order = [];
  out.forEach(function (e) { if (!g[e.key]) { g[e.key] = []; order.push(e.key); } g[e.key].push(e.id); });
  var multi = order.filter(function (k) { return g[k].length > 1; });
  if (!multi.length) return 'Nincs ismétlődő kulcs, így itt a stabilitás nem látszik.';
  var ok = multi.every(function (k) { return g[k].join('') === g[k].slice().sort().join(''); });
  var list = multi.map(function (k) { return k + ': ' + g[k].join(', '); }).join(' · ');
  return ok ? '<span class="ok">Stabil:</span> az azonos kulcsú elemek betűi ábécérendben, vagyis eredeti sorrendjükben követik egymást (' + list + ').'
            : '<span class="bad">Nem stabil:</span> az azonos kulcsú elemek eredeti sorrendje felborult (' + list + ').';
}

function labs(list) { return list.map(function (e) { return e.lab; }).join(', '); }

function checkKeys(p, maxN, maxM) {
  if (!isInt(p.m) || p.m < 1 || p.m > maxM) throw new Error('m legyen 1 és ' + maxM + ' közötti egész szám.');
  if (!Array.isArray(p.K) || !p.K.length) throw new Error('Adj meg legalább egy kulcsot.');
  if (p.K.length > maxN) throw new Error('Legfeljebb ' + maxN + ' elem legyen (hogy olvasható maradjon).');
  p.K.forEach(function (k) { if (!isInt(k) || k < 0 || k >= p.m) throw new Error('Minden kulcs 0 és m − 1 = ' + (p.m - 1) + ' közötti egész legyen (hibás: ' + k + ').'); });
}
var DT = {
  r: { q: ['a', 'b'], l: 'n1', r: 'n3' },
  n1: { q: ['b', 'c'], l: 'l1', r: 'n2' },
  n2: { q: ['a', 'c'], l: 'l2', r: 'l3' },
  n3: { q: ['a', 'c'], l: 'l4', r: 'n4' },
  n4: { q: ['b', 'c'], l: 'l5', r: 'l6' },
  l1: { leaf: 'abc', d: 2 }, l2: { leaf: 'acb', d: 3 }, l3: { leaf: 'cab', d: 3 },
  l4: { leaf: 'bac', d: 2 }, l5: { leaf: 'bca', d: 3 }, l6: { leaf: 'cba', d: 3 }
};
var DT_PAR = {};
Object.keys(DT).forEach(function (id) { var d = DT[id]; if (!d.leaf) { DT_PAR[d.l] = id; DT_PAR[d.r] = id; } });

function dtLabel(id) { var d = DT[id]; return d.leaf ? d.leaf.split('').join('<') : d.q[0] + ' > ' + d.q[1] + '?'; }

function dtNodes(onPath, cur, depth) {
  var N = {};
  Object.keys(DT).forEach(function (id) {
    var d = DT[id], nd = { label: dtLabel(id) };
    if (d.leaf) { if (depth) nd.sub = d.d + ' össz.'; }
    else { nd.l = d.l; nd.r = d.r; }
    var par = DT_PAR[id];
    if (par) nd.el = DT[par].l === id ? 'nem' : 'igen';
    if (onPath[id]) { nd.s = 'path'; if (par) nd.es = 'path'; }
    if (id === cur) nd.s = d.leaf ? 'found' : 'cmp';
    N[id] = nd;
  });
  return N;
}
var INS_CODE = [
  'eljárás BeszúrRend(A[0..n − 1])',
  '  ciklus i ← 1 to n − 1 :',
  '    x ← A[i]; j ← i − 1',
  '    amíg j ≥ 0 és A[j] > x :',
  '      A[j + 1] ← A[j]; j ← j − 1   ▷ nagyobb elemek jobbra csúsznak',
  '    A[j + 1] ← x'
];
var LADA_CODE = [
  'eljárás Ládarendezés(A[0..n − 1])   ▷ kulcsok {0, …, m − 1}-ből',
  '  ciklus k ← 0 to m − 1 : L[k] ← üres lista',
  '  ciklus j ← 0 to n − 1 :',
  '    fűzzük A[j]-t az L[A[j].kulcs] láda végére',
  '  B ← üres lista',
  '  ciklus k ← 0 to m − 1 :',
  '    fűzzük L[k]-t a B végére',
  '  vissza B'
];
var RADIX_CODE = [
  'eljárás RadixRend(A[0..n − 1], d, m)',
  '  ciklus i ← 1 to d :        ▷ i. jegy jobbról',
  '    L[0..m−1] ← m üres láda',
  '    ciklus j ← 0 to n − 1 :',
  '      c ← A[j] i. jegye jobbról',
  '      fűzzük A[j]-t az L[c] láda végére',
  '    A ← L[0], L[1], …, L[m−1] összefűzése',
  '  vissza A'
];

function radixHist(E, d, m, cols, total) {
  var n = E.length, dw = 12, rowH = 21, top = 24, gapC = 16, ext = m !== 10;
  var cw = Math.max(d * dw + 14 + (ext ? 36 : 0), 72), inner = d * dw + (ext ? 36 : 0);
  var byIdx = {};
  E.forEach(function (e) { byIdx[e.idx] = e; });
  var h = '';
  cols.forEach(function (c, ci) {
    var x0 = ci * (cw + gapC), dx0 = x0 + Math.round((cw - inner) / 2);
    h += '<text x="' + (x0 + cw / 2) + '" y="13" text-anchor="middle" font-size="12" class="t-mut">' + c.title + '</text>';
    h += '<rect x="' + x0 + '" y="' + (top - 5) + '" width="' + cw + '" height="' + (n * rowH + 8) + '" rx="6" class="sh-n"/>';
    if (c.done) h += '<rect x="' + (dx0 + (d - c.done) * dw - 1) + '" y="' + (top - 2) + '" width="' + (c.done * dw + 2) + '" height="' + (n * rowH + 2) + '" rx="3" class="sh-n s-done"/>';
    if (c.act) h += '<rect x="' + (dx0 + (d - c.act) * dw - 1) + '" y="' + (top - 2) + '" width="' + (dw + 2) + '" height="' + (n * rowH + 2) + '" rx="3" class="sh-n s-cmp"/>';
    if (c.act && c.actRow !== undefined && c.actRow !== null) h += '<rect x="' + (dx0 + (d - c.act) * dw - 2) + '" y="' + (top + c.actRow * rowH - 1) + '" width="' + (dw + 4) + '" height="' + (rowH + 1) + '" rx="3" class="sh-n s-active"/>';
    c.order.forEach(function (idx, r) {
      var e = byIdx[idx], y = top + r * rowH + 15;
      e.dg.forEach(function (g, q) {
        h += '<text x="' + (dx0 + q * dw + dw / 2) + '" y="' + y + '" text-anchor="middle" font-size="15" font-weight="600">' + g + '</text>';
      });
      if (ext) h += '<text x="' + (dx0 + d * dw + 5) + '" y="' + y + '" font-size="12" class="t-mut">(' + e.val + ')</text>';
    });
  });
  return { html: h, w: total * (cw + gapC) - gapC, h: top + n * rowH + 6 };
}

export const dontesiFa = {
  title: 'Döntési fa: három elem beszúrásos rendezése',
  layout: 'wide',
  intro: '<p>A beszúrásos rendezés összes futása n = 3-ra (a = A[0], b = A[1], c = A[2]). Minden belső csúcs a 4. sor egy <b>A[j] &gt; x</b> összehasonlítása; ' +
    'balra a „nem”, jobbra az „igen” ág. A 6 levél a 3! = 6 lehetséges sorrend, egy futás egy gyökér–levél út.</p>',
  code: INS_CODE,
  scenarios: [
    { name: '2, 5, 8 (a<b<c)', params: { A: [2, 5, 8] } },
    { name: '2, 8, 5 (a<c<b)', params: { A: [2, 8, 5] } },
    { name: '5, 8, 2 (c<a<b)', params: { A: [5, 8, 2] } },
    { name: '5, 2, 8 (b<a<c)', params: { A: [5, 2, 8] } },
    { name: '8, 2, 5 (b<c<a)', params: { A: [8, 2, 5] } },
    { name: '8, 5, 2 (c<b<a)', params: { A: [8, 5, 2] } }
  ],
  inputs: [{ key: 'A', label: 'Három különböző szám: a, b, c', type: 'array' }],
  validate: function (p) {
    if (!Array.isArray(p.A) || p.A.length !== 3) throw new Error('Pontosan három számot adj meg (a, b, c).');
    p.A.forEach(function (x) { if (typeof x !== 'number' || !isFinite(x)) throw new Error('Csak számokat adj meg.'); });
    if (p.A[0] === p.A[1] || p.A[0] === p.A[2] || p.A[1] === p.A[2]) throw new Error('A három szám legyen különböző: a döntési fa a 3! = 6 különböző sorrendet választja szét.');
  },
  legend: [{ s: 'cmp', label: 'aktuális összehasonlítás' }, { s: 'path', label: 'bejárt út' }, { s: 'found', label: 'elért levél (sorrend)' },
    { s: 'swap', label: 'jobbra csúszó elem' }, { s: 'new', label: 'x a helyére kerül' }],
  notes: '<p><b>Mélységek:</b> az a&lt;b&lt;c és a b&lt;a&lt;c levél 2 mélységben van (ez a beszúrásos rendezés legjobb esete: n − 1 = 2 összehasonlítás), a másik négy levél 3 mélységben (legrosszabb eset: n(n − 1)/2 = 3).</p>' +
    '<p><b>Alsó korlát n = 3-ra:</b> 6 levél kell, egy 2 magas bináris fának viszont legfeljebb 2² = 4 levele van, így <i>bármely</i> összehasonlító rendezés fája legalább ⌈log₂ 6⌉ = 3 magas. A beszúrásos rendezés tehát n = 3-ra legrosszabb esetben optimális.</p>' +
    '<p>Ha j −1-re csökken (az x a tömb elejére kerül), a ciklus összehasonlítás nélkül áll le, ilyenkor a fában nem lépünk.</p>',
  run: function (p, R) {
    var vals = { a: p.A[0], b: p.A[1], c: p.A[2] };
    var show = function (l) { return hun(vals[l]); };
    var nm = function (l) { return '<b>' + l + '</b> (' + esc(show(l)) + ')'; };
    var arr = ['a', 'b', 'c'], x = null, i = null, j = null, cur = 'r', onPath = { r: true }, cmp = 0, log = [];
    var pathHTML = function () {
      var s = '<p>a = ' + esc(show('a')) + ', b = ' + esc(show('b')) + ', c = ' + esc(show('c')) + '</p>';
      if (!log.length) return s + '<p class="mut">Még nem hasonlítottunk össze semmit.</p>';
      return s + '<ol style="margin:0;padding-left:20px">' + log.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ol>';
    };
    var scene = function (o) {
      o = o || {};
      var st = o.st || {};
      var items = arr.map(function (l, k) { return l ? { v: show(l), k: l, sub: l, s: st[k + 1] || null } : { v: null, sub: '' }; });
      var ptrs = [];
      if (i) ptrs.push({ i: i, label: 'i' });
      if (j !== null) ptrs.push({ i: j, label: 'j', side: 'bottom' });
      return [
        { type: 'tree', id: 'T', title: 'A beszúrásos rendezés döntési fája (n = 3)', root: 'r', nodes: dtNodes(onPath, cur, o.depth), dy: 56, scale: 0.85 },
        { type: 'array', id: 'A', title: 'A tömb', indexFrom: 0, br: true, items: items, ptrs: ptrs },
        { type: 'array', id: 'X', title: 'x', showIdx: false, items: x ? [{ v: show(x), k: x, sub: x, s: o.xs || 'new' }] : [], empty: '–' },
        { type: 'text', id: 'P', title: 'Az eddigi út', html: pathHTML() }
      ];
    };
    var V = function () { return { i: i === null ? '–' : i - 1, j: j === null ? '–' : j - 1, x: x ? x + ' = ' + show(x) : '–', 'csúcs': dtLabel(cur) }; };
    var S = function () { return { 'összehasonlítás': cmp }; };
    R.frame({ scene: scene(), line: 1, msg: 'Bemenet: a = ' + esc(show('a')) + ', b = ' + esc(show('b')) + ', c = ' + esc(show('c')) + '. A futás a döntési fa gyökerében indul: a beszúrásos rendezés első összehasonlítása mindig „a &gt; b?”.', vars: V(), stats: S() });
    for (i = 2; i <= 3; i++) {
      x = arr[i - 1]; arr[i - 1] = null; j = i - 1;
      R.frame({ scene: scene(), line: [2, 3], msg: 'i = ' + (i - 1) + ': x ← A[' + (i - 1) + '] = ' + nm(x) + ', j ← ' + (j - 1) + '. Az x-et a már rendezett A[0..' + (i - 2) + '] szakaszba szúrjuk be; az A[' + (i - 1) + '] helye most üres.', vars: V(), stats: S() });
      for (;;) {
        if (j < 1) {
          R.frame({ scene: scene(), line: 4, msg: 'j = −1: balra nincs több elem, ezért a ciklus <b>összehasonlítás nélkül</b> leáll. A döntési fában ilyenkor nem lépünk.', vars: V(), stats: S() });
          break;
        }
        var y = arr[j - 1], node = DT[cur];
        if (node.leaf || node.q[0] !== y || node.q[1] !== x) throw new Error('Belső hiba: a döntési fa nem illeszkedik a futásra.');
        R.frame({ scene: scene({ st: obj(j, 'cmp'), xs: 'cmp' }), line: 4, msg: (cmp + 1) + '. összehasonlítás: A[' + (j - 1) + '] = ' + nm(y) + ' &gt; x = ' + nm(x) + '? Ez a fa kiemelt „' + y + ' &gt; ' + x + '?” csúcsa.', vars: V(), stats: S() });
        cmp++;
        if (vals[y] > vals[x]) {
          cur = node.r; onPath[cur] = true;
          log.push(y + ' &gt; ' + x + '? (' + esc(show(y)) + ' &gt; ' + esc(show(x)) + ') → <b>igen</b>');
          arr[j] = y; arr[j - 1] = null; j--;
          R.frame({ scene: scene({ st: obj(j + 2, 'swap') }), line: 5, msg: 'Igen (' + esc(show(y)) + ' &gt; ' + esc(show(x)) + '), ezért a fában az <b>„igen”</b> ágon (jobbra) lépünk tovább. A[' + (j + 1) + '] ← A[' + j + ']: ' + nm(y) + ' egy hellyel jobbra csúszik, j ← ' + (j - 1) + '.', vars: V(), stats: S() });
        } else {
          cur = node.l; onPath[cur] = true;
          log.push(y + ' &gt; ' + x + '? (' + esc(show(y)) + ' &lt; ' + esc(show(x)) + ') → <b>nem</b>');
          R.frame({ scene: scene({ st: obj(j, 'cmp'), xs: 'cmp' }), line: 4, msg: 'Nem (' + esc(show(y)) + ' &lt; ' + esc(show(x)) + '), ezért a fában a <b>„nem”</b> ágon (balra) lépünk tovább, és a ciklus leáll.', vars: V(), stats: S() });
          break;
        }
      }
      var xl = x;
      arr[j] = x; x = null;
      R.frame({ scene: scene({ st: obj(j + 1, 'new') }), line: 6, msg: 'A[' + j + '] ← x: ' + nm(xl) + ' a helyére kerül. Az A[0..' + (i - 1) + '] szakasz most rendezett: ' + arr.slice(0, i).map(function (l) { return l + ' = ' + esc(show(l)); }).join(', ') + '.', vars: V(), stats: S() });
    }
    i = null; j = null;
    var leaf = DT[cur];
    if (!leaf.leaf || leaf.leaf !== arr.join('')) throw new Error('Belső hiba: a futás nem a várt levélben ért véget.');
    var order = arr.join(', ') + ' = ' + arr.map(function (l) { return esc(show(l)); }).join(', ');
    R.frame({ scene: scene(), line: null, msg: '<span class="ok">Levélbe értünk: „' + esc(dtLabel(cur)) + '”.</span> A rendezett sorrend: ' + order + '. Az út hossza ' + cmp + ', vagyis ' + cmp + ' összehasonlítás kellett ehhez a bemenethez.', vars: V(), stats: S() });
    R.frame({ scene: scene({ depth: true }), line: null,
      msg: 'Összegzés: a levelek alatt a mélységük (= összehasonlítások száma). A fa <b>magassága 3</b>, ennyi kell a legrosszabb esetben. ' +
        '3! = 6 levél kell, de egy 2 magas bináris fának legfeljebb 2² = 4 levele van, ezért <b>bármely</b> összehasonlító rendezésnek legalább ' + chip('⌈log₂ 6⌉ = ⌈2,58⌉ = 3', 'ok') + ' összehasonlítás kell n = 3-ra. ' +
        'Átlagos levélmélység: (2 + 3 + 3 + 2 + 3 + 3)/6 ≈ 2,67 ≥ log₂ 6 ≈ 2,58. Ezen a bemeneten: ' + cmp + ' összehasonlítás.',
      vars: V(), stats: { 'összehasonlítás': cmp, 'fa magassága': 3 } });
  }
};

export const lada = {
  title: 'Ládarendezés',
  intro: '<p>Minden elem egy <b>kulcs</b> (0..m − 1) és egy <b>azonosító betű</b> (a, b, c, … a bemeneti sorrendben). A betűkből látszik a stabilitás: az azonos kulcsú elemek a kimenetben is ábécérendben követik-e egymást. A ládák sorainak száma a kulcs.</p>',
  code: LADA_CODE,
  scenarios: [
    { name: 'Példa (m = 5)', params: { K: [2, 0, 3, 0, 4, 2, 0, 3], m: 5 } },
    { name: 'Sok ismétlődés (m = 3)', params: { K: [1, 0, 1, 1, 2, 1, 0, 1, 2, 1], m: 3 } },
    { name: 'Egy kulcs sem ismétlődik', params: { K: [4, 1, 6, 0, 3, 5, 2], m: 7 } },
    { name: 'm > n: sok üres láda', params: { K: [6, 1, 8, 3], m: 10 } }
  ],
  inputs: [
    { key: 'K', label: 'Kulcsok (0 és m − 1 közötti egészek, legfeljebb 12 db)', type: 'array' },
    { key: 'm', label: 'm (ládák száma, legfeljebb 10)', type: 'number' }
  ],
  inputHelp: 'Az azonosító betűket (a, b, c, …) a program adja a bemeneti sorrendben.',
  validate: function (p) { checkKeys(p, 12, 10); },
  legend: [{ s: 'active', label: 'aktuális elem / láda' }, { s: 'new', label: 'most fűztük a végére' }, { s: 'ok', label: 'most összefűzött láda' },
    { s: 'done', label: 'már összefűzve' }, { s: 'dim', label: 'már ládában van' }],
  notes: '<p><b>Lépésszám:</b> az elosztás n lépés (minden elem egyszer kerül ládába), az összefűzés m lépés (minden ládát egyszer megnézünk, az üreseket is). Összesen O(n + m).</p>' +
    '<p><b>Stabilitás:</b> mivel mindig a láda <i>végére</i> fűzünk, egy ládán belül az elemek a bemeneti sorrendben állnak; az összefűzés ezt nem változtatja meg. Ha az elejére fűznénk, az azonos kulcsúak sorrendje megfordulna.</p>',
  run: function (p, R) {
    var K = p.K, m = p.m, n = K.length, k;
    var E = K.map(function (key, i) { return { key: key, id: LET.charAt(i), lab: key + LET.charAt(i) }; });
    var Lb = [], out = [];
    for (k = 0; k < m; k++) Lb.push([]);
    var dist = 0, coll = 0, cE = 0, cL = 0;
    var scene = function (o) {
      o = o || {};
      var items = E.map(function (e, i) { return { v: e.lab, k: e.id, s: o.cur === i ? 'active' : (i < dist ? 'dim' : null) }; });
      var slots = Lb.map(function (ch, q) {
        return {
          chain: ch.map(function (e) { return { v: e.lab, k: e.id, s: o.newId === e.id ? 'new' : (q < coll ? 'done' : (o.bucket === q && o.collecting ? 'ok' : null)) }; }),
          s: o.bucket === q ? 'active' : undefined
        };
      });
      var bo = out.map(function (e) { return { v: e.lab, k: e.id, s: (o.newOut && o.newOut[e.id]) ? 'new' : (o.fin ? 'ok' : null) }; });
      return [
        { type: 'array', id: 'A', indexFrom: 0, title: 'A – bemenet (kulcs + azonosító betű)', items: items, ptrs: o.cur !== undefined ? [{ i: o.cur + 1, label: 'j' }] : [] },
        { type: 'hash', id: 'L', title: 'Ládák L' + sb(0) + ' … L' + sb(m - 1) + ' (a sor száma = a kulcs)', chaining: true, base: 0, slots: slots, br: true },
        { type: 'array', id: 'B', indexFrom: 0, title: 'B – kimenet (a ládák sorban összefűzve)', items: bo, empty: '(még üres)', br: true }
      ];
    };
    var S = function () { return { 'elhelyezés ládába': cE, 'megvizsgált láda': cL, 'összes lépés': cE + cL }; };
    R.frame({ scene: scene(), line: [1, 2], msg: 'n = ' + n + ' elem, a kulcsok a {0, …, ' + (m - 1) + '} halmazból valók (m = ' + m + '). Létrehozunk m = ' + m + ' üres ládát (listát): L' + sb(0) + ' … L' + sb(m - 1) + '.', vars: { n: n, m: m }, stats: S() });
    for (var j = 1; j <= n; j++) {
      var e = E[j - 1], prev = Lb[e.key].slice();
      Lb[e.key].push(e); dist = j; cE++;
      var msg = 'j = ' + (j - 1) + ': A[' + (j - 1) + '] = ' + chip(e.lab, 'active') + ', kulcsa ' + e.key + ', ezért az L' + sb(e.key) + ' láda <b>végére</b> fűzzük.';
      if (prev.length) msg += ' Az L' + sb(e.key) + ' ládában már ' + (prev.length === 1 ? 'ott van: ' : 'ott vannak: ') + labs(prev) + '; az új elem ' + (prev.length === 1 ? 'mögé' : 'mögéjük') + ' kerül, így az azonos kulcsúak eredeti sorrendje megmarad.';
      R.frame({ scene: scene({ cur: j - 1, newId: e.id, bucket: e.key }), line: [3, 4], msg: msg, vars: { j: j - 1, 'A[j]': e.lab, kulcs: e.key }, stats: S() });
    }
    R.frame({ scene: scene(), line: 5, msg: 'Az elosztás kész: mind az n = ' + n + ' elem a kulcsának megfelelő ládában van (n lépés). Most sorban összefűzzük a ládákat L' + sb(0) + '-tól L' + sb(m - 1) + '-ig. B kezdetben üres.', vars: { n: n, m: m }, stats: S() });
    for (k = 0; k < m; k++) {
      var ch = Lb[k], newOut = {};
      cL++;
      ch.forEach(function (x) { out.push(x); newOut[x.id] = true; });
      var msg2 = ch.length
        ? 'k = ' + k + ': L' + sb(k) + ' = (' + labs(ch) + ') → a B végére fűzzük; a ládán belüli sorrend nem változik.'
        : 'k = ' + k + ': L' + sb(k) + ' <b>üres</b>, nincs mit hozzáfűzni. Az üres ládát is meg kell nézni – ezért van a költségben az O(m) tag.';
      R.frame({ scene: scene({ bucket: k, collecting: true, newOut: newOut }), line: [6, 7], msg: msg2, vars: { k: k, 'L[k]': ch.length ? labs(ch) : '∅', 'B hossza': out.length }, stats: S() });
      coll = k + 1;
    }
    R.frame({ scene: scene({ fin: true }), line: 8, msg: '<span class="ok">Kész:</span> B = ' + labs(out) + '. ' + stabText(out) + ' Lépések: n = ' + n + ' elhelyezés + m = ' + m + ' ládavizsgálat = ' + (n + m) + ', vagyis O(n + m).', vars: { n: n, m: m }, stats: S() });
  }
};

export const radix = {
  title: 'Radixrendezés (LSD)',
  layout: 'wide',
  intro: '<p>Minden menet egy stabil ládarendezés (az i. menetben az i. jegy jobbról szerint). A tömb cellái alatt az aktív jegy látszik; a „Menetek” ábrán zöld a már rendezett utolsó jegyek, sárga a most használt jegy.</p>',
  code: RADIX_CODE,
  scenarios: [
    { name: 'Háromjegyű számok', params: { A: [312, 204, 112, 41, 203], m: 10 } },
    { name: 'Kétjegyű számok', params: { A: [64, 25, 12, 22, 11, 90, 53, 28, 15, 21], m: 10 } },
    { name: 'Különböző hosszúak (nullákkal)', params: { A: [5, 170, 45, 75, 2, 802, 24, 66], m: 10 } },
    { name: 'Kettes számrendszer (m = 2)', params: { A: [6, 3, 5, 0, 7, 2, 4, 1], m: 2 } }
  ],
  inputs: [
    { key: 'A', label: 'Nemnegatív egészek (tízes számrendszerben megadva, legfeljebb 12 db)', type: 'array' },
    { key: 'm', label: 'Számrendszer alapja m (2–10)', type: 'number' }
  ],
  inputHelp: 'A számokat a program átírja m-es számrendszerbe, és bal oldali nullákkal azonos hosszúra (d jegyre) egészíti ki. Legfeljebb 6 jegy lehet.',
  validate: function (p) {
    if (!isInt(p.m) || p.m < 2 || p.m > 10) throw new Error('A számrendszer alapja (m) 2 és 10 közötti egész legyen.');
    if (!Array.isArray(p.A) || !p.A.length || p.A.length > 12) throw new Error('1–12 számot adj meg.');
    p.A.forEach(function (x) { if (!isInt(x) || x < 0) throw new Error('Csak nemnegatív egész számok legyenek (hibás: ' + x + ').'); });
    var lim = Math.pow(p.m, 6);
    p.A.forEach(function (x) { if (x >= lim) throw new Error('A számok legfeljebb 6 jegyűek legyenek ' + SZR[p.m] + ' számrendszerben (azaz kisebbek, mint ' + grp(lim) + ').'); });
  },
  legend: [{ s: 'active', label: 'aktuális szám / láda' }, { s: 'new', label: 'most fűztük a láda végére' }, { s: 'ok', label: 'most összefűzött láda' },
    { s: 'done', label: 'már összefűzve / rendezett jegyek' }, { s: 'cmp', label: 'a menet jegye' }, { s: 'dim', label: 'ládában vár' }],
  notes: '<p><b>Lépésszám:</b> d menet, mindegyikben n elhelyezés és m láda összefűzése (az üreseket is meg kell nézni): O(d(n + m)). Az animáció az egymás utáni üres ládákat egy lépésben mutatja, de a „ládavizsgálat” számláló mindet beszámítja.</p>' +
    '<p><b>Invariáns:</b> az i. menet után a sorozat rendezett az utolsó i jegy alkotta számok szerint – a menet végén a cellák alatt ezek a jegyek látszanak, és valóban nemcsökkenő sorrendben vannak.</p>',
  run: function (p, R) {
    var m = p.m, n = p.A.length, i, j, c;
    var d = 1;
    p.A.forEach(function (x) { var k = 1, y = x; while (y >= m) { y = Math.floor(y / m); k++; } d = Math.max(d, k); });
    var natLen = function (x) { var k = 1; while (x >= m) { x = Math.floor(x / m); k++; } return k; };
    var E = p.A.map(function (x, idx) {
      var dg = [], y = x, q;
      for (q = 0; q < d; q++) { dg.unshift(y % m); y = Math.floor(y / m); }
      return { idx: idx, val: x, dg: dg, s: dg.join('') };
    });
    var padded = E.some(function (e) { return natLen(e.val) < d; });
    var dig = function (e, ii) { return e.dg[d - ii]; };
    var suf = function (e, ii) { return e.s.slice(d - ii); };
    var place = function (ii) { return m === 10 ? ['egyesek', 'tízesek', 'százasok', 'ezresek', 'tízezresek', 'százezresek'][ii - 1] + ' helyiértéke' : m + sp(ii - 1) + ' = ' + grp(Math.pow(m, ii - 1)) + ' helyiérték'; };
    var nm = function (e) { return e.s + (m !== 10 ? ' (= ' + e.val + ')' : ''); };
    var seqTxt = function (list) { return list.map(nm).join(', '); };
    var A = E.slice(), Lb = [], hist = [A.map(function (e) { return e.idx; })];
    var stE = 0, stL = 0, pass = 0;
    var histCols = function (upto, act, actRow) {
      var cols = [];
      for (var q = 0; q <= upto; q++) cols.push({ title: q === 0 ? 'bemenet' : q + '. menet után', order: hist[q], done: q, act: q === upto ? act : null, actRow: q === upto ? actRow : null });
      return radixHist(E, d, m, cols, d + 1);
    };
    var scene = function (o) {
      o = o || {};
      var items = A.map(function (e) { return { v: e.s, k: e.idx, s: (o.st && o.st[e.idx]) || null, sub: o.sub ? o.sub(e) : undefined }; });
      var slots = [];
      for (var q = 0; q < m; q++) {
        slots.push({ chain: (Lb[q] || []).map(function (e) { return { v: e.s, k: 'e' + e.idx, s: (o.cs && o.cs[e.idx]) || null }; }), s: (o.bk && o.bk[q]) ? 'active' : undefined });
      }
      var hs = o.H;
      return [
        { type: 'array', id: 'A', indexFrom: 0, title: o.title || 'A', items: items, ptrs: o.j ? [{ i: o.j, label: 'j' }] : [] },
        { type: 'hash', id: 'L', title: 'Ládák L' + sb(0) + ' … L' + sb(m - 1) + ' (a sor száma = a jegy)', chaining: true, base: 0, slots: slots, br: true, scale: m > 5 ? 0.8 : 1 },
        { type: 'svg', id: 'H', title: 'Menetek', w: hs.w, h: hs.h, html: hs.html }
      ];
    };
    var S = function () { return { 'menet': pass + ' / ' + d, 'elhelyezés': stE, 'ládavizsgálat': stL }; };
    var intro = 'n = ' + n + ' szám, m = ' + m + ' (' + SZR[m] + ' számrendszer), d = ' + d + ' jegy. LSD-radixrendezés: az <i>utolsó</i> (legkisebb helyiértékű) jeggyel kezdünk, és minden menet stabil ládarendezés.';
    if (m !== 10) intro += ' A számokat ' + SZR[m] + ' számrendszerben írjuk fel (zárójelben a tízes értékük).';
    if (padded) intro += ' A rövidebb számokat bal oldali nullákkal egészítjük ki d = ' + d + ' jegyre (pl. ' + E.filter(function (e) { return natLen(e.val) < d; })[0].val + ' → ' + E.filter(function (e) { return natLen(e.val) < d; })[0].s + '): ez az értéküket nem változtatja.';
    R.frame({ scene: scene({ title: 'A – bemenet', H: histCols(0, null, null) }), line: 1, msg: intro, vars: { n: n, m: m, d: d }, stats: S() });
    for (i = 1; i <= d; i++) {
      pass = i;
      Lb = []; for (c = 0; c < m; c++) Lb.push([]);
      var prev = A.slice(), ii = i;
      var subA = function (e) { return String(dig(e, ii)); };
      var tA = 'A – ' + i + '. menet (alatta: a ' + i + '. jegy jobbról)';
      R.frame({ scene: scene({ title: tA, sub: subA, H: histCols(i - 1, i, null) }), line: [2, 3],
        msg: '<b>' + i + '. menet:</b> ' + az(i) + ' ' + i + '. jegy jobbról (' + place(i) + ') szerint rendezünk ládarendezéssel. Létrehozunk m = ' + m + ' üres ládát: L' + sb(0) + ' … L' + sb(m - 1) + '.' +
          (i > 1 ? ' Az előző menetek után a sorozat az utolsó ' + (i - 1) + ' jegy szerint már rendezett; a stabil ládarendezés ezt az azonos ' + i + '. jegyűeknél megőrzi.' : ''),
        vars: { i: i, 'helyiérték': place(i) }, stats: S() });
      for (j = 1; j <= n; j++) {
        var e = A[j - 1], g = dig(e, i), before = Lb[g].slice();
        Lb[g].push(e); stE++;
        var st = {}, q;
        for (q = 0; q < j - 1; q++) st[A[q].idx] = 'dim';
        st[e.idx] = 'active';
        var msg = 'j = ' + (j - 1) + ': A[' + (j - 1) + '] = ' + chip(nm(e), 'active') + ', ' + i + '. jegye jobbról ' + chip(g, 'cmp') + ', ezért az L' + sb(g) + ' láda végére fűzzük.';
        if (before.length) msg += ' (Ebben a ládában már ott ' + (before.length === 1 ? 'van' : 'vannak') + ': ' + seqTxt(before) + '; az új szám ' + (before.length === 1 ? 'mögé' : 'mögéjük') + ' kerül – ez a stabilitás.)';
        R.frame({ scene: scene({ title: tA, sub: subA, st: st, cs: obj(e.idx, 'new'), j: j, bk: obj(g, true), H: histCols(i - 1, i, j - 1) }), line: [5, 6], msg: msg,
          vars: { i: i, j: j - 1, 'A[j]': nm(e), c: g }, stats: S() });
      }
      var collected = [], doneB = {};
      c = 0;
      while (c < m) {
        var stC = {}, cs = {}, bk = {}, msg2;
        if (!Lb[c].length) {
          var c0 = c;
          while (c < m && !Lb[c].length) { bk[c] = true; c++; }
          stL += c - c0;
          msg2 = (c - c0 === 1 ? 'L' + sb(c0) + ' üres' : 'L' + sb(c0) + ' … L' + sb(c - 1) + ' üresek') + ': nincs mit hozzáfűzni, de ' + (c - c0 === 1 ? 'ezt' : 'ezeket') + ' is meg kell vizsgálni (ez a menetenkénti O(m) tag).';
        } else {
          bk[c] = true;
          Lb[c].forEach(function (x) { collected.push(x); cs[x.idx] = 'ok'; });
          stL++;
          msg2 = 'L' + sb(c) + ' = (' + seqTxt(Lb[c]) + ') hozzáfűzése a sorozat végéhez; a ládán belüli sorrend megmarad.';
          doneB[c] = true;
          c++;
        }
        var inCol = {};
        collected.forEach(function (x) { inCol[x.idx] = true; });
        A = collected.concat(prev.filter(function (x) { return !inCol[x.idx]; }));
        prev.forEach(function (x) { stC[x.idx] = inCol[x.idx] ? (cs[x.idx] ? 'new' : 'done') : 'dim'; if (!cs[x.idx] && inCol[x.idx]) cs[x.idx] = 'done'; });
        R.frame({ scene: scene({ title: 'A – összefűzés (elöl a már összefűzött rész)', sub: subA, st: stC, cs: cs, bk: bk, H: histCols(i - 1, i, null) }), line: 7, msg: msg2,
          vars: { i: i, 'összefűzve': collected.length + ' / ' + n }, stats: S() });
      }
      hist.push(A.map(function (x) { return x.idx; }));
      var sufF = function (x) { return suf(x, ii); };
      var endMsg = '<b>' + Az(i) + ' ' + i + '. menet kész:</b> ' + seqTxt(A) + '. A sorozat most az utolsó ' + i + ' jegy szerint rendezett (a cellák alatt: ' + A.map(sufF).join(', ') + ').';
      R.frame({ scene: scene({ title: 'A – ' + i + '. menet után (alatta: az utolsó ' + i + ' jegy)', sub: sufF, H: histCols(i, null, null) }), line: 7, msg: endMsg, vars: { i: i, A: A.map(function (x) { return x.s; }) }, stats: S() });
    }
    var fin = A.map(function (x) { return x.val; });
    var okSorted = fin.every(function (v, k) { return k === 0 || fin[k - 1] <= v; });
    if (!okSorted) throw new Error('Belső hiba: a radixrendezés eredménye nem rendezett.');
    R.frame({ scene: scene({ title: 'A – rendezve', st: A.reduce(function (o, x) { o[x.idx] = 'done'; return o; }, {}), H: histCols(d, null, null) }), line: 8,
      msg: '<span class="ok">Kész:</span> ' + fin.join(', ') + ' (d = ' + d + ' menet után számként rendezett). ' +
        'Lépések: d·n = ' + d + '·' + n + ' = ' + stE + ' elhelyezés és d·m = ' + d + '·' + m + ' = ' + stL + ' ládavizsgálat, vagyis O(d(n + m)).',
      vars: { n: n, m: m, d: d }, stats: S() });
  }
};
