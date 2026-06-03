/**
 * DDL Module — DDL 管理
 *
 * Lifecycle:
 *   init()    → bind events, load saved tasks
 *   render()  → re-render current view
 *   destroy() → no-op
 *
 * Features:
 *   - Add DDL with title, deadline, content, optional file
 *   - Two views: Quadrant (Eisenhower matrix) and List (sorted by urgency)
 *   - Preprocess button (stub for file analysis)
 *   - Persistent via localStorage
 */
const DdlModule = (() => {
  const store = Store.namespace('ddl');

  let els = {};
  let _tasks = [];
  let _currentView = 'quadrant';
  let _selectedQuadrant = 'urgent-important';

  /* ====== Task helpers ====== */
  function sortByUrgency(tasks) {
    return [...tasks].sort((a, b) => {
      const now = Date.now();
      const aUrgency = a.deadline ? (a.deadline - now) / 3600000 : Infinity;
      const bUrgency = b.deadline ? (b.deadline - now) / 3600000 : Infinity;
      if (aUrgency < 0 && bUrgency >= 0) return -1;
      if (aUrgency >= 0 && bUrgency < 0) return 1;
      return aUrgency - bUrgency;
    });
  }

  function getQuadrant(task) {
    /* 用户手动选择优先 */
    if (task.userQuadrant) return task.userQuadrant;
    /* 否则自动判断 */
    const now = Date.now();
    const hoursLeft = task.deadline ? (task.deadline - now) / 3600000 : Infinity;
    const isUrgent = hoursLeft < 48;
    const isImportant = task.important !== false;
    if (isUrgent && isImportant) return 'urgent-important';
    if (!isUrgent && isImportant) return 'not-urgent-important';
    if (isUrgent && !isImportant) return 'urgent-not-important';
    return 'not-urgent-not-important';
  }

  function formatDeadline(ts) {
    if (!ts) return '无截止时间';
    const d = new Date(ts);
    const now = new Date();
    const diff = d - now;
    const days = Math.ceil(diff / 86400000);

    const dateStr = `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

    if (diff < 0) return `${dateStr} (已逾期 ${Math.abs(days)} 天)`;
    if (days === 0) return `${dateStr} (今天截止)`;
    if (days === 1) return `${dateStr} (明天截止)`;
    return `${dateStr} (剩余 ${days} 天)`;
  }

  /* ====== Save / Load ====== */
  function saveTasks() {
    store.set('tasks', _tasks);
  }

  function loadTasks() {
    _tasks = store.get('tasks', []);
  }

  /* ====== CRUD ====== */
  function addTask(title, deadline, content, quadrant) {
    const task = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      title,
      deadline: deadline ? new Date(deadline).getTime() : null,
      content,
      createdAt: Date.now(),
      userQuadrant: quadrant || null,
      important: true,
    };
    _tasks.push(task);
    saveTasks();
    renderView();
    return task;
  }

  function deleteTask(id) {
    _tasks = _tasks.filter((t) => t.id !== id);
    saveTasks();
    renderView();
  }

  /* ====== Rendering ====== */
  const QUAD_COLORS = {
    'urgent-important': '#f87171',
    'not-urgent-important': '#60a5fa',
    'urgent-not-important': '#fb923c',
    'not-urgent-not-important': '#94a3b8',
  };

  function renderTaskItem(task) {
    const qColor = QUAD_COLORS[getQuadrant(task)] || '#94a3b8';
    return `
      <div class="ddl-item" data-id="${task.id}" style="border-left-color:${qColor};">
        <button class="ddl-item-delete" data-action="delete" data-id="${task.id}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
        <div class="ddl-item-title">${task.title}</div>
        <div class="ddl-item-meta">${formatDeadline(task.deadline)}</div>
        ${task.content ? `<div style="font-size:12px;color:var(--gray-500);margin-top:4px;">${task.content}</div>` : ''}
      </div>
    `;
  }

  function renderQuadrantView() {
    const quadrants = {
      'urgent-important': [],
      'not-urgent-important': [],
      'urgent-not-important': [],
      'not-urgent-not-important': [],
    };

    _tasks.forEach((t) => {
      const q = getQuadrant(t);
      quadrants[q].push(t);
    });

    Object.keys(quadrants).forEach((key) => {
      const container = document.querySelector(`[data-quadrant="${key}"]`);
      if (!container) return;
      const tasks = quadrants[key];
      if (tasks.length === 0) {
        container.innerHTML = '<p style="font-size:13px;color:var(--gray-400);text-align:center;padding:20px 0;">暂无任务</p>';
        return;
      }
      container.innerHTML = tasks
        .sort((a, b) => (a.deadline || Infinity) - (b.deadline || Infinity))
        .map(renderTaskItem)
        .join('');
    });
  }

  function renderListView() {
    const container = els.listView;
    const sorted = sortByUrgency(_tasks);

    if (sorted.length === 0) {
      container.innerHTML = '<p style="text-align:center;padding:40px 0;color:var(--gray-400);">暂无任务，添加一个吧！</p>';
      return;
    }

    container.innerHTML = sorted.map(renderTaskItem).join('');
  }

  function renderView() {
    if (_currentView === 'quadrant') {
      els.quadrantView.style.display = 'grid';
      els.listView.style.display = 'none';
      renderQuadrantView();
    } else {
      els.quadrantView.style.display = 'none';
      els.listView.style.display = 'block';
      renderListView();
    }

    /* Re-bind delete events */
    document.querySelectorAll('[data-action="delete"]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const id = btn.dataset.id;
        deleteTask(id);
        e.stopPropagation();
      });
    });
  }

  /* ====== Event: Add DDL ====== */
  function handleAdd() {
    const title = els.titleInput.value.trim();
    const deadline = els.deadlineInput.value;
    const content = els.contentInput.value.trim();
    const quadrant = els.quadrantSelect.value;

    if (!title) {
      els.titleInput.focus();
      els.titleInput.style.borderColor = 'var(--red-400)';
      setTimeout(() => { els.titleInput.style.borderColor = ''; }, 1500);
      return;
    }

    addTask(title, deadline, content, quadrant);

    /* Clear form */
    els.titleInput.value = '';
    els.deadlineInput.value = '';
    els.contentInput.value = '';
    els.fileInput.value = '';
    els.quadrantSelect.value = 'urgent-important';

    GsapAnim.fadeIn(els.quadrantView);
  }

  /* ====== View toggle ====== */
  function setView(view) {
    _currentView = view;
    document.querySelectorAll('.toggle-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === view);
    });
    renderView();
  }

  /* ====== Init ====== */
  function init() {
    els = {
      titleInput: document.getElementById('ddlTitle'),
      deadlineInput: document.getElementById('ddlDeadline'),
      contentInput: document.getElementById('ddlContent'),
      fileInput: document.getElementById('ddlFile'),
      quadrantSelect: document.getElementById('ddlQuadrant'),
      addBtn: document.getElementById('btnAddDdl'),
      preprocessBtn: document.getElementById('btnPreprocess'),
      quadrantView: document.getElementById('quadrantView'),
      listView: document.getElementById('listView'),
    };

    loadTasks();

    /* Events */
    els.addBtn.addEventListener('click', handleAdd);

    els.preprocessBtn.addEventListener('click', () => {
      const file = els.fileInput.files[0];
      if (!file) {
        alert('请先上传文件再进行预处理。');
        return;
      }
      alert(`已收到文件 "${file.name}"，预处理任务已加入队列。（功能待集成 AI 服务）`);
    });

    document.querySelectorAll('.toggle-btn').forEach((btn) => {
      btn.addEventListener('click', () => setView(btn.dataset.view));
    });

    /* Default deadline: tomorrow */
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(23, 59, 0, 0);
    els.deadlineInput.value = tomorrow.toISOString().slice(0, 16);
  }

  function render() {
    renderView();
  }

  function destroy() {}

  return { init, render, destroy };
})();
