// The performance chart. It fits itself to however many months the report has.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const pct = n => (n < 0 ? '−' : '+') + Math.abs(n).toFixed(2) + '%';
const sign = n => n < 0 ? 'down' : 'up';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const unit = () => parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;

// The lowest and highest value two series reach over the first `to` months, with breathing room.
function range(a, b, to) {
  const v = [...a.slice(0, Math.ceil(to) + 1), ...b.slice(0, Math.ceil(to) + 1)];
  const lo = Math.min(...v), hi = Math.max(...v), pad = (hi - lo || 1) * .08;
  return [lo - pad, hi + pad];
}

// The area between two lines, as a green path where the first leads and a red one where it trails.
function gap(a, b, X, Y) {
  const d = { up: '', down: '' }, at = (i, v) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`;
  for (let i = 0; i < a.length - 1; i++) {
    const g0 = a[i] - b[i], g1 = a[i + 1] - b[i + 1];
    if (g0 * g1 < 0) {
      const t = g0 / (g0 - g1), x = i + t, v = a[i] + (a[i + 1] - a[i]) * t;
      d[sign(g0)] += `M${at(i, a[i])}L${at(x, v)}L${at(i, b[i])}Z`;
      d[sign(g1)] += `M${at(x, v)}L${at(i + 1, a[i + 1])}L${at(i + 1, b[i + 1])}Z`;
    } else d[sign(g0 || g1)] += `M${at(i, a[i])}L${at(i + 1, a[i + 1])}L${at(i + 1, b[i + 1])}L${at(i, b[i])}Z`;
  }
  return d;
}

let charts = 0;
// report: one year's data. full: adds the month readout, month picking and the zoom buttons.
// Hustle 500 is green above zero and red below it. The index is grey, and red below zero.
// Returns play(), which draws the line from January on, and stop().
function makeChart(host, report, { full = true, index = '#5c5c63' } = {}) {
  const H = [0, ...report.months.hustle], S = [0, ...report.months.index], n = H.length - 1, F = report.focus, id = 'chart' + ++charts;
  const windows = { year: [0, n, ...range(H, S, n)] };
  if (F) windows.focus = [0, F.to + .2, ...range(H, S, F.to)];
  host.classList.add('chart'); host.classList.toggle('full', full);
  host.innerHTML = (full ? '<div class="read"><b></b><span><small>Hustle 500</small><i></i></span><span class="rs"><small>S&amp;P 500</small><i></i></span><span><small>Lead, in points</small><i></i></span></div>' : '')
    + '<svg></svg>'
    + (full && F ? '<div class="zoom"><button type="button" aria-pressed="true">Full year</button><button type="button" aria-pressed="false"></button></div>' : '');
  const svg = host.querySelector('svg'), read = host.querySelector('.read');
  // view is the window on screen, month the one read out, drawn how far along the line has got.
  let view = [...windows.year], month = n, drawn = n, frame = 0;

  if (full) {
    svg.setAttribute('role', 'slider'); svg.tabIndex = 0;
    svg.setAttribute('aria-label', 'Month'); svg.setAttribute('aria-valuemin', 1); svg.setAttribute('aria-valuemax', n);
  } else svg.setAttribute('aria-hidden', true);

  function draw() {
    const w = svg.clientWidth, h = svg.clientHeight, u = unit();
    if (!w || !h) return;
    const foot = full ? 30 * u : 4 * u;
    const X = i => 10 * u + (i - view[0]) / (view[1] - view[0]) * (w - 20 * u);
    const Y = v => h - foot - (v - view[2]) / (view[3] - view[2]) * (h - foot - 10 * u);
    const path = a => a.map((v, i) => X(i).toFixed(1) + ' ' + Y(v).toFixed(1));
    const lead = gap(H, S, X, Y), zero = Y(0), split = (name, above) => `<linearGradient id="${id + name}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="${h}"><stop offset="${clamp(zero / h, 0, 1)}" stop-color="${above}"/><stop offset="${clamp(zero / h, 0, 1)}" stop-color="var(--down)"/></linearGradient>`;
    const tight = w / (view[1] - view[0]) < 44 * u;
    svg.innerHTML = `${split('h', 'var(--up)')}${split('s', index)}<clipPath id="${id}"><rect width="${drawn < n ? X(drawn) : w}" height="${h}"/></clipPath>
      <line x2="${w}" y1="${Y(0)}" y2="${Y(0)}" stroke="${index}" opacity=".3"/>
      <g clip-path="url(#${id})" fill="none">
        <path d="${lead.up}" fill="var(--up)" opacity=".13"/><path d="${lead.down}" fill="var(--down)" opacity=".13"/>
        <path d="M${path(S).join('L')}" stroke="url(#${id}s)" stroke-width="${2 * u}"/>
        <path d="M${path(H).join('L')}" stroke="url(#${id}h)" stroke-width="${5 * u}" stroke-linejoin="round"/>
      </g>` + (full ? `
      <line x1="${X(month)}" x2="${X(month)}" y2="${h - foot}" stroke="${index}" opacity=".5"/>
      <circle cx="${X(month)}" cy="${Y(S[month])}" r="${6 * u}" fill="${S[month] < 0 ? 'var(--down)' : index}"/>
      <circle cx="${X(month)}" cy="${Y(H[month])}" r="${9 * u}" fill="var(--${sign(H[month])})"/>
      ${MONTHS.slice(0, n).map((t, i) => X(i + 1) > w + 4 ? '' : `<text x="${clamp(X(i + 1), 14 * u, w - 16 * u)}" y="${h - 6 * u}" text-anchor="middle" fill="${i + 1 === month ? '#000' : index}" font-weight="${i + 1 === month ? 600 : 400}">${tight ? t[0] : t.slice(0, 3)}</text>`).join('')}` : '');
    if (!full) return;
    const ahead = H[month] - S[month], [a, b, c] = read.querySelectorAll('i');
    read.querySelector('b').textContent = `${MONTHS[month - 1]} ${report.year}`;
    a.textContent = pct(H[month]); b.textContent = pct(S[month]); c.textContent = (ahead < 0 ? '−' : '') + Math.abs(ahead).toFixed(2);
    a.className = sign(H[month]); b.className = S[month] < 0 ? 'down' : ''; c.className = sign(ahead);
    svg.setAttribute('aria-valuenow', month);
    svg.setAttribute('aria-valuetext', `${MONTHS[month - 1]}: Hustle 500 ${pct(H[month])}, S&P 500 ${pct(S[month])}`);
  }

  function animate(ms, step, done) {
    cancelAnimationFrame(frame);
    if (calm.matches) { done(); return draw(); }
    const t0 = performance.now();
    const tick = t => {
      const k = clamp((t - t0) / ms, 0, 1);
      if (k < 1) { step(k); frame = requestAnimationFrame(tick); } else done();
      draw();
    };
    frame = requestAnimationFrame(tick);
  }
  const finish = () => { cancelAnimationFrame(frame); drawn = n; };

  if (full) {
    const pick = k => { finish(); month = clamp(k, 1, Math.floor(view[1])); draw(); };
    const at = e => { const b = svg.getBoundingClientRect(); pick(Math.round(view[0] + (e.clientX - b.left) / b.width * (view[1] - view[0]))); };
    svg.addEventListener('pointermove', at); svg.addEventListener('pointerdown', at);
    svg.addEventListener('keydown', e => {
      const to = { ArrowRight: month + 1, ArrowUp: month + 1, ArrowLeft: month - 1, ArrowDown: month - 1, Home: 1, End: n }[e.key];
      if (to !== undefined) { e.preventDefault(); e.stopPropagation(); pick(to); }
    });
    const buttons = [...host.querySelectorAll('.zoom button')];
    if (F) buttons[1].textContent = F.label;
    buttons.forEach((b, i) => b.addEventListener('click', () => {
      buttons.forEach(o => o.setAttribute('aria-pressed', o === b));
      const from = [...view], to = i ? windows.focus : windows.year;
      finish(); month = i ? F.month : n;
      animate(700, k => { const e = 1 - (1 - k) ** 3; view = from.map((v, j) => v + (to[j] - v) * e); }, () => { view = [...to]; });
    }));
  }
  const seen = new ResizeObserver(draw); seen.observe(svg);
  return {
    play() {
      animate(full ? 1800 : 1500, k => { drawn = n * (1 - (1 - k) ** 2); if (full) month = clamp(Math.round(drawn), 1, n); }, () => { drawn = n; month = n; });
    },
    stop() { cancelAnimationFrame(frame); seen.disconnect(); }
  };
}
