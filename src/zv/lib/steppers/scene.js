import { layoutPanel, panelKey, util } from './engine.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const PADDING = 10;
// Natural size of a drawing unit, and how far a wide drawing may shrink before it scrolls instead.
const SCALE = 1.15;
const MIN_SCALE = 0.72;
const TWEENED = new Set(['x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'width', 'height', 'tx', 'ty', 'rx']);

/** Lays out every frame, with one viewBox per panel so the drawing keeps its place while stepping. */
export function layoutFrames(frames) {
  const boxes = {};
  const layouts = frames.map(frame => frame.scene.map((panel, i) => {
    const layout = layoutPanel(panel);
    if (layout.bb) {
      const key = panelKey(panel, i), box = boxes[key], bb = layout.bb;
      boxes[key] = box
        ? { x0: Math.min(box.x0, bb.x0), y0: Math.min(box.y0, bb.y0), x1: Math.max(box.x1, bb.x1), y1: Math.max(box.y1, bb.y1) }
        : { ...bb };
    }
    return layout;
  }));
  return { layouts, boxes };
}

function svgFrame(panel, box) {
  const width = Math.max(10, box.x1 - box.x0 + 2 * PADDING), height = Math.max(10, box.y1 - box.y0 + 2 * PADDING);
  const scale = SCALE * (panel.scale || 1);
  return {
    viewBox: [box.x0 - PADDING, box.y0 - PADDING, width, height].map(n => n.toFixed(1)).join(' '),
    width: (width * scale).toFixed(0),
    style: `min-width:${Math.min(width * scale, width * MIN_SCALE).toFixed(0)}px`,
    'aria-label': panel.title || 'Az algoritmus aktuális állapota',
  };
}

/* ---------- Static markup of one frame, for the prerendered page ---------- */
function nodeMarkup(node) {
  if (!node) return '';
  const { tx, ty, ...attributes } = node.a || {};
  if (tx !== undefined || ty !== undefined) attributes.transform = `translate(${tx || 0},${ty || 0})`;
  const list = Object.entries(attributes).filter(([, value]) => value !== null && value !== undefined)
    .map(([name, value]) => ` ${name}="${util.esc(value)}"`).join('');
  const content = node.raw ?? (node.x !== undefined ? util.esc(node.x) : (node.c || []).map(nodeMarkup).join(''));
  return `<${node.t}${list}>${content}</${node.t}>`;
}

export function sceneMarkup(scene, layouts, boxes) {
  return scene.map((panel, i) => {
    const title = panel.title ? `<div class="stepper-panel-title">${util.esc(panel.title)}</div>` : '';
    const lineBreak = panel.br && i > 0 ? '<div class="stepper-break"></div>' : '';
    if (panel.type === 'text') return `${lineBreak}<div class="stepper-panel">${title}<div class="stepper-text">${layouts[i].html}</div></div>`;
    const attributes = Object.entries(svgFrame(panel, boxes[panelKey(panel, i)])).map(([name, value]) => ` ${name}="${util.esc(value)}"`).join('');
    return `${lineBreak}<div class="stepper-panel">${title}<svg role="img"${attributes}><g>${layouts[i].vn.map(nodeMarkup).join('')}</g></svg></div>`;
  }).join('');
}

/* ---------- Live scene: keyed patching, so elements glide to their next place ---------- */
export function createScene(host) {
  let tweens = [], request = 0;

  function setAttribute(element, name, value) {
    if (name === 'tx' || name === 'ty') {
      element[`__${name}`] = value;
      element.setAttribute('transform', `translate(${(element.__tx || 0).toFixed(2)},${(element.__ty || 0).toFixed(2)})`);
    } else element.setAttribute(name, typeof value === 'number' ? +value.toFixed(2) : value);
  }

  function finish() {
    cancelAnimationFrame(request);
    tweens.forEach(tween => setAttribute(tween.element, tween.name, tween.to));
    tweens = [];
  }

  function start(duration) {
    if (!tweens.length) return;
    const began = performance.now();
    request = requestAnimationFrame(function tick(now) {
      const t = Math.max(0, Math.min(1, (now - began) / duration));
      const eased = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
      tweens.forEach(tween => setAttribute(tween.element, tween.name, tween.from + (tween.to - tween.from) * eased));
      if (t < 1) request = requestAnimationFrame(tick);
      else tweens = [];
    });
  }

  function update(element, node, isNew, animate) {
    const next = node.a || {}, previous = element.__attributes;
    for (const [name, value] of Object.entries(next)) {
      if (value === null || value === undefined) continue;
      if (TWEENED.has(name) && typeof value === 'number') {
        const from = isNew ? null : name === 'tx' || name === 'ty' ? element[`__${name}`] || 0 : parseFloat(element.getAttribute(name));
        if (animate && Number.isFinite(from) && Math.abs(from - value) > 0.01) tweens.push({ element, name, from, to: value });
        else setAttribute(element, name, value);
      } else if (previous[name] !== value) element.setAttribute(name, value);
    }
    for (const name of Object.keys(previous)) {
      if ((next[name] === null || next[name] === undefined) && name !== 'tx' && name !== 'ty') element.removeAttribute(name);
    }
    element.__attributes = next;
    if (node.raw !== undefined) {
      if (element.__raw !== node.raw) element.innerHTML = element.__raw = node.raw;
    } else if (node.x !== undefined && node.x !== null) {
      if (element.textContent !== node.x) element.textContent = node.x;
    } else if (node.c) patch(element, node.c, animate);
    else if (node.t !== 'g') element.textContent = '';
  }

  function patch(parent, nodes, animate) {
    const old = new Map([...parent.childNodes].filter(child => !child.__leaving).map(child => [child.__key, child]));
    let previous = null;
    nodes.forEach((node, i) => {
      if (!node) return;
      const key = node.k !== undefined && node.k !== null ? `k${node.k}` : `#${i}${node.t}`;
      let element = old.get(key);
      old.delete(key);
      if (element && element.localName !== node.t) { element.remove(); element = null; }
      const isNew = !element;
      if (isNew) {
        element = document.createElementNS(SVG_NS, node.t);
        element.__key = key;
        element.__attributes = {};
      }
      update(element, node, isNew, animate);
      const place = previous ? previous.nextSibling : parent.firstChild;
      if (element !== place) parent.insertBefore(element, place);
      previous = element;
      if (isNew && animate && node.t === 'g') element.animate([{ opacity: 0 }, { opacity: 1 }], 300);
    });
    old.forEach(element => {
      if (!animate || element.localName !== 'g') { element.remove(); return; }
      element.__leaving = true;
      element.animate([{ opacity: 1 }, { opacity: 0 }], 250).finished.then(() => element.remove(), () => element.remove());
    });
  }

  function createPanel(panel, key) {
    const element = document.createElement('div');
    element.className = 'stepper-panel';
    element.__key = key;
    element.__type = panel.type;
    const title = document.createElement('div');
    title.className = 'stepper-panel-title';
    const body = panel.type === 'text' ? document.createElement('div') : document.createElementNS(SVG_NS, 'svg');
    if (panel.type === 'text') body.className = 'stepper-text';
    else {
      body.setAttribute('role', 'img');
      body.append(document.createElementNS(SVG_NS, 'g'));
    }
    element.append(title, body);
    return element;
  }

  host.replaceChildren();
  return {
    finish,
    render(scene, layouts, boxes, { animate, duration }) {
      finish();
      const existing = new Map([...host.children].map(child => [child.__key, child]));
      const order = [];
      scene.forEach((panel, i) => {
        const key = panelKey(panel, i);
        if (panel.br && i > 0) {
          const lineBreak = existing.get(`br ${key}`) || document.createElement('div');
          lineBreak.className = 'stepper-break';
          lineBreak.__key = `br ${key}`;
          order.push(lineBreak);
        }
        let element = existing.get(key);
        if (!element || element.__type !== panel.type) element = createPanel(panel, key);
        const [title, body] = element.children;
        title.textContent = panel.title || '';
        title.hidden = !panel.title;
        if (panel.type === 'text') {
          if (body.__html !== layouts[i].html) body.innerHTML = body.__html = layouts[i].html;
        } else {
          Object.entries(svgFrame(panel, boxes[key])).forEach(([name, value]) => body.setAttribute(name, value));
          patch(body.firstChild, layouts[i].vn, animate);
        }
        order.push(element);
      });
      existing.forEach(element => { if (!order.includes(element)) element.remove(); });
      order.forEach((element, i) => { if (host.children[i] !== element) host.insertBefore(element, host.children[i] || null); });
      start(duration);
    },
  };
}
