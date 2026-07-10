/**
 * History Module — 历史对话
 *
 * Records learning & review sessions automatically, shows them in
 * a slide-out panel accessible from any page via a floating button.
 *
 * Data model (per entry):
 *   { id, type: 'learning'|'review'|'pomodoro',
 *     title, summary, timestamp }
 *
 * Lifecycle:
 *   init()    → create panel, bind events
 *   render()  → refresh list
 *   destroy() → no-op
 *
 * Public:
 *   HistoryModule.addEntry(type, title, summary)
 */
const HistoryModule = (() => {
  const store = Store.namespace('history');

  /* ---- DOM (created dynamically) ---- */
  let _btn = null;
  let _panel = null;
  let _overlay = null;
  let _listEl = null;
  let _isOpen = false;

  /* ---- State ---- */
  let _entries = [];

  /* ====== Load / Save ====== */
  function load() {
    _entries = store.get('entries', []);
  }

  function save() {
    /* Keep latest 200 */
    if (_entries.length > 200) _entries = _entries.slice(-200);
    store.set('entries', _entries);
  }

  /* ====== Public: add entry ====== */
  function addEntry(type, title, summary) {
    _entries.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      type,
      title,
      summary,
      timestamp: Date.now(),
    });
    save();
    if (_isOpen) renderList();
  }

  /* ====== Clear all ====== */
  function clearAll() {
    _entries = [];
    save();
    renderList();
  }

  /* ====== Delete one ====== */
  function deleteEntry(id) {
    _entries = _entries.filter((e) => e.id !== id);
    save();
    renderList();
  }

  /* ====== Format helpers ====== */
  function formatTime(ts) {
    const d = new Date(ts);
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const dateStr = `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;
    const timeStr = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    if (dateStr === `${now.getFullYear()}/${pad(now.getMonth() + 1)}/${pad(now.getDate())}`) {
      return `今天 ${timeStr}`;
    }
    return `${dateStr} ${timeStr}`;
  }

  const TYPE_LABELS = {
    learning: { label: '学习', cls: 'hl-learning' },
    review: { label: '讲评', cls: 'hl-review' },
    pomodoro: { label: '专注', cls: 'hl-pomodoro' },
  };

  const TYPE_ICONS = {
    learning: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
    review: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    pomodoro: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  };

  /* ====== Render list ====== */
  function renderList() {
    if (!_listEl) return;

    if (_entries.length === 0) {
      _listEl.innerHTML = '<div class="hl-empty">暂无历史记录。<br/>开始学习或讲评后会自动记录。</div>';
      return;
    }

    const sorted = [..._entries].reverse();
    let html = '';
    sorted.forEach((e) => {
      const info = TYPE_LABELS[e.type] || TYPE_LABELS.learning;
      const icon = TYPE_ICONS[e.type] || TYPE_ICONS.learning;
      html += `
        <div class="hl-item">
          <div class="hl-item-header">
            <span class="hl-badge ${info.cls}">${icon} ${info.label}</span>
            <span class="hl-time">${formatTime(e.timestamp)}</span>
            <button class="hl-delete" data-id="${e.id}">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
          <div class="hl-item-title">${e.title}</div>
          ${e.summary ? `<div class="hl-item-summary">${e.summary}</div>` : ''}
        </div>
      `;
    });
    _listEl.innerHTML = html;

    /* Bind delete events + navigation on item click */
    _listEl.querySelectorAll('.hl-delete').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        deleteEntry(btn.dataset.id);
        e.stopPropagation();
      });
    });

    /* Click on item body → restore the record */
    _listEl.querySelectorAll('.hl-item').forEach((item, idx) => {
      item.addEventListener('click', (e) => {
        if (e.target.closest('.hl-delete')) return;
        const entry = [..._entries].reverse()[idx];
        if (!entry) return;

        toggle(); /* close panel */

        if (entry.type === 'learning') {
          /* 提取主题，跳转后自动填充并触发学习 */
          const topic = (entry.title || '').replace(/^学习：/, '').trim();
          if (topic && typeof App !== 'undefined') {
            App.navigateTo('learning');
            /* 等导航完成后再填充 */
            setTimeout(() => {
              const input = document.getElementById('learningTopic');
              if (input) {
                input.value = topic;
                document.getElementById('btnStartLearning')?.click();
              }
            }, 100);
          }
        } else if (entry.type === 'review') {
          const target = 'review';
          if (typeof App !== 'undefined') App.navigateTo(target);
          /* review 只导航过去，内容需用户重新输入 */
        } else if (entry.type === 'pomodoro') {
          if (typeof App !== 'undefined') App.navigateTo('pomodoro');
        }
      });
    });
  }

  /* ====== Toggle panel ====== */
  function toggle() {
    _isOpen = !_isOpen;
    if (_isOpen) {
      renderList();
      _panel.classList.add('open');
      _overlay.classList.add('show');
      gsap.fromTo(_panel, { x: 360 }, { x: 0, duration: 0.3, ease: 'power2.out' });
      gsap.to(_overlay, { autoAlpha: 1, duration: 0.25 });
    } else {
      _panel.classList.remove('open');
      _overlay.classList.remove('show');
      gsap.to(_overlay, { autoAlpha: 0, duration: 0.2 });
      gsap.to(_panel, { x: 360, duration: 0.25, ease: 'power2.in' });
    }
  }

  /* ====== Build DOM ====== */
  function buildPanel() {
    /* Floating button */
    _btn = document.createElement('button');
    _btn.id = 'historyToggle';
    _btn.className = 'hl-float-btn';
    _btn.innerHTML = `
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
    `;
    _btn.title = '历史记录';
    document.body.appendChild(_btn);

    /* Overlay */
    _overlay = document.createElement('div');
    _overlay.className = 'hl-overlay';
    document.body.appendChild(_overlay);

    /* Panel */
    _panel = document.createElement('div');
    _panel.className = 'hl-panel';
    _panel.innerHTML = `
      <div class="hl-panel-header">
        <h3>历史记录</h3>
        <div class="hl-panel-actions">
          <button class="hl-clear-btn" id="hlClearAll">清空</button>
          <button class="hl-close-btn" id="hlClose">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      </div>
      <div class="hl-list" id="hlList"></div>
    `;
    document.body.appendChild(_panel);

    _listEl = _panel.querySelector('#hlList');

    /* Events */
    _btn.addEventListener('click', toggle);
    _overlay.addEventListener('click', toggle);
    _panel.querySelector('#hlClose').addEventListener('click', toggle);
    _panel.querySelector('#hlClearAll').addEventListener('click', () => {
      if (confirm('确定清空所有历史记录？')) clearAll();
    });
  }

  /* ====== Init ====== */
  function init() {
    load();
    buildPanel();

    /* Listen for custom events from other modules */
    document.addEventListener('ai-learning-start', (e) => {
      const topic = e.detail.topic;
      addEntry('learning', `学习：${topic}`, '生成了知识体系与练习');
    });

    document.addEventListener('ai-review-start', (e) => {
      const text = e.detail.text;
      const snippet = text.length > 30 ? text.slice(0, 30) + '…' : text;
      addEntry('review', `讲评：${snippet}`, '完成了答题思路分析');
    });

    document.addEventListener('ai-pomodoro-complete', (e) => {
      const count = e.detail.totalSessions;
      addEntry('pomodoro', `完成第 ${count} 个番茄`, `专注 25 分钟`);
    });
  }

  function render() {}

  function destroy() {}

  return { init, render, destroy, addEntry };
})();
