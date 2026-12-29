// Главная страница: московское время, живая схема маршрутов, табло TMS
// и вкладки услуг. Автомобили, маршруты и фамилии на схеме и в табло —
// демонстрационные: это один и тот же условный парк, который движется по
// нарисованной карте. Реальные данные клиентов сюда не попадают.
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ── Московское время ── */
const clock = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});
const now = () => clock.format(new Date());
const tick = () => {
  const t = now();
  $('#msk').textContent = t;
  $('#board-time').textContent = t.slice(0, 5);
};
tick();
setInterval(tick, 1000);

/* ── Схема: условная Москва в полярных координатах (радиус МКАД = 0.8) ── */
const D = Math.PI / 180,
  SAD = 0.16,
  TTK = 0.31,
  MKAD = 0.8;
const wob = (a) => 1 + 0.05 * Math.sin(2 * a + 0.6) + 0.03 * Math.sin(3 * a + 1.9);
const P = (r, deg) => {
  const a = deg * D,
    k = r * wob(a);
  return [k * Math.cos(a), -k * Math.sin(a) * 0.94];
};
const arc = (r, a0, a1) => {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 3)),
    o = [];
  for (let i = 0; i <= n; i++) o.push(P(r, a0 + ((a1 - a0) * i) / n));
  return o;
};
const rad = (a, r0, r1) => [P(r0, a), P(r1, a)];
const mk = (pts) => {
  const L = [0];
  for (let i = 1; i < pts.length; i++)
    L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, L, len: L[L.length - 1] };
};
const at = (p, d) => {
  d = Math.max(0, Math.min(p.len, d));
  let i = 1;
  while (i < p.L.length - 1 && p.L[i] < d) i++;
  const a = p.pts[i - 1],
    b = p.pts[i],
    k = (d - p.L[i - 1]) / (p.L[i] - p.L[i - 1] || 1);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
};

/* Демонстрационный парк: автомобили, маршруты и фамилии условные */
const ST = {
  line: ['на линии', '#6f9bff'],
  wait: ['подача', '#ffb020'],
  free: ['свободен', '#9aa9bb'],
  svc: ['сервис', '#b79cff'],
};
const V = [
  {
    car: 'Toyota',
    cls: 'бизнес',
    type: 'sedan',
    drv: 'Иванов А.',
    name: 'Офис → Сити',
    ends: ['Офис ОТК', 'Сити'],
    legs: ['line', 'line'],
    path: mk(arc(TTK, 32, 176)),
    f: 0.35,
  },
  {
    car: 'Lada',
    cls: 'эконом',
    type: 'sedan',
    drv: 'Петров С.',
    name: 'Корреспонденция, круг ',
    loop: 2,
    legs: ['line'],
    path: mk(arc(SAD, 80, 440)),
    f: 0.1,
  },
  {
    car: 'Mercedes',
    cls: 'представительский',
    type: 'exec',
    drv: 'Сафин Р.',
    name: 'Шереметьево, встреча',
    ends: ['Офис ОТК', 'Шереметьево'],
    legs: ['wait', 'line'],
    path: mk([...arc(TTK, 32, 115), ...rad(115, TTK, 1.07)]),
    f: 0.55,
  },
  {
    car: 'Hyundai',
    cls: 'комфорт',
    type: 'sedan',
    drv: 'Кузнецов Д.',
    name: 'Домодедово, трансфер',
    ends: ['Центр', 'Домодедово'],
    legs: ['line', 'wait'],
    path: mk([...arc(SAD, 200, 298), ...rad(298, SAD, 1.07)]),
    f: 0.7,
  },
  {
    car: 'Микроавтобус',
    cls: 'до 19 мест',
    type: 'mini',
    drv: 'Орлов М.',
    name: 'Развоз смены',
    ends: ['Сити', 'Производство'],
    legs: ['line', 'wait'],
    path: mk([...arc(TTK, 176, 217), ...rad(217, TTK, 1)]),
    f: 0.2,
  },
  {
    car: 'Фургон',
    cls: 'грузовой',
    type: 'van',
    drv: 'Смирнов В.',
    name: 'Склад → филиал',
    ends: ['Склад', 'Филиал'],
    legs: ['line', 'wait'],
    path: mk(arc(MKAD, -38, 72)),
    f: 0.5,
  },
  {
    car: 'Volkswagen',
    tag: 'Резерв',
    cls: 'комфорт',
    type: 'sedan',
    drv: '—',
    name: 'Резерв',
    legs: ['free'],
    pos: P(0.235, 44),
    ang: -0.7,
  },
  {
    car: 'Geely',
    tag: 'На ТО',
    cls: 'эконом',
    type: 'sedan',
    drv: '—',
    name: 'Плановое ТО',
    legs: ['svc'],
    pos: P(0.55, -22),
    ang: 0.35,
  },
];
V.forEach((v, i) => {
  v.tag = v.tag || v.car;
  v.leg = 0;
  v.dir = 1;
  v.hold = 0;
  v.la = 0;
  v.side = 0;
  v.sp = 0.042 + (i % 3) * 0.006;
  v.d = v.path ? v.path.len * v.f : 0;
});
const stOf = (v) => v.legs[v.leg],
  nameOf = (v) => (v.loop ? v.name + v.loop : v.name);
const prog = (v) => {
  const k = v.d / v.path.len;
  return v.loop || v.dir > 0 ? k : 1 - k;
};
const feed = $('#feed');
const emit = (s) => {
  feed.textContent = now().slice(0, 5) + ' · ' + s;
  feed.classList.remove('pop');
  void feed.offsetWidth;
  feed.classList.add('pop');
};
function step(dt) {
  for (const v of V) {
    if (!v.path) continue;
    if (v.hold > 0) {
      v.hold -= dt;
      continue;
    }
    v.d += v.dir * v.sp * dt;
    const L = v.path.len;
    if (v.loop) {
      if (v.d >= L) {
        v.d -= L;
        emit(`Корреспонденция: круг ${v.loop} завершён · ${v.car}`);
        v.loop = (v.loop % 3) + 1;
      }
    } else if (v.d >= L || v.d <= 0) {
      v.d = Math.max(0, Math.min(L, v.d));
      emit(
        `${v.ends[v.dir > 0 ? 1 : 0]}: ${stOf(v) === 'wait' ? 'автомобиль подан' : 'рейс завершён'} · ${v.car}`,
      );
      v.dir = -v.dir;
      v.leg = 1 - v.leg;
      v.hold = 2.4;
    }
  }
}

/* Карта как в ночном навигаторе: дороги с разметкой, указатели, машины — вид сверху */
const cv = $('#map'),
  ctx = cv.getContext('2d'),
  panel = $('.hero-panel');
let W = 0,
  H = 0,
  cx = 0,
  cy = 0,
  R = 1,
  K = 1,
  fdt = 1,
  hover = null;
const X = (p) => [cx + p[0] * R, cy + p[1] * R];
const RINGS = [SAD, TTK, MKAD].map((r) => ({ r, pts: arc(r, 0, 360) }));
const RADS = [115, 72, 32, -22, -62, -98, -143, 176, 142].map((a) => rad(a, SAD, 1.7));
const MINOR = [
  ...[93, 52, 5, -42, -80, -120, -165, 158, 128].map((a) => rad(a, SAD, MKAD)),
  arc(0.23, 0, 360),
  arc(0.45, 15, 205),
  arc(0.5, -150, -30),
  arc(0.6, -170, 45),
  arc(0.68, 55, 175),
];
const RIVER = [
  [-1.6, -0.66],
  [-1.05, -0.42],
  [-0.75, -0.3],
  [-0.52, -0.4],
  [-0.4, -0.14],
  [-0.27, -0.04],
  [-0.3, 0.14],
  [-0.13, 0.17],
  [-0.05, 0.03],
  [0.07, 0.07],
  [0.17, 0.22],
  [0.1, 0.38],
  [0.3, 0.47],
  [0.52, 0.63],
  [0.85, 0.76],
  [1.6, 0.92],
];
const POI = [
  [P(1.07, 115), 'а/п Шереметьево'],
  [P(1.07, 298), 'а/п Домодедово'],
  [P(1, 217), 'Производство'],
  [P(TTK, 176), 'Сити'],
  [P(TTK, 32), 'Офис ОТК'],
  [P(0.55, -22), 'Сервис'],
  [P(MKAD, -38), 'Склад'],
  [P(MKAD, 72), 'Филиал'],
];
const SIGNS = [
  ['МКАД', P(MKAD, 150), 0],
  ['ТТК', P(TTK, -110), 0],
  ['Садовое', P(SAD, -90), 15],
];
const SANS = '"Onest",system-ui,-apple-system,"Segoe UI",sans-serif';
function fit() {
  const b = cv.getBoundingClientRect(),
    k = Math.min(devicePixelRatio || 1, 2);
  if (!b.width || !b.height) return;
  W = b.width;
  H = b.height;
  cv.width = Math.round(W * k);
  cv.height = Math.round(H * k);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const wide = W / H > 1.3;
  cx = W * (wide ? 0.735 : 0.5);
  cy = H * 0.5;
  R = wide ? Math.min(H * 0.43, W * 0.245) : Math.min(W, H) * 0.43;
  K = Math.max(0.78, Math.min(1.2, R / 260));
}
const rr = (x, y, w, h, r) => {
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
};
function path(pts, close) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = X(pts[i]);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  if (close) ctx.closePath();
  ctx.stroke();
}
function seg(p, d0, d1) {
  if (d1 - d0 < 1e-4) return;
  ctx.beginPath();
  let [x, y] = X(at(p, d0));
  ctx.moveTo(x, y);
  for (let i = 1; i < p.pts.length - 1; i++)
    if (p.L[i] > d0 && p.L[i] < d1) {
      [x, y] = X(p.pts[i]);
      ctx.lineTo(x, y);
    }
  [x, y] = X(at(p, d1));
  ctx.lineTo(x, y);
  ctx.stroke();
}
/* Автомобиль сверху: нос смотрит вдоль +x. Седан, представительский седан, микроавтобус, фургон с кабиной */
function sprite(x, y, a, type, parked) {
  const [L, w, r] = { sedan: [22, 10, 4.2], exec: [25, 10.6, 4.4], mini: [27, 11.6, 3], van: [31, 12.4, 2] }[
      type
    ],
    h = L / 2,
    b = w / 2,
    glass = '#17273b';
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(K, K);
  if (!parked) {
    const g = ctx.createLinearGradient(h, 0, h + 24, 0);
    g.addColorStop(0, 'rgba(255,240,200,.38)');
    g.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(h - 1, -b + 1.5);
    ctx.lineTo(h + 24, -b - 7);
    ctx.lineTo(h + 24, b + 7);
    ctx.lineTo(h - 1, b - 1.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,.42)';
  rr(-h + 1.2, -b + 1.8, L, w, r);
  ctx.fill();
  const body = parked ? '#a9b6c6' : '#f4f7fb';
  if (type === 'van') {
    const c = 8;
    ctx.fillStyle = body;
    rr(-h, -b, L - c - 1, w, r);
    ctx.fill();
    ctx.fillStyle = parked ? '#93a2b5' : '#c6d2e1';
    rr(h - c, -b + 1, c, w - 2, 3);
    ctx.fill();
    ctx.fillStyle = glass;
    rr(h - 4.8, -b + 2.2, 2.7, w - 4.4, 1);
    ctx.fill();
    ctx.strokeStyle = 'rgba(23,39,59,.3)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-h + 2.5, 0);
    ctx.lineTo(h - c - 3.5, 0);
    ctx.stroke();
  } else {
    ctx.fillStyle = body;
    rr(-h, -b, L, w, r);
    ctx.fill();
    ctx.fillStyle = glass;
    if (type === 'mini') {
      rr(h - 7.4, -b + 1.5, 3.4, w - 3, 1.3);
      ctx.fill();
      rr(-h + 1.6, -b + 1.8, 2, w - 3.6, 1);
      ctx.fill();
      ctx.fillRect(-h + 5, -b + 1.2, L - 14, 1.2);
      ctx.fillRect(-h + 5, b - 2.4, L - 14, 1.2);
    } else {
      rr(h - 9.6, -b + 1.5, 4.2, w - 3, 1.6);
      ctx.fill();
      rr(-h + 3, -b + 1.8, 3, w - 3.6, 1.3);
      ctx.fill();
      ctx.fillRect(-h + 7, -b + 1.2, L - 17.5, 1.1);
      ctx.fillRect(-h + 7, b - 2.3, L - 17.5, 1.1);
    }
  }
  if (!parked) {
    ctx.fillStyle = '#ffe7a0';
    ctx.fillRect(h - 1.7, -b + 1.2, 1.7, 2.1);
    ctx.fillRect(h - 1.7, b - 3.3, 1.7, 2.1);
  }
  ctx.fillStyle = '#ff5b4f';
  ctx.fillRect(-h, -b + 1.2, 1.2, 2);
  ctx.fillRect(-h, b - 3.2, 1.2, 2);
  ctx.restore();
}
function card(v) {
  const r1 = v.car + ' · ' + v.cls,
    r2 = nameOf(v) + ' · ' + ST[stOf(v)][0] + (v.drv === '—' ? '' : ' · ' + v.drv);
  ctx.textAlign = 'left';
  ctx.font = `600 12px ${SANS}`;
  const w1 = ctx.measureText(r1).width;
  ctx.font = `500 11px ${SANS}`;
  const w = Math.max(w1, ctx.measureText(r2).width) + 22,
    h = 44;
  let x = v.x + 18 * K,
    y = v.y - h - 6;
  if (x + w > W - 6) x = v.x - 18 * K - w;
  if (x < 6) x = 6;
  if (y < 6) y = v.y + 12;
  ctx.fillStyle = '#f4f7fb';
  rr(x, y, w, h, 9);
  ctx.fill();
  ctx.fillStyle = '#4a5a6e';
  ctx.fillText(r2, x + 11, y + 30);
  ctx.fillStyle = '#0e1926';
  ctx.font = `600 12px ${SANS}`;
  ctx.fillText(r1, x + 11, y + 15);
}
function draw() {
  if (!W) return;
  ctx.clearRect(0, 0, W, H);
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.globalAlpha = 1;
  ctx.textBaseline = 'middle';
  const small = W < 520,
    fs = small ? 9.5 : 10.5;
  /* город в границах МКАД и река */
  ctx.fillStyle = 'rgba(255,255,255,.032)';
  ctx.beginPath();
  RINGS[2].pts.forEach((p, i) => {
    const [x, y] = X(p);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  });
  ctx.fill();
  ctx.strokeStyle = 'rgba(111,155,255,.2)';
  ctx.lineWidth = Math.max(4, R * 0.035);
  ctx.beginPath();
  const [x0, y0] = X(RIVER[0]);
  ctx.moveTo(x0, y0);
  for (let i = 1; i < RIVER.length - 1; i++) {
    const [a, b] = X(RIVER[i]),
      [c, d] = X(RIVER[i + 1]);
    ctx.quadraticCurveTo(a, b, (a + c) / 2, (b + d) / 2);
  }
  ctx.stroke();
  /* улицы, вылетные магистрали, кольца с осевой разметкой */
  ctx.strokeStyle = 'rgba(255,255,255,.06)';
  ctx.lineWidth = 1;
  MINOR.forEach((m) => path(m));
  ctx.strokeStyle = '#23364e';
  ctx.lineWidth = 4 * K;
  RADS.forEach((r) => path(r));
  RINGS.forEach((g) => {
    ctx.lineWidth = (g.r === MKAD ? 8 : 6) * K;
    path(g.pts, true);
  });
  ctx.setLineDash([5 * K, 7 * K]);
  ctx.strokeStyle = 'rgba(232,237,244,.2)';
  ctx.lineWidth = 1;
  RINGS.forEach((g) => path(g.pts, true));
  ctx.setLineDash([]);
  /* маршруты: что впереди — ярко, пройденное — бледно */
  for (const v of V) {
    if (!v.path) continue;
    const L = v.path.len,
      fwd = v.dir > 0;
    ctx.strokeStyle = ST[stOf(v)][1];
    ctx.lineWidth = 3 * K;
    if (v.loop) {
      const e = v.d + 0.3;
      ctx.globalAlpha = 0.22;
      seg(v.path, 0, L);
      ctx.globalAlpha = 0.9;
      seg(v.path, v.d, Math.min(L, e));
      if (e > L) seg(v.path, 0, e - L);
    } else {
      ctx.globalAlpha = 0.18;
      fwd ? seg(v.path, 0, v.d) : seg(v.path, v.d, L);
      ctx.globalAlpha = 0.9;
      fwd ? seg(v.path, v.d, L) : seg(v.path, 0, v.d);
    }
  }
  ctx.globalAlpha = 1;
  /* дорожные указатели и точки назначения */
  const boxes = [];
  ctx.font = `600 ${fs - 1}px ${SANS}`;
  ctx.textAlign = 'center';
  SIGNS.forEach(([t, p, dy]) => {
    if (small && dy) return;
    let [x, y] = X(p);
    y += dy * K;
    const w = ctx.measureText(t).width + 12,
      h = 15;
    ctx.fillStyle = '#1d52d0';
    rr(x - w / 2, y - h / 2, w, h, 3);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillText(t, x, y + 0.5);
    boxes.push([x - w / 2, y - h / 2, w, h]);
  });
  ctx.font = `500 ${fs}px ${SANS}`;
  POI.forEach(([p, n]) => {
    const [x, y] = X(p),
      far = Math.hypot(p[0], p[1]) > 0.9,
      left = far ? x > cx : x < cx,
      tw = ctx.measureText(n).width,
      ty = y + (far ? 0 : 13),
      tx = x + (left ? -10 : 10);
    ctx.fillStyle = '#e8edf4';
    ctx.beginPath();
    ctx.arc(x, y, 3.8, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#0e1926';
    ctx.beginPath();
    ctx.arc(x, y, 1.6, 0, 7);
    ctx.fill();
    ctx.fillStyle = 'rgba(232,237,244,.86)';
    ctx.textAlign = left ? 'right' : 'left';
    ctx.fillText(n, tx, ty);
    boxes.push([left ? tx - tw - 2 : tx - 2, ty - 8, tw + 4, 16], [x - 6, y - 6, 12, 12]);
  });
  /* автомобили */
  for (const v of V) {
    let p = v.pos;
    v.h = v.h === undefined ? v.ang || 0 : v.h;
    if (v.path) {
      const L = v.path.len,
        q = (d) => at(v.path, v.loop ? ((d % L) + L) % L : d);
      p = q(v.d);
      if (!(v.hold > 0)) {
        const a = q(v.d - 0.012),
          b = q(v.d + 0.012);
        v.h = Math.atan2(b[1] - a[1], b[0] - a[0]) + (v.dir > 0 ? 0 : Math.PI);
      }
    }
    [v.x, v.y] = X(p);
    boxes.push([v.x - 15 * K, v.y - 15 * K, 30 * K, 30 * K]);
  }
  for (const v of V) sprite(v.x, v.y, v.h, v.type, !v.path);
  /* подписи: марка или состояние; не перекрывают машины, точки и друг друга */
  const hit = (x, y, w, h) =>
    x < 4 ||
    y < 4 ||
    x + w > W - 4 ||
    y + h > H - 4 ||
    boxes.some((b) => x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1]);
  ctx.font = `600 ${fs}px ${SANS}`;
  ctx.textAlign = 'left';
  for (const v of V) {
    const w = ctx.measureText(v.tag).width + 25,
      h = 19,
      o = 17 * K + 1,
      C = [
        [v.x + o, v.y - h - 3],
        [v.x + o, v.y + 3],
        [v.x - o - w, v.y - h - 3],
        [v.x - o - w, v.y + 3],
        [v.x - w / 2, v.y - o - h],
        [v.x - w / 2, v.y + o],
      ];
    let at2 = -1;
    if (!(small && !v.path))
      for (const i of [v.side, 0, 1, 2, 3, 4, 5])
        if (!hit(C[i][0], C[i][1], w, h)) {
          at2 = i;
          break;
        }
    if (at2 >= 0) {
      v.side = at2;
      v.cx = C[at2][0];
      v.cy = C[at2][1];
      boxes.push([v.cx, v.cy, w, h]);
    }
    v.la += ((at2 >= 0 && v !== hover ? 1 : 0) - v.la) * Math.min(1, fdt * 9);
    if (v.la < 0.03 || v.cx === undefined) continue;
    ctx.globalAlpha = v.la;
    ctx.fillStyle = 'rgba(14,25,38,.9)';
    rr(v.cx, v.cy, w, h, h / 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.22)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = ST[stOf(v)][1];
    ctx.beginPath();
    ctx.arc(v.cx + 10, v.cy + h / 2, 3, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#e8edf4';
    ctx.fillText(v.tag, v.cx + 17, v.cy + h / 2 + 0.5);
  }
  ctx.globalAlpha = 1;
  if (hover) card(hover);
}
const pick = (e) => {
  const b = cv.getBoundingClientRect(),
    x = e.clientX - b.left,
    y = e.clientY - b.top;
  let best = null,
    bd = 30;
  for (const v of V) {
    const d = Math.hypot(v.x - x, v.y - y);
    if (d < bd) {
      bd = d;
      best = v;
    }
  }
  hover = best;
  panel.style.cursor = best ? 'pointer' : '';
  if (reduce) draw();
};
panel.addEventListener('pointermove', pick);
panel.addEventListener('pointerdown', pick);
panel.addEventListener('pointerleave', () => {
  hover = null;
  panel.style.cursor = '';
  if (reduce) draw();
});

/* ── Табло TMS: те же автомобили, что на схеме ── */
const rows = $('#board-rows'),
  none = $('#board-none'),
  fb = $$('.filters button');
let filter = 'all';
const ICON = { sedan: 'i-sedan', exec: 'i-sedan', mini: 'i-mini', van: 'i-van' };
rows.innerHTML = V.map(
  (v) =>
    `<tr><td><span class="veh"><svg><use href="#${ICON[v.type]}"/></svg><span><b>${v.car}</b><small>${v.cls}</small></span></span></td><td><span></span>${v.path ? '<i class="trk"><i></i></i>' : ''}</td><td>${v.drv}</td><td><span class="st"></span></td></tr>`,
).join('');
const TR = [...rows.children];
function board() {
  const n = { all: V.length, line: 0, wait: 0, free: 0, svc: 0 };
  let shown = 0;
  V.forEach((v, i) => {
    const s = stOf(v),
      tr = TR[i],
      c = tr.cells,
      nm = nameOf(v);
    n[s]++;
    if (tr.dataset.s !== s) {
      if (tr.dataset.s) {
        tr.classList.remove('flash');
        void tr.offsetWidth;
        tr.classList.add('flash');
      }
      tr.dataset.s = s;
      c[3].firstChild.textContent = ST[s][0];
    }
    if (c[1].firstChild.textContent !== nm) c[1].firstChild.textContent = nm;
    if (v.path) c[1].lastChild.firstChild.style.setProperty('--t', prog(v).toFixed(3));
    const hide = filter !== 'all' && filter !== s;
    if (tr.hidden !== hide) tr.hidden = hide;
    if (!hide) shown++;
  });
  none.hidden = shown > 0;
  fb.forEach((b) => {
    const k = String(n[b.dataset.f]);
    const out = b.querySelector('b');
    if (out.textContent !== k) out.textContent = k;
  });
}
fb.forEach((b) =>
  b.addEventListener('click', () => {
    filter = b.dataset.f;
    fb.forEach((x) => x.setAttribute('aria-pressed', x === b));
    board();
  }),
);

/* Цикл идёт, только пока схема или табло на экране */
let last = 0,
  raf = 0,
  tb = 0,
  seenMap = true,
  seenBoard = false;
function frame(t) {
  raf = 0;
  const dt = Math.min(0.05, (t - last) / 1000) || 0;
  last = t;
  step(dt);
  fdt = dt;
  if (seenMap) draw();
  if (t - tb > 180) {
    tb = t;
    board();
  }
  loop();
}
function loop() {
  if (!raf && !reduce && !document.hidden && (seenMap || seenBoard)) raf = requestAnimationFrame(frame);
}
const seen = new IntersectionObserver((es) => {
  es.forEach((e) => {
    if (e.target === panel) seenMap = e.isIntersecting;
    else seenBoard = e.isIntersecting;
  });
  loop();
});
seen.observe(panel);
seen.observe($('.board'));
document.addEventListener('visibilitychange', loop);
new ResizeObserver(() => {
  fit();
  fdt = 1;
  draw();
}).observe(cv);
document.fonts && document.fonts.ready.then(draw);
fit();
draw();
board();
loop();

/* ── Услуги: вкладки с переходом между панелями ── */
const tabs = $$('.svc-tabs [role=tab]');
const pickTab = (t, focus) => {
  const swap = () =>
    tabs.forEach((x) => {
      const on = x === t;
      x.setAttribute('aria-selected', on);
      x.tabIndex = on ? 0 : -1;
      $('#' + x.getAttribute('aria-controls')).hidden = !on;
    });
  document.startViewTransition && !reduce ? document.startViewTransition(swap) : swap();
  if (focus) t.focus();
  t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
};
tabs.forEach((t, i) => {
  t.addEventListener('click', () => pickTab(t));
  t.addEventListener('keydown', (e) => {
    const n = tabs.length,
      j = {
        ArrowDown: (i + 1) % n,
        ArrowRight: (i + 1) % n,
        ArrowUp: (i - 1 + n) % n,
        ArrowLeft: (i - 1 + n) % n,
        Home: 0,
        End: n - 1,
      }[e.key];
    if (j !== undefined) {
      e.preventDefault();
      pickTab(tabs[j], true);
    }
  });
});
