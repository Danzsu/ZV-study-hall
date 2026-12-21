import { layoutPanel, util as U } from './engine.js';

var chip = U.chip;

function fnum(x, d) {
  var s = d === undefined ? String(Math.round(x * 1e6) / 1e6) : x.toFixed(d);
  return s.replace('.', ',');
}

function isPrime(n) {
  if (n < 2 || Math.floor(n) !== n) return false;
  for (var d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}

function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }

function alpha(n, m) { return n + '/' + m + ' ≈ ' + fnum(n / m, 2); }

/* névelő szám vagy szó elé: a / az */
function az(x) {
  var s = String(x);
  if (/^\d/.test(s)) {
    if (s[0] === '5') return 'az';
    if (s[0] === '1') return (s.length === 1 || s.length === 4 || s.length === 7) ? 'az' : 'a';
    return 'a';
  }
  return /^[aáeéiíoóöőuúüű]/i.test(s) ? 'az' : 'a';
}

function Az(x) { var a = az(x); return a.charAt(0).toUpperCase() + a.slice(1); }

function listHu(arr) {
  if (arr.length <= 1) return arr.join('');
  return arr.slice(0, -1).join(', ') + ' és ' + arr[arr.length - 1];
}

function intCheck(v, lo, hi, name) {
  if (typeof v !== 'number' || !isFinite(v) || Math.floor(v) !== v || v < lo || v > hi)
    throw new Error(name + ' egész szám legyen ' + lo + ' és ' + hi + ' között.');
}

/* nemnegatív egész kulcsok listája (üres is lehet) */
function parseKeys(str) {
  if (Array.isArray(str)) return str.slice();
  return String(str === undefined || str === null ? '' : str).trim().split(/[\s,;]+/)
    .filter(function (t) { return t.length; })
    .map(function (t) {
      if (!/^\d+$/.test(t)) throw new Error('A kulcsok nemnegatív egész számok legyenek (hibás: „' + t + '”).');
      return Number(t);
    });
}

function fmtKeys(a) { return (a || []).join(', '); }
var OPNAME = { '+': 'Beszúr', '?': 'Keres', '-': 'Töröl', '!': 'Rossz törlés' };

/* műveletlista: "+22 ?33 -13 !13" (B/K/T/R betűkkel is) */
function parseOps(str, allowed) {
  var out = [], mm, re = /([+?!\-]|[BbKkTtRr])\s*(\d+)|(\S+)/g;
  var alias = { b: '+', k: '?', t: '-', r: '!' };
  var s = String(str === undefined || str === null ? '' : str).replace(/[,;]/g, ' ');
  while ((mm = re.exec(s)) !== null) {
    if (mm[3] !== undefined) throw new Error('Nem értelmezhető művelet: „' + mm[3] + '” (minta: +22 ?33 -13).');
    var op = alias[mm[1].toLowerCase()] || mm[1];
    if (allowed.indexOf(op) < 0) throw new Error('Itt nem használható művelet: „' + mm[0].trim() + '”.');
    out.push({ op: op, x: Number(mm[2]) });
  }
  return out;
}

function opsChips(ops, k) {
  return ops.map(function (o, i) { return chip(o.op + o.x, i < k ? 'done' : i === k ? 'active' : null); }).join(' ');
}

function newTable(m) { var T = []; for (var i = 0; i < m; i++) T.push({ v: null, del: false }); return T; }

function panelScale(m, base) { base = base || 0.75; return Math.max(0.55, Math.min(base, base * 11 / m)); }
var OAM = {
  lin: { name: 'lineáris próbálás', gen: 'h(x, i) = (h′(x) + i) mod m', cm: '(h′(x) + i) mod m' },
  quad: { name: 'négyzetes próbálás', gen: 'h(x, i) = (h′(x) + c₁·i + c₂·i²) mod m', cm: '(h′(x) + c₁·i + c₂·i²) mod m' },
  dbl: { name: 'kettős hasítás', gen: 'h(x, i) = (h₁(x) + i·h₂(x)) mod m', cm: '(h₁(x) + i·h₂(x)) mod m' }
};

function qTerms(c1, c2, i) {
  var t = [];
  if (c1) t.push((c1 === 1 ? '' : fnum(c1) + '·') + i);
  if (c2) t.push((c2 === 1 ? '' : fnum(c2) + '·') + i + '²');
  return t.length ? t.join(' + ') : '0';
}

function prober(cfg, x) {
  var m = cfg.m, P = {}, h1 = x % m;
  P.h1 = h1;
  if (cfg.method === 'dbl') {
    var r = x % (m - 1), h2 = 1 + r;
    P.h2 = h2;
    P.base = ['h₁(' + x + ') = ' + x + ' mod ' + m + ' = ' + h1, 'h₂(' + x + ') = 1 + (' + x + ' mod ' + (m - 1) + ') = 1 + ' + r + ' = ' + h2];
    P.formula = 'h(' + x + ', i) = (' + h1 + ' + i·' + h2 + ') mod ' + m;
    P.at = function (i) { return (h1 + i * h2) % m; };
    P.calc = function (i) {
      if (i === 0) return 'h(' + x + ', 0) = h₁(' + x + ') = ' + h1;
      var s = h1 + i * h2;
      return 'h(' + x + ', ' + i + ') = (' + h1 + ' + ' + i + '·' + h2 + ') mod ' + m + ' = ' + (s >= m ? s + ' mod ' + m + ' = ' : '') + (s % m);
    };
    P.vars = function (i, j, tv) { return { x: x, 'h₁(x)': h1, 'h₂(x)': h2, i: i, 'j = h(x, i)': j, 'T[j]': tv }; };
  } else if (cfg.method === 'quad') {
    var c1 = cfg.c1, c2 = cfg.c2;
    var off = function (i) { return Math.round(c1 * i + c2 * i * i); };
    P.base = ['h′(' + x + ') = ' + x + ' mod ' + m + ' = ' + h1];
    P.formula = 'h(' + x + ', i) = (' + h1 + ' + ' + qTerms(c1, c2, 'i') + ') mod ' + m;
    P.at = function (i) { return (h1 + off(i)) % m; };
    P.calc = function (i) {
      if (i === 0) return 'h(' + x + ', 0) = h′(' + x + ') = ' + h1;
      var s = h1 + off(i);
      return 'h(' + x + ', ' + i + ') = (' + h1 + ' + ' + qTerms(c1, c2, i) + ') mod ' + m + ' = ' + (s >= m ? s + ' mod ' + m + ' = ' : '') + (s % m);
    };
    P.vars = function (i, j, tv) { return { x: x, 'h′(x)': h1, 'c₁; c₂': fnum(c1) + '; ' + fnum(c2), i: i, 'j = h(x, i)': j, 'T[j]': tv }; };
  } else {
    P.base = ['h′(' + x + ') = ' + x + ' mod ' + m + ' = ' + h1];
    P.formula = 'h(' + x + ', i) = (' + h1 + ' + i) mod ' + m;
    P.at = function (i) { return (h1 + i) % m; };
    P.calc = function (i) {
      if (i === 0) return 'h(' + x + ', 0) = h′(' + x + ') = ' + h1;
      var s = h1 + i;
      return 'h(' + x + ', ' + i + ') = (' + h1 + ' + ' + i + ') mod ' + m + ' = ' + (s >= m ? s + ' mod ' + m + ' = ' : '') + (s % m);
    };
    P.vars = function (i, j, tv) { return { x: x, 'h′(x)': h1, i: i, 'j = h(x, i)': j, 'T[j]': tv }; };
  }
  return P;
}

/* csendes beszúrás (animáció nélkül) */
function simInsert(cfg, T, x) {
  var P = prober(cfg, x), seq = [];
  for (var i = 0; i < cfg.m; i++) {
    var j = P.at(i); seq.push(j);
    if (T[j].v === null) { T[j] = { v: x, del: false }; return { j: j, probes: i + 1, seq: seq }; }
  }
  return { j: -1, probes: cfg.m, seq: seq };
}

function simAll(cfg, keys) {
  var T = newTable(cfg.m), tot = 0, fail = 0, per = [];
  keys.forEach(function (x) { var r = simInsert(cfg, T, x); tot += r.probes; per.push(r); if (r.j < 0) fail++; });
  return { T: T, tot: tot, fail: fail, per: per };
}

/* leghosszabb (körkörös) foglalt szakasz */
function longestRun(T) {
  var m = T.length, occ = T.map(function (t) { return t.v !== null || t.del; });
  if (occ.every(Boolean)) return { len: m, from: 0, to: m - 1 };
  var best = { len: 0, from: -1, to: -1 }, start = occ.indexOf(false), len = 0, from = -1;
  for (var k = 1; k <= m; k++) {
    var i = (start + k) % m;
    if (occ[i]) { if (len === 0) from = i; len++; if (len > best.len) best = { len: len, from: from, to: i }; }
    else len = 0;
  }
  return best;
}

function runSlots(run) {
  var out = [], m = run.m, i = run.from;
  for (var k = 0; k < run.len; k++) { out.push(i); i = (i + 1) % m; }
  return out;
}

/* mely kulcsok kipróbálási sorozata lép át a j rekeszen, mielőtt a saját helyére ér */
function passersOf(cfg, T, j) {
  var out = [];
  T.forEach(function (t, pos) {
    if (t.v === null || pos === j) return;
    var P = prober(cfg, t.v);
    for (var i = 0; i < cfg.m; i++) {
      var q = P.at(i);
      if (q === pos) break;
      if (q === j) { out.push(t.v); break; }
    }
  });
  return out;
}

function oaCode(method) {
  return [
    'eljárás Beszúr(T, x)',
    '  hely ← nil         ▷ az első felhasználható rekesz',
    '  ciklus i ← 0 to m − 1 :',
    '    j ← h(x, i)      ▷ ' + OAM[method].cm,
    '    ha T[j] = x akkor vissza     ▷ már benne van',
    '    ha T[j] TÖRÖLT és hely = nil akkor hely ← j',
    '    ha T[j] üres akkor',
    '      ha hely = nil akkor hely ← j',
    '      T[hely] ← x; vissza',
    '  ha hely ≠ nil akkor T[hely] ← x',
    '  különben hiba: nincs hely',
    'függvény Keres(T, x)',
    '  ciklus i ← 0 to m − 1 :',
    '    j ← h(x, i)',
    '    ha T[j] = x akkor vissza j',
    '    ha T[j] üres akkor vissza nil   ▷ TÖRÖLT-en átlép',
    '  vissza nil',
    'eljárás Töröl(T, x)',
    '  j ← Keres(T, x)',
    '  ha j ≠ nil akkor T[j] ← TÖRÖLT',
    '▷ ROSSZ törlés: T[j] ← üres (ne így!)'
  ];
}
var OA_LEGEND = [
  { s: 'cmp', label: 'éppen vizsgált rekesz' }, { s: 'bad', label: 'foglalt: ütközés, tovább' },
  { s: 'new', label: 'ide került az új kulcs' }, { s: 'found', label: 'megtalált kulcs' },
  { s: 'active', label: 'üres rekesz: a keresés megáll' }, { s: 'dim', label: 'TÖRÖLT jel (átlépünk rajta)' },
  { s: 'visit', label: 'leghosszabb foglalt szakasz (csomó)' }, { s: 'pivot', label: 'hibás keresés: a kulcs valójában itt van' }
];
var OPS_HELP = 'Műveletek szóközzel vagy vesszővel elválasztva: <b>+x</b> = Beszúr(x), <b>?x</b> = Keres(x), ' +
  '<b>-x</b> = Töröl(x) TÖRÖLT jellel, <b>!x</b> = rossz törlés (a rekeszt üresre állítja – szándékosan hibás). ' +
  'Betűkkel is: B22 K33 T13 R13. A kezdeti kulcsokat animáció nélkül szúrjuk be (üresen is hagyható).';

/* ---- közös futtató a nyílt címzéses léptetőkhöz ---- */
function runOA(p, R, method) {
  var m = p.m, cfg = { method: method, m: m, c1: p.c1, c2: p.c2 };
  var T = newTable(m), n = 0;
  p.keys.forEach(function (x) {
    var r = simInsert(cfg, T, x);
    if (r.j < 0) throw new Error('A kezdeti kulcsok nem férnek el: ' + x + ' nem kapott helyet.');
    n++;
  });
  var ops = parseOps(p.ops, '+?-!');
  var hasDel = ops.some(function (o) { return o.op === '-'; });
  var tot = { pr: 0, co: 0 }, cur = { pr: 0, co: 0 };
  var st = {}, nt = {}, mark = null, mx = null, badEmptied = {};
  var info = { k: -1, head: '', base: [], formula: '', seq: [] };
  var sc = panelScale(m);

  function infoHTML() {
    var h = '<div style="width:300px">';
    h += '<p><b>Műveletek:</b> ' + (ops.length ? opsChips(ops, info.k) : '–') + '</p>';
    if (info.head) {
      h += '<p><b>' + info.head + '</b></p>';
      info.base.forEach(function (b) { h += '<p>' + b + '</p>'; });
      h += '<p>' + info.formula + '</p>';
      if (info.seq.length) h += '<p>Próbált rekeszek: ' + info.seq.map(function (q) { return chip(q.j, q.s); }).join(' → ') + '</p>';
    } else {
      h += '<p>' + OAM[method].gen + '</p>';
      if (method === 'lin' || method === 'quad') h += '<p>h′(x) = x mod ' + m + (method === 'quad' ? ', c₁ = ' + fnum(p.c1) + ', c₂ = ' + fnum(p.c2) : '') + '</p>';
      else h += '<p>h₁(x) = x mod ' + m + ', h₂(x) = 1 + (x mod ' + (m - 1) + ')</p>';
    }
    h += '<p class="mut">n = ' + n + ', m = ' + m + ', α = ' + alpha(n, m) + '</p>';
    return h + '</div>';
  }
  function scene() {
    var slots = T.map(function (t, i) {
      var o = { v: t.v, del: t.del };
      if (st[i]) o.s = st[i];
      if (nt[i]) o.note = nt[i];
      return o;
    });
    return [
      { type: 'hash', id: 'H', title: 'T[0..' + (m - 1) + '] – ' + OAM[method].name, slots: slots, slotW: hasDel ? 80 : 0, scale: sc,
        marks: mark !== null ? [{ i: mark, label: 'x = ' + mx }] : [] },
      { type: 'text', id: 'I', title: 'Számítás', html: infoHTML() }
    ];
  }
  function stats() {
    return { 'próbák (most)': cur.pr, 'ütközések (most)': cur.co, 'összes próba': tot.pr, 'összes ütközés': tot.co, 'α = n/m': alpha(n, m) };
  }
  function F(line, msg, vars) { R.frame({ scene: scene(), line: line, msg: msg, vars: vars || { m: m, n: n }, stats: stats() }); }
  function tvs(t) { return t.v !== null ? t.v : (t.del ? 'TÖRÖLT' : 'üres'); }
  function probe(P, i, j, lines) {
    cur.pr++; tot.pr++;
    st[j] = 'cmp'; mark = j; nt[j] = 'i=' + i;
    info.seq.push({ j: j, s: 'cmp' });
    F(lines, 'i = ' + i + ': ' + P.calc(i) + ' → megnézzük a T[' + j + '] rekeszt.', P.vars(i, j, tvs(T[j])));
    return info.seq[info.seq.length - 1];
  }

  function doInsert(x, P) {
    var place = -1;
    F([1, 2], '<b>Beszúr(' + x + ')</b>: ' + P.base.join(', ') + '. A kipróbálási sorozat: ' + P.formula +
      '. Addig lépünk végig rajta, amíg a kulcsot vagy egy üres rekeszt nem találunk; közben megjegyezzük az első TÖRÖLT rekeszt.', P.vars(null, null, null));
    function put(line, how) {
      T[place] = { v: x, del: false }; n++;
      st[place] = 'new'; nt[place] = 'ide került'; mark = place;
      info.seq.forEach(function (q) { if (q.j === place) q.s = 'new'; });
      F(line, how + 'T[' + place + '] ← ' + chip(x, 'new') + '. Ez ' + cur.pr + ' próba volt, ebből ' + cur.co + ' ütközés. n ← ' + n + ', α = ' + alpha(n, m) + '.',
        P.vars(null, place, x));
    }
    for (var i = 0; i < m; i++) {
      var j = P.at(i), q = probe(P, i, j, [3, 4]), t = T[j], next = i + 1 < m ? 'Folytatjuk a sorozatot: i ← ' + (i + 1) + '.' : 'Ez volt az m-edik, utolsó próba.';
      if (t.v === x) {
        st[j] = 'found'; q.s = 'found'; nt[j] = 'i=' + i + ': már benne van';
        F(5, 'T[' + j + '] = ' + x + ' = x: a kulcs már benne van, nem szúrjuk be még egyszer.', P.vars(i, j, t.v));
        return;
      }
      if (t.v === null && !t.del) {
        var remembered = place >= 0;
        if (!remembered) place = j;
        put(remembered ? [7, 9] : [7, 8, 9], 'A T[' + j + '] rekesz üres, tehát ' + az(x) + ' ' + x + ' nincs a táblában. ' +
          (remembered ? 'A korábban megjegyzett TÖRÖLT rekeszbe tesszük: ' : ''));
        return;
      }
      if (t.del) {
        var first = place < 0;
        if (first) place = j;
        st[j] = 'del'; q.s = 'dim'; nt[j] = 'i=' + i + ': TÖRÖLT' + (first ? ', megjegyezzük' : '');
        F(6, 'A T[' + j + '] rekeszben TÖRÖLT jel van' + (first ? ': megjegyezzük (hely ← ' + j + ')' : '; már van megjegyzett helyünk (' + place + ')') +
          ', de továbbkeresünk, mert ' + az(x) + ' ' + x + ' később még előkerülhet. ' + next, P.vars(i, j, 'TÖRÖLT'));
        continue;
      }
      cur.co++; tot.co++;
      st[j] = 'bad'; q.s = 'bad'; nt[j] = 'i=' + i + ': foglalt (' + t.v + ')';
      F([5, 6, 7], 'A T[' + j + '] rekeszben ' + chip(t.v, 'bad') + ' van: foglalt → <b>ütközés</b>. ' + next, P.vars(i, j, t.v));
    }
    if (place >= 0) { put(10, 'A teljes sorozatban nem volt üres rekesz, de megjegyeztünk egy TÖRÖLT helyet: '); return; }
    mark = null;
    var distinct = [];
    for (var i2 = 0; i2 < m; i2++) { var jj = P.at(i2); if (distinct.indexOf(jj) < 0) distinct.push(jj); }
    var emptyLeft = T.filter(function (t) { return t.v === null; }).length;
    var why = '';
    if (method === 'dbl' && gcd(P.h2, m) > 1) why = ' Itt lnko(h₂(' + x + '), m) = lnko(' + P.h2 + ', ' + m + ') = ' + gcd(P.h2, m) + ' > 1, ezért a sorozat csak m/' + gcd(P.h2, m) + ' = ' + (m / gcd(P.h2, m)) + ' rekeszt ér el. Prím m mellett ez nem fordulhat elő.';
    if (method === 'quad' && cfg.c1 === 0 && cfg.c2 === 1 && isPrime(m)) why = ' c₁ = 0, c₂ = 1 és prím m esetén az i² mod m értékek csak (m + 1)/2 = ' + ((m + 1) / 2) + ' különböző eltolást adnak. α ≤ 1/2 mellett a beszúrás mindig sikerülne, itt viszont α = ' + alpha(n, m) + ' > 1/2.';
    F(11, '<span class="bad">' + m + ' próba alatt sem találtunk üres vagy TÖRÖLT rekeszt</span>: ' +
      (emptyLeft === 0 ? 'a tábla tele van (n = m, α = 1), ' + az(x) + ' ' + x + ' nem fér be. Nyílt címzésnél α ≤ 1; ilyenkor újrahasítás kell (nagyobb tábla).'
        : 'pedig még ' + emptyLeft + ' rekesz üres! A kipróbálási sorozat csak ' + distinct.length + ' különböző rekeszt ér el (' +
          distinct.slice().sort(function (a, b) { return a - b; }).join(', ') + '), és ezek mind foglaltak.' + why + ' Ezért kell, hogy a sorozat a {0, …, m − 1} permutációja legyen (vagy legalább elég sok rekeszt érjen el).'),
      P.vars(null, null, null));
  }

  function doSearch(x, P, outer) {
    var L = function (l) { return outer ? [outer].concat(l) : l; };
    if (!outer) F(12, '<b>Keres(' + x + ')</b>: ' + P.base.join(', ') + '. A sorozat (' + P.formula + ') mentén haladunk, amíg a kulcsot vagy egy üres rekeszt nem találunk. A TÖRÖLT rekeszeken átlépünk.', P.vars(null, null, null));
    for (var i = 0; i < m; i++) {
      var j = P.at(i), q = probe(P, i, j, L([13, 14])), t = T[j];
      if (t.v === x) {
        st[j] = 'found'; q.s = 'found'; nt[j] = 'i=' + i + ': megvan';
        F(L(15), '<span class="ok">T[' + j + '] = ' + x + ' = x: megtaláltuk</span> (' + cur.pr + ' próba, ' + cur.co + ' ütközés).', P.vars(i, j, t.v));
        return j;
      }
      if (t.v === null && !t.del) {
        st[j] = 'active'; q.s = 'active'; nt[j] = 'i=' + i + ': üres → nincs';
        var real = -1;
        T.forEach(function (tt, pos) { if (tt.v === x && real < 0) real = pos; });
        var msg;
        if (real >= 0) {
          st[real] = 'pivot'; nt[real] = 'valójában itt van!';
          msg = '<span class="bad">HIBÁS eredmény!</span> A keresés a T[' + j + '] rekesznél megállt, mert az üres, így azt mondja: „' + x + ' nincs benne”. ' +
            'Pedig ' + az(x) + ' ' + x + ' ott van a T[' + real + '] rekeszben! ' +
            (badEmptied[j] !== undefined ? 'A T[' + j + '] rekeszt a rossz törlés ürítette ki (' + badEmptied[j] + ' volt benne); ' + az(x) + ' ' + x + ' beszúrásakor ezen a rekeszen még átléptünk. ' : '') +
            'Ezért kell törléskor TÖRÖLT jelet tenni.';
        } else {
          msg = '<span class="bad">A T[' + j + '] rekesz üres: ' + x + ' nincs a táblában</span> (' + cur.pr + ' próba). Ha benne lenne, a beszúrásakor legkésőbb ide került volna.';
        }
        F(L(16), msg, P.vars(i, j, 'üres'));
        return -1;
      }
      cur.co++; tot.co++;
      if (t.del) {
        st[j] = 'del'; q.s = 'dim'; nt[j] = 'i=' + i + ': TÖRÖLT, tovább';
        F(L(16), 'A T[' + j + '] rekeszben TÖRÖLT jel van: nem állunk meg, átlépünk rajta (' + (i + 1 < m ? 'i ← ' + (i + 1) : 'ez volt az utolsó próba') + ').', P.vars(i, j, 'TÖRÖLT'));
        continue;
      }
      st[j] = 'bad'; q.s = 'bad'; nt[j] = 'i=' + i + ': ' + t.v + ' ≠ ' + x;
      F(L([15, 16]), 'A T[' + j + '] rekeszben ' + chip(t.v, 'bad') + ' van: ez nem a keresett ' + x + ', de nem is üres rekesz → tovább' + (i + 1 < m ? ': i ← ' + (i + 1) + '.' : '; ez volt az utolsó próba.'), P.vars(i, j, t.v));
    }
    mark = null;
    F(L(17), '<span class="bad">' + m + ' próba után sem találtuk: ' + x + ' nincs benne.</span>', P.vars(null, null, null));
    return -1;
  }

  function doDelete(x, P, bad) {
    F(18, '<b>' + (bad ? 'Rossz törlés' : 'Töröl') + '(' + x + ')</b>: először megkeressük a kulcsot (Keres), ' + P.base.join(', ') + '.', P.vars(null, null, null));
    var j = doSearch(x, P, 19);
    if (j < 0) { F(20, Az(x) + ' ' + x + ' nincs a táblában, nincs mit törölni.', P.vars(null, null, null)); return; }
    if (!bad) {
      T[j] = { v: null, del: true }; n--;
      var ps = passersOf(cfg, T, j);
      st[j] = 'del'; nt[j] = 'TÖRÖLT jel';
      F(20, 'T[' + j + '] ← <b>TÖRÖLT</b>, n ← ' + n + '. ' +
        (ps.length ? 'Fontos: ' + az(ps[0]) + ' ' + listHu(ps) + ' kipróbálási sorozata átlép ezen a rekeszen; ha üresre állítanánk, ' + (ps.length > 1 ? 'ezek keresése' : 'ennek keresése') + ' itt tévesen megállna. '
          : 'Most egyetlen kulcs sorozata sem lép át ezen a rekeszen, de egy későbbi beszúrásé átléphet, ezért mindig TÖRÖLT jelet teszünk. ') +
        'A keresés átlép a TÖRÖLT rekeszen, a beszúrás felhasználhatja.', P.vars(null, j, 'TÖRÖLT'));
    } else {
      T[j] = { v: null, del: false }; n--; badEmptied[j] = x;
      var ps2 = passersOf(cfg, T, j);
      st[j] = 'bad'; nt[j] = 'üresre állítva (HIBÁS!)';
      F(21, '<span class="bad">ROSSZ módszer!</span> T[' + j + '] ← üres (TÖRÖLT jel helyett), n ← ' + n + '. ' +
        (ps2.length ? Az(ps2[0]) + ' ' + listHu(ps2) + ' kipróbálási sorozata átlépett ezen a rekeszen, ezért a Keres ' + (ps2.length > 1 ? 'ezeket' : 'ezt') + ' mostantól nem fogja megtalálni: az üres rekesznél megáll.'
          : 'Most éppen egyetlen kulcs sorozata sem lép át ezen a rekeszen, de általában ez nem így van.'), P.vars(null, j, 'üres'));
    }
  }

  /* ---- kezdés ---- */
  var keysTxt = p.keys.length ? 'Kiinduló tábla: ' + az(p.keys[0]) + ' ' + p.keys.join(', ') + ' kulcsokat ebben a sorrendben már beszúrtuk (' + OAM[method].name + '). '
    : 'Kezdetben a tábla üres. ';
  F(null, keysTxt + 'm = ' + m + ', ' + OAM[method].gen + '. Végrehajtandó műveletek: ' + ops.map(function (o) { return o.op + o.x; }).join(' ') + '.', { m: m, n: n });
  ops.forEach(function (o, k) {
    info.k = k; cur = { pr: 0, co: 0 }; st = {}; nt = {}; info.seq = []; mark = null;
    var x = o.x, P = prober(cfg, x);
    mx = x; info.head = OPNAME[o.op] + '(' + x + ')'; info.base = P.base; info.formula = P.formula;
    if (o.op === '+') doInsert(x, P);
    else if (o.op === '?') doSearch(x, P, null);
    else doDelete(x, P, o.op === '!');
  });
  /* ---- összegzés ---- */
  info.k = ops.length; info.head = ''; st = {}; nt = {}; mark = null; cur = { pr: 0, co: 0 };
  var run = longestRun(T); run.m = m;
  var msg = '<b>Kész.</b> ' + ops.length + ' művelet, összesen ' + tot.pr + ' próba és ' + tot.co + ' ütközés. n = ' + n + ', α = ' + alpha(n, m) + '. ';
  if (run.len >= 2) {
    runSlots(run).forEach(function (i) { st[i] = 'visit'; });
    msg += 'Leghosszabb foglalt szakasz: T[' + run.from + '..' + run.to + ']' + (run.from > run.to ? ' (körbeérve)' : '') + ', ' + run.len + ' rekesz' +
      (method === 'lin' && run.len >= 4 ? ' – ez a lineáris próbálás csomósodása (elsődleges klaszter): minden ide eső kulcs a szakasz végéig csúszik, és még hosszabbítja.' : '.') + ' ';
  }
  if (method === 'quad') {
    var offs = [];
    for (var oi = 0; oi < m; oi++) { var ov = Math.round(p.c1 * oi + p.c2 * oi * oi) % m; if (offs.indexOf(ov) < 0) offs.push(ov); }
    msg += offs.length === m ? 'A c₁ = ' + fnum(p.c1) + ', c₂ = ' + fnum(p.c2) + ' választással (m = ' + m + ') a sorozat a {0, …, m − 1} permutációja: minden rekeszt elér. '
      : 'A c₁ = ' + fnum(p.c1) + ', c₂ = ' + fnum(p.c2) + ' választással (m = ' + m + ') a sorozat csak ' + offs.length + ' különböző rekeszt ér el; ezért a kitöltést ennél kisebbnek kell tartani. ';
  }
  if (method === 'quad' || method === 'lin') {
    var byH = {};
    ops.forEach(function (o) { if (o.op === '+') { var hh = o.x % m; (byH[hh] = byH[hh] || []).push(o.x); } });
    var grp = Object.keys(byH).map(function (k) { return byH[k]; }).filter(function (g) { return g.length >= 3; })[0];
    if (grp && method === 'quad') msg += 'Másodlagos csomósodás: az azonos h′ értékű ' + grp.join(', ') + ' kulcsok ugyanazt a sorozatot járták be, ezért egyre több próba kellett nekik. ';
  }
  if (method === 'dbl' && !isPrime(m)) msg += '<span class="bad">Az m = ' + m + ' nem prím</span>, ezért h₂(x) nem mindig relatív prím m-hez. ';
  var onlyIns = !p.keys.length && ops.length > 1 && ops.every(function (o) { return o.op === '+'; });
  if (onlyIns && isPrime(m) && m >= 3) {
    var ks = ops.map(function (o) { return o.x; });
    var a1 = simAll({ method: 'lin', m: m }, ks), a2 = simAll({ method: 'quad', m: m, c1: 0, c2: 1 }, ks), a3 = simAll({ method: 'dbl', m: m }, ks);
    var f = function (r) { return r.tot + (r.fail ? ' (+' + r.fail + ' sikertelen)' : ''); };
    msg += 'Összevetés ugyanezekre a kulcsokra: lineáris ' + f(a1) + ', négyzetes (c₁ = 0, c₂ = 1) ' + f(a2) + ', kettős hasítás ' + f(a3) + ' próba.';
  }
  F(null, msg, { m: m, n: n, 'α': fnum(n / m, 2) });
}

/* közös bemenetek a nyílt címzéses léptetőkhöz */
function oaInputs(extra) {
  var a = [{ key: 'm', label: 'Táblaméret m', type: 'number' }];
  (extra || []).forEach(function (e) { a.push(e); });
  a.push({ key: 'keys', label: 'Kezdeti kulcsok (animáció nélkül)', type: 'text', parse: parseKeys, format: fmtKeys, placeholder: 'pl. 22, 1, 13' });
  a.push({ key: 'ops', label: 'Műveletek', type: 'text', wide: true, placeholder: '+22 +1 +13 ?13 -1 ?13' });
  return a;
}

function oaValidate(p, method) {
  intCheck(p.m, method === 'dbl' ? 3 : 2, 16, 'Az m');
  if (p.keys.length > p.m) throw new Error('Legfeljebb m kezdeti kulcs lehet.');
  p.keys.forEach(function (x) { if (x > 99999) throw new Error('A kulcsok legyenek legfeljebb 99999.'); });
  var ops = parseOps(p.ops, '+?-!');
  if (!ops.length) throw new Error('Adj meg legalább egy műveletet (pl. +22 ?22).');
  if (ops.length > 16) throw new Error('Legfeljebb 16 művelet legyen.');
  ops.forEach(function (o) { if (o.x > 99999) throw new Error('A kulcsok legyenek legfeljebb 99999.'); });
  var cfg = { method: method, m: p.m, c1: p.c1, c2: p.c2 }, T = newTable(p.m);
  p.keys.forEach(function (x) { if (simInsert(cfg, T, x).j < 0) throw new Error('A kezdeti kulcsok nem férnek el a táblában (' + x + ' nem kapott helyet).'); });
}
var NOTE_KEYS = [22, 1, 13, 11, 24, 33];

export const lancolas = {
  title: 'Láncolás: beszúrás, keresés, törlés',
  intro: '<p>h(x) = x mod m. A beszúrás a lánc <b>elejére</b> fűz (O(1)), a keresés és a törlés végigjárja a T[h(x)] láncot. Kövesd a p mutatót: kék = p, sárga = összehasonlítás, szürke = már megnézett elem.</p>',
  code: [
    'eljárás Beszúr(T, x)',
    '  i ← h(x)                       ▷ h(x) = x mod m',
    '  x-et a T[i] lista elejére fűzzük   ▷ O(1)',
    'függvény Keres(T, x)',
    '  i ← h(x); p ← a T[i] lista feje',
    '  amíg p ≠ nil :',
    '    ha p.kulcs = x akkor vissza p',
    '    p ← p.köv',
    '  vissza nil                     ▷ x nincs benne',
    'eljárás Töröl(T, x)',
    '  p ← Keres(T, x)',
    '  ha p ≠ nil akkor p-t kifűzzük a T[i] listából'
  ],
  scenarios: [
    { name: 'Beszúrások (ütközésekkel)', params: { m: 7, keys: [], ops: '+15 +22 +9 +30 +13 +8 +20 +4' } },
    { name: 'Sikeres keresés (lánc közepe)', params: { m: 7, keys: [15, 22, 9, 30, 13, 8, 20, 4], ops: '?22' } },
    { name: 'Sikertelen (végig a láncon)', params: { m: 7, keys: [15, 22, 9, 30, 13, 8, 20, 4], ops: '?29' } },
    { name: 'Sikertelen (üres lánc)', params: { m: 7, keys: [15, 22, 9, 30, 13, 8, 20, 4], ops: '?5' } },
    { name: 'Törlés a lánc közepéből', params: { m: 7, keys: [15, 22, 9, 30, 13, 8, 20, 4], ops: '-22 ?15' } },
    { name: 'Törlés: lánc eleje és vége', params: { m: 7, keys: [15, 22, 9, 30, 13, 8, 20, 4], ops: '-8 -13' } },
    { name: 'Legrosszabb eset: egy lánc', params: { m: 7, keys: [], ops: '+7 +14 +21 +28 +35 +42 ?7 ?49' } }
  ],
  inputs: [
    { key: 'm', label: 'Táblaméret m', type: 'number' },
    { key: 'keys', label: 'Kezdeti kulcsok (animáció nélkül)', type: 'text', parse: parseKeys, format: fmtKeys, placeholder: 'pl. 15, 22, 9' },
    { key: 'ops', label: 'Műveletek', type: 'text', wide: true, placeholder: '+10 +25 ?25 -10 ?7' }
  ],
  inputHelp: 'Műveletek szóközzel elválasztva: <b>+x</b> = Beszúr(x), <b>?x</b> = Keres(x), <b>-x</b> = Töröl(x) (betűkkel is: B10 K25 T10). A kezdeti kulcsokat ebben a sorrendben, animáció nélkül szúrjuk be (mindegyiket a lánca elejére). 1 ≤ m ≤ 13, legfeljebb 16 kezdeti kulcs és 16 művelet.',
  validate: function (p) {
    intCheck(p.m, 1, 13, 'Az m');
    if (p.keys.length > 16) throw new Error('Legfeljebb 16 kezdeti kulcs legyen.');
    var ops = parseOps(p.ops, '+?-');
    if (!ops.length) throw new Error('Adj meg legalább egy műveletet (pl. +10 ?10).');
    if (ops.length > 16) throw new Error('Legfeljebb 16 művelet legyen.');
    p.keys.concat(ops.map(function (o) { return o.x; })).forEach(function (x) { if (x > 99999) throw new Error('A kulcsok legyenek legfeljebb 99999.'); });
  },
  legend: [{ s: 'cmp', label: 'vizsgált rekesz / összehasonlított elem' }, { s: 'active', label: 'p (aktuális listaelem)' }, { s: 'dim', label: 'már megnézett elem' },
    { s: 'new', label: 'most beszúrt elem' }, { s: 'found', label: 'megtalált elem' }, { s: 'bad', label: 'ütközés / sikertelen / törlendő' }],
  notes: '<p>Egyenletes hasítás mellett a lánc várható hossza α = n/m, így a sikertelen keresés várható költsége Θ(1 + α), a sikeresé Θ(1 + α/2). ' +
    'A beszúrás O(1), ha nem ellenőrizzük, hogy a kulcs benne van-e már (ezért egy újra beszúrt kulcs kétszer szerepelhet). ' +
    'A törlés költsége a keresésé; láncolásnál az elem valóban kikerül a listából, nincs szükség TÖRÖLT jelre. ' +
    'Legrosszabb esetben (minden kulcs egy láncba kerül) a keresés Θ(n). Láncolásnál α &gt; 1 is megengedett.</p>',
  run: function (p, R) {
    var m = p.m, ops = parseOps(p.ops, '+?-'), uid = 0, i;
    var chains = [];
    for (i = 0; i < m; i++) chains.push([]);
    p.keys.forEach(function (x) { chains[x % m].unshift({ v: x, u: uid++ }); });
    var n = p.keys.length, tot = 0, coll = 0, cur = 0;
    var slotSt = {}, eSt = {}, mark = null, mx = null, info = { k: -1, head: '', line: '', ci: -1 };
    /* a leghosszabb lánc, amely a futás során előállhat → a tábla mérete úgy, hogy az állapotpanel mellé férjen */
    var cntL = [], allK = p.keys.concat(ops.map(function (o) { return o.x; }));
    for (i = 0; i < m; i++) cntL.push(0);
    p.keys.forEach(function (x) { cntL[x % m]++; });
    ops.forEach(function (o) { if (o.op === '+') cntL[o.x % m]++; });
    var Lmax = Math.max.apply(null, cntL), wide = allK.reduce(function (a, k) { return String(k).length > String(a).length ? k : a; }, 0);
    var fake = { type: 'hash', chaining: true, slots: [{ chain: U.range(1, Math.max(1, Lmax)).map(function (q) { return { v: wide, k: q }; }) }], marks: [{ i: 0, label: 'x = ' + wide }] };
    var fb = layoutPanel(fake).bb, natW = fb.x1 - fb.x0 + 20;
    var sc = Math.max(0.55, Math.min(panelScale(m), 440 / (1.25 * natW)));
    function infoHTML() {
      var h = '<div style="width:225px"><p><b>Műveletek:</b> ' + opsChips(ops, info.k) + '</p>';
      if (info.head) h += '<p><b>' + info.head + '</b><br>' + info.line + '</p>';
      else h += '<p>h(x) = x mod ' + m + '</p>';
      return h + '<p class="mut">n = ' + n + ', m = ' + m + ',<br>α = ' + alpha(n, m) + '</p></div>';
    }
    function scene() {
      return [
        { type: 'hash', id: 'H', title: 'T[0..' + (m - 1) + '] – láncolás, h(x) = x mod ' + m, chaining: true, scale: sc,
          slots: chains.map(function (ch, j) { return { s: slotSt[j] || null, chain: ch.map(function (e) { return { v: e.v, k: 'u' + e.u, s: eSt[e.u] || null }; }) }; }),
          marks: mark !== null ? [{ i: mark, label: 'x = ' + mx }] : [] },
        { type: 'text', id: 'I', title: 'Állapot', html: infoHTML() }
      ];
    }
    function stats() { return { 'összehasonlítás (most)': cur, 'összes összehasonlítás': tot, 'ütközések (beszúráskor)': coll, n: n, 'α = n/m': alpha(n, m) }; }
    function V(x, ci, pk) { return { x: x, 'i = h(x)': ci, 'p.kulcs': pk, 'lánc hossza': ci === null ? null : chains[ci].length }; }
    function F(line, msg, vars) { R.frame({ scene: scene(), line: line, msg: msg, vars: vars, stats: stats() }); }

    function search(x, outer) {
      var L = function (l) { return outer ? [outer].concat(l) : l; };
      var ci = x % m, ch = chains[ci];
      slotSt = {}; slotSt[ci] = 'cmp'; mark = ci; eSt = {};
      info.ci = ci; info.line = 'i = h(' + x + ') = ' + x + ' mod ' + m + ' = ' + ci;
      if (ch.length) eSt[ch[0].u] = 'active';
      F(L([4, 5]), (outer ? 'Keres(' + x + '): ' : '<b>Keres(' + x + ')</b>: ') + 'i = h(' + x + ') = ' + x + ' mod ' + m + ' = ' + ci + '. ' +
        (ch.length ? 'p ← a T[' + ci + '] lista feje (' + ch[0].v + ').' : 'A T[' + ci + '] lista üres, p = nil.'), V(x, ci, ch.length ? ch[0].v : 'nil'));
      for (var k = 0; k < ch.length; k++) {
        var e = ch[k];
        eSt[e.u] = 'cmp'; cur++; tot++;
        if (e.v === x) {
          eSt[e.u] = 'found';
          F(L([6, 7]), '<span class="ok">p.kulcs = ' + x + ' = x: megtaláltuk</span>, a lánc ' + (k + 1) + '. elemeként (' + cur + ' kulcs-összehasonlítás).', V(x, ci, e.v));
          return { ci: ci, k: k };
        }
        F(L([6, 7]), 'p ≠ nil, összehasonlítjuk: p.kulcs = ' + chip(e.v, 'cmp') + ' ≠ ' + x + '.', V(x, ci, e.v));
        eSt[e.u] = 'dim';
        var nx = ch[k + 1];
        if (nx) eSt[nx.u] = 'active';
        F(L(8), 'Továbblépünk a láncban: p ← p.köv = ' + (nx ? nx.v : 'nil') + '.', V(x, ci, nx ? nx.v : 'nil'));
      }
      slotSt[ci] = 'bad';
      F(L([6, 9]), '<span class="bad">p = nil: ' + (ch.length ? 'végigjártuk a láncot, ' : 'a lánc üres, ') + x + ' nincs a táblában</span> (' + cur + ' kulcs-összehasonlítás' + (ch.length ? ' = a lánc hossza' : '') + ').', V(x, ci, 'nil'));
      return null;
    }
    F(null, (n ? 'Kiinduló tábla: ' + az(p.keys[0]) + ' ' + p.keys.join(', ') + ' kulcsokat ebben a sorrendben beszúrtuk (mindegyiket a lánca elejére). ' : 'Kezdetben minden lánc üres. ') +
      'm = ' + m + ', h(x) = x mod ' + m + '. Műveletek: ' + ops.map(function (o) { return o.op + o.x; }).join(' ') + '.', { m: m, n: n });
    ops.forEach(function (o, k) {
      var x = o.x; info.k = k; info.head = OPNAME[o.op] + '(' + x + ')'; cur = 0; mx = x;
      if (o.op === '+') {
        var ci = x % m, ch = chains[ci];
        slotSt = {}; slotSt[ci] = 'cmp'; mark = ci; eSt = {}; info.ci = ci; info.line = 'i = h(' + x + ') = ' + x + ' mod ' + m + ' = ' + ci;
        F([1, 2], '<b>Beszúr(' + x + ')</b>: i = h(' + x + ') = ' + x + ' mod ' + m + ' = ' + ci + '.', V(x, ci, null));
        var had = ch.map(function (e) { return e.v; });
        ch.unshift({ v: x, u: uid }); eSt[uid] = 'new'; uid++; n++;
        if (had.length) { coll++; slotSt[ci] = 'bad'; } else slotSt[ci] = null;
        F(3, (had.length ? '<b>Ütközés</b>: a T[' + ci + '] lánc nem üres (' + had.join(', ') + '). Láncolásnál ez nem gond: az új elemet a lista elejére fűzzük, ehhez a lánc többi elemét meg sem kell nézni.'
          : 'A T[' + ci + '] lánc eddig üres volt; az új elem lesz az egyetlen eleme.') + ' O(1) lépés. n ← ' + n + ', α = ' + alpha(n, m) + '.' +
          (had.indexOf(x) >= 0 ? ' (A Beszúr nem ellenőrzi, hogy a kulcs benne van-e már, ezért most kétszer szerepel.)' : ''), V(x, ci, x));
      } else if (o.op === '?') {
        search(x, null);
      } else {
        info.ci = x % m; info.line = 'i = h(' + x + ') = ' + x + ' mod ' + m + ' = ' + (x % m);
        slotSt = {}; eSt = {}; mark = null;
        F([10, 11], '<b>Töröl(' + x + ')</b>: először megkeressük a kulcsot (Keres).', V(x, null, null));
        var r = search(x, 11);
        if (!r) { F(12, Az(x) + ' ' + x + ' nincs a táblában, nincs mit törölni.', V(x, x % m, 'nil')); return; }
        var lst = chains[r.ci], e = lst[r.k], prev = r.k > 0 ? lst[r.k - 1] : null, next = lst[r.k + 1] || null;
        eSt[e.u] = 'bad';
        F(12, 'Kifűzzük: ' + (prev ? 'a megelőző elem (' + prev.v + ') köv mutatója' : 'a T[' + r.ci + '] (a lista feje)') + ' mostantól ' +
          (next ? az(next.v) + ' ' + next.v + ' elemre' : 'nil-re') + ' mutat.', V(x, r.ci, x));
        lst.splice(r.k, 1); n--; delete eSt[e.u];
        F(12, 'Törölve. n ← ' + n + ', α = ' + alpha(n, m) + '. Láncolásnál nincs szükség TÖRÖLT jelre: az elem valóban kikerül a listából, a többi elem a helyén marad.', V(x, r.ci, null));
      }
    });
    info.k = ops.length; info.head = ''; slotSt = {}; eSt = {}; mark = null; cur = 0;
    var lens = chains.map(function (c) { return c.length; }), L = Math.max.apply(null, lens);
    var msg = '<b>Kész.</b> Lánchosszak: ' + lens.map(function (l, j) { return 'T[' + j + ']: ' + l; }).join(', ') + '. Leghosszabb lánc: ' + L + '. α = n/m = ' + alpha(n, m) + '. ';
    if (n >= 3 && L === n) msg += '<span class="bad">Legrosszabb eset:</span> minden kulcs egy láncba került, a keresés Θ(n) – ez a hasítófüggvény (vagy a kulcsok) hibája, nem a láncolásé. ';
    if (n > m) msg += 'Itt α &gt; 1: láncolásnál ez megengedett. ';
    msg += 'Egyenletes hasítás mellett a sikertelen keresés várható költsége Θ(1 + α), a sikeresé Θ(1 + α/2).';
    F(null, msg, { m: m, n: n, 'α': fnum(n / m, 2) });
  }
};

export const linearis = {
  title: 'Lineáris próbálás',
  intro: '<p>h′(x) = x mod m, h(x, i) = (h′(x) + i) mod m. A bal oldali „x = …” jel a kipróbált rekeszt mutatja, a rekesz melletti felirat a próba sorszámát (i) és eredményét. A „TÖRÖLT” rekeszen a keresés átlép, a beszúrás megjegyzi és felhasználhatja.</p>',
  code: oaCode('lin'),
  scenarios: [
    { name: 'Hat beszúrás', params: { m: 11, keys: [], ops: '+22 +1 +13 +11 +24 +33' } },
    { name: 'Sikeres keresés: 22 és 33', params: { m: 11, keys: NOTE_KEYS, ops: '?22 ?33' } },
    { name: 'Sikertelen keresés: 44 és 7', params: { m: 11, keys: NOTE_KEYS, ops: '?44 ?7' } },
    { name: 'Törlés TÖRÖLT jellel', params: { m: 11, keys: NOTE_KEYS, ops: '-13 ?24 ?35' } },
    { name: 'ROSSZ törlés (üresre állítás)', params: { m: 11, keys: NOTE_KEYS, ops: '!13 ?24' } },
    { name: 'Beszúrás TÖRÖLT helyre', params: { m: 11, keys: NOTE_KEYS, ops: '-13 +44 ?44' } },
    { name: 'Tele tábla (m = 5)', params: { m: 5, keys: [], ops: '+3 +8 +13 +1 +6 +11' } }
  ],
  inputs: oaInputs(),
  inputHelp: OPS_HELP + ' 2 ≤ m ≤ 16, legfeljebb 16 művelet.',
  validate: function (p) { oaValidate(p, 'lin'); },
  legend: OA_LEGEND,
  notes: '<p><b>Hat beszúrás:</b> 22 → 0; 1 → 1; 13 → 2; 11 → 0 foglalt, 1 foglalt, 2 foglalt, így a 3-as helyre kerül; 24 → 2 foglalt, 3 foglalt, így a 4-es helyre; 33 → 0, foglalt az 1, 2, 3, 4, így az 5-ös helyre. ' +
    'Látszik a csomósodás: a 0–5 helyeken egy hosszú foglalt szakasz alakult ki, és minden kulcs, amelynek h′ értéke ide esik, a szakasz végéig csúszik (és tovább hosszabbítja). ' +
    'A TÖRÖLT rekeszek nem számítanak bele n-be, de a keresést lassítják (átlépünk rajtuk); sok törlés után érdemes újrahasítani.</p>',
  run: function (p, R) { runOA(p, R, 'lin'); }
};

export const kettos = {
  title: 'Kettős hasítás',
  intro: '<p>h(x, i) = (h₁(x) + i·h₂(x)) mod m, ahol h₁(x) = x mod m és h₂(x) = 1 + (x mod (m − 1)). Prím m mellett 1 ≤ h₂(x) &lt; m relatív prím m-hez, így a sorozat minden rekeszt elér. A lépésköz kulcsonként más, ezért az azonos h₁ értékű kulcsok is más-más sorozatot járnak be.</p>',
  code: oaCode('dbl'),
  scenarios: [
    { name: 'Hat beszúrás (m = 11)', params: { m: 11, keys: [], ops: '+22 +1 +13 +11 +24 +33' } },
    { name: 'Azonos h₁, különböző lépésköz', params: { m: 11, keys: [], ops: '+22 +33 +44 +55' } },
    { name: 'Keresés és törlés', params: { m: 11, keys: NOTE_KEYS, ops: '?33 ?44 -11 ?33' } },
    { name: 'Rossz m = 10 (nem prím)', params: { m: 10, keys: [0, 2, 4, 6, 8], ops: '+10' } }
  ],
  inputs: oaInputs(),
  inputHelp: OPS_HELP + ' 3 ≤ m ≤ 16; m legyen prím, különben h₂(x) nem mindig relatív prím m-hez (ezt ki is próbálhatod).',
  validate: function (p) { oaValidate(p, 'dbl'); },
  legend: OA_LEGEND,
  notes: '<p>Kettős hasításnál a kipróbálási sorozat két kulcsra csak akkor azonos, ha h₁ és h₂ is egyezik, így kb. m² különböző sorozat van (lineáris és négyzetes próbálásnál csak m). Ezért közelíti legjobban az egyenletes hasítást. ' +
    'A hat beszúrás: 22 → 0; 1 → 1; 13 → 2; 11: h₂ = 2, sorozat 0, 2, 4 → 4; 24: h₂ = 5, sorozat 2, 7 → 7; 33: h₂ = 4, sorozat 0, 4, 8 → 8. Összesen 11 próba (lineárisnál 16). ' +
    'Ha h₂(x) és m nem relatív prímek (lnko = d &gt; 1), a sorozat csak m/d rekeszt ér el: m = 10, h₂(10) = 2 esetén csak a páros rekeszeket.</p>',
  run: function (p, R) { runOA(p, R, 'dbl'); }
};
