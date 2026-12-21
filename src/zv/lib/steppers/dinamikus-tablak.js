import { util as U } from './engine.js';

var chip = U.chip;

function dec(x, d) { var m = Math.pow(10, d === undefined ? 2 : d); return String(Math.round(x * m) / m).replace('.', ','); }

function isInt(x) { return typeof x === 'number' && isFinite(x) && Math.floor(x) === x; }

function intIn(x, lo, hi, name) {
  if (!isInt(x) || x < lo || x > hi) throw new Error(name + ' egész szám legyen ' + lo + ' és ' + hi + ' között.');
}

function intsIn(a, lo, hi, name) {
  if (!Array.isArray(a) || !a.length) throw new Error(name + ': adj meg legalább egy számot.');
  a.forEach(function (x) {
    if (!isInt(x) || x < lo || x > hi) throw new Error(name + ': minden elem egész szám legyen ' + lo + ' és ' + hi + ' között.');
  });
}

function range(a, b) { var r = []; for (var i = a; i <= b; i++) r.push(i); return r; }

function fibs(n) { var f = [0, 1]; for (var i = 2; i <= n; i++) f.push(f[i - 1] + f[i - 2]); return f; }

function binomVal(n, k) { var r = 1; for (var i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); }

function fibTab(F, n, st) {
  var per = n <= 12 ? n + 1 : 10, nr = Math.ceil((n + 1) / per), rows = [], states = {}, colHead = [], rowHead = [];
  for (var r = 0; r < nr; r++) {
    var row = [];
    for (var c = 0; c < per; c++) {
      var i = r * per + c;
      if (i > n) { row.push(''); states[r + ',' + c] = 'dim'; continue; }
      row.push(F[i] === null ? '' : F[i]);
      if (st[i]) states[r + ',' + c] = st[i];
    }
    rows.push(row);
  }
  for (var c2 = 0; c2 < per; c2++) colHead.push(nr === 1 ? String(c2) : '+' + c2);
  for (var r2 = 0; r2 < nr; r2++) rowHead.push(nr === 1 ? 'F[i]' : String(r2 * per));
  var mw = Math.max(36, Math.ceil(U.textW(String(fibs(n)[n]), 15) + 16));   // állandó oszlopszélesség (a végső értékhez)
  return { type: 'table', id: 'F', title: nr === 1 ? 'F[0..' + n + ']' : 'F[0..' + n + '] (soronként 10 elem: index = sorfejléc + oszlopfejléc)',
    colHead: colHead, rowHead: rowHead, corner: 'i', rows: rows, states: states, minW: mw };
}

function az(n, cap) { var v = (n === 1 || n === 5 || (n >= 50 && n <= 59)); return cap ? (v ? 'Az' : 'A') : (v ? 'az' : 'a'); }

/* „az 1., a 3. és a 4.” */
function tlist(ks) {
  var a = ks.map(function (k) { return az(k) + ' ' + k + '.'; });
  return a.length > 1 ? a.slice(0, -1).join(', ') + ' és ' + a[a.length - 1] : (a[0] || '');
}

function knapT(w, v, W) {
  var n = w.length, T = [];
  for (var i = 0; i <= n; i++) {
    T.push([]);
    for (var c = 0; c <= W; c++) T[i].push(i === 0 ? 0 : (w[i - 1] > c ? T[i - 1][c] : Math.max(T[i - 1][c], T[i - 1][c - w[i - 1]] + v[i - 1])));
  }
  return T;
}

function knapBrute(w, v, W) {
  var n = w.length, best = { val: 0, set: [], wt: 0 };
  for (var m = 0; m < (1 << n); m++) {
    var sw = 0, sv = 0, set = [];
    for (var i = 0; i < n; i++) if (m & (1 << i)) { sw += w[i]; sv += v[i]; set.push(i); }
    if (sw <= W && (sv > best.val || (sv === best.val && set.length < best.set.length))) best = { val: sv, set: set, wt: sw };
  }
  return best;
}

function knapRowHead(w, v) { return ['0'].concat(w.map(function (x, i) { return (i + 1) + ' (' + x + ',' + v[i] + ')'; })); }

function knapPanel(T, w, v, W, o) {
  var n = w.length, rows = [];
  for (var i = 0; i <= n; i++) {
    var row = [];
    for (var c = 0; c <= W; c++) row.push(T[i] && T[i][c] !== null && T[i][c] !== undefined ? T[i][c] : '');
    rows.push(row);
  }
  return { type: 'table', id: 'T', title: o.title || 'T[i][c]', colHead: range(0, W).map(String), rowHead: knapRowHead(w, v), corner: 'i\\c',
    rows: rows, states: o.states || {}, rowStates: o.rs || {}, colStates: o.cs || {}, arrows: o.arrows || [], minW: o.minW || 34 };
}

function valItems(p, maxN, maxW, maxWt) {
  if (!Array.isArray(p.w) || !Array.isArray(p.v)) throw new Error('Adj meg súlyokat és értékeket.');
  if (p.w.length !== p.v.length) throw new Error('A súlyok és az értékek száma legyen egyenlő.');
  if (p.w.length < 1 || p.w.length > maxN) throw new Error('1–' + maxN + ' tárgy legyen.');
  intsIn(p.w, 1, maxWt || maxW, 'Súlyok');
  intsIn(p.v, 1, 99, 'Értékek');
  intIn(p.W, 1, maxW, 'W');
}
var KNAP_INPUTS = [
  { key: 'w', label: 'Súlyok: w₁, …, wₙ', type: 'array' },
  { key: 'v', label: 'Értékek: v₁, …, vₙ', type: 'array' },
  { key: 'W', label: 'Kapacitás: W', type: 'number' }
];

export const fibonacci = {
  title: 'Fibonacci – alulról felfelé (táblázatkitöltés)',
  layout: 'wide',
  intro: '<p>Az F tömböt balról jobbra töltjük ki: F[i] kiszámításakor a két szükséges érték (F[i − 1] és F[i − 2]) már kész. Minden elemhez egyetlen összeadás kell.</p>',
  code: [
    'függvény Fib-DP(n)',
    '  F[0] ← 0; F[1] ← 1',
    '  ciklus i ← 2 to n :',
    '    F[i] ← F[i − 1] + F[i − 2]',
    '  vissza F[n]'
  ],
  scenarios: [
    { name: 'n = 6', params: { n: 6 } },
    { name: 'n = 12', params: { n: 12 } },
    { name: 'n = 25 (tördelt táblázat)', params: { n: 25 } },
    { name: 'n = 40', params: { n: 40 } }
  ],
  inputs: [{ key: 'n', label: 'n (0–40)', type: 'number' }],
  validate: function (p) { intIn(p.n, 0, 40, 'n'); },
  legend: [{ s: 'cmp', label: 'felhasznált értékek' }, { s: 'active', label: 'most kiszámolt elem' }, { s: 'found', label: 'végeredmény' }],
  notes: '<p><b>Lépésszám:</b> n − 1 összeadás, O(n). <b>Tárigény:</b> O(n) a tömbbel; mivel mindig csak az utolsó két érték kell, két változóval O(1) is elég. ' +
    'A számok azonban gyorsan nőnek (F<sub>n</sub> kb. 0,69n bites), így nagy n-re maga az összeadás sem O(1).</p>',
  run: function (p, R) {
    var n = p.n, Fv = [], adds = 0;
    for (var i = 0; i <= n; i++) Fv.push(null);
    var Fr = function (st, line, msg, iv) {
      R.frame({ scene: [fibTab(Fv, n, st)], line: line, msg: msg, vars: { n: n, i: iv === undefined ? '–' : iv }, stats: { 'összeadások': adds } });
    };
    Fv[0] = 0; if (n >= 1) Fv[1] = 1;
    var s0 = {}; s0[0] = 'new'; if (n >= 1) s0[1] = 'new';
    Fr(s0, 2, 'Kezdőértékek (bázis): F[0] = 0' + (n >= 1 ? ', F[1] = 1' : '') + '.');
    for (i = 2; i <= n; i++) {
      Fv[i] = Fv[i - 1] + Fv[i - 2]; adds++;
      var s = {}; s[i - 1] = 'cmp'; s[i - 2] = 'cmp'; s[i] = 'active';
      Fr(s, 4, 'F[' + i + '] = F[' + (i - 1) + '] + F[' + (i - 2) + '] = ' + Fv[i - 1] + ' + ' + Fv[i - 2] + ' = ' + chip(Fv[i], 'active') + '.', i);
    }
    var sf = {}; sf[n] = 'found';
    Fr(sf, 5, '<span class="ok">Kész: F(' + n + ') = ' + Fv[n] + '.</span> ' + adds + ' összeadás' + (n >= 2 ? ' (n − 1)' : '') + '; a naiv rekurzió ' +
      (2 * fibs(n + 1)[n + 1] - 1) + ' hívást végezne.');
  }
};

export const binomialis = {
  title: 'Binomiális együtthatók – a Pascal-háromszög kitöltése',
  intro: '<p>A C[i][j] táblázatot soronként töltjük ki (i = 0, 1, …, n), egy soron belül balra jobbra. Minden elem a fölötte lévő sor két szomszédos eleméből jön ' +
    '(sárga), a két szélén 1 áll. Csak a j ≤ min(i, k) oszlopok kellenek.</p>',
  code: [
    'függvény Binom(n, k)',
    '  ciklus i ← 0 to n :',
    '    ciklus j ← 0 to min(i, k) :',
    '      ha j = 0 vagy j = i akkor C[i][j] ← 1    ▷ bázis',
    '      különben C[i][j] ← C[i−1][j−1] + C[i−1][j]',
    '  vissza C[n][k]'
  ],
  scenarios: [
    { name: 'C(5, 2) = 10', params: { n: 5, k: 2 } },
    { name: 'C(6, 3) = 20', params: { n: 6, k: 3 } },
    { name: 'C(10, 3): keskeny sáv (k ≪ n)', params: { n: 10, k: 3 } }
  ],
  inputs: [{ key: 'n', label: 'n (0–12)', type: 'number' }, { key: 'k', label: 'k (0 ≤ k ≤ n)', type: 'number' }],
  validate: function (p) { intIn(p.n, 0, 12, 'n'); intIn(p.k, 0, p.n, 'k'); },
  legend: [{ s: 'cmp', label: 'felhasznált elemek (előző sor)' }, { s: 'active', label: 'most kiszámolt elem' }, { s: 'dim', label: 'nem kell (j > i)' }, { s: 'found', label: 'végeredmény' }],
  notes: '<p>A kitöltött cellák száma ∑ (min(i, k) + 1) ≤ (n + 1)(k + 1), cellánként legfeljebb egy összeadás: <b>O(nk)</b>. ' +
    'A naiv rekurzió ezzel szemben 2·C(n, k) − 1 hívást végez (a levelekben C(n, k) darab 1-es). ' +
    'Ha csak C[n][k] kell, elég az előző sort tárolni, sőt egyetlen sor is elég jobbról balra frissítve.</p>',
  run: function (p, R) {
    var n = p.n, k = p.k, C = [], adds = 0, cells = 0, naive = 2 * binomVal(n, k) - 1;
    for (var i = 0; i <= n; i++) { var r = []; for (var j = 0; j <= k; j++) r.push(null); C.push(r); }
    var mw = Math.max(34, Math.ceil(U.textW(String(binomVal(n, Math.min(k, Math.floor(n / 2)))), 15) + 16));
    var T = function (o) {
      var rows = [], states = {};
      for (var i2 = 0; i2 <= n; i2++) {
        var row = [];
        for (var j2 = 0; j2 <= k; j2++) {
          if (j2 > i2) { row.push(''); states[i2 + ',' + j2] = 'dim'; }
          else row.push(C[i2][j2] === null ? '' : C[i2][j2]);
        }
        rows.push(row);
      }
      (o.cmp || []).forEach(function (rc) { states[rc] = 'cmp'; });
      if (o.act) states[o.act] = 'active';
      if (o.found) states[o.found] = 'found';
      var rs = {}, cs = {};
      if (o.i !== undefined) rs[o.i] = 'active';
      if (o.j !== undefined) cs[o.j] = 'active';
      return [{ type: 'table', id: 'C', title: 'C[i][j] = (i alatt j), 0 ≤ j ≤ min(i, ' + k + ')', colHead: range(0, k).map(String), rowHead: range(0, n).map(String),
        corner: 'i\\j', rows: rows, states: states, rowStates: rs, colStates: cs, minW: mw }];
    };
    var F = function (o, line, msg) {
      R.frame({ scene: T(o), line: line, msg: msg, vars: { n: n, k: k, i: o.i === undefined ? '–' : o.i, j: o.j === undefined ? '–' : o.j },
        stats: { 'kitöltött cellák': cells, 'összeadások': adds, 'naiv rekurzió hívásai': naive } });
    };
    F({}, 1, 'Számoljuk ki C(' + n + ', ' + k + ')-t a Pascal-háromszög soronkénti kitöltésével. Sorok: i = 0..' + n + ', oszlopok: j = 0..' + k + '.');
    for (i = 0; i <= n; i++) {
      for (j = 0; j <= Math.min(i, k); j++) {
        cells++;
        if (j === 0 || j === i) {
          C[i][j] = 1;
          F({ act: i + ',' + j, i: i, j: j }, 4, 'C[' + i + '][' + j + '] = 1, mert ' + (j === 0 ? 'j = 0' : 'j = i') + ' (bázis: ' + (j === 0 ? '(i alatt 0)' : '(i alatt i)') + ' = 1).');
        } else {
          C[i][j] = C[i - 1][j - 1] + C[i - 1][j]; adds++;
          F({ act: i + ',' + j, cmp: [(i - 1) + ',' + (j - 1), (i - 1) + ',' + j], i: i, j: j }, 5,
            'C[' + i + '][' + j + '] = C[' + (i - 1) + '][' + (j - 1) + '] + C[' + (i - 1) + '][' + j + '] = ' + C[i - 1][j - 1] + ' + ' + C[i - 1][j] + ' = ' + chip(C[i][j], 'active') + '.');
        }
      }
    }
    F({ found: n + ',' + k }, 6, '<span class="ok">Kész: C(' + n + ', ' + k + ') = ' + C[n][k] + '.</span> ' + cells + ' cella, ' + adds + ' összeadás – O(nk). ' +
      'A naiv rekurzió ' + naive + ' hívást végezne (2·C(n, k) − 1).');
  }
};

export const mohoHatizsak = {
  title: 'Hátizsák – a mohó módszer (és kudarca)',
  intro: '<p>A mohó módszer érték/súly arány szerint csökkenő sorrendben veszi a tárgyakat, és mindegyiket beteszi, ha még belefér. ' +
    'A 0-1 hátizsáknál ez nem mindig optimális; a tört hátizsáknál (a maradék helyre a következő tárgy egy része is betehető) igen.</p>',
  code: [
    'függvény MohóHátizsák(w, v, W)',
    '  rendezzük a tárgyakat vᵢ/wᵢ szerint csökkenően',
    '  c ← W; érték ← 0          ▷ c: szabad hely',
    '  minden i tárgyra ebben a sorrendben :',
    '    ha wᵢ ≤ c akkor betesszük; c ← c − wᵢ; érték ← érték + vᵢ',
    '    különben kihagyjuk                ▷ 0-1 hátizsák',
    '    (tört változat: különben a c/wᵢ részét tesszük be, és kész)',
    '  vissza érték'
  ],
  scenarios: [
    { name: 'W = 10, (6,9), (5,7), (5,7) – mohó 9, optimum 14', params: { w: [6, 5, 5], v: [9, 7, 7], W: 10, valt: '01' } },
    { name: 'Ugyanez tört hátizsákként', params: { w: [6, 5, 5], v: [9, 7, 7], W: 10, valt: 'tort' } },
    { name: 'Itt a mohó éppen optimális (W = 5)', params: { w: [2, 3, 4, 5], v: [3, 4, 5, 6], W: 5, valt: '01' } },
    { name: 'Tetszőlegesen rossz: (1,2), (10,15), W = 10', params: { w: [1, 10], v: [2, 15], W: 10, valt: '01' } }
  ],
  inputs: KNAP_INPUTS.concat([{ key: 'valt', label: 'Változat', type: 'select', options: [{ value: '01', label: '0-1 hátizsák' }, { value: 'tort', label: 'tört hátizsák' }] }]),
  validate: function (p) {
    valItems(p, 8, 30);
    if (p.valt !== '01' && p.valt !== 'tort') throw new Error('Ismeretlen változat.');
  },
  legend: [{ s: 'active', label: 'vizsgált tárgy' }, { s: 'new', label: 'most betett tárgy' }, { s: 'ok', label: 'a hátizsákban' }, { s: 'bad', label: 'nem fér be' },
    { s: 'swap', label: 'tárgyrész (tört változat)' }, { s: 'path', label: 'optimális választás' }],
  notes: '<p>A mohó lépésszáma O(n log n) (a rendezés miatt). A 0-1 esetben a mohó eredménye tetszőlegesen rossz lehet (utolsó eset: 2 vs. 15). ' +
    'A tört hátizsák optimuma felső korlát a 0-1 optimumra. A 0-1 hátizsák pontos megoldása: dinamikus programozás.</p>',
  run: function (p, R) {
    var w = p.w, v = p.v, W = p.W, n = w.length, frac = p.valt === 'tort';
    var ord = range(0, n - 1).sort(function (a, b) { return (v[b] / w[b] - v[a] / w[a]) || (a - b); });
    var bag = [], c = W, val = 0, skipped = [], opt = null;
    var tab = function (cur, curS) {
      var states = {}, cs = {};
      ord.forEach(function (i, j) {
        var s = null;
        if (bag.some(function (b) { return b.i === i; })) s = 'ok';
        if (skipped.indexOf(i) >= 0) s = 'bad';
        if (i === cur) s = curS;
        if (opt && opt.set.indexOf(i) >= 0 && cur === -2) s = 'path';
        if (s) { states['0,' + j] = states['1,' + j] = states['2,' + j] = s; cs[j] = s; }
      });
      return { type: 'table', id: 'I', title: 'Tárgyak v/w szerint csökkenő sorrendben', colHead: ord.map(function (i) { return (i + 1) + '.'; }),
        rowHead: ['w', 'v', 'v/w'], rows: [ord.map(function (i) { return w[i]; }), ord.map(function (i) { return v[i]; }), ord.map(function (i) { return dec(v[i] / w[i], 2); })],
        states: states, colStates: cs, minW: 44 };
    };
    var binsP = function () {
      var bins = [{ label: 'mohó: érték ' + dec(val, 2), items: bag.map(function (b) { return { size: b.size, label: b.label, k: 'g' + b.i, s: b.s }; }) }];
      if (opt) bins.push({ label: 'optimum: érték ' + opt.val, items: opt.set.map(function (i) { return { size: w[i], label: (i + 1) + '. (' + w[i] + ',' + v[i] + ')', k: 'o' + i, s: 'path' }; }) });
      return { type: 'bins', id: 'B', title: 'Hátizsák (W = ' + W + ')', cap: W, bins: bins, binW: 92, binH: 200 };
    };
    var F = function (cur, curS, line, msg) {
      R.frame({ scene: [tab(cur, curS), binsP()], line: line, msg: msg,
        vars: { W: W, c: dec(c, 2), 'érték': dec(val, 2) }, stats: { 'mohó érték': dec(val, 2), 'szabad hely': dec(c, 2) } });
    };
    F(-1, null, 2, 'Rendezzük a tárgyakat érték/súly arány szerint csökkenően: ' + ord.map(function (i) { return (i + 1) + '. (' + w[i] + ', ' + v[i] + '): ' + dec(v[i] / w[i], 2); }).join('; ') + '.');
    F(-1, null, 3, 'Kezdetben üres a hátizsák: c = W = ' + W + ', érték = 0.');
    for (var j = 0; j < n; j++) {
      var i = ord[j];
      bag.forEach(function (b) { if (b.s === 'new') b.s = 'ok'; });
      if (c <= 0) { skipped.push(i); F(i, 'bad', 6, 'A hátizsák tele van (c = 0), ' + az(i + 1) + ' ' + (i + 1) + '. tárgy (' + w[i] + ', ' + v[i] + ') már nem fér be.'); continue; }
      if (w[i] <= c) {
        c -= w[i]; val += v[i];
        bag.push({ i: i, size: w[i], label: (i + 1) + '. (' + w[i] + ',' + v[i] + ')', s: 'new' });
        F(i, 'new', 5, az(i + 1, true) + ' ' + (i + 1) + '. tárgy (' + w[i] + ', ' + v[i] + '): w = ' + w[i] + ' ≤ c = ' + (c + w[i]) + ', <b>betesszük</b>. c = ' + c + ', érték = ' + val + '.');
      } else if (frac) {
        var f = c / w[i], part = f * v[i];
        val += part;
        bag.push({ i: i, size: c, label: (i + 1) + '. ×' + dec(f, 2), s: 'swap' });
        F(i, 'swap', 7, az(i + 1, true) + ' ' + (i + 1) + '. tárgy (' + w[i] + ', ' + v[i] + ') nem fér be egészben (w = ' + w[i] + ' > c = ' + dec(c, 2) + '), ezért a ' +
          dec(c, 2) + '/' + w[i] + ' = ' + dec(f, 2) + ' részét tesszük be: érték += ' + dec(f, 2) + '·' + v[i] + ' = ' + dec(part, 2) + '. A hátizsák tele van.');
        c = 0;
        for (var j2 = j + 1; j2 < n; j2++) skipped.push(ord[j2]);
        break;
      } else {
        skipped.push(i);
        F(i, 'bad', 6, az(i + 1, true) + ' ' + (i + 1) + '. tárgy (' + w[i] + ', ' + v[i] + '): w = ' + w[i] + ' > c = ' + c + ', <b>nem fér be</b>, kihagyjuk (0-1 hátizsák: részét nem vehetjük).');
      }
    }
    bag.forEach(function (b) { if (b.s === 'new') b.s = 'ok'; });
    F(-1, null, 8, 'A mohó módszer eredménye: érték ' + dec(val, 2) + ' (tárgyak: ' + bag.map(function (b) { return (b.i + 1) + '.'; }).join(', ') + ').');
    var best = knapBrute(w, v, W);
    opt = best;
    if (frac) {
      F(-2, null, 8, 'Tört hátizsáknál a mohó módszer <span class="ok">optimális</span>: ' + dec(val, 2) + '. Összehasonlításul a 0-1 optimum ' + best.val +
        ' (tárgyak: ' + best.set.map(function (i) { return (i + 1) + '.'; }).join(', ') + '); a tört optimum mindig felső korlát erre.');
    } else if (best.val > val) {
      F(-2, null, 8, '<span class="bad">A mohó nem optimális:</span> az optimum (az összes részhalmaz kipróbálásával) ' + best.val + ', ' +
        best.set.map(function (i) { return az(i + 1) + ' ' + (i + 1) + '. (' + w[i] + ', ' + v[i] + ')'; }).join(' + ') + (best.set.length > 1 ? ' tárgyakkal' : ' tárggyal') + ' (összsúly ' + best.wt + ' ≤ ' + W + '), szemben a mohó ' + dec(val, 2) + ' értékével. ' +
        'A jó arányú tárgy „elfoglalta” a helyet. Pontos megoldás: dinamikus programozás.');
    } else {
      F(-2, null, 8, 'Ebben az esetben a mohó eredménye (' + dec(val, 2) + ') <span class="ok">éppen optimális</span> (optimum: ' + best.val + '), de ez nem garantált – lásd a többi esetet.');
    }
  }
};

export const hatizsak = {
  title: '0-1 hátizsák – DP-táblázat és visszafejtés',
  intro: '<p>T[i][c] = az első i tárgyból kiválasztható, legfeljebb c összsúlyú részhalmazok maximális értéke. A sorfejlécben az i-edik tárgy (w<sub>i</sub>, v<sub>i</sub>) adata áll. ' +
    'Soronként töltünk; minden cellánál a fölötte lévő sor egy vagy két eleme kell (sárga). A végén T[n][W]-ből visszafejtjük a kiválasztott tárgyakat.</p>',
  code: [
    'függvény Hátizsák(w[1..n], v[1..n], W)',
    '  ciklus c ← 0 to W : T[0][c] ← 0',
    '  ciklus i ← 1 to n :',
    '    ciklus c ← 0 to W :',
    '      ha wᵢ > c akkor T[i][c] ← T[i−1][c]',
    '      különben T[i][c] ← max(T[i−1][c], T[i−1][c−wᵢ] + vᵢ)',
    '  vissza T[n][W]',
    'eljárás Visszafejtés',
    '  c ← W',
    '  ciklus i ← n lefelé 1-ig :',
    '    ha T[i][c] ≠ T[i−1][c] akkor',
    '      az i-edik tárgy benne van; c ← c − wᵢ'
  ],
  scenarios: [
    { name: 'Négy tárgy, W = 5 (optimum 7)', params: { w: [2, 3, 4, 5], v: [3, 4, 5, 6], W: 5 } },
    { name: 'Mohó ellenpélda: W = 10, (6,9), (5,7), (5,7)', params: { w: [6, 5, 5], v: [9, 7, 7], W: 10 } },
    { name: 'Az utolsó tárgy is kell: W = 10', params: { w: [5, 4, 6, 3], v: [10, 40, 30, 50], W: 10 } },
    { name: 'Nagyobb példa: n = 6, W = 15', params: { w: [3, 4, 5, 2, 6, 7], v: [4, 5, 8, 3, 10, 12], W: 15 } }
  ],
  inputs: KNAP_INPUTS,
  inputHelp: 'Legfeljebb 8 tárgy, W ≤ 15, a súlyok 1 és 15, az értékek 1 és 99 közötti egészek.',
  validate: function (p) { valItems(p, 8, 15); },
  legend: [{ s: 'active', label: 'most számolt cella' }, { s: 'cmp', label: 'felhasznált cellák' }, { s: 'path', label: 'visszafejtés útja' }, { s: 'ok', label: 'kiválasztott tárgy' }, { s: 'found', label: 'végeredmény' }],
  notes: '<p><b>Lépésszám:</b> (n + 1)(W + 1) cella, mindegyik O(1): Θ(nW). Ez pszeudopolinomiális: W értékében, nem a hosszában (log W bit) polinomiális. ' +
    'A visszafejtés további O(n) lépés. Egyenlőség esetén (T[i−1][c] = T[i−1][c − w<sub>i</sub>] + v<sub>i</sub>) mindkét választás optimális; a visszafejtés ilyenkor a tárgy nélküli megoldást választja.</p>',
  run: function (p, R) {
    var w = p.w, v = p.v, W = p.W, n = w.length, Tf = knapT(w, v, W), T = [], cells = 0;
    for (var i = 0; i <= n; i++) { var r = []; for (var c = 0; c <= W; c++) r.push(null); T.push(r); }
    var mw = Math.max(34, Math.ceil(U.textW(String(Tf[n][W]), 15) + 16));
    var chosen = {}, rejected = {}, arrows = [], path = {}, cur = null;
    var info = function (res) {
      var h = '<p>' + w.map(function (x, k) {
        var ii = k + 1, s = chosen[ii] ? 'ok' : rejected[ii] ? 'dim' : (ii === cur ? 'active' : null);
        return chip(ii + ': (' + x + ', ' + v[k] + ')', s);
      }).join(' ') + '</p>';
      return h + (res || '<p class="mut">w = súly, v = érték; W = ' + W + '</p>');
    };
    var F = function (o, line, msg, res) {
      var states = {}, rs = {};
      Object.keys(path).forEach(function (k) { states[k] = 'path'; });
      (o.cmp || []).forEach(function (k) { states[k] = 'cmp'; });
      if (o.act) states[o.act] = 'active';
      if (o.found) states[o.found] = 'found';
      Object.keys(chosen).forEach(function (k) { rs[k] = 'ok'; });
      if (o.i !== undefined && !chosen[o.i]) rs[o.i] = 'active';
      var cs = {}; if (o.c !== undefined) cs[o.c] = 'active';
      cur = o.i;
      var vars = { W: W, i: o.i === undefined ? '–' : o.i, c: o.cv !== undefined ? o.cv : (o.c === undefined ? '–' : o.c) };
      if (o.i) { vars['wᵢ'] = w[o.i - 1]; vars['vᵢ'] = v[o.i - 1]; }
      R.frame({ scene: [knapPanel(T, w, v, W, { title: 'T[i][c] (sorfejléc: i (wᵢ, vᵢ))', states: states, rs: rs, cs: cs, arrows: arrows, minW: mw }),
        { type: 'text', id: 'X', title: 'Tárgyak', html: info(res) }],
        line: line, msg: msg, vars: vars, stats: { 'kitöltött cellák': cells + ' / ' + (n + 1) * (W + 1) } });
    };
    for (c = 0; c <= W; c++) T[0][c] = 0;
    cells += W + 1;
    F({ i: 0 }, 2, 'Kezdőértékek: T[0][c] = 0 minden c-re (az első 0 tárgyból csak az üres halmaz választható, értéke 0).');
    for (i = 1; i <= n; i++) {
      var wi = w[i - 1], vi = v[i - 1];
      for (c = 0; c <= W; c++) {
        cells++;
        if (wi > c) {
          T[i][c] = T[i - 1][c];
          F({ act: i + ',' + c, cmp: [(i - 1) + ',' + c], i: i, c: c }, 5, 'T[' + i + '][' + c + '] = T[' + (i - 1) + '][' + c + '] = ' + chip(T[i][c], 'active') + ', mert w' + '<sub>' + i + '</sub> = ' + wi + ' > c = ' + c +
            ': ' + az(i) + ' ' + i + '. tárgy nem fér be.');
        } else {
          var skip = T[i - 1][c], take = T[i - 1][c - wi] + vi;
          T[i][c] = Math.max(skip, take);
          var verdict = take > skip ? ' Bevenni jobb (' + take + ' > ' + skip + ').' : take < skip ? ' Nem éri meg bevenni (' + take + ' < ' + skip + ').' : ' A két lehetőség egyenlő.';
          F({ act: i + ',' + c, cmp: [(i - 1) + ',' + c, (i - 1) + ',' + (c - wi)], i: i, c: c }, 6,
            'T[' + i + '][' + c + '] = max(T[' + (i - 1) + '][' + c + '], T[' + (i - 1) + '][' + (c - wi) + '] + ' + vi + ') = max(' + skip + ', ' + T[i - 1][c - wi] + ' + ' + vi + ') = max(' + skip + ', ' + take + ') = ' +
            chip(T[i][c], 'active') + '.' + verdict);
        }
      }
    }
    F({ found: n + ',' + W }, 7, 'A táblázat kész. A végeredmény T[' + n + '][' + W + '] = ' + chip(T[n][W], 'found') + ': ennyi a legnagyobb elérhető érték. Most visszafejtjük, mely tárgyak adják.');
    c = W;
    F({ found: n + ',' + W, cv: c }, 9, 'Visszafejtés: c ← W = ' + W + ', és i = ' + n + '-től lefelé haladunk.');
    for (i = n; i >= 1; i--) {
      path[i + ',' + c] = 1;
      if (T[i][c] !== T[i - 1][c]) {
        chosen[i] = true;
        arrows.push({ from: [i, c], to: [i - 1, c - w[i - 1]] });
        var nc = c - w[i - 1];
        F({ cmp: [(i - 1) + ',' + c], i: i, c: c, cv: nc }, [11, 12], 'T[' + i + '][' + c + '] = ' + T[i][c] + ' ≠ T[' + (i - 1) + '][' + c + '] = ' + T[i - 1][c] + ', tehát ' + az(i) + ' ' + i +
          '. tárgy <b>benne van</b>; c ← ' + c + ' − ' + w[i - 1] + ' = ' + nc + '.');
        c = nc;
      } else {
        rejected[i] = true;
        arrows.push({ from: [i, c], to: [i - 1, c] });
        F({ cmp: [(i - 1) + ',' + c], i: i, c: c, cv: c }, 11, 'T[' + i + '][' + c + '] = T[' + (i - 1) + '][' + c + '] = ' + T[i][c] + ', tehát ' + az(i) + ' ' + i + '. tárgy <b>nincs benne</b> (c marad ' + c + ').');
      }
    }
    path['0,' + c] = 1;
    var sel = Object.keys(chosen).map(Number).sort(function (a, b) { return a - b; });
    var wt = sel.reduce(function (s, k) { return s + w[k - 1]; }, 0);
    var res = sel.length ? tlist(sel) + ' tárgy' : 'az üres halmaz';
    F({ found: n + ',' + W }, null, '<span class="ok">Optimum: ' + res + ', érték ' + T[n][W] + '</span> (összsúly ' + wt + ' ≤ ' + W + '). ' +
      (n + 1) * (W + 1) + ' cellát töltöttünk ki: Θ(nW).', '<p><b>Optimum:</b> ' + res + ', érték ' + T[n][W] + ', összsúly ' + wt + '.</p>');
  }
};

export const reszletosszeg = {
  title: 'Részletösszeg – logikai táblázattal',
  intro: '<p>Adottak a w<sub>1</sub>, …, w<sub>n</sub> pozitív egészek és W. Kiválasztható-e néhány szám, amelyek összege <b>pontosan W</b>? ' +
    'R[i][c] = IGAZ (I), ha az első i számból kiválasztható c összegű részhalmaz, különben HAMIS (H). Ez a hátizsák v<sub>i</sub> = w<sub>i</sub> speciális esete.</p>',
  code: [
    'függvény Részletösszeg(w[1..n], W)',
    '  R[0][0] ← I; R[0][c] ← H (c = 1..W)',
    '  ciklus i ← 1 to n :',
    '    ciklus c ← 0 to W :',
    '      ha wᵢ > c akkor R[i][c] ← R[i−1][c]',
    '      különben R[i][c] ← R[i−1][c] ∨ R[i−1][c−wᵢ]',
    '  vissza R[n][W]',
    '▷ visszafejtés (ha R[n][W] = I): c ← W',
    '  ciklus i ← n lefelé 1-ig :',
    '    ha R[i−1][c] = H akkor az i. szám kell; c ← c − wᵢ'
  ],
  scenarios: [
    { name: 'IGEN: {3, 34, 4, 12, 5, 2}, W = 9', params: { w: [3, 34, 4, 12, 5, 2], W: 9 } },
    { name: 'IGEN: {2, 3, 7, 8, 10}, W = 15', params: { w: [2, 3, 7, 8, 10], W: 15 } },
    { name: 'NEM: {3, 5, 9}, W = 11', params: { w: [3, 5, 9], W: 11 } }
  ],
  inputs: [{ key: 'w', label: 'Számok: w₁, …, wₙ (pozitív egészek)', type: 'array' }, { key: 'W', label: 'Célösszeg: W', type: 'number' }],
  inputHelp: 'Legfeljebb 8 szám (1–99), W ≤ 20.',
  validate: function (p) {
    if (p.w.length > 8) throw new Error('Legfeljebb 8 szám legyen.');
    intsIn(p.w, 1, 99, 'Számok'); intIn(p.W, 1, 20, 'W');
  },
  legend: [{ s: 'done', label: 'I (igaz)' }, { s: 'active', label: 'most számolt cella' }, { s: 'cmp', label: 'felhasznált cellák' }, { s: 'path', label: 'visszafejtés útja' }, { s: 'ok', label: 'kiválasztott szám' }],
  notes: '<p>Lépésszám Θ(nW) – pszeudopolinomiális, mint a hátizsáknál; a részletösszeg NP-teljes. A visszafejtés: ha R[i−1][c] = I, az i-edik szám nélkül is megy, ' +
    'különben az i-edik szám kell (és akkor R[i−1][c − w<sub>i</sub>] = I).</p>',
  run: function (p, R) {
    var w = p.w, W = p.W, n = w.length, Rt = [], cells = 0;
    for (var i = 0; i <= n; i++) { var r = []; for (var c = 0; c <= W; c++) r.push(null); Rt.push(r); }
    var chosen = {}, arrows = [], path = {};
    var B = function (x) { return x === null ? '' : x ? 'I' : 'H'; };
    var F = function (o, line, msg, res) {
      var states = {}, rs = {}, cs = {};
      for (var i2 = 0; i2 <= n; i2++) for (var c2 = 0; c2 <= W; c2++) if (Rt[i2][c2] === true) states[i2 + ',' + c2] = 'done';
      Object.keys(path).forEach(function (k) { states[k] = 'path'; });
      (o.cmp || []).forEach(function (k) { states[k] = 'cmp'; });
      if (o.act) states[o.act] = 'active';
      if (o.found) states[o.found] = Rt[n][W] ? 'found' : 'bad';
      Object.keys(chosen).forEach(function (k) { rs[k] = 'ok'; });
      if (o.i !== undefined && !chosen[o.i]) rs[o.i] = 'active';
      if (o.c !== undefined) cs[o.c] = 'active';
      var sel = Object.keys(chosen).map(Number).sort(function (a, b) { return a - b; });
      R.frame({ scene: [
        { type: 'table', id: 'R', title: 'R[i][c] (sorfejléc: i (wᵢ))', colHead: range(0, W).map(String), rowHead: ['0'].concat(w.map(function (x, k) { return (k + 1) + ' (' + x + ')'; })),
          corner: 'i\\c', rows: Rt.map(function (row) { return row.map(B); }), states: states, rowStates: rs, colStates: cs, arrows: arrows, minW: 28 },
        { type: 'text', id: 'X', title: 'Eredmény', html: res || ('<p>Számok: ' + w.join(', ') + '; W = ' + W + '</p>' + (sel.length ? '<p>Kiválasztva: ' + sel.map(function (k) { return chip(w[k - 1], 'ok'); }).join(' + ') + '</p>' : '')) }],
        line: line, msg: msg, vars: { W: W, i: o.i === undefined ? '–' : o.i, c: o.cv !== undefined ? o.cv : (o.c === undefined ? '–' : o.c), 'wᵢ': o.i ? w[o.i - 1] : '–' },
        stats: { 'kitöltött cellák': cells + ' / ' + (n + 1) * (W + 1) } });
    };
    for (c = 0; c <= W; c++) Rt[0][c] = c === 0;
    cells += W + 1;
    F({ i: 0 }, 2, 'Kezdőértékek: R[0][0] = I (az üres halmaz összege 0), R[0][c] = H minden c ≥ 1-re (0 számból más összeg nem jön ki).');
    for (i = 1; i <= n; i++) {
      var wi = w[i - 1];
      for (c = 0; c <= W; c++) {
        cells++;
        if (wi > c) {
          Rt[i][c] = Rt[i - 1][c];
          F({ act: i + ',' + c, cmp: [(i - 1) + ',' + c], i: i, c: c }, 5, 'R[' + i + '][' + c + '] = R[' + (i - 1) + '][' + c + '] = ' + chip(B(Rt[i][c]), 'active') + ', mert w<sub>' + i + '</sub> = ' + wi + ' > c = ' + c + ' (a szám nem vehető be).');
        } else {
          Rt[i][c] = Rt[i - 1][c] || Rt[i - 1][c - wi];
          F({ act: i + ',' + c, cmp: [(i - 1) + ',' + c, (i - 1) + ',' + (c - wi)], i: i, c: c }, 6, 'R[' + i + '][' + c + '] = R[' + (i - 1) + '][' + c + '] ∨ R[' + (i - 1) + '][' + (c - wi) + '] = ' +
            B(Rt[i - 1][c]) + ' ∨ ' + B(Rt[i - 1][c - wi]) + ' = ' + chip(B(Rt[i][c]), 'active') + (Rt[i][c] ? (Rt[i - 1][c] ? ' (a ' + wi + ' nélkül is elérhető)' : ' (a ' + wi + ' bevételével: ' + (c - wi) + ' + ' + wi + ' = ' + c + ')') : ' (sehogy sem jön ki)') + '.');
        }
      }
    }
    if (!Rt[n][W]) {
      F({ found: n + ',' + W }, 7, '<span class="bad">R[' + n + '][' + W + '] = H: NEM</span>, a ' + w.join(', ') + ' számok egyetlen részhalmazának összege sem ' + W + '. Az utolsó sor I-jei mutatják, mely összegek érhetők el: ' +
        range(0, W).filter(function (x) { return Rt[n][x]; }).join(', ') + '.', '<p><b>NEM:</b> ' + W + ' nem állítható elő.</p><p>Elérhető összegek (≤ ' + W + '): ' + range(0, W).filter(function (x) { return Rt[n][x]; }).join(', ') + '</p>');
      return;
    }
    F({ found: n + ',' + W }, 7, '<span class="ok">R[' + n + '][' + W + '] = I: IGEN</span>, van ' + W + ' összegű részhalmaz. Visszafejtjük az egyiket.');
    c = W;
    F({ found: n + ',' + W, cv: c }, 8, 'Visszafejtés: c ← W = ' + W + ', i = ' + n + '-től lefelé.');
    for (i = n; i >= 1; i--) {
      path[i + ',' + c] = 1;
      if (Rt[i - 1][c]) {
        arrows.push({ from: [i, c], to: [i - 1, c] });
        F({ cmp: [(i - 1) + ',' + c], i: i, c: c, cv: c }, [9, 10], 'R[' + (i - 1) + '][' + c + '] = I: a(z) ' + w[i - 1] + ' nélkül is kijön ' + c + ', ezért az ' + i + '. számot kihagyjuk.');
      } else {
        chosen[i] = true;
        arrows.push({ from: [i, c], to: [i - 1, c - w[i - 1]] });
        F({ cmp: [(i - 1) + ',' + c, (i - 1) + ',' + (c - w[i - 1])], i: i, c: c, cv: c - w[i - 1] }, 10, 'R[' + (i - 1) + '][' + c + '] = H: a(z) ' + w[i - 1] + ' nélkül nem jön ki ' + c + ', tehát <b>kell</b>; c ← ' + c + ' − ' + w[i - 1] + ' = ' + (c - w[i - 1]) + '.');
        c -= w[i - 1];
      }
    }
    path['0,' + c] = 1;
    var sel = Object.keys(chosen).map(Number).sort(function (a, b) { return a - b; });
    F({}, null, '<span class="ok">Egy megfelelő részhalmaz: ' + sel.map(function (k) { return w[k - 1]; }).join(' + ') + ' = ' + W + '.</span> (Lehet több megoldás is; a visszafejtés egyet ad.)',
      '<p><b>IGEN:</b> ' + sel.map(function (k) { return chip(w[k - 1], 'ok'); }).join(' + ') + ' = ' + W + '</p>');
  }
};
