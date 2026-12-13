(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const WHO_DAY = 15;
  const WHO_YEAR = 5;
  const FIRST_DATE = '2019-04-05';
  const LAST_DATE = '2025-12-31';
  const MONTHS = ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'];
  const MONTHS_FULL = ['січень', 'лютий', 'березень', 'квітень', 'травень', 'червень', 'липень', 'серпень', 'вересень', 'жовтень', 'листопад', 'грудень'];
  const CATS = [
    { max: 5, name: 'Добра', color: 'var(--good)', range: '0–5 мкг/м³', text: 'не вище за річну норму ВООЗ' },
    { max: 15, name: 'Прийнятна', color: 'var(--warning)', range: '5–15 мкг/м³', text: 'вище за річну норму ВООЗ, але в межах добової' },
    { max: 50, name: 'Помірна', color: 'var(--serious)', range: '15–50 мкг/м³', text: 'перевищено добову норму ВООЗ' },
    { max: 90, name: 'Погана', color: 'var(--critical)', range: '50–90 мкг/м³', text: 'перевищено добову норму ВООЗ більш ніж утричі' },
    { max: 140, name: 'Дуже погана', color: 'var(--critical)', range: '90–140 мкг/м³', text: 'у даних Одеси 2019–2025 таких діб немає' },
    { max: Infinity, name: 'Надзвичайно погана', color: 'var(--critical)', range: 'понад 140 мкг/м³', text: 'у даних Одеси 2019–2025 таких діб немає' }
  ];

  const days = DATA.days.date.map((d, i) => ({
    date: d,
    v: DATA.days.pm25[i],
    h: DATA.days.hours[i],
    y: Number(d.slice(0, 4)),
    m: Number(d.slice(5, 7))
  }));
  const byDate = new Map(days.map(d => [d.date, d]));
  const years = Array.from(new Set(days.map(d => d.y))).sort();
  const state = { year: years[years.length - 1], monthMode: 'mean', country: 'POL' };
  const tip = document.getElementById('tooltip');

  const fmt = (v, n = 1) => v.toFixed(n).replace('.', ',');
  const fmtDate = s => `${s.slice(8, 10)}.${s.slice(5, 7)}.${s.slice(0, 4)}`;
  const cat = v => CATS.find(c => v <= c.max);
  const daysInYear = y => (new Date(Date.UTC(y + 1, 0, 1)) - new Date(Date.UTC(y, 0, 1))) / 864e5;
  const dayIndex = (s, y) => (Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) - Date.UTC(y, 0, 1)) / 864e5;
  const pluralDays = n => {
    const a = n % 10, b = n % 100;
    if (a === 1 && b !== 11) return 'доба';
    if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return 'доби';
    return 'діб';
  };

  function el(name, attrs, parent) {
    const node = document.createElementNS(NS, name);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }
  function txt(parent, x, y, s, cls, anchor) {
    const t = el('text', { x, y, class: cls || 'axis-text', 'text-anchor': anchor || 'start' }, parent);
    t.textContent = s;
    return t;
  }
  function niceMax(v, step) { return Math.max(step, Math.ceil(v / step) * step); }

  function showTip(html, cx, cy) {
    tip.innerHTML = html;
    tip.hidden = false;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let x = cx + 14, y = cy - h - 12;
    if (x + w > window.innerWidth - 8) x = cx - w - 14;
    if (x < 8) x = 8;
    if (y < 8) y = cy + 16;
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  }
  function hideTip() { tip.hidden = true; }

  function yearDays(y) { return days.filter(d => d.y === y); }

  function renderChips() {
    const box = document.getElementById('years');
    box.innerHTML = '';
    years.forEach(y => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = y === 2019 ? '2019*' : String(y);
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(y === state.year));
      b.addEventListener('click', () => {
        if (state.year === y) return;
        state.year = y;
        renderAll();
      });
      box.appendChild(b);
    });
  }

  function renderTiles() {
    const ds = yearDays(state.year);
    const mean = ds.reduce((s, d) => s + d.v, 0) / ds.length;
    const above = ds.filter(d => d.v > WHO_DAY).length;
    const max = ds.reduce((a, d) => (d.v > a.v ? d : a), ds[0]);
    const total = daysInYear(state.year);
    document.getElementById('t-mean').textContent = fmt(mean);
    document.getElementById('t-mean-sub').textContent = mean > WHO_YEAR
      ? `у ${fmt(mean / WHO_YEAR)} раза вище за річну норму ВООЗ (5)`
      : 'не вище за річну норму ВООЗ (5)';
    document.getElementById('t-above').textContent = String(above);
    document.getElementById('t-above-sub').textContent = `${fmt(above / ds.length * 100, 0)}% діб із даними; ВООЗ допускає 3–4 на рік`;
    document.getElementById('t-max').textContent = fmt(max.v);
    document.getElementById('t-max-sub').textContent = `${fmtDate(max.date)} · ${cat(max.v).name.toLowerCase()}`;
    document.getElementById('t-days').textContent = String(ds.length);
    document.getElementById('t-days-sub').textContent = `з ${total} (${fmt(ds.length / total * 100, 0)}%), мінімум 18 годин вимірів`;
    const note = document.getElementById('year-note');
    if (state.year === 2019) {
      note.hidden = false;
      note.textContent = '* 2019 — неповний рік: спостереження з 5 квітня, тож у середньому немає зимових січня–березня. Порівнювати з іншими роками напряму не можна.';
    } else {
      note.hidden = true;
    }
    document.getElementById('daily-title').textContent = `Щодня протягом ${state.year} року`;
  }

  function renderDaily() {
    const box = document.getElementById('daily-chart');
    box.innerHTML = '';
    const W = Math.max(300, box.clientWidth);
    const H = W < 500 ? 240 : 300;
    const m = { l: 34, r: 10, t: 14, b: 26 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const y = state.year;
    const ds = yearDays(y);
    const total = daysInYear(y);
    const ymax = niceMax(Math.max(30, ...ds.map(d => d.v)), 10);
    const sx = i => m.l + (i + 0.5) / total * iw;
    const sy = v => m.t + ih - v / ymax * ih;
    const ds2 = ds.map(d => ({ ...d, i: dayIndex(d.date, y) }));
    const svg = el('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Середньодобовий PM2.5 в Одесі за ${y} рік, ${ds.filter(d => d.v > WHO_DAY).length} діб понад 15 мкг/м³` }, box);
    for (let v = 0; v <= ymax; v += 10) {
      el('line', { x1: m.l, x2: W - m.r, y1: sy(v), y2: sy(v), class: v === 0 ? 'base-line' : 'grid-line' }, svg);
      txt(svg, m.l - 6, sy(v) + 4, String(v), 'axis-text', 'end');
    }
    for (let mo = 0; mo < 12; mo++) {
      const i = dayIndex(`${y}-${String(mo + 1).padStart(2, '0')}-01`, y);
      if (W < 500 && mo % 2) continue;
      txt(svg, sx(i), H - 6, MONTHS[mo], 'axis-text', 'start');
    }
    let d = '';
    ds2.forEach((p, k) => {
      const prev = ds2[k - 1];
      d += (!prev || p.i - prev.i > 1 ? 'M' : 'L') + sx(p.i).toFixed(1) + ' ' + sy(p.v).toFixed(1);
    });
    el('line', { x1: m.l, x2: W - m.r, y1: sy(WHO_DAY), y2: sy(WHO_DAY), stroke: 'var(--critical)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, svg);
    el('path', { d, fill: 'none', stroke: 'var(--series-1)', 'stroke-width': 2, 'stroke-linejoin': 'round' }, svg);
    txt(svg, W - m.r, sy(WHO_DAY) - 6, '15 — добова норма ВООЗ', 'axis-text', 'end').setAttribute('style', 'paint-order:stroke;stroke:var(--surface);stroke-width:4px;stroke-linejoin:round');
    const cross = el('line', { y1: m.t, y2: m.t + ih, stroke: 'var(--ink-2)', 'stroke-width': 1, visibility: 'hidden' }, svg);
    const dot = el('circle', { r: 5, fill: 'var(--series-1)', stroke: 'var(--surface)', 'stroke-width': 2, visibility: 'hidden' }, svg);
    const hit = el('rect', { x: m.l, y: 0, width: iw, height: H, fill: 'transparent' }, svg);
    const move = e => {
      const r = svg.getBoundingClientRect();
      const i = (e.clientX - r.left - m.l) / iw * total - 0.5;
      let best = null;
      ds2.forEach(p => { if (!best || Math.abs(p.i - i) < Math.abs(best.i - i)) best = p; });
      if (!best || Math.abs(best.i - i) > 3) { cross.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); hideTip(); return; }
      const c = cat(best.v);
      cross.setAttribute('x1', sx(best.i)); cross.setAttribute('x2', sx(best.i)); cross.setAttribute('visibility', 'visible');
      dot.setAttribute('cx', sx(best.i)); dot.setAttribute('cy', sy(best.v)); dot.setAttribute('visibility', 'visible');
      showTip(`${fmtDate(best.date)}<br><b>${fmt(best.v)} мкг/м³</b><br><span class="badge"><span class="dot" style="background:${c.color}"></span>${c.name}</span>`, e.clientX, e.clientY);
    };
    hit.addEventListener('pointermove', move);
    hit.addEventListener('pointerdown', move);
    hit.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; cross.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); hideTip(); });
  }

  function monthStats(y) {
    return MONTHS.map((_, k) => {
      const ds = days.filter(d => d.y === y && d.m === k + 1);
      if (!ds.length) return { m: k, n: 0, mean: null, share: null, above: 0 };
      const above = ds.filter(d => d.v > WHO_DAY).length;
      return { m: k, n: ds.length, mean: ds.reduce((s, d) => s + d.v, 0) / ds.length, share: above / ds.length * 100, above };
    });
  }

  function renderMonths() {
    const box = document.getElementById('month-chart');
    box.innerHTML = '';
    const st = monthStats(state.year);
    const key = state.monthMode;
    const W = Math.max(300, box.clientWidth);
    const H = W < 500 ? 220 : 260;
    const m = { l: 34, r: 8, t: 22, b: 26 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const vals = st.filter(s => s[key] !== null).map(s => s[key]);
    const ymax = key === 'share' ? niceMax(Math.max(...vals, 10), 10) : niceMax(Math.max(...vals, 10), 5);
    const step = key === 'share' ? (ymax > 50 ? 20 : 10) : 5;
    const bw = iw / 12;
    const sy = v => m.t + ih - v / ymax * ih;
    const unit = key === 'share' ? '%' : ' мкг/м³';
    const svg = el('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `PM2.5 за місяцями ${state.year} року` }, box);
    for (let v = 0; v <= ymax; v += step) {
      el('line', { x1: m.l, x2: W - m.r, y1: sy(v), y2: sy(v), class: v === 0 ? 'base-line' : 'grid-line' }, svg);
      txt(svg, m.l - 6, sy(v) + 4, String(v), 'axis-text', 'end');
    }
    const withData = st.filter(s => s[key] !== null);
    const hi = withData.reduce((a, s) => (s[key] > a[key] ? s : a), withData[0]);
    const lo = withData.reduce((a, s) => (s[key] < a[key] ? s : a), withData[0]);
    st.forEach(s => {
      const x = m.l + s.m * bw + bw * 0.18;
      const w = bw * 0.64;
      txt(svg, x + w / 2, H - 6, MONTHS[s.m], 'axis-text', 'middle');
      if (s[key] === null) {
        txt(svg, x + w / 2, sy(0) - 6, 'н/д', 'axis-text', 'middle');
        return;
      }
      const top = sy(s[key]);
      const h = Math.max(0, sy(0) - top);
      const r = Math.min(4, w / 2, h);
      const p = h > 0
        ? `M${x} ${sy(0)}V${top + r}Q${x} ${top} ${x + r} ${top}H${x + w - r}Q${x + w} ${top} ${x + w} ${top + r}V${sy(0)}Z`
        : `M${x} ${sy(0)}H${x + w}`;
      const bar = el('path', { d: p, fill: 'var(--series-1)', stroke: h > 0 ? 'none' : 'var(--series-1)', 'stroke-width': 2 }, svg);
      if (s === hi || s === lo) {
        const label = key === 'share' ? fmt(s[key], 0) + '%' : fmt(s[key]);
        txt(svg, x + w / 2, top - 6, label, 'axis-text', 'middle').setAttribute('style', 'fill:var(--ink)');
      }
      const hitBox = el('rect', { x: m.l + s.m * bw, y: m.t, width: bw, height: ih, fill: 'transparent' }, svg);
      const show = e => {
        bar.setAttribute('opacity', '0.8');
        showTip(`${MONTHS_FULL[s.m]} ${state.year}<br>Середнє: <b>${fmt(s.mean)} мкг/м³</b><br>Діб понад 15: <b>${s.above}</b> з ${s.n} (${fmt(s.share, 0)}%)`, e.clientX, e.clientY);
      };
      hitBox.addEventListener('pointermove', show);
      hitBox.addEventListener('pointerdown', show);
      hitBox.addEventListener('pointerleave', e => { bar.setAttribute('opacity', '1'); if (e.pointerType === 'mouse') hideTip(); });
    });
    const hint = document.getElementById('month-hint');
    hint.textContent = key === 'share'
      ? `Частка діб із середнім понад 15 мкг/м³. Найгірше у ${state.year}: ${MONTHS_FULL[hi.m]} (${fmt(hi.share, 0)}%).`
      : `Середній PM2.5 за місяць, мкг/м³. Найбрудніший місяць ${state.year}: ${MONTHS_FULL[hi.m]} (${fmt(hi.mean)}), найчистіший: ${MONTHS_FULL[lo.m]} (${fmt(lo.mean)}).`;
    renderMonthTable(st);
  }

  function renderMonthTable(st) {
    const wrap = document.getElementById('month-table');
    let h = '<table class="tbl"><thead><tr><th>Місяць</th><th>Діб із даними</th><th>Середнє, мкг/м³</th><th>Діб &gt; 15</th><th>%</th></tr></thead><tbody>';
    st.forEach(s => {
      h += `<tr><td>${MONTHS_FULL[s.m]}</td><td>${s.n}</td><td>${s.mean === null ? '—' : fmt(s.mean)}</td><td>${s.n ? s.above : '—'}</td><td>${s.share === null ? '—' : fmt(s.share, 0)}</td></tr>`;
    });
    wrap.innerHTML = h + '</tbody></table>';
  }

  function renderCountry() {
    const box = document.getElementById('country-chart');
    box.innerHTML = '';
    const ukr = DATA.owid.UKR;
    const oth = DATA.owid[state.country];
    const W = Math.max(300, box.clientWidth);
    const H = W < 500 ? 240 : 280;
    const m = { l: 34, r: W < 500 ? 78 : 96, t: 14, b: 26 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const x0 = Math.min(ukr.years[0], oth.years[0]);
    const x1 = Math.max(ukr.years[ukr.years.length - 1], oth.years[oth.years.length - 1]);
    const ymax = niceMax(Math.max(...ukr.values, ...oth.values), 5);
    const sx = v => m.l + (v - x0) / (x1 - x0) * iw;
    const sy = v => m.t + ih - v / ymax * ih;
    const svg = el('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `PM2.5: Україна та ${oth.name}, ${x0}–${x1}` }, box);
    for (let v = 0; v <= ymax; v += 5) {
      el('line', { x1: m.l, x2: W - m.r, y1: sy(v), y2: sy(v), class: v === 0 ? 'base-line' : 'grid-line' }, svg);
      txt(svg, m.l - 6, sy(v) + 4, String(v), 'axis-text', 'end');
    }
    for (let yv = 2000; yv <= x1; yv += (W < 500 ? 10 : 5)) txt(svg, sx(yv), H - 6, String(yv), 'axis-text', 'middle');
    el('line', { x1: m.l, x2: W - m.r, y1: sy(WHO_YEAR), y2: sy(WHO_YEAR), stroke: 'var(--ink-2)', 'stroke-width': 1, 'stroke-dasharray': '5 4' }, svg);
    txt(svg, m.l + 4, sy(WHO_YEAR) - 6, 'норма ВООЗ 5', 'axis-text', 'start');
    const line = (s, color, wdt) => el('path', { d: s.years.map((yv, i) => (i ? 'L' : 'M') + sx(yv).toFixed(1) + ' ' + sy(s.values[i]).toFixed(1)).join(''), fill: 'none', stroke: color, 'stroke-width': wdt, 'stroke-linejoin': 'round' }, svg);
    line(oth, 'var(--series-2)', 2);
    line(ukr, 'var(--series-1)', 2.5);
    const ue = sy(ukr.values[ukr.values.length - 1]);
    const oe = sy(oth.values[oth.values.length - 1]);
    let uy = ue, oy = oe;
    if (Math.abs(uy - oy) < 16) {
      const mid = (uy + oy) / 2;
      if (ue <= oe) { uy = mid - 8; oy = mid + 8; } else { uy = mid + 8; oy = mid - 8; }
    }
    const lx = sx(x1) + 6;
    const lu = txt(svg, lx, uy + 4, `Україна ${fmt(ukr.values[ukr.values.length - 1])}`, 'axis-text', 'start');
    lu.setAttribute('style', 'fill:var(--ink);font-weight:600');
    txt(svg, lx, oy + 4, `${oth.name} ${fmt(oth.values[oth.values.length - 1])}`, 'axis-text', 'start').setAttribute('style', 'fill:var(--ink)');
    const cross = el('line', { y1: m.t, y2: m.t + ih, stroke: 'var(--ink-2)', 'stroke-width': 1, visibility: 'hidden' }, svg);
    const hit = el('rect', { x: m.l, y: 0, width: iw, height: H, fill: 'transparent' }, svg);
    const move = e => {
      const r = svg.getBoundingClientRect();
      const yv = Math.round(x0 + (e.clientX - r.left - m.l) / iw * (x1 - x0));
      if (yv < x0 || yv > x1) { hideTip(); cross.setAttribute('visibility', 'hidden'); return; }
      const a = ukr.values[ukr.years.indexOf(yv)];
      const b = oth.values[oth.years.indexOf(yv)];
      cross.setAttribute('x1', sx(yv)); cross.setAttribute('x2', sx(yv)); cross.setAttribute('visibility', 'visible');
      showTip(`${yv}<br><span class="badge"><span class="dot" style="background:var(--series-1)"></span>Україна: <b>${a === undefined ? '—' : fmt(a)}</b></span><br><span class="badge"><span class="dot" style="background:var(--series-2)"></span>${oth.name}: <b>${b === undefined ? '—' : fmt(b)}</b></span>`, e.clientX, e.clientY);
    };
    hit.addEventListener('pointermove', move);
    hit.addEventListener('pointerdown', move);
    hit.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; hideTip(); cross.setAttribute('visibility', 'hidden'); });
  }

  function renderCountrySelect() {
    const sel = document.getElementById('country-select');
    sel.innerHTML = '';
    Object.keys(DATA.owid).filter(k => k !== 'UKR').forEach(k => {
      const o = document.createElement('option');
      o.value = k;
      o.textContent = DATA.owid[k].name;
      if (k === state.country) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener('change', () => { state.country = sel.value; renderCountry(); });
  }

  function renderCompare() {
    const c = DATA.compare;
    let h = '<thead><tr><th>Рік</th><th>Датчики (Одеса)</th><th>Модель CAMS (Одеса)</th><th>OWID (Україна)</th></tr></thead><tbody>';
    c.years.forEach((y, i) => {
      const b = y === state.year ? ' style="font-weight:700"' : '';
      const f = v => (v === null ? '—' : fmt(v));
      h += `<tr${b}><td>${y}${y === 2019 ? '*' : ''}</td><td>${f(c.sensors[i])}</td><td>${f(c.cams[i])}</td><td>${f(c.owidUkr[i])}</td></tr>`;
    });
    document.getElementById('compare-table').innerHTML = h + '</tbody><caption class="sr-only">Середній PM2.5, мкг/м³, за трьома джерелами</caption>';
  }

  function renderLegend() {
    const ul = document.getElementById('legend-list');
    ul.innerHTML = CATS.map(c => `<li><span class="dot" style="background:${c.color}"></span><span><b>${c.name}</b> · ${c.range} — ${c.text}</span></li>`).join('');
  }

  function setupDateForm() {
    const form = document.getElementById('date-form');
    const input = document.getElementById('date-input');
    const out = document.getElementById('date-result');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const v = input.value;
      if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) {
        out.innerHTML = '<p class="result-error">Оберіть дату в календарі.</p>';
        return;
      }
      if (v < FIRST_DATE || v > LAST_DATE) {
        out.innerHTML = `<p class="result-error">Дані є лише з ${fmtDate(FIRST_DATE)} по ${fmtDate(LAST_DATE)}.</p>`;
        return;
      }
      const d = byDate.get(v);
      if (!d) {
        out.innerHTML = `<p class="result-error">За ${fmtDate(v)} недостатньо вимірювань (менше 18 годин із 24), тому середнє за добу не рахуємо.</p>`;
        return;
      }
      const c = cat(d.v);
      const ratio = d.v / WHO_DAY;
      const cmp = d.v > WHO_DAY ? `у ${fmt(ratio)} раза вище за добову норму ВООЗ (15)` : `нижче за добову норму ВООЗ (15)`;
      out.innerHTML = `<div class="result-card" style="border-left-color:${c.color}"><p><b>${fmtDate(d.date)}: ${fmt(d.v)} мкг/м³</b></p><p><span class="badge"><span class="dot" style="background:${c.color}"></span>${c.name}</span> — ${cmp}.</p><p class="hint">Годин із вимірами: ${d.h} з 24.</p></div>`;
    });
  }

  function setupMonthControls() {
    document.querySelectorAll('.seg-btn').forEach(b => {
      b.addEventListener('click', () => {
        state.monthMode = b.dataset.mode;
        document.querySelectorAll('.seg-btn').forEach(x => {
          const on = x === b;
          x.classList.toggle('is-on', on);
          x.setAttribute('aria-checked', String(on));
        });
        renderMonths();
      });
    });
    const t = document.getElementById('toggle-table');
    const wrap = document.getElementById('month-table');
    t.addEventListener('click', () => {
      wrap.hidden = !wrap.hidden;
      t.setAttribute('aria-expanded', String(!wrap.hidden));
      t.textContent = wrap.hidden ? 'Показати таблицею' : 'Сховати таблицю';
    });
  }

  function renderAll() {
    hideTip();
    renderChips();
    renderTiles();
    renderDaily();
    renderMonths();
    renderCompare();
  }

  let rt = null;
  let lastW = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(rt);
    rt = setTimeout(() => { renderDaily(); renderMonths(); renderCountry(); }, 150);
  });
  window.addEventListener('scroll', hideTip, { passive: true });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.chart')) hideTip(); });

  renderLegend();
  renderCountrySelect();
  setupDateForm();
  setupMonthControls();
  renderAll();
  renderCountry();
})();
