(() => {
'use strict';
const D = window.FUDE_DATA;
const app = document.getElementById('app');
const DAY = 864e5;

/* ---------- estado ---------- */
const KEY = 'shodo.v1';
const DEFAULTS = { theme: 'auto', speed: 1, nums: true, strict: 'normal', goal: 20, sound: true };
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { S = {}; }
S.prog = S.prog || {}; S.days = S.days || {};
S.settings = Object.assign({}, DEFAULTS, S.settings || {});
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const today = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/* ---------- índices ---------- */
const KANA = {}, DECKS = {};
for (const script of ['hiragana', 'katakana']) {
  const tabs = D.kana[script];
  for (const tab of Object.keys(tabs)) {
    const list = [];
    tabs[tab].forEach(row => row.forEach(c => { if (c) { KANA[c[0]] = { ch: c[0], rom: c[1], script }; list.push(c[0]); } }));
    DECKS[`${script}.${tab}`] = list;
  }
  DECKS[script] = [...DECKS[`${script}.basic`], ...DECKS[`${script}.daku`], ...DECKS[`${script}.yoon`]];
}
const KANJI = {};
D.kanji.forEach(k => { KANJI[k.c] = k; });
DECKS.N5 = D.kanji.filter(k => k.lv === 'N5').map(k => k.c);
DECKS.N4 = D.kanji.filter(k => k.lv === 'N4').map(k => k.c);
const WORDS = {};
D.vocab.forEach((t, ti) => t.w.forEach(w => { WORDS['w:' + w.w] = Object.assign({ theme: ti }, w); }));
DECKS.words = Object.keys(WORDS);

const ROM_NOTE = { 'ぢ': 'la de ち', 'づ': 'la de つ', 'ヂ': 'la de チ', 'ヅ': 'la de ツ', 'を': 'partícula', 'ヲ': 'partícula' };
const isKey = c => !!(KANA[c] || KANJI[c]);
const item = key => {
  if (WORDS[key]) { const w = WORDS[key]; return { type: 'word', key, text: w.w, w }; }
  if (KANJI[key]) return { type: 'kanji', key, text: key, k: KANJI[key] };
  if (KANA[key]) return { type: 'kana', key, text: key, rom: KANA[key].rom, script: KANA[key].script };
  return null;
};

/* ---------- progreso ---------- */
const INTERVALS = [0, 10 * 6e4, DAY, 3 * DAY, 7 * DAY, 21 * DAY];
const P = k => S.prog[k] || { s: 0, n: 0, e: 0, due: 0 };
function record(key, mistakes) {
  const p = Object.assign({}, P(key));
  p.n++; p.e += mistakes;
  if (mistakes === 0) p.s = Math.min(5, p.s + 1);
  else if (mistakes <= 2) p.s = Math.max(1, p.s);
  else p.s = Math.max(0, p.s - 1);
  p.due = Date.now() + INTERVALS[p.s];
  S.prog[key] = p;
  S.days[today()] = (S.days[today()] || 0) + 1;
  save();
}
const learned = k => P(k).n > 0;
const mastered = k => P(k).s >= 3;
const dueIn = keys => keys.filter(k => learned(k) && P(k).due <= Date.now());
function streak() {
  let n = 0; const d = new Date();
  if (!S.days[today(d)]) d.setDate(d.getDate() - 1);
  while (S.days[today(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const ALL_KEYS = () => [...DECKS.hiragana, ...DECKS.katakana, ...DECKS.N5, ...DECKS.N4, ...DECKS.words];

/* ---------- utilidades ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function glyph(ch, cls = '') {
  const st = D.strokes[ch];
  if (!st) return `<span class="glyph-fallback ${cls}">${esc(ch)}</span>`;
  return `<svg class="glyph ${cls}" viewBox="0 0 1024 1024" role="img" aria-label="${esc(ch)}">${st.map(s => s.o.map(d => `<path d="${d}"/>`).join('')).join('')}</svg>`;
}
const glyphs = (str, cls) => [...str].map(c => glyph(c, cls)).join('');
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ICON = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  sound: '<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  check: '<path d="M5 12l5 5L20 7"/>',
  replay: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  hint: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  erase: '<path d="M20 20H8l-5-5 10-10 8 8-6 6"/><path d="M6.5 11.5l6 6"/>',
  play: '<path d="M7 4l12 8-12 8z"/>',
};
const icon = n => `<svg viewBox="0 0 24 24">${ICON[n]}</svg>`;

/* ---------- voz ---------- */
function speak(text) {
  if (!S.settings.sound || !text) return;
  try {
    if (window.FudeAndroid && FudeAndroid.speak) { FudeAndroid.speak(text); return; }
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; u.rate = .85;
      speechSynthesis.speak(u);
    }
  } catch (e) {}
}
const kanjiSay = k => (k.kun !== '—' ? k.kun.split('、')[0] : k.on.split('、')[0]).replace(/[()]/g, '');
const sayFor = it => it.type === 'word' ? it.w.r : it.type === 'kanji' ? kanjiSay(it.k) : it.text;
const haptic = ms => { try { if (window.FudeAndroid && FudeAndroid.vibrate) FudeAndroid.vibrate(ms); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };

/* ---------- tema ---------- */
function applyTheme() {
  const t = S.settings.theme;
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]').content = dark ? '#14120F' : '#F3EEE4';
  try { window.FudeAndroid && FudeAndroid.setDark && FudeAndroid.setDark(dark); } catch (e) {}
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

/* =========================================================
   Writer: animación de trazos + escritura con corrección
   ========================================================= */
let UID = 0;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function resample(pts, n) {
  if (pts.length === 1) return Array(n).fill(pts[0]);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
  const L = cum[cum.length - 1];
  if (L === 0) return Array(n).fill(pts[0]);
  const out = []; let j = 1;
  for (let i = 0; i < n; i++) {
    const t = L * i / (n - 1);
    while (j < pts.length - 1 && cum[j] < t) j++;
    const seg = cum[j] - cum[j - 1] || 1, f = (t - cum[j - 1]) / seg;
    out.push([pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * f, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * f]);
  }
  return out;
}
const pairs = m => { const p = []; for (let i = 0; i < m.length; i += 2) p.push([m[i], m[i + 1]]); return p; };
const medianD = m => { const p = pairs(m); return 'M' + p.map(q => q.join(' ')).join(' L'); };
const avgDist = (A, B) => A.reduce((s, a, i) => s + dist(a, B[i]), 0) / A.length;
const pathLen = p => p.reduce((s, q, i) => i ? s + dist(p[i - 1], q) : 0, 0);

function closestDist(p, poly) {
  let best = Infinity;
  for (let i = 1; i < poly.length; i++) {
    const a = poly[i - 1], b = poly[i], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
    const t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0;
    best = Math.min(best, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy));
  }
  return poly.length === 1 ? dist(p, poly[0]) : best;
}
function normShape(P) {
  const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cy = P.reduce((s, p) => s + p[1], 0) / P.length;
  const r = Math.sqrt(P.reduce((s, p) => s + (p[0] - cx) ** 2 + (p[1] - cy) ** 2, 0) / P.length) || 1;
  return P.map(p => [(p[0] - cx) / r, (p[1] - cy) / r]);
}
function judge(user, median, others = []) {
  const lev = { relajado: 1.3, normal: 1, estricto: .75 }[S.settings.strict] || 1;
  const T = 250 * lev, N = 32;
  const M = pairs(median), Mr = resample(M, N), U = resample(user, N), R = Mr.slice().reverse();
  const lu = pathLen(U), lm = pathLen(Mr);
  // posición: cuánto se separa el trazo de la línea guía
  const near = U.reduce((s, p) => s + closestDist(p, Mr), 0) / N;
  if (near > T) return 'wrong';
  // longitud
  if (lm > 120) {
    if (lu < lm * .4 / lev) return 'short';
    if (lu > lm * 2.3 * lev + 150) return 'long';
  } else if (lu > 420 * lev) return 'long';
  // dirección: extremos y forma, comparados en ambos sentidos
  const ends = A => dist(U[0], A[0]) + dist(U[N - 1], A[N - 1]);
  if (lm > 120 && ends(R) < ends(Mr) * .6 && ends(Mr) > T) return 'reverse';
  if (dist(U[0], Mr[0]) > T * 1.25 || dist(U[N - 1], Mr[N - 1]) > T * 1.25) return 'wrong';
  if (lm > 150 && lu > 60) {
    const shape = avgDist(normShape(U), normShape(Mr));
    if (shape > .75 * lev) return 'wrong';
  }
  // ¿se parece mucho más a otro trazo que aún falta? (trazos paralelos como 三)
  const score = P => { const Q = resample(pairs(P), N); return U.reduce((s, p) => s + closestDist(p, Q), 0) / N + (dist(U[0], Q[0]) + dist(U[N - 1], Q[N - 1])) / 2; };
  const mine = score(median);
  if (others.some(o => score(o) < mine * .6)) return 'wrong';
  return 'ok';
}

class Writer {
  constructor(host, ch, opts) {
    this.ch = ch; this.st = D.strokes[ch] || []; this.o = opts; this.mode = opts.mode;
    this.i = 0; this.miss = 0; this.mistakes = 0; this.token = 0; this.done = false;
    host.innerHTML = `<div class="sheet ${this.mode}">
      <svg viewBox="0 0 1024 1024"><g class="guide"><line x1="512" y1="40" x2="512" y2="984"/><line x1="40" y1="512" x2="984" y2="512"/></g>
      <g class="ghost">${this.st.map(s => s.o.map(d => `<path d="${d}"/>`).join('')).join('')}</g><g class="done"></g><g class="anim"></g><g class="cue"></g><g class="nums"></g></svg>
      <canvas></canvas><div class="stamp"></div></div>`;
    this.sheet = host.firstElementChild;
    const q = s => this.sheet.querySelector(s);
    this.g = { done: q('.done'), anim: q('.anim'), cue: q('.cue'), nums: q('.nums') };
    this.cv = q('canvas'); this.ctx = this.cv.getContext('2d'); this.stamp = q('.stamp');
    this.fit(); this.bind();
    if (this.mode === 'ver') { this.drawNums(true); this.play(); }
    else this.prepare();
  }
  fit() {
    const r = this.sheet.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    this.size = r.width || 300;
    this.cv.width = this.size * dpr; this.cv.height = this.size * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  destroy() { this.token++; this.dead = true; }
  drawNums(all) {
    this.g.nums.innerHTML = '';
    if (!S.settings.nums) return;
    this.st.forEach((s, k) => {
      if (!all && k !== this.i) return;
      const [x, y] = [s.m[0], s.m[1]];
      this.g.nums.insertAdjacentHTML('beforeend', `<circle cx="${x}" cy="${y}" r="34"/><text x="${x}" y="${y + 2}">${k + 1}</text>`);
    });
  }
  prepare() {
    this.g.cue.innerHTML = '';
    if (this.mode === 'trazar' && this.i < this.st.length) {
      const s = this.st[this.i];
      this.drawNums(false);
      this.g.nums.insertAdjacentHTML('afterbegin', S.settings.nums
        ? `<circle class="ring-cue" cx="${s.m[0]}" cy="${s.m[1]}" r="50"/>`
        : `<circle class="dot" cx="${s.m[0]}" cy="${s.m[1]}" r="26"/>`);
    } else this.g.nums.innerHTML = '';
  }
  strokeAnim(k, group, cls, speedMul = 1) {
    const s = this.st[k], tok = this.token, meds = s.p || [s.m];
    const paths = meds.map((m, j) => {
      const id = 'c' + (++UID);
      group.insertAdjacentHTML('beforeend', `<clipPath id="${id}"><path d="${s.o[j] || s.o[0]}"/></clipPath><path class="${cls}" clip-path="url(#${id})" d="${medianD(m)}"/>`);
      const p = group.lastElementChild, L = p.getTotalLength() + 130;
      p.style.strokeDasharray = `${L} ${L}`; p.style.strokeDashoffset = L;
      return [p, L];
    });
    const L0 = pathLen(pairs(s.m)) + 130;
    const dur = Math.max(260, Math.min(1000, L0 * 1.1)) / (S.settings.speed * speedMul);
    return new Promise(res => {
      const t0 = performance.now();
      const tick = now => {
        if (tok !== this.token) return res(false);
        const t = Math.min(1, (now - t0) / dur), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        for (const [p, L] of paths) p.style.strokeDashoffset = L * (1 - e);
        if (t < 1) requestAnimationFrame(tick); else res(true);
      };
      requestAnimationFrame(tick);
    });
  }
  async play() {
    this.token++; const tok = this.token;
    this.g.anim.innerHTML = '';
    for (let k = 0; k < this.st.length; k++) {
      const ok = await this.strokeAnim(k, this.g.anim, 's');
      if (!ok || tok !== this.token) return;
      await new Promise(r => setTimeout(r, 140 / S.settings.speed));
    }
    if (tok === this.token && this.o.onPlayed) this.o.onPlayed();
  }
  async hint(count = true) {
    if (this.done || this.mode === 'ver') return;
    if (count) this.mistakes++;
    this.g.cue.querySelectorAll('path,clipPath').forEach(n => n.remove());
    const tok = this.token;
    await this.strokeAnim(this.i, this.g.cue, 's', .8);
    setTimeout(() => { if (tok === this.token) this.g.cue.querySelectorAll('path,clipPath').forEach(n => n.remove()); }, 700);
  }
  reset() {
    this.token++; this.i = 0; this.miss = 0; this.done = false;
    this.g.done.innerHTML = ''; this.g.anim.innerHTML = ''; this.stamp.className = 'stamp';
    this.clear(); this.prepare();
  }
  clear() { this.cv.classList.remove('fade'); this.ctx.clearRect(0, 0, this.size, this.size); }
  bind() {
    const cv = this.cv;
    let pts = null, last = null, w = 0, pid = null;
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, e.timeStamp]; };
    const ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#1E1B18';
    cv.addEventListener('pointerdown', e => {
      if (this.mode === 'ver' || this.done || pid !== null) return;
      pid = e.pointerId;
      e.preventDefault(); cv.setPointerCapture(e.pointerId);
      clearTimeout(this.fadeT); this.clear();
      const p = pos(e); pts = [p]; last = p; w = this.size * .05;
      this.ctx.fillStyle = ink; this.ctx.beginPath(); this.ctx.arc(p[0], p[1], w / 2, 0, 7); this.ctx.fill();
    });
    cv.addEventListener('pointermove', e => {
      if (!pts || e.pointerId !== pid) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of (evs.length ? evs : [e])) {
        const p = pos(ev), d = dist(p, last);
        if (d < 1.5) continue;
        const v = d / Math.max(1, p[2] - last[2]);
        const target = this.size * .058 * Math.max(.45, 1.12 - v * .22);
        w += (target - w) * .3;
        const c = this.ctx; c.strokeStyle = ink; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(last[0], last[1]); c.lineTo(p[0], p[1]); c.stroke();
        pts.push(p); last = p;
      }
    });
    const end = e => {
      if (!pts || e.pointerId !== pid) return;
      pid = null;
      const u = pts.map(p => [p[0] / this.size * 1024, p[1] / this.size * 1024]); pts = null;
      const s = this.st[this.i];
      // un toque sin querer no cuenta como fallo si el trazo esperado es largo
      if (s && pathLen(u) < 14 && pathLen(pairs(s.m)) > 150) { this.clear(); return; }
      this.evaluate(u);
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', e => { if (e.pointerId === pid) { pid = null; pts = null; this.clear(); } });
  }
  evaluate(u) {
    const s = this.st[this.i]; if (!s) return;
    const verdict = judge(u, s.m, this.st.slice(this.i + 1).map(x => x.m));
    if (verdict === 'ok') {
      this.clear();
      this.g.done.insertAdjacentHTML('beforeend', s.o.map(d => `<path d="${d}"/>`).join(''));
      this.g.cue.querySelectorAll('path,clipPath').forEach(n => n.remove());
      this.i++; this.miss = 0; haptic(8);
      this.o.onFeedback && this.o.onFeedback('ok', this.i, this.st.length);
      if (this.i >= this.st.length) this.finish(); else this.prepare();
      return;
    }
    this.mistakes++; this.miss++; haptic(30);
    const c = this.ctx; c.globalCompositeOperation = 'source-in';
    c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--shu').trim();
    c.fillRect(0, 0, this.size, this.size); c.globalCompositeOperation = 'source-over';
    this.sheet.classList.remove('shake'); void this.sheet.offsetWidth; this.sheet.classList.add('shake');
    requestAnimationFrame(() => this.cv.classList.add('fade'));
    this.fadeT = setTimeout(() => this.clear(), 480);
    this.o.onFeedback && this.o.onFeedback(verdict, this.i, this.st.length);
    if (this.miss >= (this.mode === 'trazar' ? 1 : 2)) this.hint(false);
  }
  finish() {
    this.done = true; this.g.cue.innerHTML = ''; this.g.nums.innerHTML = '';
    const m = this.mistakes, mark = m === 0 ? '優' : m <= 2 ? '良' : '可';
    this.stamp.innerHTML = glyph(mark); this.stamp.classList.add('on');
    this.o.onDone && this.o.onDone(m);
  }
}

/* =========================================================
   Vistas
   ========================================================= */
let current = null; // writer activo
let session = null;
const views = {};
function route() {
  if (current) { current.destroy(); current = null; }
  const h = location.hash.slice(2) || 'home';
  let name, args;
  try { [name, ...args] = h.split('/').map(decodeURIComponent); } catch (e) { name = 'home'; args = []; }
  (views[name] || views.home)(...args);
  window.scrollTo(0, 0);
}
const go = h => { location.hash = h; };
const FLOWS = ['practice', 'result', 'quiz'];
const inFlow = () => FLOWS.includes((location.hash.slice(2) || '').split('/')[0]);
let flowPushed = false;
function enterFlow(h) {
  if (inFlow()) location.replace(h); else { flowPushed = true; go(h); }
}
function exitFlow(ret) {
  if (flowPushed) { flowPushed = false; history.back(); } else location.replace(ret || '#/home');
}
const back = fallback => { if (history.length > 1) history.back(); else go(fallback || '#/home'); };
function render(html) { app.innerHTML = `<div class="view">${html}</div>`; }
const bar = (title, right = '') => `<div class="bar"><button class="icon-btn" data-back aria-label="Volver">${icon('back')}</button><h2>${title}</h2>${right}</div>`;

const DECK_META = [
  { id: 'hiragana', name: 'Hiragana', wm: 'あ', keys: () => DECKS.hiragana, go: '#/kana/hiragana/basic' },
  { id: 'katakana', name: 'Katakana', wm: 'ア', keys: () => DECKS.katakana, go: '#/kana/katakana/basic' },
  { id: 'N5', name: 'Kanji N5', wm: '日', keys: () => DECKS.N5, go: '#/kanji/N5' },
  { id: 'N4', name: 'Kanji N4', wm: '海', keys: () => DECKS.N4, go: '#/kanji/N4' },
  { id: 'words', name: 'Palabras', wm: '語', keys: () => DECKS.words, go: '#/words', full: true },
];

views.home = () => {
  const n = S.days[today()] || 0, goal = S.settings.goal, pct = Math.min(1, n / goal);
  const due = dueIn(ALL_KEYS()), st = streak(), C = 2 * Math.PI * 40;
  const anyLearned = ALL_KEYS().some(learned);
  render(`
  <header class="top"><div class="seal">${glyph('書')}</div><div class="grow"><h1>Shodō</h1><p>Escritura japonesa a mano</p></div>
    <button class="icon-btn" data-go="#/settings" aria-label="Ajustes">${icon('gear')}</button></header>
  <section class="today">
    <div class="ring"><svg viewBox="0 0 92 92"><circle class="bg" cx="46" cy="46" r="40"/><circle class="fg" cx="46" cy="46" r="40" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}"/></svg>
      <b><span>${n}<small>de ${goal}</small></span></b></div>
    <div class="meta"><h3>${n >= goal ? 'Meta cumplida' : n ? 'Sigue así' : 'Hoy aún no has escrito'}</h3>
      <div class="streak">${st ? `Racha de ${st} ${st === 1 ? 'día' : 'días'}` : 'Empieza una racha hoy'}</div>
      ${due.length ? `<button class="btn shu" data-act="review">Repasar · ${due.length}</button>`
        : `<button class="btn primary" data-act="learn">${anyLearned ? 'Aprender algo nuevo' : 'Empezar con あ'}</button>`}
    </div>
  </section>
  <div class="section-title">Practicar</div>
  <section class="decks">${DECK_META.map(d => {
    const ks = d.keys(), m = ks.filter(mastered).length;
    return `<button class="deck ${d.full ? 'full' : ''}" data-go="${d.go}"><span class="wm">${glyph(d.wm)}</span>
      <h4>${d.name}</h4><span>${m} de ${ks.length} dominados</span><div class="meter"><i style="width:${(m / ks.length * 100).toFixed(1)}%"></i></div></button>`;
  }).join('')}</section>`);
  app.querySelector('[data-act=review]')?.addEventListener('click', () => startSession(shuffle(due).slice(0, 15), '#/home'));
  app.querySelector('[data-act=learn]')?.addEventListener('click', () => {
    for (const d of ['hiragana', 'katakana', 'N5', 'N4']) {
      const nw = DECKS[d].filter(k => !learned(k));
      if (nw.length) return startSession(nw.slice(0, 5), '#/home');
    }
    startSession(shuffle(ALL_KEYS()).slice(0, 10), '#/home');
  });
};

function deckActions(keys, quizKind) {
  const nw = keys.filter(k => !learned(k)), due = dueIn(keys);
  const weak = keys.filter(learned).sort((a, b) => P(a).s - P(b).s).slice(0, 10);
  return {
    html: `<div class="dock">
      <button class="btn primary" data-act="new" ${nw.length ? '' : 'disabled'}>${nw.length ? `Aprender ${Math.min(5, nw.length)}` : 'Todo visto'}</button>
      <button class="btn ghost" data-act="rev" ${due.length || weak.length ? '' : 'disabled'}>Repasar${due.length ? ' · ' + due.length : ''}</button>
      <button class="btn ghost" data-act="quiz">Reconocer</button></div>`,
    bind() {
      app.querySelector('[data-act=new]').onclick = () => startSession(nw.slice(0, 5));
      app.querySelector('[data-act=rev]').onclick = () => startSession(due.length ? shuffle(due).slice(0, 15) : weak);
      app.querySelector('[data-act=quiz]').onclick = () => startQuiz(keys, quizKind);
    }
  };
}
const lvClass = k => { const s = P(k).s; return learned(k) ? 'lv' + Math.max(1, s) : ''; };
const LEGEND = `<div class="legend"><span><i class="lv1"></i>Aprendiendo</span><span><i class="lv3"></i>Afianzando</span><span><i class="lv5"></i>Dominado</span></div>`;

views.kana = (script = 'hiragana', tab = 'basic') => {
  if (!D.kana[script] || !D.kana[script][tab]) return location.replace('#/home');
  const rows = D.kana[script][tab], keys = DECKS[`${script}.${tab}`];
  const tabs = [['basic', 'Básicos'], ['daku', 'Dakuten'], ['yoon', 'Combinados']];
  const act = deckActions(keys, 'kana');
  render(`${bar(script === 'hiragana' ? 'Hiragana' : 'Katakana')}
    <div class="seg">${tabs.map(([t, l]) => `<button class="${t === tab ? 'on' : ''}" data-replace="#/kana/${script}/${t}">${l}</button>`).join('')}</div>
    <div class="kgrid ${tab === 'yoon' ? 'y3' : ''}">${rows.map(r => r.map(c => c
      ? `<button class="cell" data-go="#/char/${encodeURIComponent(c[0])}/${script}.${tab}"><span class="g">${glyphs(c[0])}</span><small>${c[1]}</small><i class="lv ${lvClass(c[0])}"></i></button>`
      : `<div class="cell empty"></div>`).join('')).join('')}</div>
    ${LEGEND}${act.html}`);
  act.bind();
};

views.kanji = (lv = 'N5') => {
  if (!DECKS[lv] || !/^N[45]$/.test(lv)) return location.replace('#/home');
  const keys = DECKS[lv], act = deckActions(keys, 'kanji');
  render(`${bar('Kanji')}
    <div class="seg">${['N5', 'N4'].map(l => `<button class="${l === lv ? 'on' : ''}" data-replace="#/kanji/${l}">JLPT ${l} · ${DECKS[l].length}</button>`).join('')}</div>
    <div class="kgrid">${keys.map(k => `<button class="cell" data-go="#/char/${encodeURIComponent(k)}/${lv}"><span class="g">${glyph(k)}</span><small>${esc(KANJI[k].m.split(',')[0])}</small><i class="lv ${lvClass(k)}"></i></button>`).join('')}</div>
    ${LEGEND}${act.html}`);
  act.bind();
};

views.words = () => {
  render(`${bar('Palabras')}
    ${D.vocab.map((t, i) => {
      const ks = t.w.map(w => 'w:' + w.w), m = ks.filter(mastered).length;
      return `<button class="theme" data-theme="${i}"><span class="sample">${glyphs(t.w[0].w.slice(0, 2))}</span>
        <span class="grow"><b>${esc(t.t)}</b><span>${t.w.length} palabras · ${m} dominadas</span><div class="meter"><i style="width:${m / ks.length * 100}%"></i></div></span></button>`;
    }).join('')}`);
  app.querySelectorAll('[data-theme]').forEach(b => b.onclick = () => {
    const t = D.vocab[+b.dataset.theme];
    startSession(t.w.map(w => 'w:' + w.w));
  });
};

views.char = (key, deckId) => {
  const it = item(key); if (!it) return location.replace('#/home');
  const list = DECKS[deckId] || [key], idx = list.indexOf(key);
  const prev = list[idx - 1], next = list[idx + 1];
  const info = it.type === 'kanji'
    ? `<div class="info full"><em>Significado</em><b>${esc(it.k.m)}</b></div>
       <div class="info"><em>On'yomi</em><b>${esc(it.k.on)}</b></div><div class="info"><em>Kun'yomi</em><b>${esc(it.k.kun)}</b></div>`
    : `<div class="info"><em>Lectura</em><b>${it.rom}</b></div><div class="info"><em>Trazos</em><b>${[...it.text].reduce((s, c) => s + (D.strokes[c] || []).length, 0)}</b></div>`;
  const p = P(key);
  render(`${bar(it.type === 'kanji' ? 'Kanji ' + it.k.lv : (it.script === 'hiragana' ? 'Hiragana' : 'Katakana'), `<button class="icon-btn" data-act="say">${icon('sound')}</button>`)}
    <div id="w"></div>
    <div class="detail-info">${info}<div class="info full"><em>Tu progreso</em><b>${p.n ? `${p.n} ${p.n === 1 ? 'vez' : 'veces'} · nivel ${p.s}/5` : 'Sin practicar'}</b></div></div>
    <button class="btn primary wide" data-act="practice">Practicar</button>
    <div class="nav-row" style="margin-top:10px">
      <button class="btn ghost" data-act="replay">${icon('replay')} Repetir</button>
      ${prev ? `<button class="btn ghost" data-replace="#/char/${encodeURIComponent(prev)}/${deckId}">‹ ${glyphs(prev)}</button>` : ''}
      ${next ? `<button class="btn ghost" data-replace="#/char/${encodeURIComponent(next)}/${deckId}">${glyphs(next)} ›</button>` : ''}
    </div>`);
  // combinados (きゃ): se animan los caracteres uno tras otro
  const host = app.querySelector('#w'); let ci = 0;
  const show = () => { current = new Writer(host, [...it.text][ci], { mode: 'ver', onPlayed: () => { if (it.text.length > 1) setTimeout(() => { if (current && !current.dead) { ci = (ci + 1) % it.text.length; current.destroy(); show(); } }, 700); } }); };
  show();
  app.querySelector('[data-act=replay]').onclick = () => { ci = 0; current.destroy(); show(); };
  app.querySelector('[data-act=say]').onclick = () => speak(sayFor(it));
  app.querySelector('[data-act=practice]').onclick = () => startSession([key], null, true);
  speak(sayFor(it));
};

/* ---------- sesión de escritura ---------- */
function startSession(keys, ret, forceFull) {
  const items = keys.map(item).filter(Boolean).map(it => {
    const fresh = forceFull || !learned(it.key);
    it.steps = it.type === 'word' ? ['memoria'] : fresh ? ['ver', 'trazar', 'memoria'] : ['memoria'];
    return it;
  });
  if (!items.length) return;
  session = { items, i: 0, step: 0, ci: 0, mist: 0, results: [], ret: ret || (inFlow() ? (session || quiz || {}).ret : location.hash) || '#/home' };
  enterFlow('#/practice');
}

const STEP_NAMES = { ver: 'Observa', trazar: 'Calca', memoria: 'De memoria' };
const FEED = {
  ok: (i, n) => i >= n ? '' : `Bien · trazo ${i + 1} de ${n}`,
  reverse: () => 'Ese trazo va en la otra dirección',
  short: () => 'Te has quedado corto',
  long: () => 'Demasiado largo',
  wrong: () => 'No es ese trazo, mira la pista',
};

views.practice = () => {
  if (!session) return location.replace('#/home');
  const s = session, it = s.items[s.i], chars = [...it.text];
  let step = it.steps[s.step];
  // en palabras, los caracteres que aún no has aprendido se calcan en vez de escribirse de memoria
  if (it.type === 'word' && step === 'memoria' && isKey(chars[s.ci]) && !learned(chars[s.ci])) step = 'trazar';
  const nStrokes = (D.strokes[chars[s.ci]] || []).length;
  const totalSteps = s.items.reduce((a, x) => a + x.steps.length, 0);
  const doneSteps = s.items.slice(0, s.i).reduce((a, x) => a + x.steps.length, 0) + s.step;
  const writing = step !== 'ver';
  let prompt;
  if (it.type === 'kana') prompt = `<div class="rom">${it.rom}</div><div class="reads">${it.script}${[...it.text].map(c => ROM_NOTE[c] ? ` · ${ROM_NOTE[c]}` : '').join('')}</div>`;
  else if (it.type === 'kanji') prompt = `<div class="mean">${esc(it.k.m)}</div><div class="reads"><em>ON</em>${esc(it.k.on)}<em>KUN</em>${esc(it.k.kun)}</div>`;
  else prompt = `<div class="mean">${esc(it.w.m)}</div><div class="reads">${esc(it.w.ro)}${it.w.r !== it.w.w ? ` · ${esc(it.w.r)}` : ''}</div>`;
  const cells = chars.length > 1 ? `<div class="cells">${chars.map((c, i) => `<i class="${i === s.ci ? 'cur' : ''}">${i < s.ci ? glyph(c) : ''}</i>`).join('')}</div>` : '';
  render(`<div class="pv"><header class="pbar"><button class="icon-btn" data-act="quit" aria-label="Salir">${icon('close')}</button>
      <div class="track"><i style="width:${doneSteps / totalSteps * 100}%"></i></div><span>${s.i + 1}/${s.items.length}</span></header>
    <section class="prompt"><div class="step"><b>${STEP_NAMES[step]}</b></div>${prompt}${cells}</section>
    <div id="w"></div>
    <p class="feedback" id="fb">${step === 'ver' ? 'Fíjate en el orden y la dirección' : step === 'trazar' ? `Empieza en la marca roja · ${nStrokes} ${nStrokes === 1 ? 'trazo' : 'trazos'}` : `Escríbelo sin guía · ${nStrokes} ${nStrokes === 1 ? 'trazo' : 'trazos'}`}</p>
    <footer class="tools">
      ${writing ? `<button class="tool" data-act="hint"><span>${icon('hint')}</span>Pista</button>
        <button class="tool" data-act="reset"><span>${icon('erase')}</span>Borrar</button>`
        : `<button class="tool" data-act="replay"><span>${icon('replay')}</span>Repetir</button>`}
      <button class="tool" data-act="say"><span>${icon('sound')}</span>Escuchar</button>
      ${writing ? '' : `<button class="btn primary" data-act="next" style="margin-left:6px">Ahora tú</button>`}
    </footer></div>`);
  const fb = app.querySelector('#fb');
  const writer = current = new Writer(app.querySelector('#w'), chars[s.ci], {
    mode: step,
    onFeedback: (v, i, n) => { fb.textContent = FEED[v](i, n); fb.className = 'feedback ' + (v === 'ok' ? 'good' : 'bad'); },
    onPlayed: () => { if (chars.length > 1 && s.ci < chars.length - 1) setTimeout(() => { if (current === writer) { s.ci++; route(); } }, 500); },
    onDone: m => {
      s.mist += m; fb.textContent = m === 0 ? 'Perfecto' : m <= 2 ? 'Bien hecho' : 'Hecho, repásalo luego'; fb.className = 'feedback good';
      setTimeout(() => { if (current === writer) advance(); }, 950);
    },
  });
  if (s.step === 0 && s.ci === 0) speak(sayFor(it));
  const on = (a, f) => { const b = app.querySelector(`[data-act=${a}]`); if (b) b.onclick = f; };
  on('quit', () => { session = null; exitFlow(s.ret); });
  on('hint', () => writer.hint(true));
  on('reset', () => { s.mist += writer.mistakes; writer.mistakes = 0; writer.reset(); });
  on('replay', () => { s.ci = 0; route(); });
  on('say', () => speak(sayFor(it)));
  on('next', () => { s.ci = 0; s.step++; route(); });
};

function advance() {
  const s = session, it = s.items[s.i], chars = [...it.text], step = it.steps[s.step];
  if (s.ci < chars.length - 1) { s.ci++; return route(); }
  s.ci = 0;
  if (step === 'memoria') {
    record(it.key, s.mist);
    s.results.push({ key: it.key, text: it.text, m: s.mist });
  }
  s.mist = 0; s.step++;
  if (s.step >= it.steps.length) { s.step = 0; s.i++; }
  if (s.i >= s.items.length) { location.replace('#/result'); return; }
  route();
}

views.result = () => {
  if (!session) return location.replace('#/home');
  const r = session.results, perfect = r.filter(x => x.m === 0).length;
  const acc = r.length ? Math.round(perfect / r.length * 100) : 100;
  const missed = r.filter(x => x.m > 2);
  const mark = acc >= 90 ? '優' : acc >= 60 ? '良' : '可';
  const ret = session.ret;
  render(`<section class="result"><div class="bigstamp">${glyph(mark)}</div>
    <h2>${acc >= 90 ? 'Trazo impecable' : acc >= 60 ? 'Buen trabajo' : 'Sigue practicando'}</h2>
    <p>${r.length} ${r.length === 1 ? 'elemento escrito' : 'elementos escritos'} de memoria</p>
    <div class="stats"><div><b>${acc}%</b><span>a la primera</span></div><div><b>${S.days[today()] || 0}</b><span>hoy</span></div><div><b>${streak()}</b><span>días seguidos</span></div></div>
    ${missed.length ? `<div class="section-title" style="margin-top:0">Para repasar</div><div class="missed">${missed.map(x => `<i>${glyphs(x.text)}</i>`).join('')}</div>` : ''}
    <div class="col">${missed.length ? `<button class="btn shu" data-act="again">Repetir los difíciles</button>` : ''}
      <button class="btn primary" data-act="done">Continuar</button></div></section>`);
  const keys = missed.map(x => x.key);
  app.querySelector('[data-act=again]')?.addEventListener('click', () => startSession(keys, ret));
  app.querySelector('[data-act=done]').onclick = () => { session = null; exitFlow(ret); };
};

/* ---------- quiz de reconocimiento ---------- */
let quiz = null;
function startQuiz(keys, kind) {
  const pool = keys.length >= 4 ? keys : ALL_KEYS().filter(k => KANA[k]);
  quiz = { qs: shuffle(pool).slice(0, 10), i: 0, ok: 0, kind, pool, wrong: [], ret: location.hash };
  enterFlow('#/quiz');
}
const answerOf = k => KANA[k] ? KANA[k].rom : KANJI[k].m.split(',')[0];
views.quiz = () => {
  if (!quiz) return location.replace('#/home');
  const q = quiz, k = q.qs[q.i];
  if (!k) {
    const acc = Math.round(q.ok / q.qs.length * 100);
    render(`<section class="result"><div class="bigstamp">${glyph(acc >= 90 ? '優' : acc >= 60 ? '良' : '可')}</div>
      <h2>${q.ok} de ${q.qs.length}</h2><p>Reconocimiento</p>
      ${q.wrong.length ? `<div class="missed">${q.wrong.map(x => `<i>${glyphs(x)}</i>`).join('')}</div>` : ''}
      <div class="col">${q.wrong.length ? `<button class="btn shu" data-act="write">Escribir los fallados</button>` : ''}
      <button class="btn primary" data-act="done">Continuar</button></div></section>`);
    app.querySelector('[data-act=write]')?.addEventListener('click', () => startSession(q.wrong, q.ret));
    app.querySelector('[data-act=done]').onclick = () => { quiz = null; exitFlow(q.ret); };
    return;
  }
  const right = answerOf(k);
  const opts = shuffle([right, ...shuffle(q.pool.filter(x => x !== k).map(answerOf).filter(a => a !== right)).filter((a, i, arr) => arr.indexOf(a) === i).slice(0, 3)]);
  render(`<header class="pbar"><button class="icon-btn" data-act="quit">${icon('close')}</button>
      <div class="track"><i style="width:${q.i / q.qs.length * 100}%"></i></div><span>${q.i + 1}/${q.qs.length}</span></header>
    <div class="step" style="display:flex;justify-content:center;margin:6px 0 12px"><b>¿Qué es?</b></div>
    <div class="qcard">${glyphs(k)}</div>
    <div class="opts">${opts.map(o => `<button class="opt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`);
  app.querySelector('[data-act=quit]').onclick = () => { quiz = null; exitFlow(q.ret); };
  app.querySelectorAll('.opt').forEach(b => b.onclick = () => {
    if (q.locked) return; q.locked = true;
    const at = q.i;
    const good = b.dataset.o === right;
    if (good) q.ok++; else q.wrong.push(k);
    app.querySelectorAll('.opt').forEach(x => { if (x.dataset.o === right) x.classList.add('ok'); else if (x === b) x.classList.add('no'); });
    haptic(good ? 8 : 30); speak(KANA[k] ? k : kanjiSay(KANJI[k]));
    setTimeout(() => { if (quiz !== q || q.i !== at || !location.hash.startsWith('#/quiz')) return; q.locked = false; q.i++; route(); }, good ? 650 : 1300);
  });
};

/* ---------- ajustes ---------- */
views.settings = () => {
  const st = S.settings;
  const seg = (key, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${String(st[key]) === String(v) ? 'on' : ''}" data-set="${key}" data-v="${v}">${l}</button>`).join('')}</div>`;
  const sw = key => `<button class="switch ${st[key] ? 'on' : ''}" data-toggle="${key}" aria-label="${key}"></button>`;
  render(`${bar('Ajustes')}
    <div class="set">
      <div class="row"><label>Tema</label>${seg('theme', [['auto', 'Auto'], ['light', 'Papel'], ['dark', 'Sumi']])}</div>
      <div class="row"><label>Corrección<small>Cuánto se parece tu trazo</small></label>${seg('strict', [['relajado', 'Suave'], ['normal', 'Normal'], ['estricto', 'Estricta']])}</div>
      <div class="row"><label>Velocidad de animación</label>${seg('speed', [[0.6, 'Lenta'], [1, 'Normal'], [1.6, 'Rápida']])}</div>
      <div class="row"><label>Meta diaria</label>${seg('goal', [[10, '10'], [20, '20'], [40, '40']])}</div>
    </div>
    <div class="set">
      <div class="row"><label>Números de trazo</label>${sw('nums')}</div>
      <div class="row"><label>Pronunciación<small>Voz japonesa del sistema</small></label>${sw('sound')}</div>
    </div>
    <div class="set"><button class="danger" data-act="wipe">Borrar todo el progreso</button></div>
    <p class="credits">Shodō · sin anuncios, sin cuentas, sin internet.<br>Trazos de AnimCJK © FM-SH, licencia LGPL-3.0.<br>Contenido y diseño propios.</p>`);
  app.querySelectorAll('[data-set]').forEach(b => b.onclick = () => {
    const k = b.dataset.set, v = b.dataset.v; st[k] = isNaN(+v) ? v : +v; save();
    if (k === 'theme') applyTheme(); location.replace('#/settings'); route();
  });
  app.querySelectorAll('[data-toggle]').forEach(b => b.onclick = () => { st[b.dataset.toggle] = !st[b.dataset.toggle]; save(); b.classList.toggle('on'); });
  let confirming = false;
  app.querySelector('[data-act=wipe]').onclick = e => {
    if (confirming) { S.prog = {}; S.days = {}; save(); back(); return; }
    confirming = true; e.currentTarget.textContent = 'Pulsa otra vez para confirmar';
  };
};

/* ---------- navegación ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-go],[data-replace],[data-back]');
  if (!t) return;
  if (t.dataset.back !== undefined) return back();
  if (t.dataset.replace) { location.replace(t.dataset.replace); return; }
  go(t.dataset.go);
});
window.addEventListener('hashchange', route);
window.addEventListener('resize', () => { if (current && current.mode !== 'ver') current.fit(); });
window.FudeBack = () => { // llamado por Android al pulsar atrás
  const h = location.hash.slice(2) || 'home';
  if (h === 'home') return false;
  history.back(); return true;
};
applyTheme();
route();
})();
