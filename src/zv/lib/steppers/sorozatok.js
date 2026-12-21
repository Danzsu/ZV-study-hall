import { util as U } from './engine.js';

var chip = U.chip;
var esc = U.esc;
var SUBD = '₀₁₂₃₄₅₆₇₈₉';

function sb(n) { return String(n).split('').map(function (c) { var d = SUBD.charAt(+c); return d || c; }).join(''); }

function sub(x) { return '<sub>' + x + '</sub>'; }

function q(s) { return '<b>' + (s === '' ? 'ε' : esc(s)) + '</b>'; }

function grid2(r, c, v) { var g = [], i, j; for (i = 0; i < r; i++) { var row = []; for (j = 0; j < c; j++) row.push(v); g.push(row); } return g; }

function charHeads(S) { return ['ε'].concat(S.split('').map(function (c, k) { return c + sb(k + 1); })); }

function key(c) { return c[0] + ',' + c[1]; }

function strInput(k, label) {
  return { key: k, label: label, type: 'text',
    parse: function (s) { return String(s === undefined || s === null ? '' : s).replace(/\s+/g, ''); },
    format: function (v) { return v === undefined || v === null ? '' : String(v); } };
}

function seqStr(a) { return a.join(', '); }

function lcsTable(X, Y) {
  var n = X.length, m = Y.length, L = grid2(n + 1, m + 1, 0), i, j;
  for (i = 1; i <= n; i++) for (j = 1; j <= m; j++)
    L[i][j] = X[i - 1] === Y[j - 1] ? L[i - 1][j - 1] + 1 : Math.max(L[i - 1][j], L[i][j - 1]);
  return L;
}

function lcsBack(X, Y, L, tie) {
  var i = X.length, j = Y.length, steps = [], Z = '', ties = 0;
  while (i > 0 && j > 0) {
    if (X[i - 1] === Y[j - 1]) { steps.push({ i: i, j: j, d: 'diag' }); Z = X[i - 1] + Z; i--; j--; }
    else if (L[i - 1][j] > L[i][j - 1]) { steps.push({ i: i, j: j, d: 'up' }); i--; }
    else if (L[i - 1][j] < L[i][j - 1]) { steps.push({ i: i, j: j, d: 'left' }); j--; }
    else { ties++; if (tie === 'balra') { steps.push({ i: i, j: j, d: 'left' }); j--; } else { steps.push({ i: i, j: j, d: 'up' }); i--; } }
  }
  return { steps: steps, Z: Z, ties: ties };
}
var LCS_CODE = [
  'függvény LCS(X[1..n], Y[1..m])',
  '  ciklus i ← 0 to n : L[i][0] ← 0',
  '  ciklus j ← 0 to m : L[0][j] ← 0',
  '  ciklus i ← 1 to n :',
  '    ciklus j ← 1 to m :',
  '      ha X[i] = Y[j] akkor L[i][j] ← L[i−1][j−1] + 1',
  '      különben L[i][j] ← max(L[i−1][j], L[i][j−1])',
  '  vissza L[n][m]',
  'Visszafejtés: i ← n; j ← m; Z ← üres',
  '  amíg i > 0 és j > 0 :',
  '    ha X[i] = Y[j] akkor           ▷ átlósan',
  '      Z ← X[i] · Z; i ← i − 1; j ← j − 1',
  '    különben ha L[i−1][j] > L[i][j−1] akkor i ← i − 1',
  '    különben ha L[i−1][j] < L[i][j−1] akkor j ← j − 1',
  '    különben fel vagy balra      ▷ egyenlőség: a szabály dönt',
  '  vissza Z'
];

function lisAlt(a, H) { // utolsó maximális H-tól, mindig a legutolsó jó elődöt választva
  var mx = Math.max.apply(null, H), k = 0, out = [], t;
  for (t = 0; t < H.length; t++) if (H[t] === mx) k = t + 1;
  while (k) {
    out.unshift(a[k - 1]);
    var need = H[k - 1] - 1, nk = 0;
    for (t = k - 1; t >= 1 && need > 0; t--) if (H[t - 1] === need && a[t - 1] < a[k - 1]) { nk = t; break; }
    k = nk;
  }
  return out;
}

function lisValidate(p) {
  if (p.a.length < 1) throw new Error('Adj meg legalább egy számot.');
  if (p.a.length > 14) throw new Error('Legfeljebb 14 elemű sorozatot adj meg (különben olvashatatlan).');
  p.a.forEach(function (v) { if (typeof v !== 'number' || !isFinite(v)) throw new Error('A sorozat elemei számok legyenek (pl. 3, 1, 4, 1, 5).'); });
}
var LIS_SCEN = [
  { name: '3, 1, 4, 1, 5, 9, 2, 6', params: { a: [3, 1, 4, 1, 5, 9, 2, 6] } },
  { name: 'Rendezett bemenet', params: { a: [1, 2, 4, 5, 7, 8, 9] } },
  { name: 'Fordított sorrend', params: { a: [9, 7, 6, 4, 3, 1] } },
  { name: 'Ismétlődő elemek (szigorú növekedés)', params: { a: [2, 5, 5, 3, 3, 7, 7, 4] } },
  { name: 'Hosszabb (14 elem)', params: { a: [10, 9, 2, 5, 3, 7, 101, 18, 4, 8, 6, 12, 11, 15] } }
];
var LIS_CODE = [
  'függvény LNR(a[1..n])',
  '  ciklus i ← 1 to n :',
  '    H[i] ← 1; P[i] ← 0          ▷ csak aᵢ maga',
  '    ciklus j ← 1 to i − 1 :',
  '      ha a[j] < a[i] és H[j] + 1 > H[i] akkor',
  '        H[i] ← H[j] + 1; P[i] ← j',
  '  k ← az első index, ahol H[k] = max H[i]',
  '  Z ← üres',
  '  amíg k ≠ 0 :                   ▷ visszafejtés',
  '    Z ← a[k] · Z; k ← P[k]',
  '  vissza Z                       ▷ |Z| = max H[i]'
];

function levTable(X, Y) {
  var n = X.length, m = Y.length, E = grid2(n + 1, m + 1, 0), i, j;
  for (i = 0; i <= n; i++) E[i][0] = i;
  for (j = 0; j <= m; j++) E[0][j] = j;
  for (i = 1; i <= n; i++) for (j = 1; j <= m; j++)
    E[i][j] = Math.min(E[i - 1][j] + 1, E[i][j - 1] + 1, E[i - 1][j - 1] + (X[i - 1] === Y[j - 1] ? 0 : 1));
  return E;
}

function levAlign(X, Y, E) {
  var i = X.length, j = Y.length, cols = [];
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0) {
      var c = X[i - 1] === Y[j - 1] ? 0 : 1;
      if (E[i][j] === E[i - 1][j - 1] + c) { cols.unshift({ op: c ? 'C' : '=', i: i, j: j, from: [i, j], to: [i - 1, j - 1] }); i--; j--; continue; }
    }
    if (i > 0 && E[i][j] === E[i - 1][j] + 1) { cols.unshift({ op: 'T', i: i, j: 0, from: [i, j], to: [i - 1, j] }); i--; continue; }
    cols.unshift({ op: 'B', i: 0, j: j, from: [i, j], to: [i, j - 1] }); j--;
  }
  return cols;
}
var LEV_OPS = { '=': 'ok', 'C': 'swap', 'T': 'bad', 'B': 'new' };
var LEV_CODE = [
  'függvény SzerkTáv(X[1..n], Y[1..m])',
  '  ciklus i ← 0 to n : E[i][0] ← i       ▷ i törlés',
  '  ciklus j ← 0 to m : E[0][j] ← j       ▷ j beszúrás',
  '  ciklus i ← 1 to n :',
  '    ciklus j ← 1 to m :',
  '      ha X[i] = Y[j] akkor c ← 0 különben c ← 1',
  '      E[i][j] ← min(E[i−1][j] + 1, E[i][j−1] + 1, E[i−1][j−1] + c)',
  '  vissza E[n][m]',
  'Visszafejtés: i ← n; j ← m',
  '  amíg i > 0 vagy j > 0 :',
  '    ha i, j > 0 és E[i][j] = E[i−1][j−1] + c akkor',
  '      egyezés vagy csere; i ← i − 1; j ← j − 1',
  '    különben ha i > 0 és E[i][j] = E[i−1][j] + 1 akkor',
  '      X[i] törlése; i ← i − 1',
  '    különben Y[j] beszúrása; j ← j − 1'
];

export const lcs = {
  title: 'LCS – táblázatkitöltés és visszafejtés',
  intro: '<p>Az L táblázatot soronként töltjük ki; minden cellánál x' + sub('i') + '-t és y' + sub('j') + '-t vetjük össze (a fejlécben kiemelve). ' +
    'A fejlécben a betű mellett az indexe áll (B₂ = a 2. elem). A végén L[n][m]-ből visszafelé lépkedve kiolvasunk egy leghosszabb közös részsorozatot.</p>',
  code: LCS_CODE,
  scenarios: [
    { name: 'ABCB és BDCAB', params: { X: 'ABCB', Y: 'BDCAB', tie: 'fel' } },
    { name: 'DNS: ACCGGT és GTCGTT (egyenlőségnél fel)', params: { X: 'ACCGGT', Y: 'GTCGTT', tie: 'fel' } },
    { name: 'Ugyanez, egyenlőségnél balra', params: { X: 'ACCGGT', Y: 'GTCGTT', tie: 'balra' } },
    { name: 'Hosszabb DNS (10 × 10)', params: { X: 'ACCGGTCGAG', Y: 'GTCGTTCGGA', tie: 'fel' } },
    { name: 'Azonos sztringek', params: { X: 'ALMA', Y: 'ALMA', tie: 'fel' } },
    { name: 'Nincs közös karakter', params: { X: 'ABC', Y: 'DEF', tie: 'fel' } }
  ],
  inputs: [
    strInput('X', 'X (1–10 karakter)'),
    strInput('Y', 'Y (1–10 karakter)'),
    { key: 'tie', label: 'Egyenlőségnél a visszafejtés', type: 'select', options: [{ value: 'fel', label: 'felfelé lép (i − 1)' }, { value: 'balra', label: 'balra lép (j − 1)' }] }
  ],
  inputHelp: 'Bármilyen karakterek lehetnek (a szóközöket elhagyjuk); a kis- és nagybetű különbözik.',
  validate: function (p) {
    if (!p.X.length || !p.Y.length) throw new Error('Mindkét sorozat legyen legalább 1 karakter hosszú.');
    if (p.X.length > 10 || p.Y.length > 10) throw new Error('Legfeljebb 10 karakter hosszú sorozatokat adj meg (különben olvashatatlan a táblázat).');
  },
  legend: [{ s: 'active', label: 'aktuális cella' }, { s: 'cmp', label: 'amiből számolunk' }, { s: 'done', label: 'xᵢ = yⱼ cella' },
    { s: 'path', label: 'visszafejtés útja' }, { s: 'found', label: 'átlós lépés: közös elem' }],
  notes: '<p><b>Lépésszám:</b> a kitöltés n·m cella, mindegyik O(1) → Θ(nm); a visszafejtés legfeljebb n + m lépés. ' +
    'Ha L[i−1][j] = L[i][j−1], bármelyik irányba léphetünk: a kapott LCS más lehet, de a hossza ugyanaz (lásd a DNS-példa két változatát: CGT és GGT).</p>' +
    '<p>Az ABCB, BDCAB párnál a visszafejtés útján nincs egyenlőség, így mindkét szabály ugyanazt adja: <b>BCB</b>.</p>',
  run: function (p, R) {
    var X = p.X, Y = p.Y, tie = p.tie === 'balra' ? 'balra' : 'fel';
    var n = X.length, m = Y.length, i, j, tot = n * m;
    var L = grid2(n + 1, m + 1, null);
    var RH = charHeads(X), CH = charHeads(Y);
    var matchC = [], path = null, arrows = [], diag = [], Z = [], mI = {}, mJ = {};
    var filled = 0, nback = 0, ties = 0;
    var x = function (k) { return 'x' + sub(k); }, y = function (k) { return 'y' + sub(k); };
    var Lr = function (a, b) { return 'L[' + a + '][' + b + ']'; };
    var zs = function () { return Z.map(function (z) { return z.v; }).join(''); };
    function sc(o) {
      o = o || {};
      var st = {}, rs = {}, cS = {};
      matchC.forEach(function (c) { st[key(c)] = 'done'; });
      (o.newc || []).forEach(function (c) { st[key(c)] = 'new'; });
      if (path) path.forEach(function (c) { st[key(c)] = 'path'; });
      diag.forEach(function (c) { st[key(c)] = 'found'; });
      (o.cmp || []).forEach(function (c) { st[key(c)] = 'cmp'; });
      if (o.act) st[key(o.act)] = 'active';
      Object.keys(mI).forEach(function (k) { rs[k] = 'found'; });
      Object.keys(mJ).forEach(function (k) { cS[k] = 'found'; });
      if (o.hi) { rs[o.hi[0]] = o.hs; cS[o.hi[1]] = o.hs; }
      return [
        { type: 'table', id: 'L', title: 'L[i][j] (X sorok, Y oszlopok)', corner: 'X \\ Y', rowHead: RH, colHead: CH, rows: L, states: st, rowStates: rs, colStates: cS, arrows: arrows, cellH: 28 },
        { type: 'array', id: 'Z', title: 'Z (a visszafejtésnél hátulról épül)', items: Z, showIdx: false, empty: '(még üres)' }
      ];
    }
    var stats = function () { return { 'kitöltött cella': filled + ' / ' + tot, 'visszafejtési lépés': nback }; };

    R.frame({ scene: sc(), line: 1,
      msg: 'X = ' + q(X) + ' (n = ' + n + '), Y = ' + q(Y) + ' (m = ' + m + '). Az L táblázat (n + 1) × (m + 1) = ' + (n + 1) + ' × ' + (m + 1) +
        ' méretű; L[i][j] = az x' + sub(1) + '…x' + sub('i') + ' és y' + sub(1) + '…y' + sub('j') + ' prefixek LCS-ének hossza.',
      vars: { n: n, m: m }, stats: stats() });
    var base = [];
    for (i = 0; i <= n; i++) { L[i][0] = 0; base.push([i, 0]); }
    for (j = 1; j <= m; j++) { L[0][j] = 0; base.push([0, j]); }
    R.frame({ scene: sc({ newc: base }), line: [2, 3],
      msg: 'Kezdőértékek: L[i][0] = 0 és L[0][j] = 0, mert ha az egyik prefix üres (ε), a közös részsorozat is csak üres lehet.',
      vars: { n: n, m: m }, stats: stats() });

    for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) {
      var xi = X[i - 1], yj = Y[j - 1], v, msg;
      filled++;
      if (xi === yj) {
        v = L[i - 1][j - 1] + 1; L[i][j] = v; matchC.push([i, j]);
        msg = x(i) + ' = ' + y(j) + ' = ' + chip(xi, 'found') + ': egyezés, ezzel a közös elemmel meghosszabbítjuk a rövidebb prefixek LCS-ét: ' +
          Lr(i, j) + ' = ' + Lr(i - 1, j - 1) + ' + 1 = ' + (v - 1) + ' + 1 = ' + chip(v, 'active') + '.';
        R.frame({ scene: sc({ act: [i, j], cmp: [[i - 1, j - 1]], hi: [i, j], hs: 'found' }), line: 6, msg: msg,
          vars: { i: i, j: j, 'xᵢ': xi, 'yⱼ': yj, 'L[i][j]': v }, stats: stats() });
      } else {
        var up = L[i - 1][j], lf = L[i][j - 1];
        v = Math.max(up, lf); L[i][j] = v;
        msg = x(i) + ' = ' + chip(xi, 'cmp') + ' ≠ ' + y(j) + ' = ' + chip(yj, 'cmp') + ': valamelyik utolsó elem kimarad, ezért ' +
          Lr(i, j) + ' = max(' + Lr(i - 1, j) + ', ' + Lr(i, j - 1) + ') = max(' + up + ', ' + lf + ') = ' + chip(v, 'active') + '.';
        R.frame({ scene: sc({ act: [i, j], cmp: [[i - 1, j], [i, j - 1]], hi: [i, j], hs: 'cmp' }), line: 7, msg: msg,
          vars: { i: i, j: j, 'xᵢ': xi, 'yⱼ': yj, 'L[i][j]': v }, stats: stats() });
      }
    }
    R.frame({ scene: sc({ act: [n, m] }), line: 8,
      msg: 'A táblázat kész (' + tot + ' cella, mindegyik O(1) idő → Θ(nm)). Az LCS hossza ' + Lr(n, m) + ' = ' + chip(L[n][m], 'active') + '.',
      vars: { 'L[n][m]': L[n][m] }, stats: stats() });

    // visszafejtés
    path = [[n, m]];
    i = n; j = m;
    R.frame({ scene: sc({ act: [i, j] }), line: 9,
      msg: 'Visszafejtés: ' + Lr(n, m) + '-ből indulunk, Z üres. Ha L[i−1][j] = L[i][j−1], most ' + (tie === 'fel' ? '<b>felfelé</b>' : '<b>balra</b>') + ' lépünk (ez a választott szabály).',
      vars: { i: i, j: j, Z: '–' }, stats: stats() });
    while (i > 0 && j > 0) {
      nback++;
      var a = X[i - 1], b = Y[j - 1];
      if (a === b) {
        diag.push([i, j]); mI[i] = 1; mJ[j] = 1;
        Z.forEach(function (z) { z.s = 'found'; });
        Z.unshift({ v: a, k: 'z' + i, s: 'new' });
        arrows.push({ from: [i, j], to: [i - 1, j - 1] });
        path.push([i - 1, j - 1]);
        R.frame({ scene: sc({ act: [i - 1, j - 1] }), line: [11, 12],
          msg: x(i) + ' = ' + y(j) + ' = ' + chip(a, 'found') + ': átlósan lépünk ' + Lr(i - 1, j - 1) + '-be, és ' + chip(a, 'found') +
            ' a közös részsorozat eleme, Z elejére írjuk: Z = ' + q(zs()) + '.',
          vars: { i: i - 1, j: j - 1, Z: zs() }, stats: stats() });
        i--; j--;
      } else {
        var u2 = L[i - 1][j], l2 = L[i][j - 1], dir, line, why;
        if (u2 > l2) { dir = 'up'; line = 13; why = 'fent ' + Lr(i - 1, j) + ' = ' + u2 + ' > balra ' + Lr(i, j - 1) + ' = ' + l2 + ', ezért <b>felfelé</b> lépünk.'; }
        else if (u2 < l2) { dir = 'left'; line = 14; why = 'fent ' + Lr(i - 1, j) + ' = ' + u2 + ' < balra ' + Lr(i, j - 1) + ' = ' + l2 + ', ezért <b>balra</b> lépünk.'; }
        else {
          ties++; line = 15; dir = tie === 'balra' ? 'left' : 'up';
          why = 'fent és balra is ' + u2 + ' áll (egyenlőség), a szabály szerint <b>' + (dir === 'up' ? 'felfelé' : 'balra') + '</b> lépünk (a másik irány is ugyanilyen hosszú LCS-hez vezetne).';
        }
        var ni = dir === 'up' ? i - 1 : i, nj = dir === 'up' ? j : j - 1;
        var other = dir === 'up' ? [i, j - 1] : [i - 1, j];
        arrows.push({ from: [i, j], to: [ni, nj] });
        path.push([ni, nj]);
        R.frame({ scene: sc({ act: [ni, nj], cmp: [other] }), line: line,
          msg: x(i) + ' = ' + chip(a, 'cmp') + ' ≠ ' + y(j) + ' = ' + chip(b, 'cmp') + ', ezért nem átlósan lépünk, hanem a nagyobb szomszéd felé: ' + why,
          vars: { i: ni, j: nj, Z: zs() || '–' }, stats: stats() });
        i = ni; j = nj;
      }
    }
    R.frame({ scene: sc({ act: [i, j] }), line: 10,
      msg: (i === 0 ? 'i = 0' : 'j = 0') + ': elértük a táblázat szélét (az egyik prefix üres), a visszafejtés véget ér.',
      vars: { i: i, j: j, Z: zs() || '–' }, stats: stats() });
    Z.forEach(function (z) { z.s = 'found'; });
    var Zs = zs(), fin;
    if (L[n][m] === 0) fin = '<span class="bad">Nincs közös elem: az LCS üres, hossza 0.</span> ';
    else fin = '<span class="ok">Kész: az LCS hossza L[' + n + '][' + m + '] = ' + L[n][m] + ', egy leghosszabb közös részsorozat Z = ' + esc(Zs) + '.</span> ';
    fin += 'Kitöltés: ' + tot + ' cella (Θ(nm)), visszafejtés: ' + nback + ' lépés (≤ n + m = ' + (n + m) + ').';
    if (L[n][m] > 0) {
      var alt = lcsBack(X, Y, lcsTable(X, Y), tie === 'fel' ? 'balra' : 'fel').Z;
      if (ties === 0) fin += ' Az úton nem volt egyenlőség, így a másik szabály is ugyanezt adná.';
      else if (alt !== Zs) fin += ' Az úton ' + ties + ' egyenlőség volt; a másik szabállyal (' + (tie === 'fel' ? 'balra' : 'felfelé') + ') ezt kapnánk: <b>' + esc(alt) + '</b> – ugyanolyan hosszú, de más LCS.';
      else fin += ' Az úton ' + ties + ' egyenlőség volt, de a másik szabály is ugyanezt a Z-t adná.';
    }
    R.frame({ scene: sc(), line: 16, msg: fin, vars: { 'hossz': L[n][m], Z: Zs || 'ε (üres)' }, stats: stats() });
  }
};

export const novekvoReszsorozat = {
  title: 'Leghosszabb növekvő részsorozat – O(n²) animáció',
  intro: '<p>Minden i-re végignézzük a korábbi elemeket (j &lt; i): ha a' + sub('j') + ' &lt; a' + sub('i') + ', akkor a' + sub('i') + ' az a' + sub('j') + '-re végződő sorozat után írható. ' +
    'A legjobb ilyen j kerül P[i]-be. A végén a legnagyobb H-tól a P mutatók mentén visszafejtjük a sorozatot.</p>',
  code: LIS_CODE,
  scenarios: LIS_SCEN,
  inputs: [{ key: 'a', label: 'Sorozat (legfeljebb 14 szám, vesszővel)', type: 'array' }],
  validate: lisValidate,
  legend: [{ s: 'active', label: 'aᵢ (aktuális)' }, { s: 'cmp', label: 'aⱼ (vizsgált)' }, { s: 'visit', label: 'aⱼ < aᵢ (lehetséges előd)' }, { s: 'dim', label: 'aⱼ ≥ aᵢ (nem lehet előd)' },
    { s: 'ok', label: 'eddigi legjobb előd' }, { s: 'path', label: 'a megoldás elemei' }],
  notes: '<p><b>Lépésszám:</b> minden i-hez i − 1 összehasonlítás, összesen n(n − 1)/2 → O(n²). A visszafejtés O(n).</p>' +
    '<p><b>Szigorúan növekvő:</b> a' + sub('j') + ' = a' + sub('i') + ' esetén a' + sub('j') + ' nem lehet előd (lásd az „Ismétlődő elemek” esetet). Nem szigorú (nem csökkenő) változathoz a feltétel a' + sub('j') + ' ≤ a' + sub('i') + ' lenne.</p>',
  run: function (p, R) {
    var a = p.a, n = a.length, i, j, cnt = 0;
    var H = [], P = [], Z = [];
    for (i = 0; i < n; i++) { H.push(null); P.push(null); }
    var cw = n > 10 ? 36 : undefined;
    var av = function (k) { return 'a' + sub(k); };
    function sc(o) {
      o = o || {};
      var aS = o.aS || {}, hS = o.hS || {}, pS = o.pS || {}, ptrs = [];
      if (o.i) ptrs.push({ i: o.i, label: 'i' });
      if (o.j) ptrs.push({ i: o.j, label: 'j', side: 'bottom' });
      var A = { type: 'array', id: 'a', title: 'a (a bemenet)', items: a.map(function (v, k) { return { v: v, s: aS[k + 1] || null }; }), ptrs: ptrs };
      var Hp = { type: 'array', id: 'H', title: 'H[i]: az aᵢ-vel végződő leghosszabb hossza', br: true, items: H.map(function (v, k) { return { v: v, s: hS[k + 1] || null }; }) };
      var Pp = { type: 'array', id: 'P', title: 'P[i]: az előző elem indexe (0 = nincs)', br: true, items: P.map(function (v, k) { return { v: v, s: pS[k + 1] || null }; }) };
      if (cw) { A.cellW = cw; Hp.cellW = cw; Pp.cellW = cw; }
      return [A, Hp, Pp, { type: 'array', id: 'Z', title: 'Egy leghosszabb növekvő részsorozat', br: true, items: Z, showIdx: false, empty: '(a végén épül fel)' }];
    }
    var stats = function () { return { 'összehasonlítás (aⱼ < aᵢ?)': cnt }; };
    R.frame({ scene: sc(), line: 1, msg: 'a = ' + esc(seqStr(a)) + ' (n = ' + n + '). H[i] lesz az a' + sub('i') + '-vel végződő leghosszabb szigorúan növekvő részsorozat hossza, P[i] annak előző elemének indexe.',
      vars: { n: n }, stats: stats() });
    for (i = 1; i <= n; i++) {
      H[i - 1] = 1; P[i - 1] = 0;
      var seen = {}, best = 0;
      var aSt = function (cur) {
        var s = {}; Object.keys(seen).forEach(function (k) { s[k] = seen[k]; });
        if (best) s[best] = 'ok';
        if (cur) s[cur] = 'cmp';
        s[i] = 'active';
        return s;
      };
      var hSt = function (cur) { var s = {}; if (best) s[best] = 'ok'; if (cur) s[cur] = 'cmp'; s[i] = 'active'; return s; };
      var pSt = {}; pSt[i] = 'active';
      R.frame({ scene: sc({ aS: aSt(0), hS: hSt(0), pS: pSt, i: i }), line: [2, 3],
        msg: 'i = ' + i + ', ' + av(i) + ' = ' + chip(a[i - 1], 'active') + '. Kezdetben H[' + i + '] = 1 és P[' + i + '] = 0: a csak ' + av(i) + '-ből álló részsorozat.' +
          (i === 1 ? ' Előtte nincs elem, így H[1] = 1 végleges.' : ' Most végignézzük a korábbi elemeket.'),
        vars: { i: i, 'a[i]': a[i - 1], 'H[i]': 1, 'P[i]': 0 }, stats: stats() });
      for (j = 1; j < i; j++) {
        cnt++;
        var msg, line = 5, ai = a[i - 1], aj = a[j - 1];
        if (aj < ai) {
          if (H[j - 1] + 1 > H[i - 1]) {
            var old = H[i - 1];
            H[i - 1] = H[j - 1] + 1; P[i - 1] = j; best = j; line = [5, 6];
            msg = av(j) + ' = ' + aj + ' &lt; ' + av(i) + ' = ' + ai + ', ezért ' + av(i) + ' az ' + av(j) + '-re végződő sorozat után írható: H[' + j + '] + 1 = ' + H[i - 1] +
              ' &gt; ' + old + ' → <b>H[' + i + '] ← ' + H[i - 1] + ', P[' + i + '] ← ' + j + '</b>.';
          } else {
            msg = av(j) + ' = ' + aj + ' &lt; ' + av(i) + ' = ' + ai + ', de H[' + j + '] + 1 = ' + (H[j - 1] + 1) + ' nem nagyobb, mint H[' + i + '] = ' + H[i - 1] + ', nem javít.';
          }
          seen[j] = 'visit';
        } else {
          msg = av(j) + ' = ' + aj + ' ≥ ' + av(i) + ' = ' + ai + ': nem állhat ' + av(i) + ' előtt (szigorúan növekvő sorozatot keresünk), kihagyjuk.';
          seen[j] = 'dim';
        }
        R.frame({ scene: sc({ aS: aSt(j), hS: hSt(j), pS: pSt, i: i, j: j }), line: line, msg: msg,
          vars: { i: i, j: j, 'a[i]': ai, 'a[j]': aj, 'H[i]': H[i - 1], 'P[i]': P[i - 1] }, stats: stats() });
      }
      if (i > 1) {
        var fs = {}; fs[i] = 'done';
        R.frame({ scene: sc({ aS: aSt(0), hS: hSt(0), pS: fs, i: i }), line: 4,
          msg: 'H[' + i + '] = ' + H[i - 1] + ' végleges: a leghosszabb ' + av(i) + ' = ' + a[i - 1] + '-re végződő növekvő részsorozat ' + H[i - 1] + ' hosszú' +
            (P[i - 1] ? ' (előző eleme ' + av(P[i - 1]) + ' = ' + a[P[i - 1] - 1] + ').' : ' (egyik korábbi elem sem kisebb nála, így csak önmagából áll).'),
          vars: { i: i, 'H[i]': H[i - 1], 'P[i]': P[i - 1] }, stats: stats() });
      }
    }
    var mx = Math.max.apply(null, H), first = H.indexOf(mx) + 1, allMax = [], hs = {}, as = {};
    H.forEach(function (v, k) { if (v === mx) { allMax.push(k + 1); hs[k + 1] = 'found'; as[k + 1] = 'found'; } });
    hs[first] = 'ok'; as[first] = 'ok';
    R.frame({ scene: sc({ aS: as, hS: hs }), line: 7,
      msg: 'H = ' + seqStr(H) + '. A maximum ' + chip(mx, 'found') + (allMax.length > 1 ? ' (a ' + allMax.join(', ') + '. helyen)' : ' (a ' + first + '. helyen)') +
        ': ez a leghosszabb növekvő részsorozat hossza. A visszafejtés az első ilyen indexből indul: k = ' + first + '.',
      vars: { 'max H': mx, k: first }, stats: stats() });
    var k = first, on = {};
    while (k !== 0) {
      on[k] = 'path';
      Z.forEach(function (z) { z.s = 'path'; });
      Z.unshift({ v: a[k - 1], k: 'z' + k, s: 'new' });
      var nk = P[k - 1], ps = {}; ps[k] = 'active';
      var aon = U.clone(on); aon[k] = 'active';
      R.frame({ scene: sc({ aS: aon, hS: ps, pS: ps }), line: [9, 10],
        msg: av(k) + ' = ' + chip(a[k - 1], 'path') + ' a sorozat eleme, Z elejére írjuk; k ← P[' + k + '] = ' + nk + (nk ? ' (' + av(nk) + ' = ' + a[nk - 1] + ').' : ' – nincs előző elem, vége.'),
        vars: { k: nk, Z: seqStr(Z.map(function (z) { return z.v; })) }, stats: stats() });
      k = nk;
    }
    Z.forEach(function (z) { z.s = 'path'; });
    var zs = Z.map(function (z) { return z.v; }), alt = lisAlt(a, H);
    var fin = '<span class="ok">Kész: a leghosszabb szigorúan növekvő részsorozat hossza max H[i] = ' + mx + ', egy ilyen: ' + esc(seqStr(zs)) + '.</span>';
    if (seqStr(alt) !== seqStr(zs)) fin += ' Másik, ugyanilyen hosszú megoldás is van, pl. ' + esc(seqStr(alt)) + ' (az utolsó maximális H-tól, mindig a legutolsó jó elődöt választva).';
    fin += ' Összehasonlítás: ' + cnt + ' = n(n − 1)/2 → O(n²).';
    R.frame({ scene: sc({ aS: on }), line: 11, msg: fin, vars: { 'hossz': mx, Z: seqStr(zs) }, stats: stats() });
  }
};

export const szerkesztesiTavolsag = {
  title: 'Szerkesztési távolság',
  intro: '<p>Minden cellánál három jelöltet számolunk: <b>törlés</b> (fentről + 1), <b>beszúrás</b> (balról + 1), <b>csere/egyezés</b> (átlósan + 0 vagy 1); a minimumot adó szomszéd zöld. ' +
    'Utána E[n][m]-ből visszafejtjük a műveleteket (az igazítás jobbról balra épül), végül X-en alkalmazva ellenőrizzük, hogy tényleg Y lesz belőle.</p>',
  code: LEV_CODE,
  scenarios: [
    { name: 'KITTEN → SITTING', params: { X: 'KITTEN', Y: 'SITTING' } },
    { name: 'ALMA → LAMPA', params: { X: 'ALMA', Y: 'LAMPA' } },
    { name: 'Azonos sztringek', params: { X: 'SZILVA', Y: 'SZILVA' } },
    { name: 'Üres forrás: ε → ABC', params: { X: '', Y: 'ABC' } },
    { name: 'Csak törlés: ABCDE → ACE', params: { X: 'ABCDE', Y: 'ACE' } }
  ],
  inputs: [strInput('X', 'X (forrás, 0–10 karakter)'), strInput('Y', 'Y (cél, 0–10 karakter)')],
  inputHelp: 'Az egyik sztring üres is lehet (hagyd üresen a mezőt). A szóközöket elhagyjuk; a kis- és nagybetű különbözik.',
  validate: function (p) {
    if (p.X.length > 10 || p.Y.length > 10) throw new Error('Legfeljebb 10 karakteres sztringeket adj meg.');
    if (!p.X.length && !p.Y.length) throw new Error('Legalább az egyik sztring legyen nemüres.');
  },
  legend: [{ s: 'active', label: 'aktuális cella' }, { s: 'cmp', label: 'jelölt' }, { s: 'ok', label: 'a minimumot adó jelölt; egyezés (=)' },
    { s: 'path', label: 'visszafejtés útja' }, { s: 'swap', label: 'csere (C)' }, { s: 'bad', label: 'törlés (T)' }, { s: 'new', label: 'beszúrás (B)' }],
  notes: '<p><b>Lépésszám:</b> (n + 1)(m + 1) cella, mindegyik O(1) → O(nm); a visszafejtés legfeljebb n + m lépés.</p>' +
    '<p>A visszafejtésnél több jelölt is adhatja a minimumot; itt a sorrend: átló (egyezés/csere), majd fel (törlés), majd balra (beszúrás). Más sorrend más, de ugyanolyan költségű műveletsort adhat.</p>',
  run: function (p, R) {
    var X = p.X, Y = p.Y, n = X.length, m = Y.length, i, j, tot = n * m;
    var E = grid2(n + 1, m + 1, null), RH = charHeads(X), CH = charHeads(Y);
    var full = levTable(X, Y), al = levAlign(X, Y, full), K = al.length;
    var shown = 0, alAct = -1, path = null, arrows = [], filled = 0, cost = 0;
    var W = X.split('').map(function (c, t) { return { v: c, k: 'x' + (t + 1) }; }), wptr = 0;
    var Er = function (a, b) { return 'E[' + a + '][' + b + ']'; };
    var xs = function (k) { return 'X[' + k + '] = ' + chip(X[k - 1], 'cmp'); }, ys = function (k) { return 'Y[' + k + '] = ' + chip(Y[k - 1], 'cmp'); };
    function alTable() {
      var rows = [[], [], []], st = {}, c;
      for (c = 0; c < K; c++) {
        var col = al[c], vis = c >= K - shown;
        rows[0].push(vis ? (col.i ? X[col.i - 1] : '–') : '');
        rows[1].push(vis ? (col.j ? Y[col.j - 1] : '–') : '');
        rows[2].push(vis ? col.op : '');
        if (vis) st['2,' + c] = LEV_OPS[col.op];
        if (c === alAct) { st['0,' + c] = 'active'; st['1,' + c] = 'active'; }
      }
      return { type: 'table', id: 'AL', title: 'Igazítás (= egyezés, C csere, T törlés, B beszúrás)', rowHead: ['X', 'Y', 'művelet'], rows: rows, states: st, minW: 30, cellH: 28 };
    }
    function sc(o) {
      o = o || {};
      var st = {}, rs = {}, cS = {};
      (o.newc || []).forEach(function (c) { st[key(c)] = 'new'; });
      if (path) path.forEach(function (c) { st[key(c)] = 'path'; });
      (o.cmp || []).forEach(function (c) { st[key(c)] = 'cmp'; });
      (o.ok || []).forEach(function (c) { st[key(c)] = 'ok'; });
      if (o.act) st[key(o.act)] = 'active';
      if (o.hi) { if (o.hi[0]) rs[o.hi[0]] = o.hs; if (o.hi[1]) cS[o.hi[1]] = o.hs; }
      return [
        { type: 'table', id: 'E', title: 'E[i][j] (X sorok, Y oszlopok)', corner: 'X \\ Y', rowHead: RH, colHead: CH, rows: E, states: st, rowStates: rs, colStates: cS, arrows: arrows, cellH: 28 },
        alTable(),
        { type: 'array', id: 'W', title: 'X átalakítása Y-ná (a végén)', items: W, showIdx: false, cellW: 34, empty: 'ε (üres)', ptrs: wptr ? [{ i: wptr, label: 'itt' }] : [] }
      ];
    }
    var stats = function () { return { 'kitöltött cella': filled + ' / ' + tot, 'költség (alkalmazott műveletek)': cost }; };
    R.frame({ scene: sc(), line: 1,
      msg: 'X = ' + q(X) + ' (n = ' + n + '), Y = ' + q(Y) + ' (m = ' + m + '). E[i][j] = az x' + sub(1) + '…x' + sub('i') + ' → y' + sub(1) + '…y' + sub('j') + ' átalakítás minimális költsége; a táblázat (n + 1) × (m + 1) méretű.',
      vars: { n: n, m: m }, stats: stats() });
    var base = [];
    for (i = 0; i <= n; i++) { E[i][0] = i; base.push([i, 0]); }
    for (j = 1; j <= m; j++) { E[0][j] = j; base.push([0, j]); }
    R.frame({ scene: sc({ newc: base }), line: [2, 3],
      msg: 'Kezdőértékek: E[i][0] = i (x' + sub(1) + '…x' + sub('i') + '-ből üres sztring: i törlés) és E[0][j] = j (az üresből y' + sub(1) + '…y' + sub('j') + ': j beszúrás).',
      vars: { n: n, m: m }, stats: stats() });
    for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) {
      filled++;
      var eq = X[i - 1] === Y[j - 1], c = eq ? 0 : 1;
      var del = E[i - 1][j] + 1, ins = E[i][j - 1] + 1, rep = E[i - 1][j - 1] + c, v = Math.min(del, ins, rep);
      E[i][j] = v;
      var okc = [], cmpc = [];
      (del === v ? okc : cmpc).push([i - 1, j]); (ins === v ? okc : cmpc).push([i, j - 1]); (rep === v ? okc : cmpc).push([i - 1, j - 1]);
      var f = function (val) { return val === v ? chip(val, 'ok') : String(val); };
      var msg = 'X[' + i + '] = ' + chip(X[i - 1], eq ? 'found' : 'cmp') + ', Y[' + j + '] = ' + chip(Y[j - 1], eq ? 'found' : 'cmp') + (eq ? ': egyeznek, c = 0. ' : ': különböznek, c = 1. ') +
        'Törlés: ' + Er(i - 1, j) + ' + 1 = ' + f(del) + '; beszúrás: ' + Er(i, j - 1) + ' + 1 = ' + f(ins) + '; ' + (eq ? 'egyezés' : 'csere') + ': ' + Er(i - 1, j - 1) + ' + ' + c + ' = ' + f(rep) +
        '. Így ' + Er(i, j) + ' = <b>' + v + '</b>.';
      R.frame({ scene: sc({ act: [i, j], cmp: cmpc, ok: okc, hi: [i, j], hs: eq ? 'found' : 'cmp' }), line: [6, 7], msg: msg,
        vars: { i: i, j: j, 'X[i]': X[i - 1], 'Y[j]': Y[j - 1], c: c, 'E[i][j]': v }, stats: stats() });
    }
    R.frame({ scene: sc({ act: [n, m] }), line: 8,
      msg: 'A táblázat kész: a szerkesztési távolság ' + Er(n, m) + ' = ' + chip(E[n][m], 'active') + '. Most visszafejtjük, mely műveletek adják ezt.',
      vars: { 'E[n][m]': E[n][m] }, stats: stats() });
    path = [[n, m]];
    R.frame({ scene: sc({ act: [n, m] }), line: 9,
      msg: 'Visszafejtés ' + Er(n, m) + '-ből. Minden lépésben megnézzük, melyik jelöltből jöhetett az érték, ebben a sorrendben: átló (egyezés/csere), fent (törlés), balra (beszúrás). Az igazítás jobbról balra épül.',
      vars: { i: n, j: m }, stats: stats() });
    for (var t = K - 1; t >= 0; t--) {
      var col = al[t], a = col.from, b = col.to, msg2, line;
      arrows.push({ from: a, to: b }); path.push(b); shown++; alAct = t;
      var ev = full[a[0]][a[1]];
      if (col.op === '=' || col.op === 'C') {
        line = [11, 12];
        msg2 = Er(a[0], a[1]) + ' = ' + Er(b[0], b[1]) + ' + ' + (col.op === '=' ? '0' : '1') + ' = ' + ev + ': ' +
          (col.op === '=' ? 'X[' + col.i + '] = Y[' + col.j + '] = ' + chip(X[col.i - 1], 'ok') + ' <b>egyezés</b> (0 költség)' : 'X[' + col.i + '] = ' + chip(X[col.i - 1], 'swap') + ' → ' + chip(Y[col.j - 1], 'swap') + ' <b>csere</b> (1 költség)') + ', átlósan lépünk.';
      } else {
        var why = '';
        if (a[0] > 0 && a[1] > 0) why = 'Átlósan nem jöhetett (' + Er(a[0] - 1, a[1] - 1) + ' + ' + (X[a[0] - 1] === Y[a[1] - 1] ? 0 : 1) + ' = ' + (full[a[0] - 1][a[1] - 1] + (X[a[0] - 1] === Y[a[1] - 1] ? 0 : 1)) + ' ≠ ' + ev + '). ';
        if (col.op === 'T') { line = [13, 14]; msg2 = why + Er(a[0], a[1]) + ' = ' + Er(b[0], b[1]) + ' + 1 = ' + ev + ': X[' + col.i + '] = ' + chip(X[col.i - 1], 'bad') + ' <b>törlése</b>, felfelé lépünk.'; }
        else {
          if (a[0] > 0) why += 'Fentről sem (' + Er(a[0] - 1, a[1]) + ' + 1 = ' + (full[a[0] - 1][a[1]] + 1) + ' ≠ ' + ev + '). ';
          line = 15; msg2 = why + Er(a[0], a[1]) + ' = ' + Er(b[0], b[1]) + ' + 1 = ' + ev + ': Y[' + col.j + '] = ' + chip(Y[col.j - 1], 'new') + ' <b>beszúrása</b>, balra lépünk.';
        }
      }
      R.frame({ scene: sc({ act: b }), line: line, msg: msg2, vars: { i: b[0], j: b[1], 'művelet': col.op }, stats: stats() });
    }
    alAct = -1;
    var nC = 0, nT = 0, nB = 0;
    al.forEach(function (c) { if (c.op === 'C') nC++; else if (c.op === 'T') nT++; else if (c.op === 'B') nB++; });
    var opsTxt = [nC ? nC + ' csere' : '', nT ? nT + ' törlés' : '', nB ? nB + ' beszúrás' : ''].filter(Boolean).join(', ') || 'nincs művelet';
    R.frame({ scene: sc({ act: [0, 0] }), line: 10,
      msg: 'i = j = 0: a visszafejtés kész. Az igazítás ' + K + ' oszlopos; a műveletek: ' + opsTxt + ' – összesen ' + (nC + nT + nB) + ' = ' + Er(n, m) + '.',
      vars: { i: 0, j: 0 }, stats: stats() });
    // alkalmazás X-en
    var pos = 0;
    wptr = 1;
    R.frame({ scene: sc(), line: null, msg: 'Ellenőrzés: alkalmazzuk a műveleteket balról jobbra az X = ' + q(X) + ' sztringen (az „itt” jel mutatja, hol tartunk).', vars: { 'aktuális': X || 'ε' }, stats: stats() });
    al.forEach(function (col, t2) {
      alAct = t2;
      var msg3;
      if (col.op === '=') { W[pos].s = 'ok'; pos++; msg3 = chip(X[col.i - 1], 'ok') + ' egyezik, marad (0 költség).'; }
      else if (col.op === 'C') { msg3 = chip(W[pos].v, 'swap') + ' helyére ' + chip(Y[col.j - 1], 'swap') + ' kerül: <b>csere</b> (+1).'; W[pos].v = Y[col.j - 1]; W[pos].s = 'swap'; pos++; cost++; }
      else if (col.op === 'T') { msg3 = chip(W[pos].v, 'bad') + ' <b>törlése</b> (+1).'; W.splice(pos, 1); cost++; }
      else { W.splice(pos, 0, { v: Y[col.j - 1], k: 'y' + col.j, s: 'new' }); pos++; cost++; msg3 = chip(Y[col.j - 1], 'new') + ' <b>beszúrása</b> (+1).'; }
      wptr = pos + 1;
      var cur = W.map(function (w) { return w.v; }).join('');
      R.frame({ scene: sc(), line: null, msg: (t2 + 1) + '. oszlop: ' + msg3 + ' Most: ' + q(cur) + '.', vars: { 'aktuális': cur || 'ε', 'költség': cost }, stats: stats() });
    });
    wptr = 0;
    var res = W.map(function (w) { return w.v; }).join('');
    R.frame({ scene: sc(), line: null,
      msg: (res === Y ? '<span class="ok">Kész: ' + q(X) + ' → ' + q(Y) + ' ' + cost + ' művelettel (' + opsTxt + '), és ez éppen E[n][m] = ' + E[n][m] + '.</span>' : '<span class="bad">Hiba az átalakításban.</span>') +
        ' Kitöltés: ' + tot + ' cella → O(nm).',
      vars: { 'távolság': E[n][m] }, stats: stats() });
  }
};
