import { util as U } from './engine.js';

var chip = U.chip;

function hu(x) { return String(x).replace('.', ','); }

function floorLog2(m) { var h = 0; while (Math.pow(2, h + 1) <= m) h++; return h; } // ⌊log₂ m⌋, m ≥ 1

function inversions(arr) {
  var c = 0;
  for (var i = 0; i < arr.length; i++) for (var j = i + 1; j < arr.length; j++) if (arr[i] > arr[j]) c++;
  return c;
}

/* ismétlődő kulcsok megkülönböztetése: 3, 1, 3 → '3a', '', '3b' */
function dupSubs(arr) {
  var cnt = {}, seen = {}, L = 'abcdefghijklmnopqrstuvwxyz';
  arr.forEach(function (v) { cnt[v] = (cnt[v] || 0) + 1; });
  return arr.map(function (v) {
    if (cnt[v] < 2) return '';
    var t = seen[v] || 0; seen[v] = t + 1;
    return hu(v) + L[t % 26];
  });
}

/* „1a előtt 1b, 3a előtt 3b előtt 3c” – a stabilitás ellenőrzéséhez */
function stabStr(arr) {
  var subs = dupSubs(arr), g = {}, keys = [];
  arr.forEach(function (v, t) { if (!subs[t]) return; if (!g[v]) { g[v] = []; keys.push(v); } g[v].push(subs[t]); });
  keys.sort(function (a, b) { return a - b; });
  return keys.map(function (v) { return g[v].join(' előtt '); }).join(', ');
}

/* névelő a számhoz: „a 3.”, „az 5.” */
function az(n) {
  var s = String(Math.abs(Math.floor(n)));
  if (n < 0) return 'a';
  if (s[0] === '5' || s === '1' || (s[0] === '1' && (s.length === 4 || s.length === 7))) return 'az';
  return 'a';
}

function numArray(A, label, maxLen, minLen) {
  minLen = minLen || 1;
  if (!Array.isArray(A) || A.length < minLen) throw new Error(label + ': adj meg legalább ' + (minLen === 1 ? 'egy' : minLen) + ' elemet.');
  if (A.length > maxLen) throw new Error(label + ': legfeljebb ' + maxLen + ' elem legyen (hogy olvasható maradjon).');
  A.forEach(function (v) {
    if (typeof v !== 'number' || !isFinite(v)) throw new Error(label + ': csak számokat adj meg (vesszővel vagy szóközzel elválasztva).');
  });
}

/* egy elem neve az üzenetekben (ismétlődő kulcsnál a betűjellel együtt) */
function nm(it) { return it.sub ? it.sub : hu(it.v); }
var BIN_CODE = [
  'függvény BinKer(A[0..n − 1], x)',
  '  ℓ ← 0; r ← n − 1',
  '  amíg ℓ ≤ r :',
  '    k ← ⌊(ℓ + r)/2⌋',
  '    ha x = A[k] akkor vissza k',
  '    különben ha x < A[k] akkor r ← k − 1',
  '    különben ℓ ← k + 1',
  '  vissza „nincs benne”'
];
var BUB_CODE = [
  'eljárás BuborékRend(A[0..n − 1])',
  '  ciklus i ← 1 to n − 1 :  ▷ i-edik menet',
  '    ciklus j ← 0 to n − i − 1 :',
  '      ha A[j] > A[j + 1] akkor',
  '        csere(A[j], A[j + 1])'
];
var BUB2_CODE = [
  'eljárás JavítottBuborék(A[0..n − 1])',
  '  i ← 1; volt_csere ← igaz',
  '  amíg i ≤ n − 1 és volt_csere :',
  '    volt_csere ← hamis',
  '    ciklus j ← 0 to n − i − 1 :',
  '      ha A[j] > A[j + 1] akkor',
  '        csere(A[j], A[j + 1]); volt_csere ← igaz',
  '    i ← i + 1'
];
var INS_CODE = [
  'eljárás BeszúrRend(A[0..n − 1])',
  '  ciklus i ← 1 to n − 1 :',
  '    x ← A[i]; j ← i − 1',
  '    amíg j ≥ 0 és A[j] > x :',
  '      A[j + 1] ← A[j]; j ← j − 1   ▷ nagyobb elemek jobbra csúsznak',
  '    A[j + 1] ← x'
];

function bubbleRun(p, R, improved) {
  var src = p.A, n = src.length, subs = dupSubs(src), hasDup = subs.some(Boolean);
  var a = src.map(function (v, t) { return { v: v, k: t, sub: subs[t] }; });
  var I0 = inversions(src), Ic = I0, cmp = 0, sw = 0, passes = 0;
  var doneFrom = n + 1, allDone = false, total = n * (n - 1) / 2;
  var isSorted = I0 === 0, isRev = (I0 === total && n > 1);
  var stats = function () { return { 'összehasonlítás': cmp, 'csere': sw, 'inverziók (bemenet)': I0, 'még meglévő inverziók': Ic }; };
  var sc = function (o) {
    o = o || {};
    var items = a.map(function (it, t) {
      var idx = t + 1, s = null;
      if (allDone || idx >= doneFrom) s = 'done';
      if (o.j && (idx === o.j || idx === o.j + 1)) s = o.s;
      return { v: it.v, k: it.k, s: s, sub: it.sub };
    });
    var ptrs = o.j ? [{ i: o.j, label: 'j' }, { i: o.j + 1, label: 'j+1' }] : [];
    var ranges = [];
    if (!allDone && o.end && o.end >= 2) ranges.push({ from: 1, to: o.end, label: o.lab, s: 'active', k: 'pass' });
    if (!allDone && doneFrom <= n) ranges.push({ from: doneFrom, to: n, label: 'végleges', s: 'ok', k: 'done' });
    return [{ type: 'array', id: 'A', title: 'A[0..' + (n - 1) + ']', indexFrom: 0, items: items, ptrs: ptrs, ranges: ranges, bars: true, barH: 120 }];
  };
  var cmpMsg = function (j) {
    var L = a[j - 1], Rr = a[j];
    var head = 'A[' + (j - 1) + '] = ' + chip(nm(L), 'cmp') + ' és A[' + j + '] = ' + chip(nm(Rr), 'cmp');
    if (L.v > Rr.v) return head + ': ' + nm(L) + ' > ' + nm(Rr) + ', rossz sorrend – csere következik.';
    if (L.v === Rr.v) return head + ' egyenlők: nem cserélünk (csak szigorúan nagyobbat cserélünk), így az egyenlő kulcsok sorrendje megmarad – ezért <b>stabil</b>.';
    return head + ': ' + nm(L) + ' ≤ ' + nm(Rr) + ', jó sorrend, nincs csere.';
  };
  var intro = 'Bemenet: ' + src.map(hu).join(', ') + ' (n = ' + n + '). Inverziók száma: <b>I = ' + I0 + '</b> – pontosan ennyi csere lesz, mert minden szomszédos csere egy inverziót szüntet meg.' +
    (hasDup ? ' Az egyenlő kulcsokat betűjellel különböztetjük meg (' + subs.filter(Boolean).join(', ') + '), így látszik a stabilitás.' : '');
  var finalMsg = function () {
    var m = '<span class="ok">Rendezve.</span> Összehasonlítások: <b>' + cmp + '</b>' +
      (improved ? (cmp < total ? ' (az alapváltozat n(n−1)/2 = ' + total + ' összehasonlítást végezne)' : ' = n(n−1)/2, a korai leállás itt nem segített') : ' = n(n−1)/2 = ' + n + '·' + (n - 1) + '/2') +
      '. Cserék: <b>' + sw + '</b> = a bemenet inverzióinak száma (I = ' + I0 + ').';
    if (isSorted) m += improved ? ' Rendezett bemenet: 1 menet, n − 1 = ' + (n - 1) + ' összehasonlítás – ez a legjobb eset.' : ' A bemenet már rendezett volt, mégis mind a ' + total + ' összehasonlítás lefutott; a javított változat 1 menet (n − 1 = ' + (n - 1) + ' összehasonlítás) után megállna.';
    else if (isRev) m += ' Fordított sorrendnél minden pár inverzió: I = n(n−1)/2 = ' + total + ', ez a legrosszabb eset.';
    if (hasDup) m += ' Stabilitás: az egyenlő kulcsok eredeti sorrendje megmaradt (' + stabStr(src) + ').';
    return m;
  };
  if (!improved) {
    R.frame({ scene: sc(), line: 1, msg: intro, vars: { n: n }, stats: stats() });
    for (var i = 1; i <= n - 1; i++) {
      var end = n - i + 1, lab = i + '. menet';
      R.frame({ scene: sc({ end: end, lab: lab }), line: 2,
        msg: i + '. menet: a szomszédos párokat nézzük A[0..' + (end - 1) + ']-ben (j = 0 … ' + (n - i - 1) + '). A menet végére a legnagyobb elem az A[' + (end - 1) + '] helyre „buborékozik”.',
        vars: { n: n, i: i, 'n − i − 1': n - i - 1 }, stats: stats() });
      for (var j = 1; j <= n - i; j++) {
        cmp++;
        R.frame({ scene: sc({ j: j, s: 'cmp', end: end, lab: lab }), line: [3, 4], msg: cmpMsg(j), vars: { n: n, i: i, j: j - 1 }, stats: stats() });
        if (a[j - 1].v > a[j].v) {
          var L0 = a[j - 1], R0 = a[j];
          a[j - 1] = R0; a[j] = L0; sw++; Ic--;
          R.frame({ scene: sc({ j: j, s: 'swap', end: end, lab: lab }), line: 5,
            msg: 'csere(A[' + (j - 1) + '], A[' + j + ']): ' + chip(nm(L0), 'swap') + ' jobbra lép. Ez pontosan egy inverziót (' + az(L0.v) + ' (' + nm(L0) + ', ' + nm(R0) + ') párt) szüntetett meg: még ' + Ic + ' inverzió van.',
            vars: { n: n, i: i, j: j - 1 }, stats: stats() });
        }
      }
      doneFrom = end;
      if (i === n - 1) allDone = true;
      R.frame({ scene: sc(), line: 2,
        msg: i + '. menet vége: A[' + (end - 1) + '] = ' + chip(nm(a[end - 1]), 'done') + ' a végleges helyén van.' + (i === n - 1 ? ' Az utolsó menet után A[0] is a helyén van.' : ' A következő menet már csak A[0..' + (end - 2) + ']-gyel foglalkozik.'),
        vars: { n: n, i: i }, stats: stats() });
    }
    allDone = true;
    R.frame({ scene: sc(), line: null, msg: finalMsg(), vars: { n: n, 'menetek': n - 1 }, stats: stats() });
    return;
  }
  // javított változat
  var ii = 1, volt = true;
  R.frame({ scene: sc(), line: 1, msg: intro, vars: { n: n }, stats: stats() });
  R.frame({ scene: sc(), line: 2, msg: 'i ← 1, volt_csere ← igaz (hogy az első menet biztosan elinduljon).', vars: { n: n, i: ii, volt_csere: 'igaz' }, stats: stats() });
  while (ii <= n - 1 && volt) {
    var end2 = n - ii + 1, lab2 = ii + '. menet';
    R.frame({ scene: sc({ end: end2, lab: lab2 }), line: 3,
      msg: 'i = ' + ii + ' ≤ n − 1 = ' + (n - 1) + ' és ' + (ii === 1 ? 'volt_csere = igaz (kezdőérték)' : 'az előző menetben volt csere') + ': újabb menet A[0..' + (end2 - 1) + ']-ben.',
      vars: { n: n, i: ii, volt_csere: 'igaz' }, stats: stats() });
    volt = false; passes++;
    R.frame({ scene: sc({ end: end2, lab: lab2 }), line: 4, msg: 'volt_csere ← hamis: figyeljük, lesz-e csere ebben a menetben.', vars: { n: n, i: ii, volt_csere: 'hamis' }, stats: stats() });
    for (var j2 = 1; j2 <= n - ii; j2++) {
      cmp++;
      R.frame({ scene: sc({ j: j2, s: 'cmp', end: end2, lab: lab2 }), line: [5, 6], msg: cmpMsg(j2), vars: { n: n, i: ii, j: j2 - 1, volt_csere: volt ? 'igaz' : 'hamis' }, stats: stats() });
      if (a[j2 - 1].v > a[j2].v) {
        var L1 = a[j2 - 1], R1 = a[j2];
        a[j2 - 1] = R1; a[j2] = L1; sw++; Ic--; volt = true;
        R.frame({ scene: sc({ j: j2, s: 'swap', end: end2, lab: lab2 }), line: 7,
          msg: 'csere(A[' + (j2 - 1) + '], A[' + j2 + ']), volt_csere ← igaz. Egy inverzióval kevesebb: még ' + Ic + ' van.',
          vars: { n: n, i: ii, j: j2 - 1, volt_csere: 'igaz' }, stats: stats() });
      }
    }
    doneFrom = end2;
    if (!volt || ii === n - 1) allDone = true;
    R.frame({ scene: sc(), line: 8,
      msg: ii + '. menet vége: A[' + (end2 - 1) + '] = ' + chip(nm(a[end2 - 1]), 'done') + ' a végleges helyén. ' +
        (volt ? 'Ebben a menetben volt csere, ezért (ha maradt még menet) folytatjuk.' : 'Ebben a menetben <b>nem volt csere</b>: minden szomszédos pár jó sorrendű, tehát az egész tömb rendezett.') + ' i ← ' + (ii + 1) + '.',
      vars: { n: n, i: ii + 1, volt_csere: volt ? 'igaz' : 'hamis' }, stats: stats() });
    ii++;
  }
  allDone = true;
  R.frame({ scene: sc(), line: 3,
    msg: (!volt ? 'volt_csere = hamis: <b>megállunk</b> ' + passes + ' menet után' + (passes < n - 1 ? ' (n − 1 = ' + (n - 1) + ' helyett).' : '.') : 'i = ' + ii + ' > n − 1 = ' + (n - 1) + ': elfogytak a menetek (' + passes + ' menet).'),
    vars: { n: n, i: ii, volt_csere: volt ? 'igaz' : 'hamis' }, stats: stats() });
  R.frame({ scene: sc(), line: null, msg: finalMsg() + ' Menetek száma: ' + passes + '.', vars: { n: n, 'menetek': passes }, stats: stats() });
}
var bubbleValidate = function (p) { numArray(p.A, 'A tömb', 12, 2); };
var BUB_LEGEND = [{ s: 'cmp', label: 'összehasonlított szomszédok' }, { s: 'swap', label: 'csere után' }, { s: 'done', label: 'végleges helyén' }];

function insValidate(max) { return function (p) { numArray(p.A, 'A tömb', max, 2); }; }

export const binarisKereses = {
  title: 'Bináris keresés',
  intro: '<p>A keresési tartomány (ℓ..r) minden lépésben legalább feleződik. A sárga cella a középső elem (k), amellyel x-et összehasonlítjuk; a szürke rész már ki van zárva.</p>',
  code: BIN_CODE,
  scenarios: [
    { name: 'Sikeres, rögtön középen (x = 16)', params: { A: [2, 5, 8, 12, 16, 23, 38, 56, 72, 91], x: 16 } },
    { name: 'Sikeres, első elem (x = 2)', params: { A: [2, 5, 8, 12, 16, 23, 38, 56, 72, 91], x: 2 } },
    { name: 'Sikeres, utolsó elem (x = 91)', params: { A: [2, 5, 8, 12, 16, 23, 38, 56, 72, 91], x: 91 } },
    { name: 'Sikertelen, mindennél kisebb (x = 1)', params: { A: [2, 5, 8, 12, 16, 23, 38, 56, 72, 91], x: 1 } },
    { name: 'Sikertelen, két elem között (x = 20)', params: { A: [2, 5, 8, 12, 16, 23, 38, 56, 72, 91], x: 20 } },
    { name: 'Sikertelen, mindennél nagyobb (x = 99)', params: { A: [2, 5, 8, 12, 16, 23, 38, 56, 72, 91], x: 99 } },
    { name: 'Egyelemű tömb, sikeres (x = 42)', params: { A: [42], x: 42 } },
    { name: 'Egyelemű tömb, sikertelen (x = 17)', params: { A: [42], x: 17 } },
    { name: 'Páros hosszúság (n = 8, x = 41)', params: { A: [3, 7, 11, 15, 19, 24, 30, 41], x: 41 } },
    { name: 'Ismétlődő elemek (x = 3)', params: { A: [1, 3, 3, 3, 3, 3, 9], x: 3 } }
  ],
  inputs: [
    { key: 'A', label: 'Növekvően rendezett tömb (max. 16 elem)', type: 'array' },
    { key: 'x', label: 'Keresett x', type: 'number' }
  ],
  validate: function (p) {
    numArray(p.A, 'A tömb', 16);
    for (var i = 1; i < p.A.length; i++) if (p.A[i - 1] > p.A[i]) throw new Error('A tömb legyen növekvően rendezett (A[' + (i - 1) + '] = ' + p.A[i - 1] + ' > A[' + i + '] = ' + p.A[i] + ').');
  },
  legend: [{ s: 'cmp', label: 'középső elem, A[k]' }, { s: 'dim', label: 'kizárt rész' }, { s: 'found', label: 'megtalált' }],
  notes: '<p>Lépésszám: legfeljebb ⌊log₂ n⌋ + 1 = ⌈log₂(n + 1)⌉ iteráció, egy iteráció egy háromkimenetelű összehasonlítás (&lt;, =, &gt;). n = 10-re ez 4: ennyi kell az utolsó elemhez és a mindennél nagyobb x-hez.</p>' +
    '<p>Páros hosszúságú tartománynál k = ⌊(ℓ + r)/2⌋ a két középső közül a <b>bal oldalit</b> választja, ezért a jobb oldali rész lehet eggyel nagyobb. Sikertelen keresés végén ℓ = r + 1, és x helye A[r] és A[ℓ] között lenne – ezt használja a bináris beszúrás.</p>',
  run: function (p, R) {
    var A = p.A, x = p.x, n = A.length, cmp = 0, B = floorLog2(n) + 1;
    var scene = function (l, r, k, found) {
      var items = A.map(function (v, i) {
        var idx = i, s = null;
        if (idx < l || idx > r) s = 'dim';
        if (k === idx) s = found ? 'found' : 'cmp';
        return { v: v, s: s };
      });
      var ptrs = [];
      if (l <= n) ptrs.push({ i: l, label: 'ℓ' });
      if (r >= -1) ptrs.push({ i: r, label: 'r' });
      if (k !== null) ptrs.push({ i: k, label: 'k', side: 'bottom' });
      var ranges = l <= r ? [{ from: l, to: r, label: 'keresési tartomány (' + (r - l + 1) + ' elem)', s: 'active', k: 't' }] : [];
      return [{ type: 'array', id: 'A', base: 0, title: 'A[0..' + (n - 1) + '], keresett x = ' + hu(x), items: items, ptrs: ptrs, ranges: ranges }];
    };
    var stats = function () { return { 'összehasonlítás': cmp, 'korlát: ⌊log₂ n⌋ + 1': B }; };
    var vars = function (l, r, k) { return { x: x, n: n, 'ℓ': l, r: r, k: k === null ? '–' : k, 'tartomány mérete': Math.max(0, r - l + 1) }; };
    var l = 0, r = n - 1;
    R.frame({ scene: scene(l, r, null), line: 2, msg: 'Kezdetben a teljes tömbben keresünk: ℓ = 0, r = ' + r + '. A tömb rendezett, ezért egy összehasonlítással a tartomány felét kizárhatjuk.', vars: vars(l, r, null), stats: stats() });
    while (l <= r) {
      R.frame({ scene: scene(l, r, null), line: 3, msg: 'ℓ = ' + l + ' ≤ r = ' + r + ': a tartomány nem üres (' + (r - l + 1) + ' elem), folytatjuk.', vars: vars(l, r, null), stats: stats() });
      var k = Math.floor((l + r) / 2);
      R.frame({ scene: scene(l, r, k), line: 4,
        msg: 'Középső index: k = ⌊(' + l + ' + ' + r + ')/2⌋ = ' + k + ', A[' + k + '] = ' + chip(hu(A[k]), 'cmp') + '.' + ((r - l + 1) % 2 === 0 ? ' (Páros sok elem: a két középső közül a bal oldalit kapjuk.)' : ''),
        vars: vars(l, r, k), stats: stats() });
      cmp++;
      if (x === A[k]) {
        var dups = [];
        A.forEach(function (v, i) { if (v === x && i !== k) dups.push(i); });
        R.frame({ scene: scene(l, r, k, true), line: 5,
          msg: '<span class="ok">x = A[' + k + '] = ' + hu(x) + ': megtaláltuk, vissza ' + k + '.</span> ' + cmp + ' összehasonlítás kellett (korlát: ⌊log₂ ' + n + '⌋ + 1 = ' + B + ').' +
            (dups.length ? ' x máshol is szerepel (index: ' + dups.join(', ') + '): a bináris keresés <b>nem feltétlenül az első</b> előfordulást adja.' : ''),
          vars: vars(l, r, k), stats: stats() });
        return;
      } else if (x < A[k]) {
        R.frame({ scene: scene(l, r, k), line: 6,
          msg: 'x = ' + hu(x) + ' < A[' + k + '] = ' + hu(A[k]) + '. A rendezettség miatt A[' + k + '..' + r + '] minden eleme ≥ ' + hu(A[k]) + ' > x, ezért x csak a bal felében lehet: r ← k − 1 = ' + (k - 1) + '.',
          vars: vars(l, r, k), stats: stats() });
        r = k - 1;
      } else {
        R.frame({ scene: scene(l, r, k), line: 7,
          msg: 'x = ' + hu(x) + ' > A[' + k + '] = ' + hu(A[k]) + '. A rendezettség miatt A[' + l + '..' + k + '] minden eleme ≤ ' + hu(A[k]) + ' < x, ezért x csak a jobb felében lehet: ℓ ← k + 1 = ' + (k + 1) + '.',
          vars: vars(l, r, k), stats: stats() });
        l = k + 1;
      }
    }
    var where = r === -1 ? 'x kisebb minden elemnél (x < A[0] = ' + hu(A[0]) + ')' :
      l === n ? 'x nagyobb minden elemnél (x > A[' + (n - 1) + '] = ' + hu(A[n - 1]) + ')' :
      'x helye A[' + r + '] = ' + hu(A[r]) + ' és A[' + l + '] = ' + hu(A[l]) + ' között lenne';
    R.frame({ scene: scene(l, r, null), line: 3, msg: 'ℓ = ' + l + ' > r = ' + r + ': a tartomány üres, a ciklus véget ér.', vars: vars(l, r, null), stats: stats() });
    R.frame({ scene: scene(l, r, null), line: 8,
      msg: '<span class="bad">vissza „nincs benne”.</span> ' + where + '. ' + cmp + ' összehasonlítás kellett (korlát: ⌊log₂ ' + n + '⌋ + 1 = ' + B + ').',
      vars: vars(l, r, null), stats: stats() });
  }
};

export const buborek = {
  title: 'Buborékrendezés (alapváltozat)',
  intro: '<p>Minden menetben balról jobbra összehasonlítjuk a szomszédos párokat (j, j+1), és a rossz sorrendűeket kicseréljük. A menet végén a rész legnagyobb eleme a végleges helyére (zöld) kerül. Az egyenlő kulcsokat betűjel különbözteti meg.</p>',
  code: BUB_CODE,
  scenarios: [
    { name: 'Általános példa (5, 2, 4, 7, 1, 3, 2, 6)', params: { A: [5, 2, 4, 7, 1, 3, 2, 6] } },
    { name: 'Már rendezett', params: { A: [1, 2, 3, 4, 5, 6, 7, 8] } },
    { name: 'Fordított sorrend (legrosszabb eset)', params: { A: [8, 7, 6, 5, 4, 3, 2, 1] } },
    { name: 'Egyenlő kulcsok (stabilitás)', params: { A: [3, 1, 2, 3, 1, 2] } }
  ],
  inputs: [{ key: 'A', label: 'Tömb (max. 12 szám)', type: 'array' }],
  validate: bubbleValidate,
  legend: BUB_LEGEND,
  notes: '<p>Összehasonlítások: az i-edik menetben n − i, összesen (n − 1) + … + 1 = n(n−1)/2 – a bemenettől függetlenül. Cserék: pontosan az inverziók száma I (0 ≤ I ≤ n(n−1)/2); a „még meglévő inverziók” számláló minden cserénél eggyel csökken.</p>' +
    '<p>Helyben rendez (csak egy cserét használ, O(1) extra memória) és stabil (egyenlő elemeket nem cserél).</p>',
  run: function (p, R) { bubbleRun(p, R, false); }
};

export const javitottBuborek = {
  title: 'Javított buborékrendezés',
  intro: '<p>Ugyanaz, mint az alapváltozat, de figyeljük, volt-e csere a menetben. Ha egy menetben egyetlen csere sem volt, minden szomszédos pár jó sorrendű, tehát a tömb rendezett: megállunk.</p>',
  code: BUB2_CODE,
  scenarios: [
    { name: 'Általános példa (5, 2, 4, 7, 1, 3, 2, 6)', params: { A: [5, 2, 4, 7, 1, 3, 2, 6] } },
    { name: 'Már rendezett (1 menet)', params: { A: [1, 2, 3, 4, 5, 6, 7, 8] } },
    { name: 'Majdnem rendezett (2 menet)', params: { A: [1, 2, 3, 5, 4, 6, 7, 8] } },
    { name: 'Kis elem a végén (nem segít)', params: { A: [2, 3, 4, 5, 6, 7, 8, 1] } },
    { name: 'Fordított sorrend (legrosszabb eset)', params: { A: [8, 7, 6, 5, 4, 3, 2, 1] } },
    { name: 'Egyenlő kulcsok (stabilitás)', params: { A: [3, 1, 2, 3, 1, 2] } }
  ],
  inputs: [{ key: 'A', label: 'Tömb (max. 12 szám)', type: 'array' }],
  validate: bubbleValidate,
  legend: BUB_LEGEND,
  notes: '<p>Legjobb eset (rendezett bemenet): egyetlen menet, n − 1 összehasonlítás, 0 csere. Legrosszabb eset (fordított sorrend): továbbra is n(n−1)/2 összehasonlítás és ugyanennyi csere.</p>' +
    '<p>A korai leállás akkor segít, ha a nagy elemek vannak rossz helyen (ezek egy menetben sokat lépnek jobbra). Egy kicsi elem a tömb végén viszont menetenként csak egy helyet lép balra, ezért ilyenkor is n − 1 menet kell.</p>',
  run: function (p, R) { bubbleRun(p, R, true); }
};

export const beszurasos = {
  title: 'Beszúrásos rendezés',
  intro: '<p>A kék szakasz a már rendezett A[0..i − 1]. Az A[i] elemet kiemeljük az x „kézbe” (a helye üres lesz), a nála nagyobb elemeket egyesével jobbra csúsztatjuk, végül x a felszabadult helyre kerül (rózsaszín). Az egyenlő kulcsokat betűjel különbözteti meg.</p>',
  code: INS_CODE,
  scenarios: [
    { name: 'Példa (5, 2, 4, 7, 1, 3, 2, 6)', params: { A: [5, 2, 4, 7, 1, 3, 2, 6] } },
    { name: 'Már rendezett (legjobb eset)', params: { A: [1, 2, 3, 4, 5, 6, 7, 8] } },
    { name: 'Fordított (legrosszabb eset)', params: { A: [8, 7, 6, 5, 4, 3, 2, 1] } },
    { name: 'Majdnem rendezett (kevés inverzió)', params: { A: [1, 3, 2, 4, 6, 5, 7, 8] } },
    { name: 'Ismétlődő elemek (stabilitás)', params: { A: [3, 1, 2, 3, 1, 2] } }
  ],
  inputs: [{ key: 'A', label: 'Tömb (max. 12 szám)', type: 'array' }],
  validate: insValidate(12),
  legend: [{ s: 'visit', label: 'rendezett szakasz' }, { s: 'pivot', label: 'x (beszúrandó elem)' }, { s: 'cmp', label: 'A[j] összehasonlítása x-szel' }, { s: 'swap', label: 'jobbra csúszott' }, { s: 'new', label: 'x a helyén' }, { s: 'done', label: 'kész' }],
  notes: '<p><b>Számlálás:</b> összehasonlításnak az „A[j] &gt; x” kiértékelését számoljuk (ha j = −1, a feltétel összehasonlítás nélkül hamis). <b>Mozgatás</b> = csúsztatás (5. sor); ezek száma pontosan az inverziók száma, I. (Ezen felül i-nként 2 értékadás van x-szel: x ← A[i] és A[j+1] ← x.)</p>' +
    '<p>Összehasonlítások = I + (n − 1) − e, ahol e azon lépések száma, amikor x a tömb elejére került. Így legjobb esetben n − 1, legrosszabb esetben n(n−1)/2, általában Θ(n + I).</p>',
  run: function (p, R) {
    var src = p.A, n = src.length, subs = dupSubs(src), hasDup = subs.some(Boolean);
    var a = src.map(function (v, t) { return { v: v, k: t, sub: subs[t] }; });
    var I0 = inversions(src), cmp = 0, mov = 0, front = 0, total = n * (n - 1) / 2;
    var hole = 0, X = null, sortedTo = 1, allDone = false, curI = 0;
    var stats = function () { return { 'összehasonlítás': cmp, 'mozgatás (csúsztatás)': mov, 'inverziók (bemenet)': I0 }; };
    var sc = function (o) {
      o = o || {};
      var items = a.map(function (it, t) {
        var idx = t + 1;
        if (idx === hole) return { v: null, s: 'empty', sub: '' };
        var s = null;
        if (allDone) s = 'done';
        else if (idx <= sortedTo) s = 'visit';
        if (o.mark && o.mark[idx]) s = o.mark[idx];
        return { v: it.v, k: it.k, s: s, sub: it.sub };
      });
      var ptrs = [];
      if (o.j !== undefined) ptrs.push({ i: o.j, label: 'j', side: 'bottom' });
      if (curI && !allDone) ptrs.push({ i: curI, label: 'i', side: 'bottom' });
      var ranges = (!allDone && sortedTo >= 1) ? [{ from: 1, to: sortedTo, label: 'rendezett szakasz', s: 'ok', k: 's' }] : [];
      return [
        { type: 'array', id: 'X', title: 'x (kiemelt elem)', items: [X ? { v: X.v, k: X.k, s: 'pivot', sub: X.sub } : { v: null, s: 'empty', sub: '' }], showIdx: false },
        { type: 'array', id: 'A', title: 'A[0..' + (n - 1) + ']', indexFrom: 0, items: items, ptrs: ptrs, ranges: ranges, br: true }
      ];
    };
    var mk = function (idx, s) { var m = {}; m[idx] = s; return m; };
    var V = function (i, j) { var v = { n: n, i: i ? i - 1 : '–', j: j === undefined ? '–' : j - 1, x: X ? nm(X) : '–' }; return v; };
    R.frame({ scene: sc(), line: 1,
      msg: 'Bemenet: ' + src.map(hu).join(', ') + ' (n = ' + n + '), inverziók száma I = ' + I0 + '. Az egyelemű A[0..0] szakasz már rendezett, ezért i = 1-től indulunk.' +
        (hasDup ? ' Az egyenlő kulcsok betűjelet kaptak (' + subs.filter(Boolean).join(', ') + '), így látszik, hogy a sorrendjük megmarad.' : ''),
      vars: V(), stats: stats() });
    for (var i = 2; i <= n; i++) {
      curI = i; sortedTo = i - 1;
      R.frame({ scene: sc({ mark: mk(i, 'pivot') }), line: 2,
        msg: 'i = ' + (i - 1) + ': A[' + (i - 1) + '] = ' + chip(nm(a[i - 1]), 'pivot') + ' beszúrása a rendezett A[0..' + (i - 2) + '] szakaszba.',
        vars: V(i), stats: stats() });
      X = a[i - 1]; hole = i; sortedTo = i;
      var j = i - 1;
      R.frame({ scene: sc({ j: j }), line: 3,
        msg: 'x ← A[' + (i - 1) + '] = ' + chip(nm(X), 'pivot') + ': kiemeljük, a helye szabad. j ← i − 1 = ' + (j - 1) + ' (A[' + (j - 1) + '] az x bal oldali szomszédja, innen haladunk balra).',
        vars: V(i, j), stats: stats() });
      while (true) {
        if (j >= 1) {
          cmp++;
          var Aj = a[j - 1], gt = Aj.v > X.v;
          var msg = 'j = ' + (j - 1) + ' ≥ 0, A[' + (j - 1) + '] = ' + chip(nm(Aj), 'cmp') + ' és x = ' + nm(X) + ': ';
          if (gt) msg += nm(Aj) + ' > ' + nm(X) + ', a feltétel igaz → A[' + (j - 1) + '] jobbra csúszik.';
          else if (Aj.v === X.v) msg += 'egyenlők, A[j] > x hamis → megállunk. x az egyenlő elem <b>mögé</b> kerül, ezért stabil.';
          else msg += nm(Aj) + ' ≤ ' + nm(X) + ', a feltétel hamis → megállunk, x helye A[' + j + '].';
          R.frame({ scene: sc({ j: j, mark: mk(j, 'cmp') }), line: 4, msg: msg, vars: V(i, j), stats: stats() });
          if (!gt) break;
          a[j] = a[j - 1]; hole = j; mov++;
          var moved = a[j];
          j--;
          R.frame({ scene: sc({ j: j, mark: mk(j + 2, 'swap') }), line: 5,
            msg: 'A[' + (j + 1) + '] ← A[' + j + ']: ' + chip(nm(moved), 'swap') + ' egy hellyel jobbra csúszik, a szabad hely most A[' + j + ']. j ← ' + (j - 1) + '. (Ez egy inverziót szüntetett meg: ' + nm(moved) + ' és ' + nm(X) + '.)',
            vars: V(i, j), stats: stats() });
        } else {
          front++;
          R.frame({ scene: sc({ j: j }), line: 4,
            msg: 'j = −1: elértük a tömb elejét, a feltétel összehasonlítás nélkül hamis. x minden eddigi elemnél kisebb, az első helyre kerül.',
            vars: V(i, j), stats: stats() });
          break;
        }
      }
      a[j] = X; hole = 0;
      var placed = X; X = null;
      R.frame({ scene: sc({ mark: mk(j + 1, 'new') }), line: 6,
        msg: 'A[j + 1] = A[' + j + '] ← x = ' + chip(nm(placed), 'new') + '. Most A[0..' + (i - 1) + '] rendezett.',
        vars: V(i, j), stats: stats() });
    }
    allDone = true; curI = 0;
    var m = '<span class="ok">Rendezve.</span> Összehasonlítások: <b>' + cmp + '</b> = I + (n − 1) − e = ' + I0 + ' + ' + (n - 1) + ' − ' + front + ' (e = ' + front + ': ennyiszer került x a tömb elejére). ' +
      'Csúsztatások: <b>' + mov + '</b> = I.';
    if (I0 === 0) m += ' Rendezett bemenet: n − 1 = ' + (n - 1) + ' összehasonlítás, 0 mozgatás – ez a legjobb eset.';
    else if (I0 === total && n > 1) m += ' Fordított bemenet: n(n−1)/2 = ' + total + ' összehasonlítás és ugyanennyi csúsztatás – ez a legrosszabb eset.';
    else m += ' Összevetés: legjobb eset n − 1 = ' + (n - 1) + ', legrosszabb n(n−1)/2 = ' + total + '.' + (I0 <= n ? ' Kevés inverziónál a futási idő Θ(n + I) ≈ lineáris.' : '');
    if (hasDup) m += ' Stabilitás: az egyenlő kulcsok eredeti sorrendje megmaradt (' + stabStr(src) + ').';
    R.frame({ scene: sc(), line: null, msg: m, vars: { n: n, I: I0, e: front }, stats: stats() });
  }
};
