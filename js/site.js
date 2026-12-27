const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const phone = matchMedia('(max-width: 760px)');

/* The results: everything about a year comes from reports/<year>.json. See reports/README.md. */
let years = [], report;
const reports = {}, running = {};

const heading = k => `<div class="yr">${years.length > 1
    ? `<span class="yrs" role="group" aria-label="Year">${years.map(y => `<button type="button" data-year="${esc(y)}" aria-pressed="${y === report.year}">${esc(y)}</button>`).join('')}</span>`
    : `<b>${esc(report.year)}</b>`}<span>${esc(report.basis)}</span></div>
  <div class="hd"><h2>${esc(report[k].title)}</h2><p>${esc(report[k].text)}</p></div>`;

function falls([ours, index]) {
  const deep = Math.min(ours, index), bar = (v, name) => `<div><i style="height:${v / deep * 100}%"></i><p><b>${pct(v)}</b>${name}</p></div>`;
  return `<div class="falls" role="img" aria-label="Worst fall: Hustle 500 ${pct(ours)}, S&amp;P 500 ${pct(index)}">${bar(ours, 'Hustle 500')}${bar(index, 'S&amp;P 500')}</div>`;
}

function showReport() {
  const { months, risk } = report, { trades } = risk, put = (k, html) => { $(`[data-report=${k}]`).innerHTML = html; };
  Object.values(running).forEach(c => c.stop());
  put('home', `<dl class="pair"><div><dt>Hustle 500 in ${esc(report.year)}</dt><dd class="${sign(months.hustle.at(-1))}">${pct(months.hustle.at(-1))}</dd></div><div><dt>S&amp;P 500</dt><dd class="${months.index.at(-1) < 0 ? 'down' : ''}">${pct(months.index.at(-1))}</dd></div></dl><div id="homeChart"></div>`);
  put('performance', `${heading('performance')}<div id="yearChart" class="grow"></div>`);
  put('risk', `${heading('risk')}<div class="split">${falls(risk.fall)}<table><thead><tr><td></td><th scope="col">Hustle 500</th><th scope="col">S&amp;P 500</th></tr></thead><tbody>${risk.measures.map(m => `<tr><th scope="row">${esc(m[0])}</th><td>${esc(m[1])}</td><td>${esc(m[2])}</td></tr>`).join('')}</tbody></table>
    <div class="trades"><h3>${esc(trades.title)}</h3><p>${esc(trades.text)}</p>
      <dl class="facts"><div class="ratio" style="--win:${Math.min(1, trades.winToLoss) * 100}%;--loss:${Math.min(1, 1 / trades.winToLoss) * 100}%"><dd>${trades.winToLoss.toFixed(2)}×</dd><dt>average win against average loss</dt></div><div><dd>${trades.daysHeld.toFixed(1)}</dd><dt>days held on average</dt></div></dl></div></div>`);
  put('notes', esc(report.notes));
  // Each closed sheet still shows its main figure.
  const figures = { performance: `${pct(months.hustle.at(-1))} in ${report.year}`, risk: risk.tag };
  for (const k in figures) $(`[data-figure=${k}]`).textContent = figures[k];
  $('[data-figure=performance]').className = sign(months.hustle.at(-1));
  $('[data-figure=risk]').className = 'up';
  running.home = makeChart($('#homeChart'), report, { full: false, index: '#77777d' });
  running.performance = makeChart($('#yearChart'), report);
}

async function loadReports() {
  const get = async name => { const r = await fetch(`reports/${name}.json`); if (!r.ok) throw Error(name); return r.json(); };
  years = await get('index');
  await Promise.all(years.map(async y => { reports[y] = await get(y); }));
  report = reports[years[0]];
  showReport();
  running[sections[open].id]?.play();
}

/* The sheets: one is open, the rest wait as labelled edges. The address says which, so links and Back work. */
const sections = $$('.folio > section'), names = sections.map(s => s.id), end = names.length - 1;
let open = -1;

function openSheet(i, first) {
  if (i === open) return;
  open = i;
  sections.forEach((s, k) => {
    s.classList.toggle('on', k === i);
    s.querySelector('.sheet').inert = k !== i;
    k === i ? s.querySelector('.edge').setAttribute('aria-current', 'true') : s.querySelector('.edge').removeAttribute('aria-current');
  });
  $$('.top nav a').forEach(a => a.hash.slice(1) === names[i] ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  const sheet = sections[i].querySelector('.sheet');
  sheet.querySelector('.in').scrollTop = 0;
  running[names[i]]?.play();
  if (first && !i) return;
  // On phones the sheets are stacked and the page itself scrolls, so bring the opened one to the top.
  if (phone.matches) scrollTo(0, i ? sections[i].getBoundingClientRect().top + scrollY - $('.top').offsetHeight : 0);
  if (!first) sheet.focus({ preventScroll: true });
}
const route = first => {
  const want = location.hash.slice(1);
  const moved = { products: 'performance', trading: 'risk', strategies: 'home' };  // addresses that used to exist
  openSheet(Math.max(0, names.indexOf(moved[want] || want)), first === true);
};
const turn = by => { const i = clamp(open + by, 0, end); if (i !== open) location.hash = names[i]; };
addEventListener('hashchange', route);
route(true);

// Scrolling turns the sheet once the open one has nothing left to show. Momentum is ignored until the wheel rests.
let sum = 0, last = 0, turned = false;
$('.folio').addEventListener('wheel', e => {
  if (phone.matches || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
  if (e.timeStamp - last > 180) { sum = 0; turned = false; }
  last = e.timeStamp;
  if (turned) return;
  const s = sections[open].querySelector('.in');
  if (e.deltaY > 0 ? s.scrollTop + s.clientHeight < s.scrollHeight - 2 : s.scrollTop > 0) { turned = true; return; }
  sum += e.deltaY * (e.deltaMode ? 30 : 1);
  if (Math.abs(sum) > 50) { turned = true; turn(Math.sign(sum)); }
}, { passive: true });
addEventListener('keydown', e => {
  const by = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
  if (by && !phone.matches && !e.altKey && !e.metaKey && !e.ctrlKey && !e.target.closest('input, textarea')) { e.preventDefault(); turn(by); }
});

document.addEventListener('click', e => {
  const b = e.target.closest('[data-year]');
  if (!b) return;
  report = reports[b.dataset.year];
  showReport();
  $(`#${names[open]} [data-year="${report.year}"]`)?.focus();
});

$('#now').textContent = new Date().getFullYear();

loadReports().catch(() => {
  $$('[data-report=performance], [data-report=risk]').forEach(e => { e.innerHTML = '<p>The results could not be loaded. Please refresh the page.</p>'; });
});
