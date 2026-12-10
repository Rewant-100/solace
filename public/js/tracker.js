// =========================================================
//  Mood tracker: stats, line chart (hand-made SVG), insights
// =========================================================
const DAY_MS = 24 * 60 * 60 * 1000;

const Tracker = {
  days: 30,
  dirty: true,      // true = data changed, fetch again
  all: [],          // last 90 days of check-ins
  insights: { low: [], high: [] },

  init() {
    document.getElementById('range-seg').addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      this.days = Number(btn.dataset.days);
      document.querySelectorAll('#range-seg button').forEach((b) => b.classList.toggle('active', b === btn));
      this.render();
    });

    document.getElementById('entries').addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-del]');
      if (!btn || !confirm('Delete this check-in?')) return;
      await API.del(`/api/mood/${btn.dataset.del}`);
      this.dirty = true;
      this.load();
    });

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { if (App.current === 'tracker') this.render(); }, 150);
    });
  },

  async load() {
    if (this.dirty) {
      try {
        [this.all, this.insights] = await Promise.all([
          API.get('/api/mood?days=90'),
          API.get('/api/mood/insights'),
        ]);
        this.dirty = false;
      } catch (err) {
        toast(err.message);
        return;
      }
    }
    this.render();
  },

  render() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(today.getTime() - (this.days - 1) * DAY_MS);
    const inRange = this.all.filter((e) => new Date(e.created_at) >= start);

    // One point per calendar day (average of that day's check-ins)
    const byDay = {};
    for (const e of inRange) (byDay[dayKey(e.created_at)] ||= []).push(e);
    const series = [];
    for (let i = 0; i < this.days; i += 1) {
      const date = new Date(start.getTime() + i * DAY_MS);
      const list = byDay[dayKey(date)] || [];
      const tags = [...new Set(list.flatMap((e) => e.tags))];
      series.push({
        date,
        avg: list.length ? list.reduce((s, e) => s + e.mood, 0) / list.length : null,
        count: list.length,
        tags,
      });
    }

    this.renderStats(inRange, series);
    this.renderChart(series);
    this.renderTable(series);
    this.renderInsights();
    this.renderEntries(inRange);
  },

  renderStats(inRange, series) {
    const avg = inRange.length ? inRange.reduce((s, e) => s + e.mood, 0) / inRange.length : null;
    const daysWithData = series.filter((d) => d.count).length;

    // Streak: consecutive days with a check-in, ending today (or yesterday)
    const days = new Set(this.all.map((e) => dayKey(e.created_at)));
    let cursor = new Date();
    if (!days.has(dayKey(cursor))) cursor = new Date(cursor.getTime() - DAY_MS);
    let streak = 0;
    while (days.has(dayKey(cursor))) { streak += 1; cursor = new Date(cursor.getTime() - DAY_MS); }

    // This week vs the week before
    const now = Date.now();
    const avgOf = (list) => (list.length ? list.reduce((s, e) => s + e.mood, 0) / list.length : null);
    const thisWeek = avgOf(this.all.filter((e) => now - new Date(e.created_at) < 7 * DAY_MS));
    const lastWeek = avgOf(this.all.filter((e) => {
      const age = now - new Date(e.created_at);
      return age >= 7 * DAY_MS && age < 14 * DAY_MS;
    }));
    let trend = '—';
    let trendSub = 'Need two weeks of data';
    if (thisWeek !== null && lastWeek !== null) {
      const diff = thisWeek - lastWeek;
      trend = `${diff >= 0 ? '▲ +' : '▼ '}${diff.toFixed(1)}`;
      trendSub = diff >= 0 ? 'vs previous 7 days — nice!' : 'vs previous 7 days — be gentle with yourself';
    }

    const tile = (label, value, sub) =>
      `<div class="stat"><div class="label">${label}</div><div class="value">${value}</div><div class="sub">${sub}</div></div>`;
    document.getElementById('stats').innerHTML = [
      tile('Average mood', avg === null ? '—' : `${moodInfo(avg).emoji} ${avg.toFixed(1)}`, `last ${this.days} days`),
      tile('Check-ins', inRange.length, `on ${daysWithData} of ${this.days} days`),
      tile('Streak', `🔥 ${streak}`, streak === 1 ? 'day — keep it going!' : 'days in a row'),
      tile('This week', trend, trendSub),
    ].join('');
  },

  renderChart(series) {
    const el = document.getElementById('chart');
    if (!series.some((d) => d.avg !== null)) {
      el.innerHTML = '<div class="empty">No check-ins in this range yet.<br>Your mood line will grow here after your first check-in 🌱</div>';
      return;
    }

    const W = Math.max(el.clientWidth, 300);
    const H = 240;
    const m = { t: 12, r: 14, b: 26, l: 28 };
    const iw = W - m.l - m.r;
    const ih = H - m.t - m.b;
    const n = series.length;
    const step = n > 1 ? iw / (n - 1) : 0;
    const x = (i) => (n > 1 ? m.l + i * step : m.l + iw / 2);
    const y = (v) => m.t + ih - ((v - 1) / 9) * ih;

    // Gridlines + y labels
    const grid = [1, 4, 7, 10].map((v) =>
      `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}"/>`).join('');
    const yLabels = [1, 4, 7, 10].map((v) =>
      `<text x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('');

    // A few x labels (dates)
    const tickCount = Math.min(n, W < 520 ? 4 : 6);
    const ticks = [...new Set(Array.from({ length: tickCount }, (_, k) =>
      Math.round((k * (n - 1)) / Math.max(tickCount - 1, 1))))];
    const xLabels = ticks.map((i, k) => {
      const anchor = k === 0 ? 'start' : k === ticks.length - 1 ? 'end' : 'middle';
      const label = series[i].date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      return `<text x="${x(i)}" y="${H - 6}" text-anchor="${anchor}">${label}</text>`;
    }).join('');

    // Line: break it where a day has no check-in
    let d = '';
    let penDown = false;
    series.forEach((p, i) => {
      if (p.avg === null) { penDown = false; return; }
      d += `${penDown ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.avg).toFixed(1)} `;
      penDown = true;
    });
    const dots = series.map((p, i) => (p.avg === null ? ''
      : `<circle class="dot" cx="${x(i)}" cy="${y(p.avg)}" r="4"/>`)).join('');

    el.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Line chart of daily average mood over the last ${this.days} days">
        <g class="grid">${grid}</g>
        <g class="axis">${yLabels}${xLabels}</g>
        <line class="crosshair" y1="${m.t}" y2="${m.t + ih}" visibility="hidden"/>
        <path class="line" d="${d}"/>
        ${dots}
        <circle class="dot hover-dot" r="6" visibility="hidden"/>
        <rect class="hit" x="${m.l - step / 2}" y="0" width="${iw + step}" height="${H}" fill="transparent"/>
      </svg>
      <div class="tooltip" hidden></div>`;

    // Hover / touch tooltip
    const svg = el.querySelector('svg');
    const cross = svg.querySelector('.crosshair');
    const hoverDot = svg.querySelector('.hover-dot');
    const tip = el.querySelector('.tooltip');
    const hit = svg.querySelector('.hit');

    hit.addEventListener('pointermove', (e) => {
      const rect = svg.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * W;
      const i = n > 1 ? Math.min(n - 1, Math.max(0, Math.round((px - m.l) / step))) : 0;
      const p = series[i];
      cross.setAttribute('x1', x(i));
      cross.setAttribute('x2', x(i));
      cross.setAttribute('visibility', 'visible');
      if (p.avg !== null) {
        hoverDot.setAttribute('cx', x(i));
        hoverDot.setAttribute('cy', y(p.avg));
        hoverDot.setAttribute('visibility', 'visible');
      } else {
        hoverDot.setAttribute('visibility', 'hidden');
      }
      const date = p.date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
      tip.innerHTML = p.avg === null
        ? `<div class="t-date">${date}</div><div>No check-in</div>`
        : `<div class="t-date">${date}</div>
           <div class="t-val">${moodInfo(p.avg).emoji} ${p.avg.toFixed(1)} / 10</div>
           <div>${p.count} check-in${p.count > 1 ? 's' : ''}</div>
           ${p.tags.length ? `<div class="t-date">${escapeHtml(p.tags.slice(0, 4).join(', '))}</div>` : ''}`;
      tip.hidden = false;
      const left = Math.min(Math.max(x(i) * (rect.width / W), 80), rect.width - 80);
      tip.style.left = `${left}px`;
      tip.style.top = `${(p.avg === null ? m.t + ih / 2 : y(p.avg)) * (rect.height / H)}px`;
    });
    hit.addEventListener('pointerleave', () => {
      tip.hidden = true;
      cross.setAttribute('visibility', 'hidden');
      hoverDot.setAttribute('visibility', 'hidden');
    });
  },

  // Same data as the chart, as an accessible table
  renderTable(series) {
    const rows = series.filter((d) => d.avg !== null).reverse();
    document.getElementById('chart-table').innerHTML = rows.length
      ? `<table><thead><tr><th>Date</th><th>Average mood</th><th>Check-ins</th><th>Tags</th></tr></thead><tbody>
          ${rows.map((d) => `<tr><td>${d.date.toLocaleDateString()}</td><td>${moodInfo(d.avg).emoji} ${d.avg.toFixed(1)}</td>
          <td>${d.count}</td><td>${escapeHtml(d.tags.join(', '))}</td></tr>`).join('')}</tbody></table>`
      : '<p class="empty-note">No data yet.</p>';
  },

  renderInsights() {
    const chips = (list) => (list.length
      ? list.map((t) => `<span class="chip">${escapeHtml(t.name)}<span class="count">×${t.count}</span></span>`).join('')
      : '<p class="empty-note">Not enough data yet. Add tags to your check-ins to discover patterns.</p>');
    document.getElementById('low-tags').innerHTML = chips(this.insights.low);
    document.getElementById('high-tags').innerHTML = chips(this.insights.high);
  },

  renderEntries(inRange) {
    const list = document.getElementById('entries');
    if (!inRange.length) {
      list.innerHTML = '<li class="empty-note">No check-ins yet. Head to ☀️ Check-in to add your first one!</li>';
      return;
    }
    list.innerHTML = inRange.slice(0, 25).map((e) => `
      <li>
        <div class="e-emoji">${moodInfo(e.mood).emoji}</div>
        <div class="e-body">
          <strong>${moodInfo(e.mood).label} · ${e.mood}/10</strong>
          <div class="e-meta">${fmtDateTime(e.created_at)}</div>
          ${e.note ? `<div class="e-note">${escapeHtml(e.note)}</div>` : ''}
          <div class="chips">${e.tags.map((t) => `<span class="chip mini">${escapeHtml(t)}</span>`).join('')}</div>
        </div>
        <button class="del" title="Delete" data-del="${e.id}">✕</button>
      </li>`).join('');
  },
};
