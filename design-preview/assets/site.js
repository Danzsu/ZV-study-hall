// ZV Study Hall – design preview behaviour (theme, shell, terms, TOC, search, pomodoro, scroll story).
// In the Astro build these become components/islands; here one file keeps the preview self-contained.

const ICONS = {
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
  tomato: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="14" r="7"/><path d="M12 7V4M9 5.5l3 1.5 3-1.5M12 11v3l2 1.5"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  check: '<svg class="done" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m5 12 5 5 9-10"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m9 6 6 6-6 6"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};

const SUBJECT = {
  slug: 'szoftvertechnologia',
  name: 'Szoftvertechnológia',
  topics: [
    { n: '00', slug: 'index', title: 'Bevezető', file: 'index.html' },
    { n: '01', slug: 'vizsgahatar', title: 'Vizsgahatár és források' },
    { n: '02', slug: 'folyamatmodellek', title: 'Fejlesztési folyamatok és modellek', file: 'folyamatmodellek.html' },
    { n: '03', slug: 'kovetelmenyek', title: 'Követelménykezelés és specifikáció' },
    { n: '04', slug: 'tervezes', title: 'Architekturális és részletes tervezés' },
    { n: '05', slug: 'uml', title: 'Objektumorientált modellezés és UML' },
    { n: '06', slug: 'teszteles', title: 'Verifikáció, validáció és tesztelés' },
    { n: '07', slug: 'menedzsment', title: 'Projekt-, minőség- és konfigurációmenedzsment' },
    { n: '08', slug: 'folyamatfejlesztes', title: 'Folyamatfejlesztés' },
    { n: '09', slug: 'feladatbank', title: 'Ábrás feladatbank' },
    { n: '10', slug: 'melyito', title: 'Mélyítő jegyzet és vizsgaműhely' },
    { n: 'Aa', slug: 'fogalomtar', title: 'Fogalomtár', file: 'fogalomtar.html' },
  ],
};

// Search index preview: headings + glossary terms of this subject only.
const SEARCH_INDEX = [
  { kind: 'fogalom', title: 'V-modell', where: 'Fogalomtár · 02', href: 'fogalomtar.html#v-modell' },
  { kind: 'fogalom', title: 'Burndown diagram', where: 'Fogalomtár · 02', href: 'fogalomtar.html#burndown-diagram' },
  { kind: 'fogalom', title: 'Elfogadási kritérium', where: 'Fogalomtár · 03', href: 'fogalomtar.html#elfogadasi-kriterium' },
  { kind: 'fogalom', title: 'Kritikus út', where: 'Fogalomtár · 07', href: 'fogalomtar.html#kritikus-ut' },
  { kind: 'fogalom', title: 'Döntési lefedettség', where: 'Fogalomtár · 06', href: 'fogalomtar.html#dontesi-lefedettseg' },
  { kind: 'fogalom', title: 'Ekvivalenciapartíció', where: 'Fogalomtár · 06', href: 'fogalomtar.html#ekvivalenciaparticio' },
  { kind: 'szakasz', title: '1.1 Tevékenység, eredmény, visszacsatolás', where: '02 Fejlesztési folyamatok', href: 'folyamatmodellek.html#s-1-1' },
  { kind: 'szakasz', title: '1.2 Modellválasztás', where: '02 Fejlesztési folyamatok', href: 'folyamatmodellek.html#s-1-2' },
  { kind: 'szakasz', title: 'Agilis megközelítés és Scrum', where: '02 Fejlesztési folyamatok', href: 'folyamatmodellek.html#s-agilis' },
  { kind: 'szakasz', title: 'Burndown és a hátralévő munka', where: '02 Fejlesztési folyamatok', href: 'folyamatmodellek.html#s-burndown' },
  { kind: 'szakasz', title: 'Megoldott vizsgafeladat', where: '02 Fejlesztési folyamatok', href: 'folyamatmodellek.html#s-vizsga' },
  { kind: 'szakasz', title: 'Hogyan olvasd az ábrákat?', where: '00 Bevezető', href: 'index.html#abrak' },
];

const GLOSSARY = {
  'v-modell': {
    term: 'V-modell',
    def: 'Fejlesztési modell, amelynek bal oldali specifikációs és tervezési szintjeihez a jobb oldalon tesztelési szintek tartoznak.',
    hint: 'Már a követelmény megfogalmazásakor tervezd meg az ellenőrzését.',
  },
  'burndown-diagram': {
    term: 'Burndown diagram',
    def: 'Idősor, amely a hátralévő munka pillanatnyi becslését mutatja ugyanabban a mértékegységben.',
    hint: 'Emelkedésnél külön számold a kész munkát, az új tételeket és az újrabecslést.',
  },
  'inkrementum': {
    term: 'Inkrementum',
    def: 'Használható, a korábbiakra épülő termékrész, amely a Definition of Done-nak megfelel.',
    hint: 'Új képesség = inkrementum; meglévő képesség javítása = iteráció.',
  },
  'definition-of-done': {
    term: 'Definition of Done',
    def: 'Az Inkrementumra vonatkozó, a csapat által közösen vállalt minőségi feltétel.',
    hint: 'Nem azonos egy tétel elfogadási kritériumaival.',
  },
};

/* ---------- Theme ---------- */
const root = document.documentElement;
const storedTheme = localStorage.getItem('zv-theme');
const preferredTheme = matchMedia('(prefers-color-scheme: dark)').matches ? 'arcade-dark' : 'arcade-light';
root.dataset.theme = storedTheme || preferredTheme;

function themeButtonHtml() {
  return `<button class="btn icon" id="theme-toggle" type="button" aria-label="Téma váltása">${root.dataset.theme === 'arcade-dark' ? ICONS.sun : ICONS.moon}</button>`;
}
function bindThemeToggle() {
  document.getElementById('theme-toggle')?.addEventListener('click', (event) => {
    root.dataset.theme = root.dataset.theme === 'arcade-dark' ? 'arcade-light' : 'arcade-dark';
    localStorage.setItem('zv-theme', root.dataset.theme);
    event.currentTarget.innerHTML = root.dataset.theme === 'arcade-dark' ? ICONS.sun : ICONS.moon;
  });
}

/* ---------- Shell (top bar, topic strip, sidebar) ---------- */
function renderShell() {
  const body = document.body;
  const page = body.dataset.page;
  const base = body.dataset.base || '../';
  const actions = `<div class="topbar-actions">${themeButtonHtml()}
    <button class="btn icon pomo-btn" id="pomo-toggle" type="button" aria-label="Pomodoro és emlékeztetők" aria-expanded="false">${ICONS.tomato}<span class="run-dot"></span></button></div>`;

  const topbar = document.createElement('header');
  topbar.className = 'topbar';
  if (page === 'landing') {
    topbar.innerHTML = `<a class="brand" href="${base}index.html"><span class="brand-mark">ZV</span><span class="brand-name">ZV Study Hall</span></a><div class="topbar-spacer"></div>${actions}`;
    body.prepend(topbar);
    return;
  }

  const current = body.dataset.topic;
  topbar.innerHTML = `
    <a class="brand" href="${base}index.html" aria-label="Vissza a tárgyakhoz"><span class="brand-mark">ZV</span></a>
    <span class="crumb-sep">/</span>
    <a class="subject-name" href="index.html">${SUBJECT.name}</a>
    <div class="topbar-spacer"></div>
    <div class="search" role="search">
      ${ICONS.search}
      <label class="visually-hidden" for="search-input">Keresés ebben a tárgyban</label>
      <input id="search-input" type="search" placeholder="Keresés: ${SUBJECT.name}" autocomplete="off">
      <kbd>/</kbd>
      <div class="search-results" id="search-results"></div>
    </div>
    <div class="topbar-spacer"></div>
    ${actions}`;

  const strip = document.createElement('nav');
  strip.className = 'topic-strip';
  strip.setAttribute('aria-label', 'Témakörök');
  strip.innerHTML = SUBJECT.topics.map((t) =>
    `<a href="${t.file || '#'}" ${t.slug === current ? 'aria-current="page"' : ''}><span class="num">${t.n}</span>${t.title}</a>`).join('');

  body.prepend(strip);
  body.prepend(topbar);
  renderSidebar(current);
  requestAnimationFrame(() => strip.querySelector('[aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' }));
}

function renderSidebar(current) {
  const sidebar = document.querySelector('.sidebar');
  if (!sidebar) return;
  const sections = [...document.querySelectorAll('.prose h2[id], [data-toc]')];
  const done = JSON.parse(localStorage.getItem('zv-done') || '[]');
  const item = (t) => {
    const isCurrent = t.slug === current;
    const sub = isCurrent && sections.length
      ? `<ul class="toc-sections">${sections.map((s) => `<li><a href="#${s.id}">${s.dataset.toc || s.textContent.replace(/^\d\d/, '').trim()}</a></li>`).join('')}</ul>`
      : '';
    return `<li class="${isCurrent ? 'toc-current' : ''}">
      <a class="toc-topic ${done.includes(t.slug) ? 'is-done' : ''}" href="${t.file || '#'}" ${isCurrent ? 'aria-current="page"' : ''}>
        <span class="num">${t.n}</span><span>${t.title}</span>${isCurrent ? ICONS.check : (done.includes(t.slug) ? ICONS.check : ICONS.chev)}
      </a>${sub}</li>`;
  };
  const glossary = SUBJECT.topics.at(-1);
  sidebar.innerHTML = `
    <p class="sidebar-label">Témakörök</p>
    <ul class="toc">${SUBJECT.topics.slice(0, -1).map(item).join('')}</ul>
    <ul class="toc toc-glossary">${item(glossary)}</ul>
    <div class="sidebar-foot">Előnézet: csak a <b>Bevezető</b>, a <b>02</b> és a <b>Fogalomtár</b> kattintható.</div>`;
  sidebar.querySelector('.toc-current')?.scrollIntoView({ block: 'nearest' });
}

/* ---------- TOC scroll spy + "read" mark ---------- */
function initScrollSpy() {
  const links = [...document.querySelectorAll('.toc-sections a')];
  if (!links.length) return;
  const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const visible = new Set();
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id)));
    const targets = [...byId.keys()].map((id) => document.getElementById(id));
    const above = targets.filter((el) => el.getBoundingClientRect().top < window.innerHeight * 0.35);
    const activeId = (above.at(-1) || targets[0]).id;
    links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${activeId}`));
  }, { rootMargin: '0px 0px -55% 0px' });
  byId.forEach((_, id) => observer.observe(document.getElementById(id)));
  addEventListener('scroll', () => observer.takeRecords(), { passive: true });

  const end = document.querySelector('.pager');
  if (end) {
    new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      const done = new Set(JSON.parse(localStorage.getItem('zv-done') || '[]'));
      done.add(document.body.dataset.topic);
      localStorage.setItem('zv-done', JSON.stringify([...done]));
      document.querySelector('.toc-current .toc-topic')?.classList.add('is-done');
    }).observe(end);
  }
}

/* ---------- Term popovers ---------- */
function initTerms() {
  const pop = document.createElement('div');
  pop.className = 'term-pop';
  pop.setAttribute('role', 'tooltip');
  document.body.append(pop);
  let hideTimer;

  const show = (el) => {
    const g = GLOSSARY[el.dataset.term];
    if (!g) return;
    clearTimeout(hideTimer);
    pop.innerHTML = `<b>${g.term}</b><p>${g.def}</p><p class="hint">${g.hint}</p><a href="fogalomtar.html#${el.dataset.term}">Fogalomtár →</a>`;
    const r = el.getBoundingClientRect();
    pop.classList.add('open');
    const w = pop.offsetWidth;
    const left = Math.min(Math.max(12, r.left + scrollX + r.width / 2 - w / 2), document.documentElement.clientWidth - w - 12);
    const above = r.top > pop.offsetHeight + 90;
    pop.style.left = `${left}px`;
    pop.style.top = `${(above ? r.top - pop.offsetHeight - 10 : r.bottom + 10) + scrollY}px`;
  };
  const hide = () => { hideTimer = setTimeout(() => pop.classList.remove('open'), 160); };

  document.querySelectorAll('.term').forEach((el) => {
    el.tabIndex = 0;
    el.addEventListener('mouseenter', () => show(el));
    el.addEventListener('focus', () => show(el));
    el.addEventListener('mouseleave', hide);
    el.addEventListener('blur', hide);
    el.addEventListener('click', () => { location.href = `fogalomtar.html#${el.dataset.term}`; });
  });
  pop.addEventListener('mouseenter', () => clearTimeout(hideTimer));
  pop.addEventListener('mouseleave', hide);
}

/* ---------- Search (subject only) ---------- */
function initSearch() {
  const input = document.getElementById('search-input');
  const box = document.getElementById('search-results');
  if (!input) return;
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
  let activeIndex = -1;

  const render = () => {
    const q = norm(input.value.trim());
    if (!q) { box.classList.remove('open'); return; }
    const hits = SEARCH_INDEX.filter((x) => norm(x.title).includes(q))
      .sort((a, b) => (a.kind === 'fogalom' ? -1 : 1) - (b.kind === 'fogalom' ? -1 : 1));
    activeIndex = hits.length ? 0 : -1;
    box.innerHTML = hits.length
      ? hits.map((h, i) => `<a href="${h.href}" class="${i === 0 ? 'active' : ''}"><span class="kind">${h.kind}</span>${h.title}<small>${h.where}</small></a>`).join('')
      : `<div class="search-empty">Nincs találat a(z) ${SUBJECT.name} tárgyban.</div>`;
    box.classList.add('open');
  };
  input.addEventListener('input', render);
  input.addEventListener('focus', render);
  input.addEventListener('keydown', (e) => {
    const items = [...box.querySelectorAll('a')];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      activeIndex = (activeIndex + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach((a, i) => a.classList.toggle('active', i === activeIndex));
    } else if (e.key === 'Enter' && items[activeIndex]) {
      location.href = items[activeIndex].href;
    } else if (e.key === 'Escape') {
      input.blur(); box.classList.remove('open');
    }
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.search')) box.classList.remove('open'); });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !e.target.closest('input, textarea')) { e.preventDefault(); input.focus(); }
  });
}

/* ---------- Pomodoro + companion reminders ---------- */
const REMINDERS = [
  { img: 'breeze.gif', title: 'Nyissunk ablakot!', text: 'Tarts 5 perc szünetet. Állj fel és szellőztess egy kicsit.' },
  { img: 'drink.gif', title: 'Igyál pár kortyot!', text: 'Egy pohár víz most többet ér, mint még egy bekezdés.' },
  { img: 'jump.gif', title: 'Mozgasd át magad!', text: 'Nyújtózz egyet, aztán folytatjuk a következő szakasszal.' },
];

function initPomodoro() {
  const base = document.body.dataset.base || '../';
  const btn = document.getElementById('pomo-toggle');
  const panel = document.createElement('div');
  panel.className = 'pomo-panel';
  panel.innerHTML = `
    <h2>Pomodoro</h2>
    <p class="sub">A számláló a háttérben fut, nem kell figyelned. Hang és egy kis emlékeztető jelez, ha letelt.</p>
    <div class="pomo-row"><label for="pomo-focus">Fókusz</label><select id="pomo-focus"><option value="25">25 perc</option><option value="45">45 perc</option><option value="50">50 perc</option></select></div>
    <div class="pomo-row"><label for="pomo-break">Szünet</label><select id="pomo-break"><option value="5">5 perc</option><option value="10">10 perc</option></select></div>
    <div class="pomo-row"><label for="pomo-sound">Hang</label><select id="pomo-sound"><option value="chime">Csengő</option><option value="arcade">8-bit</option><option value="soft">Halk koppanás</option><option value="off">Néma</option></select></div>
    <div class="pomo-row"><label for="pomo-companion">Kompanyon-emlékeztetők</label><input class="switch" type="checkbox" id="pomo-companion" checked></div>
    <div class="pomo-actions">
      <button class="btn primary" id="pomo-start" type="button">Indítás</button>
      <button class="btn" id="pomo-test-sound" type="button">Hang próba</button>
      <button class="btn" id="pomo-preview" type="button">Emlékeztető</button>
    </div>`;
  document.body.append(panel);

  const toast = document.createElement('div');
  toast.className = 'companion-toast';
  toast.setAttribute('role', 'status');
  document.body.append(toast);

  const sound = document.getElementById('pomo-sound');
  sound.value = localStorage.getItem('zv-pomo-sound') || 'chime';
  sound.addEventListener('change', () => localStorage.setItem('zv-pomo-sound', sound.value));

  btn.addEventListener('click', () => {
    const open = panel.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.pomo-panel, #pomo-toggle')) { panel.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }
  });

  let timer = null;
  let reminderIndex = 0;
  const startBtn = document.getElementById('pomo-start');
  const showReminder = () => {
    if (!document.getElementById('pomo-companion').checked) return;
    const r = REMINDERS[reminderIndex++ % REMINDERS.length];
    toast.innerHTML = `<img src="${base}assets/companion/${r.img}" alt="">
      <div><span class="who">✦ JR.Kazeaze</span><h3>${r.title}</h3><p>${r.text}</p></div>
      <button class="btn icon close" type="button" aria-label="Bezárás">${ICONS.close}</button>`;
    toast.querySelector('.close').addEventListener('click', () => toast.classList.remove('show'));
    toast.classList.add('show');
    clearTimeout(toast.hideTimer);
    toast.hideTimer = setTimeout(() => toast.classList.remove('show'), 12000);
  };
  const ring = () => { playSound(sound.value); showReminder(); };

  startBtn.addEventListener('click', () => {
    if (timer) {
      clearTimeout(timer); timer = null;
      startBtn.textContent = 'Indítás'; btn.classList.remove('running');
      return;
    }
    const minutes = Number(document.getElementById('pomo-focus').value);
    timer = setTimeout(() => { timer = null; btn.classList.remove('running'); startBtn.textContent = 'Indítás'; ring(); }, minutes * 60_000);
    startBtn.textContent = 'Leállítás'; btn.classList.add('running');
  });
  document.getElementById('pomo-test-sound').addEventListener('click', () => playSound(sound.value));
  document.getElementById('pomo-preview').addEventListener('click', () => { panel.classList.remove('open'); ring(); });
}

let audioContext;
function playSound(kind) {
  if (kind === 'off') return;
  audioContext ||= new AudioContext();
  const patterns = {
    chime: [[880, 0, .5, 'sine'], [1320, .18, .6, 'sine']],
    arcade: [[523, 0, .09, 'square'], [659, .1, .09, 'square'], [784, .2, .09, 'square'], [1047, .3, .2, 'square']],
    soft: [[440, 0, .25, 'triangle']],
  };
  const now = audioContext.currentTime;
  for (const [freq, at, len, type] of patterns[kind]) {
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, now + at);
    gain.gain.exponentialRampToValueAtTime(type === 'square' ? 0.05 : 0.18, now + at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + at + len);
    osc.connect(gain).connect(audioContext.destination);
    osc.start(now + at); osc.stop(now + at + len + 0.05);
  }
}

/* ---------- Scroll story (burndown) ---------- */
function initStory() {
  document.querySelectorAll('.story').forEach((story) => {
    const steps = [...story.querySelectorAll('.story-step')];
    const dots = story.querySelector('.story-dots');
    dots.innerHTML = steps.map(() => '<i></i>').join('');
    let current = -1;
    const setStep = (i) => {
      if (i === current) return;
      current = i;
      steps.forEach((s, k) => s.classList.toggle('active', k === i));
      [...dots.children].forEach((d, k) => d.classList.toggle('on', k <= i));
      story.dispatchEvent(new CustomEvent('step', { detail: i }));
    };
    const observer = new IntersectionObserver((entries) => {
      if (story.classList.contains('manual')) return;
      entries.forEach((e) => { if (e.isIntersecting) setStep(steps.indexOf(e.target)); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach((s) => observer.observe(s));

    const toggle = story.querySelector('.story-mode');
    const prev = story.querySelector('.story-prev');
    const next = story.querySelector('.story-next');
    toggle.addEventListener('click', () => {
      const manual = story.classList.toggle('manual');
      toggle.textContent = manual ? 'Görgetős mód' : 'Léptetés kézzel';
      prev.hidden = next.hidden = !manual;
      if (manual) setStep(Math.max(current, 0));
    });
    prev.addEventListener('click', () => setStep(Math.max(0, current - 1)));
    next.addEventListener('click', () => setStep(Math.min(steps.length - 1, current + 1)));

    story.addEventListener('step', (e) => drawBurndown(story, e.detail));
    setStep(0);
  });
}

function drawBurndown(story, step) {
  const svg = story.querySelector('svg.chart');
  const days = [16, 12, 15, 8, 0];
  const x = (d) => 60 + d * 120;
  const y = (v) => 330 - v * 17;
  const shown = Math.min(step, 4);
  const pts = days.slice(0, shown + 1).map((v, d) => `${x(d)},${y(v)}`).join(' ');
  svg.querySelector('.actual').setAttribute('points', pts);
  svg.querySelectorAll('.pt').forEach((p, d) => p.classList.toggle('hide', d > shown));
  svg.querySelectorAll('[data-step]').forEach((el) => {
    const [from, to] = el.dataset.step.split('-').map(Number);
    el.classList.toggle('hide', step < from || step > (to ?? 99));
  });
}

/* ---------- Glossary filter ---------- */
function initGlossary() {
  const input = document.getElementById('g-filter');
  if (!input) return;
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
  const entries = [...document.querySelectorAll('.g-entry')];
  const chips = [...document.querySelectorAll('.chips .chip')];
  let topic = 'all';
  const apply = () => {
    const q = norm(input.value);
    entries.forEach((el) => {
      const okText = !q || norm(el.textContent).includes(q);
      const okTopic = topic === 'all' || el.dataset.topic === topic;
      el.hidden = !(okText && okTopic);
    });
    document.querySelectorAll('.g-section').forEach((sec) => { sec.hidden = !sec.querySelector('.g-entry:not([hidden])'); });
  };
  input.addEventListener('input', apply);
  chips.forEach((chip) => chip.addEventListener('click', () => {
    topic = chip.dataset.topic;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    apply();
  }));
}

renderShell();
bindThemeToggle();
initPomodoro();
initTerms();
initSearch();
initScrollSpy();
initStory();
initGlossary();
