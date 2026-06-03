/**
 * VolumeTracker — 练习量记录
 *
 * Tracks learning/review/pomodoro volume across sessions.
 * Data is displayed as a simple dashboard accessible from the sidebar.
 *
 * Data model:
 *   { date: '2026-06-02', learning: 3, review: 2, pomodoro: 1 }
 *   where values are daily counts.
 *
 * Public API:
 *   VolumeTracker.record(type, label)  — add one to today's count
 *   VolumeTracker.getStats()           — get today + weekly stats
 */
const VolumeTracker = (() => {
  const store = Store.namespace('volume');

  function today() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function getData() {
    return store.get('days', {});
  }

  function saveData(data) {
    /* Keep latest 90 days */
    const keys = Object.keys(data).sort();
    if (keys.length > 90) {
      const toRemove = keys.slice(0, keys.length - 90);
      toRemove.forEach((k) => delete data[k]);
    }
    store.set('days', data);
  }

  /** Record one event of a given type. */
  function record(type, label) {
    const data = getData();
    const d = today();
    if (!data[d]) data[d] = { learning: 0, review: 0, pomodoro: 0, raw: [] };
    if (data[d][type] !== undefined) data[d][type] += 1;
    if (data[d].raw) {
      data[d].raw.push({ type, label, time: Date.now() });
      if (data[d].raw.length > 50) data[d].raw = data[d].raw.slice(-50);
    }
    saveData(data);
  }

  /** Get today + weekly stats for display. */
  function getStats() {
    const data = getData();
    const d = today();
    const todayStats = data[d] || { learning: 0, review: 0, pomodoro: 0 };

    /* Weekly (last 7 days) */
    const weekTotal = { learning: 0, review: 0, pomodoro: 0 };
    const now = new Date();
    for (let i = 0; i < 7; i++) {
      const day = new Date(now);
      day.setDate(day.getDate() - i);
      const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
      const dayData = data[key];
      if (dayData) {
        weekTotal.learning += dayData.learning || 0;
        weekTotal.review += dayData.review || 0;
        weekTotal.pomodoro += dayData.pomodoro || 0;
      }
    }

    return { today: todayStats, week: weekTotal };
  }

  /** Render a stats card (used by dashboard). */
  function renderDashboard(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const stats = getStats();
    el.innerHTML = `
      <div class="dashboard-grid">
        <div class="dash-card">
          <span class="dash-icon">📚</span>
          <span class="dash-count">${stats.today.learning}</span>
          <span class="dash-label">今日学习</span>
        </div>
        <div class="dash-card">
          <span class="dash-icon">🔍</span>
          <span class="dash-count">${stats.today.review}</span>
          <span class="dash-label">今日讲评</span>
        </div>
        <div class="dash-card">
          <span class="dash-icon">🍅</span>
          <span class="dash-count">${stats.today.pomodoro}</span>
          <span class="dash-label">今日番茄</span>
        </div>
        <div class="dash-card">
          <span class="dash-icon">📊</span>
          <span class="dash-count">${stats.week.learning + stats.week.review + stats.week.pomodoro}</span>
          <span class="dash-label">本周活动</span>
        </div>
      </div>`;
  }

  return { record, getStats, renderDashboard };
})();
