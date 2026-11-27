'use strict';
const $ = id => document.getElementById(id), sc = $('scene'), g = sc.getContext('2d');
const B = 120, RW = 7, LN = 3.5, SL = 13, TAU = Math.PI * 2, PI = Math.PI;
const S = { mode: 'auto', ag: 'D', on: false, run: false, paused: false, x: LN, y: -70, h: 0, px: LN, py: -70, speed: 0, steer: 0, rpm: 0, gear: 0, clutch: 0, hb: false, belt: false, sL: false, sR: false, haz: false, lights: false, wipers: false, horn: false, score: 100, time: 0, blink: 0, shake: 0, flash: 0, lastL: -99, tSp: 0, tLane: 0, minSp: 99, inZ: false, ent: null };
const keys = {}, cars = [], parts = [], peds = [], cd = {}, done = {};
const CARS = [{ n: 'Мала', acc: 1.3, w: 1.65, l: 3.6, wb: 2.4, st: .75, fuel: 35, cons: .8, ch: 1.1 }, { n: 'Седан', acc: 1, w: 1.8, l: 4.5, wb: 2.7, st: .6, fuel: 50, cons: 1, ch: 1.2 }, { n: 'Джип', acc: .8, w: 1.95, l: 4.7, wb: 2.9, st: .5, fuel: 70, cons: 1.5, ch: 1.5 }];
Object.assign(S, { car: CARS[1], fuel: 50, high: false, dazzle: 0, nextAmb: 50, nextJ: 15, nextP: 1, ambSp: 0, lim: 50 });
const hs = (a, b, c = 0) => { const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return n - Math.floor(n); };
const K = { 1: 130, 2: 75, 3: 52, 4: 39, 5: 31, R: 110 }, AC_ = { 1: 14, 2: 9, 3: 6, 4: 4.5, 5: 3.5, R: 6 };
const angd = (a, b) => ((a - b + PI) % TAU + TAU) % TAU - PI;
/* типи авто: w,l,b(верх кузова),t(верх кабіни),a,c(частка довжини кабіни),v(швидкість м/с) */
const TY = [{ w: 1.8, l: 4.5, b: .95, t: 1.45, a: .2, c: .7, v: 12 }, { w: 1.75, l: 3.9, b: .95, t: 1.5, a: .12, c: .92, v: 12 }, { w: 1.95, l: 4.7, b: 1.15, t: 1.8, a: .1, c: .92, v: 11 }, { w: 2, l: 5.3, b: 2.1, t: 0, v: 10 }, { w: 2.5, l: 11, b: 3.1, t: 0, v: 7 }, { w: 2.4, l: 8, b: 3.2, t: 0, v: 7.5 }, { w: 1.8, l: 4.5, b: .95, t: 1.45, a: .2, c: .7, v: 13, taxi: 1 }, { w: 1.85, l: 4.6, b: .95, t: 1.45, a: .2, c: .7, v: 13, police: 1 }];
const TPICK = [0, 0, 0, 1, 1, 2, 2, 3, 4, 5, 6, 7];
TY.push({ w: 2.1, l: 5.6, b: 2.2, t: 0, v: 17, amb: 1 });
const COLS = [[190, 40, 40], [40, 100, 190], [230, 200, 50], [225, 225, 225], [50, 150, 80], [60, 60, 70], [150, 80, 170], [230, 130, 40]];
const BCOLS = [[200, 185, 150], [190, 130, 110], [160, 175, 195], [215, 215, 205], [150, 150, 160]];

/* ---------- правила міста ---------- */
function rule(i, j, ax) { if (hs(i, j, 10) > .93) return 'reg'; const k = ((i * 3 + j * 5) % 9 + 9) % 9; if (k < 3) return 'light'; if (k < 5) return ax === 'v' ? 'stop' : 'prio'; if (k === 5) return ax === 'h' ? 'stop' : 'prio'; if (k === 6) return ax === 'h' ? 'yield' : 'prio'; return 'equal'; }
const railB = (i, j) => hs(i, j, 9) > .93 || hs(i + 1, j, 9) > .93;
const xoff = (i, j) => (((i * 7 + j * 3) % 50) + 50) % 50;
function xingClosed(i, j) { const u = (S.time + xoff(i, j)) % 50; return u > 4 && u < 24; }
function trainFront(i, j) { const u = (S.time + xoff(i, j)) % 50; return u >= 10 && u <= 23 ? (i - 1) * B + RW + (u - 10) * 22 : null; }
function curLimit() { const bi = Math.floor(S.x / B), bj = Math.floor(S.y / B); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const i = bi + a, j = bj + b; if (hs(i, j, 8) > .88 && S.x > i * B - 20 && S.x < (i + 1) * B + 20 && S.y > j * B - 20 && S.y < (j + 1) * B + 20) return 20; } return 50; }
function inStn(x, y) { const i = Math.round(x / B), j = Math.floor(y / B), rx = x - i * B, ry = y - j * B; return rx < -RW - .5 && rx > -RW - 8 && ry >= 25 && ry <= 38 && hs(i, j, 7) > .82; }
function lightSt(i, j, ax) { const p = (S.time + (((i * 5 + j * 3) % 24) + 24) % 24) % 24; return ax === 'v' ? (p < 10 ? 'g' : p < 12 ? 'y' : 'r') : (p < 12 ? 'r' : p < 22 ? 'g' : 'y'); }
function laneOf(ax, dir, idx) { return ax === 'v' ? idx * B + (dir > 0 ? LN : -LN) : idx * B + (dir > 0 ? -LN : LN); }
function inBay(x, y) { const i = Math.round(x / B), j = Math.floor(y / B), rx = x - i * B, ry = y - j * B; if (rx > RW + .5 && rx < RW + 6.5 && ry >= 25 && ry <= 38 && hs(i, j, 1) > .6) return i + ',' + j; return null; }
function onBuilding(x, y) { const mx = ((x % B) + B) % B, my = ((y % B) + B) % B; if (railB(Math.floor(x / B), Math.floor(y / B))) return false; return Math.min(mx, B - mx) > RW + 12 && Math.min(my, B - my) > RW + 12; }
const onRoad = (x, y) => { const mx = ((x % B) + B) % B, my = ((y % B) + B) % B; return Math.min(mx, B - mx) < RW || Math.min(my, B - my) < RW; };
const night = () => Math.max(0, Math.min(1, -Math.sin(S.time * TAU / 240) * 2));
const wxp = () => Math.floor(S.time / 80) % 6;
const raining = () => wxp() === 1 || wxp() === 4;
const foggy = () => wxp() === 3;

/* ---------- питання ---------- */
const QZ = {
  light: { q: 'Що означає жовтий сигнал світлофора?', o: ['Можна проїжджати без обмежень', 'Забороняє рух (за винятком випадку, коли зупинка неможлива без екстреного гальмування)', 'Дозволяє рух лише прямо'], a: 1, e: 'Жовтий забороняє рух, але якщо зупинитись можна лише різко — проїжджай.' },
  stop: { q: 'Що вимагає знак «Стоп»?', o: ['Зменшити швидкість і їхати далі', 'Зупинитись перед стоп-лінією та дати дорогу', 'Дати дорогу лише при наявності авто'], a: 1, e: 'Зупинка обов\'язкова перед стоп-лінією, навіть якщо дорога вільна.' },
  yield: { q: 'Що означає знак «Дати дорогу»?', o: ['Обов\'язково зупинитись', 'Поступитись транспорту на головній дорозі', 'Увімкнути аварійку'], a: 1, e: 'Треба дати дорогу транспорту на головній дорозі, зупинка — якщо потрібно.' },
  prio: { q: 'Що означає жовтий ромб з білою рамкою?', o: ['Головна дорога', 'Кінець населеного пункту', 'Небезпечний поворот'], a: 0, e: 'Знак «Головна дорога» дає перевагу на перехрестях.' },
  left: { q: 'Виконуючи лівий поворот на перехресті, водій повинен дати дорогу:', o: ['Лише пішоходам', 'Зустрічним авто, що їдуть прямо або праворуч', 'Нікому'], a: 1, e: 'Лівий поворот: поступись зустрічному транспорту, що їде прямо чи праворуч.' },
  uturn: { q: 'Розворот дозволено:', o: ['Де це не заборонено знаками, і він безпечний', 'Лише на перехрестях зі світлофором', 'Лише вночі'], a: 0, e: 'Розворот можна там, де не заборонено знаком/розміткою, і лише коли він безпечний.' },
  over: { q: 'Перед обгоном водій зобов\'язаний:', o: ['Увімкнути лівий поворотник і переконатися в безпеці', 'Просигналити і прискоритись', 'Увімкнути аварійку'], a: 0, e: 'Обгін починають з лівого поворотника і оцінки безпеки.' },
  park: { q: 'Що означає синій квадрат з літерою P?', o: ['Місце стоянки', 'Паркування заборонено', 'Автостанція'], a: 0, e: 'Знак «Місце стоянки» — тут дозволено паркування.' },
  equal: { q: 'На перехресті рівнозначних доріг ви повинні дати дорогу:', o: ['Транспорту, що наближається зліва', 'Транспорту, що наближається справа', 'Тому, хто їде швидше'], a: 1, e: 'Правило «перешкода справа»: на рівнозначних дорогах поступись тому, хто справа.' },
  reg: { q: 'Що означає сигнал регулювальника «права рука піднята вгору»?', o: ['Рух дозволено всім', 'Рух заборонено всім напрямкам', 'Рух дозволено лише прямо'], a: 1, e: 'Піднята вгору рука — рух заборонено всім; сигнали регулювальника важливіші за світлофор і знаки.' },
  ped: { q: 'Водій повинен зупинитися перед нерегульованим пішохідним переходом, якщо:', o: ['Пішохід вступив на проїзну частину або ось-ось вступить', 'Лише коли пішохід вже на вашій смузі', 'Лише коли немає інших авто'], a: 0, e: 'Треба дати дорогу пішоходам, які переходять або збираються перейти дорогу.' },
  rail: { q: 'Що робити, якщо шлагбаум залізничного переїзду опущено або горить червоний?', o: ['Проїхати швидко, якщо поїзда не видно', 'Зупинитись перед стоп-лінією та чекати', 'Об’їхати шлагбаум по зустрічній'], a: 1, e: 'Проїзд через закритий переїзд заборонений — завжди чекай відкриття.' },
  amb: { q: 'Що робити, почувши сирену спецтранспорту позаду?', o: ['Прискоритись', 'Зменшити швидкість і прийняти праворуч, дати дорогу', 'Нічого — це не мій клопіт'], a: 1, e: 'Водій зобов’язаний дати дорогу транспорту з синім або червоним маячком і сиреною.' },
  school: { q: 'Яка максимальна швидкість у зоні навчальних закладів (знак «Діти»)?', o: ['20 км/год', '30 км/год', '50 км/год'], a: 0, e: 'У зоні шкіл діє обмеження 20 км/год.' }
};

/* ---------- службові ---------- */
function can(k, t) { if ((cd[k] || 0) > S.time) return false; cd[k] = S.time + t; return true; }
let tt; function toast(m, c) { const T = $('toast'); T.textContent = m; T.className = c || ''; clearTimeout(tt); tt = setTimeout(() => T.textContent = '', 3500); }
function fine(n, msg, key, t) {
  if (key && !can(key, t)) return;
  S.score -= n; toast('−' + n + ' ' + msg, 'bad'); $('score').textContent = 'Бали: ' + S.score;
  if (S.score <= 0 && S.run) { S.run = false; $('end').hidden = false; }
}
function showQuiz(k) {
  const q = QZ[k]; if (!q || !S.run || S.paused || !can('quiz', 25)) return;
  setTimeout(() => {
    if (!S.run) return; S.paused = true; $('qq').textContent = q.q; $('qe').textContent = ''; $('qc').hidden = true;
    const box = $('qo'); box.innerHTML = '';
    q.o.forEach((t, i) => {
      const b = document.createElement('button'); b.textContent = t;
      b.onclick = () => {
        [...box.children].forEach((x, j) => { x.disabled = true; if (j === q.a) x.classList.add('right'); });
        if (i === q.a) { S.score += 5; $('qe').textContent = '✅ Правильно! +5 балів. ' + q.e; } else { S.score -= 5; b.classList.add('wrong'); $('qe').textContent = '❌ Неправильно, −5 балів. ' + q.e; }
        $('score').textContent = 'Бали: ' + S.score; $('qc').hidden = false;
      };
      box.appendChild(b);
    });
    $('qc').onclick = () => { $('quiz').hidden = true; S.paused = false; if (S.score <= 0) { S.run = false; $('end').hidden = false; } };
    $('quiz').hidden = false;
  }, 600);
}

/* ---------- керування ---------- */
function setGear(v) {
  if (S.mode !== 'manual') return;
  if (v === -1 && Math.abs(S.speed) > 3) { toast('Задню передачу вмикай лише на зупинці', 'bad'); return; }
  if (S.on && S.clutch < .7 && v !== S.gear) { fine(1, 'Скрегіт коробки! Стисни зчеплення (Shift)', 'gr', 2); return; }
  S.gear = v;
}
function engine() {
  if (S.on) { S.on = false; toast('Двигун вимкнено'); return; }
  if (S.mode === 'manual' && S.gear !== 0 && S.clutch < .7) { toast('Вибери N (0) або стисни зчеплення (Shift)', 'bad'); return; }
  if (S.fuel <= 0) { toast('Бензин закінчився! Потрібна заправка', 'bad'); return; }
  S.on = true; S.rpm = 900; toast('Двигун запущено', 'ok');
}
function act(a) {
  if (a === 'engine') engine();
  else if (a === 'sL') { S.sL = !S.sL; if (S.sL) S.sR = false; }
  else if (a === 'sR') { S.sR = !S.sR; if (S.sR) S.sL = false; }
  else if (a === 'belt') { S.belt = !S.belt; toast(S.belt ? 'Ремінь пристебнуто' : 'Ремінь відстебнуто'); }
  else if (a === 'hb') { S.hb = !S.hb; toast(S.hb ? 'Ручник піднято' : 'Ручник опущено'); }
  else S[a] = !S[a];
}
document.querySelectorAll('[data-a]').forEach(b => {
  if (b.dataset.a === 'horn') { b.onpointerdown = () => S.horn = true; b.onpointerup = b.onpointerleave = () => S.horn = false; } else b.onclick = () => act(b.dataset.a);
});
const MAP = { KeyW: 'ArrowUp', KeyS: 'ArrowDown', KeyA: 'ArrowLeft', KeyD: 'ArrowRight' };
addEventListener('keydown', e => {
  keys.Shift = e.shiftKey; const c = e.code;
  if (c.startsWith('Arrow') || c === 'Space') e.preventDefault();
  if (MAP[c]) keys[MAP[c]] = true; if (c.startsWith('Arrow')) keys[c] = true;
  if (e.repeat) return;
  const man = S.mode === 'manual';
  if (c === 'Space') act('hb'); else if (c === 'KeyI' || c === 'Enter') act('engine');
  else if (c === 'KeyQ') act('sL'); else if (c === 'KeyE') act('sR'); else if (c === 'KeyH') act('haz');
  else if (c === 'KeyL') act('lights'); else if (c === 'KeyV') act('wipers'); else if (c === 'KeyB') act('belt'); else if (c === 'KeyC') S.horn = true;
  else if (man && /^Digit[0-5]$/.test(c)) setGear(+c[5]); else if (man && c === 'KeyR') setGear(-1);
});
addEventListener('keyup', e => { keys.Shift = e.shiftKey; if (MAP[e.code]) keys[MAP[e.code]] = false; if (e.code.startsWith('Arrow')) keys[e.code] = false; if (e.code === 'KeyC') S.horn = false; });

/* ---------- звук ---------- */
let AC, osc, gn, hosc, hgn, sosc, sgn;
function audioInit() {
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    osc = AC.createOscillator(); osc.type = 'sawtooth'; gn = AC.createGain(); gn.gain.value = 0; osc.connect(gn); gn.connect(AC.destination); osc.start();
    hosc = AC.createOscillator(); hosc.type = 'square'; hosc.frequency.value = 420; hgn = AC.createGain(); hgn.gain.value = 0; hosc.connect(hgn); hgn.connect(AC.destination); hosc.start();
    sosc = AC.createOscillator(); sosc.type = 'sine'; sgn = AC.createGain(); sgn.gain.value = 0; sosc.connect(sgn); sgn.connect(AC.destination); sosc.start();
  } catch (e) { }
}
function thud() { if (!AC) return; try { const o = AC.createOscillator(), v = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = 70; v.gain.setValueAtTime(.3, AC.currentTime); v.gain.exponentialRampToValueAtTime(.001, AC.currentTime + .5); o.connect(v); v.connect(AC.destination); o.start(); o.stop(AC.currentTime + .5); } catch (e) { } }

/* ---------- ДТП / частинки ---------- */
function burst(x, y, n) { for (let k = 0; k < n; k++) parts.push({ x, y, z: .5 + Math.random() * .6, vx: (Math.random() - .5) * 9, vy: (Math.random() - .5) * 9, vz: Math.random() * 5, l: 1 + Math.random() * 1.5, m: 2.5, s: Math.random() < .45 }); }
function circles(a) { const s = Math.sin(a.h), c = Math.cos(a.h), r = a.w * .6; return [-.33, 0, .33].map(k => [a.x + s * a.l * k, a.y + c * a.l * k, r]); }
function hit(a, b) { if (Math.hypot(a.x - b.x, a.y - b.y) > (a.l + b.l) / 2 + 1) return false; for (const p of circles(a)) for (const q of circles(b)) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < p[2] + q[2]) return true; return false; }
function crashCar(c) { if (c.cr) return; c.cr = true; c.crt = 9; c.v = 0; c.brake = false; }

/* ---------- ШІ транспорт ---------- */
function newCar(first) {
  for (let t = 0; t < 14; t++) {
    const ax = Math.random() < .5 ? 'v' : 'h', dir = Math.random() < .5 ? 1 : -1;
    const p = (ax === 'v' ? S.y : S.x) + (Math.random() < .5 ? -1 : 1) * ((first ? 40 : 140) + Math.random() * 120);
    const idx = Math.round((ax === 'v' ? S.x : S.y) / B) + ((Math.random() * 5 | 0) - 2), m = ((p % B) + B) % B;
    if (Math.min(m, B - m) < 30) continue;
    const L = laneOf(ax, dir, idx), x = ax === 'v' ? L : p, y = ax === 'v' ? p : L;
    if (Math.hypot(x - S.x, y - S.y) < 40) continue;
    if (cars.some(o => Math.hypot(o.x - x, o.y - y) < 16)) continue;
    const ty = TPICK[Math.random() * TPICK.length | 0], T = TY[ty];
    const nx = dir > 0 ? Math.ceil(p / B) : Math.floor(p / B);
    cars.push({ ty, w: T.w, l: T.l, col: COLS[Math.random() * COLS.length | 0], cv: T.v + Math.random() * 2, x, y, h: ax === 'v' ? (dir > 0 ? 0 : PI) : (dir > 0 ? PI / 2 : -PI / 2), v: 0, axis: ax, dir, L, ni: ax === 'v' ? idx : nx, nj: ax === 'v' ? nx : idx, mode: 'lane', plan: pick(), go: false, wt: 0 });
    return;
  }
}
const pick = () => { const r = Math.random(); return r < .6 ? 's' : r < .85 ? 'r' : 'l'; };
function busy(i, j, me, left) {
  const cx = i * B, cy = j * B;
  for (const o of cars.concat([PL()])) {
    if (o === me) continue; const dx = o.x - cx, dy = o.y - cy, dc = Math.hypot(dx, dy);
    if (dc < RW + 4 && (o.cr || o.v > .3 || o.mode === 'turn')) return true;
    if (dc < 35 && o.v > 3 && (cx - o.x) * Math.sin(o.h) + (cy - o.y) * Math.cos(o.h) > 0) { const dh = Math.abs(angd(o.h, me.h)); if (dh > .8 && dh < 2.4) return true; if (left && dh >= 2.4) return true; }
  }
  return false;
}
const PL = () => ({ x: S.x, y: S.y, h: S.h, v: Math.abs(S.speed) / 3.6, l: S.car.l, w: S.car.w, player: true });
function approachers(i, j, me, fromRight) {
  const cx = i * B, cy = j * B;
  for (const o of cars.concat([PL()])) {
    if (o === me || o.amb || (o.player && me.player)) continue;
    const dc = Math.hypot(o.x - cx, o.y - cy); if (dc > 32 || dc < 3) continue;
    if ((cx - o.x) * Math.sin(o.h) + (cy - o.y) * Math.cos(o.h) <= 0) continue;
    if (!(o.v > .3 || o.wt > 0)) continue;
    const dh = Math.abs(angd(o.h, me.h)); if (dh < .8 || dh > 2.4) continue;
    if (fromRight && (o.x - me.x) * Math.cos(me.h) - (o.y - me.y) * Math.sin(me.h) <= 0) continue;
    return true;
  }
  return false;
}
function spawnPed() {
  const ci = Math.round(S.x / B), cj = Math.round(S.y / B), i = ci + ((Math.random() * 5 | 0) - 2), j = cj + ((Math.random() * 5 | 0) - 2), q = Math.random() * 4 | 0;
  const hd = q * PI / 2, dx = Math.sin(hd), dy = Math.cos(hd), rx = Math.cos(hd), ry = -Math.sin(hd), ax = Math.abs(dx) > .5 ? 'h' : 'v', rl = rule(i, j, ax);
  if ((rl === 'light' || rl === 'reg') && lightSt(i, j, ax) !== 'r') return;
  const a = RW + 3.75, px = i * B - dx * a, py = j * B - dy * a, sd = Math.random() < .5 ? 1 : -1, r = Math.random(), kind = r < .25 ? 1 : r < .4 ? 2 : 0;
  if (Math.hypot(px - S.x, py - S.y) > 130) return;
  peds.push({ x: px + rx * 8.3 * sd, y: py + ry * 8.3 * sd, tx: px - rx * 8.3 * sd, ty: py - ry * 8.3 * sd, k: kind, sp: [1.3, 1.9, .9][kind], col: ['#c0392b', '#2980b9', '#27ae60', '#f1c40f', '#8e44ad', '#ecf0f1'][Math.random() * 6 | 0], ph: Math.random() * 6, cw: true });
}
function jay() {
  const i = Math.round(S.x / B), j = Math.round(S.y / B), dxz = Math.abs(S.x - i * B), dyz = Math.abs(S.y - j * B);
  if (dxz < RW === dyz < RW) return;
  const f = 30 + Math.random() * 30, px = S.x + Math.sin(S.h) * f, py = S.y + Math.cos(S.h) * f, sd = Math.random() < .5 ? 1 : -1, kid = Math.random() < .5;
  let p;
  if (dxz < RW) { const m = ((py % B) + B) % B; if (Math.min(m, B - m) < RW + 6) return; p = { x: i * B + sd * (RW + 1), y: py, tx: i * B - sd * (RW + 1), ty: py }; }
  else { const m = ((px % B) + B) % B; if (Math.min(m, B - m) < RW + 6) return; p = { x: px, y: j * B + sd * (RW + 1), tx: px, ty: j * B - sd * (RW + 1) }; }
  Object.assign(p, { k: kid ? 1 : 0, sp: kid ? 3.2 : 1.9, col: kid ? '#ff5fa0' : '#2c3e50', ph: 0, cw: false }); peds.push(p); toast('⚠ Пішохід вибіг на дорогу!', 'bad');
}
function spawnAmb() {
  const ax = Math.abs(Math.cos(S.h)) > .7 ? 'v' : 'h', dir = ax === 'v' ? Math.sign(Math.cos(S.h)) : Math.sign(Math.sin(S.h));
  const p = (ax === 'v' ? S.y : S.x) - dir * 140, idx = Math.round((ax === 'v' ? S.x : S.y) / B), m = ((p % B) + B) % B;
  if (Math.min(m, B - m) < 30 || cars.some(c => c.amb)) return false;
  const L = idx * B, x = ax === 'v' ? L : p, y = ax === 'v' ? p : L, nx = dir > 0 ? Math.ceil(p / B) : Math.floor(p / B);
  cars.push({ ty: 8, w: 2.1, l: 5.6, col: [255, 255, 255], cv: 17, x, y, h: ax === 'v' ? (dir > 0 ? 0 : PI) : (dir > 0 ? PI / 2 : -PI / 2), v: 12, axis: ax, dir, L, ni: ax === 'v' ? idx : nx, nj: ax === 'v' ? nx : idx, mode: 'lane', plan: 's', go: false, wt: 0, amb: true });
  toast('🚑 Швидка позаду! Прийми праворуч і зменш швидкість', 'bad'); return true;
}
function extra(dt, sp) {
  S.dazzle = Math.max(0, S.dazzle - dt * .8); const cr = S.car, fx = Math.sin(S.h), fy = Math.cos(S.h);
  if (S.on) { S.fuel -= (.01 + (keys.ArrowUp ? .05 : 0) + S.rpm / 8000 * .02) * cr.cons * dt; if (S.fuel < 8 && S.fuel > 0 && can('lf', 40)) toast('Мало бензину! Шукай АЗС ⛽', 'bad'); if (S.fuel <= 0) { S.fuel = 0; S.on = false; toast('Бензин закінчився!', 'bad'); } }
  if (inStn(S.x, S.y) && sp < 1 && !S.on && S.fuel < cr.fuel) { S.fuel = Math.min(cr.fuel, S.fuel + 18 * dt); if (can('rf', 3)) toast('Заправляю авто...', 'ok'); }
  if (S.time > S.nextP) { S.nextP = S.time + 1.5; if (peds.length < 12) spawnPed(); }
  if (S.time > S.nextJ) { S.nextJ = S.time + 18 + Math.random() * 15; jay(); }
  const me = PL();
  for (let i = peds.length - 1; i >= 0; i--) {
    const p = peds[i];
    if (p.hit) { p.ht -= dt; if (p.ht < 0) peds.splice(i, 1); continue; }
    const dx = p.tx - p.x, dy = p.ty - p.y, dd = Math.hypot(dx, dy);
    if (dd < .3 || Math.hypot(p.x - S.x, p.y - S.y) > 260) { peds.splice(i, 1); continue; }
    p.x += dx / dd * p.sp * dt; p.y += dy / dd * p.sp * dt; p.ph += dt * p.sp * 4;
    const rx = p.x - S.x, ry = p.y - S.y, f = rx * fx + ry * fy, r = rx * Math.cos(S.h) - ry * Math.sin(S.h);
    if (sp > 2 && circles(me).some(c => Math.hypot(c[0] - p.x, c[1] - p.y) < c[2] + .35)) { p.hit = true; p.ht = 3; burst(p.x, p.y, 20); S.shake = 1; S.flash = 1; thud(); S.speed *= .2; fine(40, 'Збито пішохода!'); continue; }
    if (p.cw && onRoad(p.x, p.y) && sp > 8 && f > 0 && f < 10 && Math.abs(r) < 6 && can('ped', 4)) { fine(20, 'Не пропустив пішохода на переході!'); showQuiz('ped'); }
  }
  const ci = Math.round(S.x / B), cj = Math.round(S.y / B);
  for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (let q = 0; q < 4; q++) if (hs(i, j, 11 + q) > .85) {
    const hd = q * PI / 2, dx = Math.sin(hd), dy = Math.cos(hd), px = i * B - dx * (SL + 55) + Math.cos(hd) * (RW + 1.5), py = j * B - dy * (SL + 55) - Math.sin(hd) * (RW + 1.5);
    if (Math.hypot(px - S.x, py - S.y) < 8 && fx * dx + fy * dy > .7 && sp > curLimit() + 8 && can('cam', 8)) { S.dazzle = .8; fine(15, 'Камера зафіксувала перевищення швидкості!'); }
  }
  if (S.time > S.nextAmb && sp > 5 && onRoad(S.x, S.y)) S.nextAmb = spawnAmb() ? S.time + 80 + Math.random() * 40 : S.time + 3;
  const ri = Math.round(S.x / B), rj = Math.round((S.y - 60) / B), y0 = rj * B + 60;
  if (hs(ri, rj, 9) > .93 && Math.abs(S.x - ri * B) < RW && Math.abs(S.y - y0) < 4) {
    const tf = trainFront(ri, rj);
    if (tf !== null && S.x > tf - 40 && S.x < tf + 4) { S.speed = 0; burst(S.x, S.y, 40); S.shake = 1; S.flash = 1; thud(); fine(50, 'Зіткнення з поїздом!', 'tr', 6); }
    else if (xingClosed(ri, rj) && sp > 3 && can('rl', 6)) { fine(25, 'Проїзд на закритий переїзд!'); showQuiz('rail'); }
  }
  if (S.high && night() > .4) for (const c of cars) { if (c.amb) continue; const dx = c.x - S.x, dy = c.y - S.y, f = dx * fx + dy * fy, r = dx * Math.cos(S.h) - dy * Math.sin(S.h); if (f > 5 && f < 80 && Math.abs(r) < 10 && Math.abs(angd(c.h, S.h)) > 2.5 && can('dz', 8)) { S.dazzle = .7; fine(3, 'Дальнє світло засліплює зустрічних! Перемкни на ближнє (K)'); } }
}
function startTurn(c) {
  const cx = c.ni * B, cy = c.nj * B, nh = c.plan === 's' ? c.h : c.h + (c.plan === 'r' ? PI / 2 : -PI / 2);
  const ax = Math.abs(Math.sin(nh)) > .5 ? 'h' : 'v', dir = ax === 'h' ? Math.sign(Math.sin(nh)) : Math.sign(Math.cos(nh));
  const L2 = c.amb ? (ax === 'v' ? c.ni : c.nj) * B : laneOf(ax, dir, ax === 'v' ? c.ni : c.nj);
  const P0 = [c.x, c.y], P2 = ax === 'v' ? [L2, cy + dir * RW] : [cx + dir * RW, L2];
  let P1 = [(P0[0] + P2[0]) / 2, (P0[1] + P2[1]) / 2];
  if (c.plan !== 's') P1 = c.axis === 'v' ? [c.L, L2] : [L2, c.L];
  c.bz = [P0, P1, P2]; c.t = 0; c.len = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]) + Math.hypot(P2[0] - P1[0], P2[1] - P1[1]) + .01; c.nax = ax; c.ndir = dir; c.nL = L2; c.nh = nh; c.mode = 'turn';
}
function aiStep(c, dt, veh) {
  if (c.cr) { c.crt -= dt; if (Math.random() < dt * 8) parts.push({ x: c.x, y: c.y, z: 1, vx: 0, vy: 0, vz: 1.3, l: 2, m: 2.5, s: false }); return; }
  let vt = c.cv, stop = false;
  const fx = Math.sin(c.h), fy = Math.cos(c.h), rx = Math.cos(c.h), ry = -Math.sin(c.h);
  for (const o of veh) { if (o === c) continue; const dx = o.x - c.x, dy = o.y - c.y, f = dx * fx + dy * fy, r = dx * rx + dy * ry; if (f > 0 && f < 35 && Math.abs(r) < 2.4) vt = Math.min(vt, Math.max(0, f - (c.l + o.l) / 2 - 3) * .9); }
  if (c.mode === 'lane') {
    const dist = c.axis === 'v' ? (c.nj * B - c.y) * c.dir : (c.ni * B - c.x) * c.dir, ds = dist - (SL + c.l / 2 + .5), r = rule(c.ni, c.nj, c.axis);
    if (c.plan !== 's') vt = Math.min(vt, 8);
    if (c.axis === 'v' && !c.amb) { const sg = c.dir > 0 ? c.nj - 1 : c.nj; if (hs(c.ni, sg, 9) > .93) { const dd = (sg * B + 60 - c.y) * c.dir; if (dd > 0 && dd < 70 && xingClosed(c.ni, sg)) vt = Math.min(vt, Math.sqrt(2 * 3.5 * Math.max(0, dd - 9))); } }
    if (ds > -3 && !c.amb) {
      if (r === 'equal' && ds < 25) { vt = Math.min(vt, 7); if (approachers(c.ni, c.nj, c, true) && c.wt < 5) { stop = true; if (c.v < .5) c.wt += dt; } }
      if (r === 'light' || r === 'reg') { const st = lightSt(c.ni, c.nj, c.axis); if (st === 'r' || (st === 'y' && ds > c.v * c.v / 8 + 2)) stop = true; }
      if ((r === 'stop' || r === 'yield') && !c.go) { stop = true; if (ds < 1 && c.v < .4) { c.wt += dt; if (c.wt > (r === 'stop' ? 1 : .2) && !busy(c.ni, c.nj, c, c.plan === 'l')) { c.go = true; c.wt = 0; } } }
      if (c.plan === 'l' && ds < 3 && !c.go && r !== 'stop' && r !== 'yield' && busy(c.ni, c.nj, c, true)) stop = true;
      if (stop) vt = Math.min(vt, ds <= .3 ? 0 : Math.sqrt(2 * 3.5 * ds));
    }
    c.v += Math.max(-6 * dt, Math.min(2.2 * dt, vt - c.v)); c.brake = vt < c.v - .3 || stop && c.v < 2;
    if (c.axis === 'v') c.y += c.dir * c.v * dt; else c.x += c.dir * c.v * dt;
    if (dist <= RW) startTurn(c);
  } else {
    vt = Math.min(vt, c.plan === 's' ? c.cv : 6.5); c.v += Math.max(-6 * dt, Math.min(2.2 * dt, vt - c.v)); c.brake = false;
    c.t = Math.min(1, c.t + c.v * dt / c.len); const [P0, P1, P2] = c.bz, t = c.t, u = 1 - t;
    c.x = u * u * P0[0] + 2 * u * t * P1[0] + t * t * P2[0]; c.y = u * u * P0[1] + 2 * u * t * P1[1] + t * t * P2[1];
    const dx = 2 * u * (P1[0] - P0[0]) + 2 * t * (P2[0] - P1[0]), dy = 2 * u * (P1[1] - P0[1]) + 2 * t * (P2[1] - P1[1]); if (dx || dy) c.h = Math.atan2(dx, dy);
    if (c.t >= 1) { const ci = c.ni, cj = c.nj; c.mode = 'lane'; c.axis = c.nax; c.dir = c.ndir; c.L = c.nL; c.h = c.nh; c.ni = c.axis === 'v' ? ci : ci + c.dir; c.nj = c.axis === 'v' ? cj + c.dir : cj; c.plan = c.amb ? 's' : pick(); c.go = false; c.wt = 0; }
  }
}

/* ---------- фізика гравця ---------- */
function update(dt) {
  S.time += dt; S.blink = (S.blink + dt) % .9; S.shake = Math.max(0, S.shake - dt * 1.5); S.flash = Math.max(0, S.flash - dt * 2.5);
  const man = S.mode === 'manual', up = keys.ArrowUp ? 1 : 0, dn = keys.ArrowDown ? 1 : 0;
  let thr, br, d;
  if (man) { thr = up; br = dn; d = S.gear === -1 ? -1 : S.gear > 0 ? 1 : 0; const t = keys.Shift ? 1 : 0; S.clutch += (t - S.clutch) * Math.min(1, dt * (t > S.clutch ? 12 : 2.5)); }
  else { if (dn && S.speed < .5 && !up) S.ag = 'R'; if (up && S.speed > -.5) S.ag = 'D'; thr = S.ag === 'D' ? up : dn; br = S.ag === 'D' ? dn : up; d = S.ag === 'R' ? -1 : 1; S.clutch = 0; S.gear = S.ag; }
  const sp = Math.abs(S.speed), eng = 1 - S.clutch;
  const gn_ = man ? (S.gear === -1 ? 'R' : S.gear) : S.ag === 'R' ? 'R' : sp < 22 ? 1 : sp < 42 ? 2 : sp < 65 ? 3 : sp < 95 ? 4 : 5, wr = d ? sp * K[gn_] : 0;
  let drive = 0;
  if (S.on) {
    const free = 900 + thr * 5600;
    const tg = d ? (man ? free + (wr - free) * Math.max(0, (eng - .3) / .7) : Math.max(900 + thr * 900, wr)) : free;
    S.rpm += (tg - S.rpm) * Math.min(1, dt * 7);
    if (man && d && eng > .92 && wr < 550) { S.on = false; toast('Двигун заглох! Стисни зчеплення й запусти (I)', 'bad'); }
    const f = man ? Math.min(1, Math.max(0, (eng - .25) / .35)) : 1;
    if (d && S.rpm < 6600 && !S.hb) drive = thr * AC_[gn_] * S.car.acc * f * (.55 + .45 * Math.min(1, S.rpm / 2500));
    if (S.hb && thr && d && eng > .5 && can('hbw', 4)) toast('Ручник піднято! Опусти його (Пробіл)', 'bad');
  } else S.rpm += (0 - S.rpm) * Math.min(1, dt * 4);
  let a = d * drive;
  if (!man && S.on && !thr && !br && !S.hb && sp < 6 && S.ag === 'D') a += 3.5;
  let dec = 1.5 + sp * .03 + br * 38 * (raining() ? .6 : 1) + (S.hb ? 30 : 0);
  if (d && eng > .5 && !thr) dec += S.on ? (man ? 3 : 1) : 20;
  if (!onRoad(S.x, S.y) && !inBay(S.x, S.y)) dec += 12;
  S.speed += a * dt; S.speed -= Math.sign(S.speed) * Math.min(dec * dt, Math.abs(S.speed));
  if (S.speed < -15) S.speed = -15; if (d >= 0 && S.speed < 0 && man) S.speed = 0;
  const v = S.speed / 3.6, ts = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
  S.steer += (ts - S.steer) * Math.min(1, dt * (ts ? 3 : 5));
  S.h += v / S.car.wb * Math.tan(S.steer * S.car.st * (1 - Math.min(.65, Math.abs(v) / 30)) * (raining() && sp > 35 ? .75 : 1)) * dt;
  S.px = S.x; S.py = S.y; S.x += Math.sin(S.h) * v * dt; S.y += Math.cos(S.h) * v * dt;
  if (S.sL) S.lastL = S.time;
  if (onBuilding(S.x, S.y)) { S.x = S.px; S.y = S.py; burst(S.x + Math.sin(S.h) * 2, S.y + Math.cos(S.h) * 2, 25); S.speed = -S.speed * .3; S.shake = 1; S.flash = 1; thud(); fine(10, 'Зіткнення з будівлею!', 'bld', 2); }
  // ШІ
  while (cars.length < 15) newCar(cars.length < 12 && !S.started);
  S.started = true;
  const veh = cars.concat([PL()], peds.filter(p => !p.hit).map(p => ({ x: p.x, y: p.y, l: .8, w: .6, ped: 1 })));
  for (let i = cars.length - 1; i >= 0; i--) { const c = cars[i]; aiStep(c, dt, veh); if (c.crt < 0 || Math.hypot(c.x - S.x, c.y - S.y) > 340) cars.splice(i, 1); }
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) { const a2 = cars[i], b2 = cars[j]; if (!a2.amb && !b2.amb && (!a2.cr || !b2.cr) && hit(a2, b2)) { crashCar(a2); crashCar(b2); burst((a2.x + b2.x) / 2, (a2.y + b2.y) / 2, 22); thud(); } }
  const me = PL(), fx = Math.sin(S.h), fy = Math.cos(S.h), rx = Math.cos(S.h), ry = -Math.sin(S.h);
  for (const c of cars) {
    if (hit(me, c) && can('crash', 1.2)) {
      const ex = c.x - S.x, ey = c.y - S.y; crashCar(c); burst((c.x + S.x) / 2, (c.y + S.y) / 2, 30); S.shake = 1; S.flash = 1; thud();
      S.speed = -S.speed * .3; S.x -= Math.sign(ex) * .8; S.y -= Math.sign(ey) * .8; fine(15, 'ДТП! Зіткнення з авто!');
    }
    const dx = c.x - S.x, dy = c.y - S.y, f = dx * fx + dy * fy, r = dx * rx + dy * ry;
    if (!c.amb && c.pf > 0 && f <= 0 && Math.abs(angd(c.h, S.h)) < .6 && r > 2.5 && r < 7 && S.time - S.lastL < 9 && sp > 5 && can('ovt', 10)) { S.score += 5; $('score').textContent = 'Бали: ' + S.score; toast('Обгін виконано правильно! +5', 'ok'); showQuiz('over'); }
    if (c.amb) {
      if (f < 0 && f > -30) S.ambSp = Math.max(S.ambSp, sp);
      if (c.pf < 0 && f >= 0 && Math.abs(angd(c.h, S.h)) < .6) { if (S.ambSp > 30) fine(15, 'Не поступився швидкій допомозі!'); else { S.score += 10; $('score').textContent = 'Бали: ' + S.score; toast('Дякуємо, що дали дорогу! +10', 'ok'); showQuiz('amb'); } S.ambSp = 0; }
    }
    c.pf = f;
  }
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.s) p.vz -= 9 * dt; else { p.vx *= .98; p.vy *= .98; } p.l -= dt; if (p.l <= 0 || p.z < 0) parts.splice(i, 1); }
  rules(dt, sp); extra(dt, sp);
  if (S.sL || S.sR || S.haz) { if (S.blink < dt && AC) { } }
}
function rules(dt, sp) {
  const i = Math.round(S.x / B), j = Math.round(S.y / B), cx = i * B, cy = j * B, dxz = Math.abs(S.x - cx), dyz = Math.abs(S.y - cy);
  const inZ = dxz < RW && dyz < RW, dc = Math.hypot(S.x - cx, S.y - cy);
  if (!inZ && dc < 32) S.minSp = Math.min(S.minSp, sp);
  if (inZ && !S.inZ) {
    const ax = Math.abs(S.py - cy) > Math.abs(S.px - cx) ? 'v' : 'h', rl = rule(i, j, ax);
    S.ent = { i, j, h: S.h, sL: S.sL, sR: S.sR, rl };
    if ((rl === 'light' || rl === 'reg') && lightSt(i, j, ax) === 'r' && sp > 5) fine(10, 'Проїзд на заборонений сигнал!');
    if (rl === 'equal' && approachers(i, j, PL(), true)) fine(10, 'Не дав дорогу транспорту справа!');
    if ((rl === 'stop' || rl === 'yield') && approachers(i, j, PL(), false)) fine(10, 'Не дав дорогу на головній дорозі!', 'pr', 3);
    if (rl === 'stop' && S.minSp > 2) fine(10, 'Не зупинився перед знаком «Стоп»!');
  }
  if (!inZ && S.inZ && S.ent) {
    const dl = angd(S.h, S.ent.h);
    if (Math.abs(dl) > .7) { if (!(dl > 0 ? S.ent.sR : S.ent.sL)) fine(5, 'Поворот без поворотника!'); S.sL = S.sR = false; }
    showQuiz(Math.abs(dl) > 2.4 ? 'uturn' : dl < -.7 ? 'left' : S.ent.rl);
    S.minSp = 99; S.ent = null;
  }
  S.inZ = inZ;
  if (!inZ && sp > 3) {
    let wrong = false;
    if (dxz < RW) { if (Math.abs(Math.cos(S.h)) > .7) wrong = (S.x - cx) * Math.sign(Math.cos(S.h)) < -.2; }
    else if (dyz < RW) { if (Math.abs(Math.sin(S.h)) > .7) wrong = (S.y - cy) * -Math.sign(Math.sin(S.h)) < -.2; }
    if (wrong && !(S.sL || S.time - S.lastL < 6)) { S.tLane += dt; if (S.tLane > 1.5) fine(5, 'Рух по зустрічній смузі!', 'ln', 6); } else S.tLane = 0;
  }
  if (!onRoad(S.x, S.y) && !inBay(S.x, S.y) && sp > 3) fine(5, 'Рух по тротуару!', 'sw', 4);
  const lim = curLimit(); if (lim !== S.lim) { S.lim = lim; $('limitSign').textContent = lim; if (lim === 20) { toast('Шкільна зона! Максимум 20 км/год'); showQuiz('school'); } }
  if (sp > lim + 10) { S.tSp += dt; if (S.tSp > 3) fine(5, 'Перевищення швидкості (ліміт ' + lim + ')!', 'sp', 5); } else S.tSp = 0;
  if (rule(i, j, 'v') === 'reg' && dc < 45 && can('regt', 40)) toast('Регулювальник: руки в сторони — стоп тим, хто спереду/позаду; рука вгору — усім стоп');
  if (sp > 5 && !S.belt) fine(2, 'Пристебни ремінь!', 'belt', 10);
  if (night() > .5 && !S.lights && sp > 10) fine(3, 'Увімкни ближнє світло (L)!', 'lt', 10);
  if (raining() && !S.wipers && sp > 10 && can('wp', 20)) toast('Дощ! Увімкни двірники (V)');
  const bay = inBay(S.x, S.y);
  if (bay && sp < 1 && S.hb && !done[bay]) { done[bay] = 1; S.score += 10; $('score').textContent = 'Бали: ' + S.score; toast('Припарковано! +10', 'ok'); showQuiz('park'); }
}

/* ---------- 3D рендер ---------- */
let CX, CY, CZ, SIN, COS, FOC, W2, HOR, X, L, FOGD = 360, FOGC = [185, 210, 235];
function proj(P) {
  const t = P.map(p => { const dx = p[0] - CX, dy = p[1] - CY; return [dx * COS - dy * SIN, p[2] - CZ, dx * SIN + dy * COS]; }), o = [];
  for (let i = 0; i < t.length; i++) { const a = t[i], b = t[(i + 1) % t.length], ai = a[2] >= .2, bi = b[2] >= .2; if (ai) o.push(a); if (ai !== bi) { const k = (.2 - a[2]) / (b[2] - a[2]); o.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, .2]); } }
  return o.length < 3 ? null : o.map(p => [W2 + p[0] / p[2] * FOC, HOR - p[1] / p[2] * FOC]);
}
function fill(p, c) { X.fillStyle = c; X.beginPath(); p.forEach((q, k) => k ? X.lineTo(q[0], q[1]) : X.moveTo(q[0], q[1])); X.fill(); }
const flat = (P, c) => { const p = proj(P); if (p) fill(p, c); };
const rect = (x0, y0, x1, y1, c, z = 0) => flat([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], c);
function fogc(rgb, sh, d) { const t = Math.min(1, d / FOGD) ** 1.4, f = FOGC; return 'rgb(' + rgb.map((v, k) => Math.round(v * sh * (1 - t) + f[k] * t)) + ')'; }
function box(cx, cy, yw, w, l, z0, z1, rgb, bias, win) {
  const s = Math.sin(yw), c = Math.cos(yw), hw = w / 2, hl = l / 2;
  const C = (a, b) => [cx + c * a * hw + s * b * hl, cy - s * a * hw + c * b * hl];
  for (const [p, q, nx, ny] of [[[-1, 1], [1, 1], s, c], [[1, 1], [1, -1], c, -s], [[1, -1], [-1, -1], -s, -c], [[-1, -1], [-1, 1], -c, s]]) {
    const a = C(...p), b = C(...q), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    if ((CX - mx) * nx + (CY - my) * ny <= 0) continue;
    const pp = proj([[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]]); if (!pp) continue;
    const d = Math.hypot(CX - mx, CY - my) + bias; L.push({ d, p: pp, c: fogc(rgb, .75 + .25 * (nx * .5 + ny * .8), d) });
    if (win && d < 200) {
      const n = Math.min(6, Math.floor((z1 - z0) / 5)), hh = (z1 - z0) / n;
      for (let r = 0; r < n; r++) {
        const za = z0 + (r + .3) * hh, zb = za + hh * .45, lit = night() > .3 && hs(Math.round(mx), Math.round(my), r) > .5;
        const x0 = a[0] + (b[0] - a[0]) * .08, y0 = a[1] + (b[1] - a[1]) * .08, x1 = a[0] + (b[0] - a[0]) * .92, y1 = a[1] + (b[1] - a[1]) * .92;
        const wp = proj([[x0, y0, za], [x1, y1, za], [x1, y1, zb], [x0, y0, zb]]);
        if (wp) L.push({ d: d - .05, p: wp, c: fogc(lit ? [255, 225, 130] : [60, 85, 115], 1, d) });
      }
    }
  }
}
function bill(wx, wy, wz, fn) { const dx = wx - CX, dy = wy - CY, f = dx * SIN + dy * COS; if (f < .8 || f > 260) return; const r = dx * COS - dy * SIN, k = FOC / f; L.push({ d: f, f: () => fn(W2 + r * k, HOR + (CZ - wz) * k, k) }); }
function circ(x, y, r, c) { X.fillStyle = c; X.beginPath(); X.arc(x, y, r, 0, 7); X.fill(); }
function txt(t, x, y, s, c) { X.fillStyle = c; X.font = 'bold ' + s + 'px sans-serif'; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText(t, x, y); }
function glow(x, y, r, c) { X.globalCompositeOperation = 'lighter'; const g2 = X.createRadialGradient(x, y, 0, x, y, r); g2.addColorStop(0, c); g2.addColorStop(1, 'rgba(0,0,0,0)'); X.fillStyle = g2; X.fillRect(x - r, y - r, r * 2, r * 2); X.globalCompositeOperation = 'source-over'; }
function tri(x, cy, r) { X.fillStyle = '#d00'; X.beginPath(); X.moveTo(x, cy - r * 1.1); X.lineTo(x + r * 1.15, cy + r * .9); X.lineTo(x - r * 1.15, cy + r * .9); X.fill(); X.fillStyle = '#fff'; X.beginPath(); X.moveTo(x, cy - r * .6); X.lineTo(x + r * .75, cy + r * .6); X.lineTo(x - r * .75, cy + r * .6); X.fill(); }
function sign(t, x, y, k) {
  const r = .42 * k, h = 2.4 * k; if (r < 1.5) return;
  X.fillStyle = '#888'; X.fillRect(x - r * .06, y - h, r * .12, h); const cy = y - h - r * .3;
  if (t.startsWith('limit')) { circ(x, cy, r, '#d00'); circ(x, cy, r * .72, '#fff'); txt(t.slice(5), x, cy, r * .85, '#000'); }
  else if (t === 'stop') { X.fillStyle = '#d00'; X.beginPath(); for (let q = 0; q < 8; q++) { const a = PI / 8 + q * PI / 4; X.lineTo(x + Math.cos(a) * r * 1.08, cy + Math.sin(a) * r * 1.08); } X.fill(); txt('STOP', x, cy, r * .6, '#fff'); }
  else if (t === 'yield') { X.fillStyle = '#d00'; X.beginPath(); X.moveTo(x - r * 1.1, cy - r * .85); X.lineTo(x + r * 1.1, cy - r * .85); X.lineTo(x, cy + r); X.fill(); X.fillStyle = '#fff'; X.beginPath(); X.moveTo(x - r * .6, cy - r * .5); X.lineTo(x + r * .6, cy - r * .5); X.lineTo(x, cy + r * .5); X.fill(); }
  else if (t === 'prio') { X.fillStyle = '#fff'; X.beginPath(); X.moveTo(x, cy - r * 1.3); X.lineTo(x + r * 1.3, cy); X.lineTo(x, cy + r * 1.3); X.lineTo(x - r * 1.3, cy); X.fill(); X.fillStyle = '#f5c400'; X.beginPath(); X.moveTo(x, cy - r); X.lineTo(x + r, cy); X.lineTo(x, cy + r); X.lineTo(x - r, cy); X.fill(); }
  else if (t === 'equal') { tri(x, cy, r); X.strokeStyle = '#000'; X.lineWidth = r * .16; X.beginPath(); X.moveTo(x - r * .4, cy - r * .1); X.lineTo(x + r * .4, cy + r * .6); X.moveTo(x + r * .4, cy - r * .1); X.lineTo(x - r * .4, cy + r * .6); X.stroke(); }
  else if (t === 'school') { tri(x, cy, r); txt('🚸', x, cy + r * .25, r * .8, '#000'); }
  else if (t === 'rail') { tri(x, cy, r); txt('🚆', x, cy + r * .25, r * .8, '#000'); }
  else if (t === 'cross') { X.fillStyle = '#1b5fd0'; X.fillRect(x - r, cy - r, r * 2, r * 2); X.fillStyle = '#fff'; X.beginPath(); X.moveTo(x - r * .75, cy + r * .75); X.lineTo(x + r * .75, cy + r * .75); X.lineTo(x, cy - r * .75); X.fill(); txt('🚶', x, cy + r * .2, r * .8, '#000'); }
  else if (t === 'nopark') { circ(x, cy, r, '#1b5fd0'); circ(x, cy, r * .85, '#d00'); circ(x, cy, r * .75, '#1b5fd0'); X.strokeStyle = '#d00'; X.lineWidth = r * .18; X.beginPath(); X.moveTo(x - r * .6, cy - r * .6); X.lineTo(x + r * .6, cy + r * .6); X.moveTo(x + r * .6, cy - r * .6); X.lineTo(x - r * .6, cy + r * .6); X.stroke(); }
  else if (t === 'parking') { X.fillStyle = '#1b5fd0'; X.fillRect(x - r, cy - r, r * 2, r * 2); txt('P', x, cy, r * 1.4, '#fff'); }
  else if (t === 'station') { X.fillStyle = '#1b5fd0'; X.fillRect(x - r, cy - r, r * 2, r * 2); txt('⛽', x, cy, r * 1.2, '#fff'); }
}
function lightB(st, x, y, k) {
  const w = .22 * k, h = 3.4 * k; if (w < 1) return; X.fillStyle = '#555'; X.fillRect(x - w * .1, y - h, w * .2, h); X.fillStyle = '#111'; X.fillRect(x - w, y - h - w * 3.2, w * 2, w * 6);
  circ(x, y - h - w * 2.2, w * .7, st === 'r' ? '#f22' : '#400'); circ(x, y - h, w * .7, st === 'y' ? '#fd0' : '#440'); circ(x, y - h + w * 2.2, w * .7, st === 'g' ? '#2f4' : '#040');
  if (nightV > .3) { const c = st === 'r' ? '255,40,40' : st === 'y' ? '255,210,0' : st === 'g' ? '40,255,80' : null; if (c) glow(x, y - h + (st === 'r' ? -2.2 : st === 'y' ? 0 : 2.2) * w, w * 4, 'rgba(' + c + ',.6)'); }
}
function regB(st, x, y, k) {
  if (k < 8) return; X.strokeStyle = '#223a6a'; X.lineWidth = Math.max(2, .12 * k); X.beginPath(); X.moveTo(x - .12 * k, y); X.lineTo(x - .1 * k, y - .85 * k); X.moveTo(x + .12 * k, y); X.lineTo(x + .1 * k, y - .85 * k); X.stroke();
  X.fillStyle = '#eee'; X.fillRect(x - .22 * k, y - 1.5 * k, .44 * k, .7 * k); circ(x, y - 1.67 * k, .12 * k, '#e8b896');
  X.strokeStyle = '#eee'; X.lineWidth = Math.max(2, .09 * k); X.beginPath(); const sy = y - 1.42 * k;
  if (st === 'r') { X.moveTo(x - .22 * k, sy); X.lineTo(x - .9 * k, sy); X.moveTo(x + .22 * k, sy); X.lineTo(x + .9 * k, sy); }
  else if (st === 'y') { X.moveTo(x - .22 * k, sy); X.lineTo(x - .3 * k, y - .9 * k); X.moveTo(x + .22 * k, sy); X.lineTo(x + .35 * k, y - 2.3 * k); }
  else { X.moveTo(x - .22 * k, sy); X.lineTo(x - .28 * k, y - .85 * k); X.moveTo(x + .22 * k, sy); X.lineTo(x + .28 * k, y - .85 * k); }
  X.stroke();
}
function pedB(p, x, y, k) {
  const Hh = [1.75, 1.15, 1.6][p.k] * k; if (Hh < 5) return;
  if (p.hit) { X.fillStyle = p.col; X.fillRect(x - Hh * .4, y - .15 * Hh, Hh * .8, .15 * Hh); return; }
  const sw = Math.sin(p.ph) * .13 * Hh, hip = y - .5 * Hh, sh = y - .82 * Hh;
  X.lineWidth = Math.max(1.5, .09 * Hh); X.strokeStyle = '#2b3350'; X.beginPath(); X.moveTo(x - .05 * Hh, hip); X.lineTo(x - .05 * Hh + sw, y); X.moveTo(x + .05 * Hh, hip); X.lineTo(x + .05 * Hh - sw, y); X.stroke();
  X.fillStyle = p.col; X.fillRect(x - .13 * Hh, sh, .26 * Hh, hip - sh);
  X.strokeStyle = p.col; X.beginPath(); X.moveTo(x - .13 * Hh, sh + .03 * Hh); X.lineTo(x - .15 * Hh - sw * .8, hip); X.moveTo(x + .13 * Hh, sh + .03 * Hh); X.lineTo(x + .15 * Hh + sw * .8, hip); X.stroke();
  circ(x, y - .93 * Hh, .08 * Hh, '#e8b896'); if (p.k === 2) circ(x, y - .97 * Hh, .075 * Hh, '#bbb');
}
function treeB(x, y, k) { if (k < 1.5) return; X.fillStyle = '#5a3a1a'; X.fillRect(x - .12 * k, y - 2 * k, .24 * k, 2 * k); circ(x, y - 3 * k, 1.5 * k, '#2d7a35'); circ(x - .7 * k, y - 2.5 * k, k, '#3a8f42'); circ(x + .7 * k, y - 2.6 * k, k, '#276b30'); }
function lampB(x, y, k) { if (k < 1.5) return; X.fillStyle = '#444'; X.fillRect(x - .06 * k, y - 5.5 * k, .12 * k, 5.5 * k); X.fillRect(x - .06 * k, y - 5.5 * k, .6 * k, .1 * k); if (nightV > .25) glow(x + .55 * k, y - 5.4 * k, 2.2 * k, 'rgba(255,220,140,.7)'); }
function camB(x, y, k) { const r = .4 * k; if (r < 1.5) return; X.fillStyle = '#777'; X.fillRect(x - r * .08, y - 3.2 * k, r * .16, 3.2 * k); X.fillStyle = '#ccc'; X.fillRect(x - r * 1.3, y - 3.2 * k - r, r * 2.6, r * 1.4); circ(x, y - 3.2 * k - r * .3, r * .45, '#112'); circ(x + r * .8, y - 3.2 * k - r * .6, r * .15, S.time % 1 < .5 ? '#f33' : '#600'); }
let nightV = 0;
function carItems(c, mini) {
  const T = TY[c.ty], s = Math.sin(c.h), co = Math.cos(c.h);
  let col = c.col; if (T.taxi) col = [235, 200, 30]; if (T.police) col = [235, 235, 240]; if (T.amb) col = [245, 245, 245];
  if (!mini) for (const sx of [-1, 1]) for (const sy of [-.62, .62]) box(c.x + co * sx * c.w * .5 + s * sy * c.l * .5, c.y - s * sx * c.w * .5 + co * sy * c.l * .5, c.h, .28, .75, 0, .6, [12, 12, 14], .2);
  box(c.x, c.y, c.h, c.w * .8, c.l * .9, .15, .45, [20, 20, 22], 0);
  box(c.x, c.y, c.h, c.w, c.l, .35, T.b, col, -.3);
  if (T.t) { const m = c.l * ((T.a + T.c) / 2 - .5); box(c.x + s * m, c.y + co * m, c.h, c.w * .88, c.l * (T.c - T.a), T.b, T.t, [80, 110, 140], -.6); }
  if (T.taxi) box(c.x, c.y, c.h, .5, .3, T.t, T.t + .2, [250, 250, 200], -.8);
  if (T.police) box(c.x, c.y, c.h, .7, .25, T.t, T.t + .18, [30, 80, 230], -.8);
  if (T.amb) { box(c.x, c.y, c.h, c.w * 1.02, c.l * .5, 1, 1.3, [220, 30, 30], -.4); const bl = (S.time * 6 | 0) % 2; box(c.x, c.y, c.h, 1.2, .35, T.b, T.b + .2, bl ? [255, 40, 40] : [40, 80, 255], -.8); }
  if (T.t === 0 && T.l > 7) box(c.x + s * c.l * .46, c.y + co * c.l * .46, c.h, c.w * .9, .1, 1.2, T.b - .3, [70, 90, 110], -.5);
  const lc = (sx, sy, front) => {
    const px = c.x + s * c.l / 2 * sy + co * sx * c.w * .38, py = c.y + co * c.l / 2 * sy - s * sx * c.w * .38;
    box(px, py, c.h, .35, .12, .5, .75, front ? [255, 250, 200] : (c.brake ? [255, 40, 40] : [150, 20, 20]), -1);
    if (!mini && (nightV > .2 || foggy())) bill(px, py, .65, (x, y, k) => glow(x, y, (front ? .9 : c.brake ? .8 : .45) * k, front ? 'rgba(255,245,200,.8)' : 'rgba(255,40,40,.6)'));
  };
  lc(-1, 1, true); lc(1, 1, true); lc(-1, -1, false); lc(1, -1, false);
}
function render(cx2, w, h, cam, foc, mini) {
  X = cx2; CX = cam.x; CY = cam.y; CZ = cam.z; SIN = Math.sin(cam.yaw); COS = Math.cos(cam.yaw); FOC = foc; W2 = w / 2; HOR = h * .5; L = [];
  const fog = foggy(), wet = raining(), nf = night(); nightV = nf;
  FOGD = fog ? 90 : 360; FOGC = fog ? [195, 200, 205] : wet ? [170, 180, 195] : [185, 210, 235];
  const R = mini ? 2 : 4, ci = Math.round(CX / B), cj = Math.round(CY / B), rc = wet ? '#363940' : '#4b4b50';
  const sk = X.createLinearGradient(0, 0, 0, HOR); sk.addColorStop(0, fog ? '#b9bec4' : wet ? '#7f8fa3' : '#4f9be8'); sk.addColorStop(1, fog ? '#d3d6d8' : wet ? '#b9c4cf' : '#c4e4ff'); X.fillStyle = sk; X.fillRect(0, 0, w, HOR);
  if (!mini && !fog) for (let q = 0; q < 6; q++) { const sx = W2 + angd(q * 1.1 + .3, cam.yaw) * foc; if (Math.abs(sx - W2) > w) continue; const cy = HOR - h * (.2 + (q % 3) * .07); X.fillStyle = wet ? 'rgba(110,120,135,.9)' : 'rgba(255,255,255,.85)'; for (let m = 0; m < 4; m++) { X.beginPath(); X.ellipse(sx + (m - 1.5) * 34, cy + (m % 2) * 6, 40, 14, 0, 0, TAU); X.fill(); } }
  X.fillStyle = wet ? '#58645a' : '#6a7a64'; X.fillRect(0, HOR, w, h - HOR);
  for (let i = ci - R; i < ci + R; i++) for (let j = cj - R; j < cj + R; j++) {
    const x0 = i * B + RW, x1 = (i + 1) * B - RW, y0 = j * B + RW, y1 = (j + 1) * B - RW;
    rect(x0, y0, x1, y1, '#a8a8a8'); rect(x0 + 12, y0 + 12, x1 - 12, y1 - 12, '#4f8a45', .01);
  }
  for (let i = ci - R; i <= ci + R; i++) rect(i * B - RW, CY - 360, i * B + RW, CY + 360, rc, .02);
  for (let j = cj - R; j <= cj + R; j++) rect(CX - 360, j * B - RW, CX + 360, j * B + RW, rc, .02);
  if (!mini) {
    for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) {
      const cx = i * B, cy = j * B, dd = Math.hypot(cx - CX, cy - CY);
      for (const e of [-1, 1]) { rect(cx + e * (RW - .5) - .15, cy + RW, cx + e * (RW - .5) + .15, cy + B - RW, '#eee', .03); rect(cx + RW, cy + e * (RW - .5) - .15, cx + B - RW, cy + e * (RW - .5) + .15, '#eee', .03); }
      for (let t = SL + 2; t < B - SL - 2; t += 8) { rect(cx - .1, cy + t, cx + .1, cy + t + 3, '#fff', .03); rect(cx + t, cy - .1, cx + t + 3, cy + .1, '#fff', .03); }
      if (dd < 120) for (let q = 0; q < 4; q++) {
        const hd = q * PI / 2, dx = Math.sin(hd), dy = Math.cos(hd), rx = Math.cos(hd), ry = -Math.sin(hd);
        const P = (a, b, z = .04) => [cx - dx * a + rx * b, cy - dy * a + ry * b, z];
        flat([P(SL + .5, .2), P(SL + .5, 6.8), P(SL - .1, 6.8), P(SL - .1, .2)], '#fff');
        for (let s = -5; s < 5; s++) flat([P(RW + 2, s * 1.3 + .1), P(RW + 2, s * 1.3 + 1.1), P(RW + 5.5, s * 1.3 + 1.1), P(RW + 5.5, s * 1.3 + .1)], '#e8e8e8');
      }
      if (hs(i, j, 1) > .6 && dd < 130) { rect(cx + RW + .5, cy + 25, cx + RW + 6.5, cy + 38, '#3a3a3e', .03); for (let k = 0; k <= 5; k++) rect(cx + RW + .5, cy + 25 + k * 2.6 - .08, cx + RW + 6.5, cy + 25 + k * 2.6 + .08, '#fff', .04); bill(cx + RW + .8, cy + 24, 0, (x, y, k) => sign('parking', x, y, k)); }
      if (hs(i, j, 7) > .82 && dd < 150) {
        rect(cx - RW - 8, cy + 25, cx - RW - .5, cy + 38, '#6b6f72', .03); rect(cx - RW - 8, cy + 25, cx - RW - 7.7, cy + 38, '#e8c200', .04);
        box(cx - RW - 4.2, cy + 31.5, 0, 7, 13, 4.3, 4.7, [215, 40, 40], 0); for (const sy of [26, 37]) box(cx - RW - 7.4, cy + sy, 0, .3, .3, 0, 4.3, [200, 200, 200], 0); for (const sy of [29, 34]) box(cx - RW - 4.2, cy + sy, 0, .6, .6, 0, 1.3, [240, 200, 40], 0);
        bill(cx - RW - 1, cy + 22, 0, (x, y, k) => sign('station', x, y, k));
      }
      if (hs(i, j, 9) > .93 && dd < 140) {
        const y0 = cy + 60, xa = (i - 1) * B + RW, xb = (i + 1) * B - RW, a = Math.max(xa, CX - 70), b = Math.min(xb, CX + 70);
        rect(xa, y0 - 1.8, xb, y0 + 1.8, '#7a746b', .03); for (let x = Math.ceil(a / 1.2) * 1.2; x < b; x += 1.2) rect(x, y0 - 1.3, x + .4, y0 + 1.3, '#5a4632', .04);
        rect(xa, y0 - .83, xb, y0 - .67, '#aaa', .05); rect(xa, y0 + .67, xb, y0 + .83, '#aaa', .05);
        const closed = xingClosed(i, j), bl = S.time % 1 < .5;
        for (const e of [-1, 1]) {
          const px = cx + e * (RW + .5), py = y0 - e * 3; box(px, py, 0, .25, .25, 0, 1.6, [200, 200, 200], 0);
          if (closed) box(cx + e * RW / 2, py, PI / 2, .15, RW, 1.5, 1.7, bl ? [235, 235, 235] : [225, 40, 40], 0); else box(px, py, 0, .12, .12, 1.6, 3.4, [225, 40, 40], 0);
          if (closed) bill(px, py, 1.9, (x, y, k) => glow(x, y, 1.2 * k, bl ? 'rgba(255,40,40,.9)' : 'rgba(80,0,0,.4)'));
        }
        bill(cx + RW + 1.5, y0 - 30, 0, (x, y, k) => sign('rail', x, y, k));
        const tf = trainFront(i, j); if (tf !== null) for (let k = 0; k < 4; k++) { const tx = tf - 6 - 13 * k; if (tx > xa && tx < xb) box(tx, y0, PI / 2, 3, 12, .6, 3.6, k ? [60, 90, 70] : [190, 40, 40], 0); }
      }
    }
  }
  for (let i = ci - R; i < ci + R; i++) for (let j = cj - R; j < cj + R; j++) {
    const mx = (i + .5) * B, my = (j + .5) * B; if (Math.hypot(mx - CX, my - CY) > (mini ? 170 : 340) || railB(i, j)) continue;
    const x0 = i * B + RW + 12, x1 = (i + 1) * B - RW - 12, y0 = j * B + RW + 12, y1 = (j + 1) * B - RW - 12, sp = hs(i, j, 2) > .5, m1 = hs(i, j, 3), m2 = hs(i, j, 4), sch = hs(i, j, 8) > .88;
    const bc = sch ? [245, 215, 90] : BCOLS[(hs(i, j, 5) * 5) | 0], bc2 = BCOLS[(hs(i, j, 6) * 5) | 0], wn = !mini;
    if (sp) { box((x0 + x1) / 2 - 20, my, 0, 36, y1 - y0, 0, 10 + m1 * 40, bc, 0, wn); box((x0 + x1) / 2 + 20, my, 0, 36, y1 - y0, 0, 10 + m2 * 40, bc2, 0, wn); }
    else { box(mx, (y0 + y1) / 2 - 20, 0, x1 - x0, 36, 0, 10 + m1 * 40, bc, 0, wn); box(mx, (y0 + y1) / 2 + 20, 0, x1 - x0, 36, 0, 10 + m2 * 40, bc2, 0, wn); }
    if (sch && !mini && Math.hypot(mx - CX, my - CY) < 160) for (const [px, py] of [[i * B + RW + 1.5, j * B + RW + 1.5], [(i + 1) * B - RW - 1.5, j * B + RW + 1.5], [i * B + RW + 1.5, (j + 1) * B - RW - 1.5], [(i + 1) * B - RW - 1.5, (j + 1) * B - RW - 1.5]]) { bill(px, py, 0, (x, y, k) => sign('school', x, y, k)); bill(px + 1.8, py + 1.8, 0, (x, y, k) => sign('limit20', x, y, k)); }
  }
  for (const c of cars) { if (Math.hypot(c.x - CX, c.y - CY) < (mini ? 150 : 260)) carItems(c, mini); }
  if (!mini) {
    for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) {
      const cx = i * B, cy = j * B;
      for (let q = 0; q < 4; q++) {
        const hd = q * PI / 2, dx = Math.sin(hd), dy = Math.cos(hd), rx = Math.cos(hd), ry = -Math.sin(hd), ax = Math.abs(dx) > .5 ? 'h' : 'v', rl = rule(i, j, ax);
        const px = cx - dx * (SL + 1) + rx * (RW + 1.2), py = cy - dy * (SL + 1) + ry * (RW + 1.2);
        if (rl === 'light') { const st = lightSt(i, j, ax), face = (CX - cx) * -dx + (CY - cy) * -dy > 0; bill(px, py, 0, (x, y, k) => lightB(face ? st : '', x, y, k)); }
        else if (rl === 'reg') { if (q === 0) { const st = lightSt(i, j, 'v'); bill(cx + RW + 1.5, cy + RW + 1.5, 0, (x, y, k) => regB(st, x, y, k)); } }
        else bill(px, py, 0, (x, y, k) => sign(rl, x, y, k));
        const t2 = ['limit50', 'nopark', 'cross', 'limit50'][(hs(i, j, q) * 4) | 0];
        bill(cx - dx * (SL + 26) + rx * (RW + 1.2), cy - dy * (SL + 26) + ry * (RW + 1.2), 0, (x, y, k) => sign(t2, x, y, k));
        if (hs(i, j, 11 + q) > .85) bill(cx - dx * (SL + 55) + rx * (RW + 1.5), cy - dy * (SL + 55) + ry * (RW + 1.5), 0, camB);
      }
    }
    for (let i = ci - 2; i < ci + 2; i++) for (let j = cj - 2; j < cj + 2; j++) {
      if (railB(i, j)) continue; const x0 = i * B + RW + 4, x1 = (i + 1) * B - RW - 4, y0 = j * B + RW + 4, y1 = (j + 1) * B - RW - 4;
      for (let t = 0; t < 5; t++) { const a = x0 + 10 + t * (x1 - x0 - 20) / 4, b = y0 + 10 + t * (y1 - y0 - 20) / 4; for (const [px, py] of [[a, y0], [a, y1], [x0, b], [x1, b]]) { if (Math.hypot(px - CX, py - CY) > 120) continue; bill(px, py, 0, (t + i + j) % 2 ? treeB : lampB); } }
    }
    for (const p of peds) bill(p.x, p.y, 0, (x, y, k) => pedB(p, x, y, k));
    for (const p of parts) bill(p.x, p.y, p.z, (x, y, k) => { if (p.s) circ(x, y, .1 * k + .5, '#ffb030'); else { X.globalAlpha = Math.max(0, p.l / p.m); circ(x, y, (.3 + (1 - p.l / p.m) * .9) * k, '#777'); X.globalAlpha = 1; } });
  }
  L.sort((a, b) => b.d - a.d).forEach(o => o.p ? fill(o.p, o.c) : o.f());
  if (fog) { X.fillStyle = 'rgba(200,204,208,.22)'; X.fillRect(0, 0, w, h); }
  if (nf > 0) { X.fillStyle = 'rgba(4,8,30,' + .7 * nf + ')'; X.fillRect(0, 0, w, h); }
  if (S.lights && !mini) { X.globalCompositeOperation = 'lighter'; const gr = X.createLinearGradient(0, h, 0, HOR); gr.addColorStop(0, 'rgba(255,240,170,' + (.1 + .3 * nf + (S.high ? .15 : 0)) + ')'); gr.addColorStop(1, 'rgba(255,240,170,0)'); X.fillStyle = gr; X.beginPath(); X.moveTo(w * .1, h); X.lineTo(w * .9, h); X.lineTo(w * (S.high ? .65 : .6), HOR); X.lineTo(w * (S.high ? .35 : .4), HOR); X.fill(); X.globalCompositeOperation = 'source-over'; }
  if (!mini && wet) { X.fillStyle = 'rgba(190,200,215,.15)'; X.fillRect(0, 0, w, h); X.strokeStyle = 'rgba(200,215,255,.5)'; X.beginPath(); for (let i = 0; i < (S.wipers ? 30 : 110); i++) { const x = Math.random() * w, y = Math.random() * h; X.moveTo(x, y); X.lineTo(x - 4, y + 14); } X.stroke(); }
  if (!mini && S.wipers) { const an = PI * (.15 + .7 * (.5 + .5 * Math.sin(S.time * 5))); X.strokeStyle = '#000'; X.lineWidth = 5; X.beginPath(); X.moveTo(w * .5, h); X.lineTo(w * .5 + Math.cos(PI + an) * h * .8, h + Math.sin(PI + an) * h * .8); X.stroke(); }
}

/* ---------- приладова панель ---------- */
function gauge(c, cx, cy, r, max, val, step, lab, red, unit) {
  c.fillStyle = '#0b0f14'; c.strokeStyle = '#666'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); c.stroke();
  const a0 = .75 * PI, a1 = 2.25 * PI;
  for (let v = 0; v <= max; v += step) { const a = a0 + (a1 - a0) * v / max; c.strokeStyle = red && v >= red ? '#e33' : '#ddd'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx + Math.cos(a) * r * .82, cy + Math.sin(a) * r * .82); c.lineTo(cx + Math.cos(a) * r * .95, cy + Math.sin(a) * r * .95); c.stroke(); c.fillStyle = '#ddd'; c.font = '11px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(lab ? v / 1000 : v, cx + Math.cos(a) * r * .68, cy + Math.sin(a) * r * .68); }
  c.fillStyle = '#9ab'; c.fillText(unit, cx, cy + r * .5);
  const a = a0 + (a1 - a0) * Math.min(val, max) / max; c.strokeStyle = '#f33'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * r * .85, cy + Math.sin(a) * r * .85); c.stroke(); c.fillStyle = '#ccc'; c.beginPath(); c.arc(cx, cy, 5, 0, 7); c.fill();
}
const gc = $('gauges').getContext('2d');
let stnTxt = '';
function nearStn() {
  const ci = Math.round(S.x / B), cj = Math.round(S.y / B); let best = null;
  for (let i = ci - 5; i <= ci + 5; i++) for (let j = cj - 5; j <= cj + 5; j++) if (hs(i, j, 7) > .82) { const x = i * B - RW - 4.2, y = j * B + 31.5, d = Math.hypot(x - S.x, y - S.y); if (!best || d < best.d) best = { d, a: Math.atan2(x - S.x, y - S.y) }; }
  if (!best) return ''; const rel = (angd(best.a, S.h) + TAU) % TAU; return '⛽ АЗС: ' + Math.round(best.d) + ' м ' + ['⬆', '↗', '➡', '↘', '⬇', '↙', '⬅', '↖'][Math.round(rel / (PI / 4)) % 8];
}
function drawDash() {
  gc.clearRect(0, 0, 420, 190); gauge(gc, 105, 100, 80, 200, Math.abs(S.speed), 20, false, 0, 'км/год'); gauge(gc, 315, 100, 70, 8000, S.rpm, 1000, true, 6500, '×1000 об/хв');
  gc.font = '18px sans-serif'; gc.textAlign = 'center'; gc.textBaseline = 'middle'; const bl = S.blink < .45;
  gc.fillStyle = (S.sL || S.haz) && bl ? '#3f3' : '#232'; gc.fillText('◀', 150, 18); gc.fillStyle = (S.sR || S.haz) && bl ? '#3f3' : '#232'; gc.fillText('▶', 270, 18);
  gc.fillStyle = S.lights ? '#3cf' : '#223'; gc.fillText('💡', 190, 18); gc.fillStyle = S.belt ? '#232' : '#f33'; gc.fillText('🔒', 230, 18);
  gc.fillStyle = S.hb ? '#f33' : '#322'; gc.fillText('(P)', 210, 165); gc.fillStyle = S.on ? '#232' : '#fa0'; gc.fillText('ENG', 150, 165);
  gc.fillStyle = '#fff'; gc.font = 'bold 34px sans-serif'; gc.fillText(S.mode === 'manual' ? (S.gear === -1 ? 'R' : S.gear === 0 ? 'N' : S.gear) : S.ag, 210, 110);
  gc.fillStyle = '#333'; gc.fillRect(160, 176, 100, 10); gc.fillStyle = S.fuel < 8 ? '#f33' : '#3c3'; gc.fillRect(160, 176, 100 * S.fuel / S.car.fuel, 10); gc.fillStyle = '#fff'; gc.font = '10px sans-serif'; gc.fillText('⛽ ' + S.fuel.toFixed(0) + ' л', 210, 181);
  $('wheel').style.transform = 'rotate(' + S.steer * 140 + 'deg)';
}

/* ---------- цикл ---------- */
let W = 0, H = 0, last = 0, fr = 0;
function resize() { W = sc.width = sc.clientWidth; H = sc.height = sc.clientHeight; }
addEventListener('resize', resize);
function loop(t) {
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; fr++;
  if (S.run && !S.paused) update(dt);
  if (W) {
    const s = Math.sin(S.h), c = Math.cos(S.h), sh = S.shake * .25, rnd = () => (Math.random() - .5) * sh;
    const cam = { x: S.x - c * .4 + s * .3 + rnd(), y: S.y + s * .4 + c * .3 + rnd(), z: S.car.ch + rnd() * .5, yaw: S.h };
    render(g, W, H, cam, W * .8, false);
    drawDash(); const fl = $('flash'); fl.style.background = S.dazzle > S.flash ? '#fff' : '#f22'; fl.style.opacity = Math.max(S.flash * .5, S.dazzle * .8);
    render($('mC').getContext('2d'), 240, 60, { x: cam.x, y: cam.y, z: 1.25, yaw: S.h + PI }, 150, true);
    render($('mL').getContext('2d'), 90, 70, { x: S.x - c * 1, y: S.y + s * 1, z: 1.1, yaw: S.h + PI + .35 }, 70, true);
    render($('mR').getContext('2d'), 90, 70, { x: S.x + c * 1, y: S.y - s * 1, z: 1.1, yaw: S.h + PI - .35 }, 70, true);
    document.querySelectorAll('[data-a]').forEach(b => b.classList.toggle('on', !!(b.dataset.a === 'engine' ? S.on : S[b.dataset.a])));
    if (fr % 20 === 0) stnTxt = nearStn();
    $('hint').textContent = (S.mode === 'manual' ? 'Механіка: Shift — зчеплення, 1–5 / 0 / R · ' : 'Автомат: ↑ вперед, ↓ гальмо/назад · ') + stnTxt;
    $('wx').textContent = (night() > .5 ? '🌙 ' : '☀️ ') + (raining() ? '🌧 дощ (слизько)' : foggy() ? '🌫 туман' : '');
    if (AC) {
      osc.frequency.value = 30 + S.rpm / 22; gn.gain.value = S.on ? .02 + (keys.ArrowUp ? .03 : 0) : 0; hgn.gain.value = S.horn ? .05 : 0;
      const am = cars.find(q => q.amb); sgn.gain.value = am ? Math.max(0, .05 * (1 - Math.hypot(am.x - S.x, am.y - S.y) / 220)) : 0; sosc.frequency.value = 800 + 300 * Math.sin(S.time * 6);
    }
  }
  requestAnimationFrame(loop);
}
function start(mode) {
  S.mode = mode; S.run = true; S.fuel = S.car.fuel; $('menu').hidden = true; resize(); audioInit();
  if (mode === 'manual') { S.gear = 0; S.hb = true; toast('Пристебни ремінь (B), Shift + I — запуск, 1 — передача, зніми ручник (Пробіл)'); }
  else { S.on = true; S.rpm = 900; toast('Пристебни ремінь (B) і їдь: ↑ вперед'); }
}
document.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { S.car = CARS[+b.dataset.c]; document.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('sel', x === b)); });
$('startM').onclick = () => start('manual'); $('startA').onclick = () => start('auto');
resize(); requestAnimationFrame(loop);
