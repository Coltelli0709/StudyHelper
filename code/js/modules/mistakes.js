/**
 * Mistakes Module — SK 分析法 (Skill & Knowledge)
 *
 * 自动根据知识点打标签的错题本。
 * 支持：添加/筛选/修改掌握情况/复习/删除已掌握。
 *
 * Data model per entry:
 *   { id, sourceRecordId, source:'learning'|'review',
 *     topic, knowledgeTag, content, proficiency,
 *     addedAt, lastReviewedAt }
 *
 * Lifecycle: init() → render() → destroy()
 */
const MistakesModule = (() => {
  const store = Store.namespace('mistakes');

  /* ---- DOM ---- */
  let els = {};
  let _entries = [];
  let _filterTag = 'all';
  let _filterProficiency = 'all';
  let _editingTag = null; /* id of entry currently editing tag */

  /* ---- 掌握程度 ---- */
  /**
   * S = Skill issue — 题型不熟、解题技巧欠缺（需练习）
   * K1 = Knowledge gap lv.1 — 基础概念/定义模糊（需复习）
   * K2 = Knowledge gap lv.2 — 深层理解/综合应用不足（需深度学习）
   */
  const PROFICIENCY = {
    K2: { label: 'K2', desc: '知识漏洞 · 深度', color: '#ef4444', order: 0 },
    K1: { label: 'K1', desc: '知识漏洞 · 基础', color: '#f59e0b', order: 1 },
    S:  { label: 'S',  desc: '技能不足',        color: '#3b82f6', order: 2 },
  };

  /* ====== Persistence ====== */
  function load() {
    _entries = store.get('entries', []);
    /* 迁移旧版本掌握程度字段 */
    _entries.forEach((e) => {
      if (e.proficiency === 'weak') e.proficiency = 'K2';
      else if (e.proficiency === 'partial') e.proficiency = 'K1';
      else if (e.proficiency === 'mastered') e.proficiency = 'S';
    });
  }
  function save() {
    if (_entries.length > 500) _entries = _entries.slice(-500);
    store.set('entries', _entries);
  }

  /* ====== Public: add entry (with duplicate check) ====== */
  function addEntry({ sourceRecordId, source, topic, knowledgeTag, content, proficiency }) {
    if (!sourceRecordId) sourceRecordId = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

    /* 重复检查：同一个 sourceRecordId + content 不能重复加入 */
    const dup = _entries.some(
      (e) => e.sourceRecordId === sourceRecordId && e.content === content
    );
    if (dup) {
      alert('该记录已在错题本中');
      return null;
    }

    const entry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      sourceRecordId,
      source: source || 'learning',
      topic: topic || '',
      knowledgeTag: knowledgeTag || topic || 'default',
      content: content || '',
      proficiency: proficiency || 'K1',
      addedAt: Date.now(),
      lastReviewedAt: Date.now(),
    };
    _entries.push(entry);
    save();
    return entry;
  }

  /* ====== Update proficiency ====== */
  function updateProficiency(id, proficiency) {
    const entry = _entries.find((e) => e.id === id);
    if (!entry) return;
    entry.proficiency = proficiency;
    entry.lastReviewedAt = Date.now();
    save();
    renderList();
  }

  /* ====== Update knowledge tag ====== */
  function updateTag(id, tag) {
    const entry = _entries.find((e) => e.id === id);
    if (!entry) return;
    entry.knowledgeTag = tag.trim() || 'default';
    save();
    renderList();
  }

  /* ====== Delete entry ====== */
  function deleteEntry(id) {
    _entries = _entries.filter((e) => e.id !== id);
    save();
    renderList();
  }

  /* ====== Get unique tags for filter ====== */
  function getTags() {
    const tags = new Set();
    _entries.forEach((e) => tags.add(e.knowledgeTag));
    return ['all', ...Array.from(tags).sort()];
  }

  /* ====== Get non-mastered count (for badge) ====== */
  function getUnmasteredCount() {
    return _entries.filter((e) => e.proficiency !== 'S').length;
  }

  /* ====== Rendering ====== */
  function render() {
    if (!els.container) return;
    load();

    const unmastered = getUnmasteredCount();
    const total = _entries.length;
    const tags = getTags();

    let html = `
      <div class="module-header">
        <h1 class="module-title">SK 分析</h1>
        <p class="module-desc">错题本 · 知识点标签 · 掌握程度追踪</p>
      </div>

      <!-- 概要统计 -->
      <div class="sk-stats">
        <div class="sk-stat-card"><span class="sk-stat-num">${total}</span><span class="sk-stat-label">总记录</span></div>
        <div class="sk-stat-card"><span class="sk-stat-num" style="color:var(--blue-500);">${_entries.filter(e => e.proficiency === 'S').length}</span><span class="sk-stat-label">S · 技能</span></div>
        <div class="sk-stat-card"><span class="sk-stat-num" style="color:var(--orange-400);">${_entries.filter(e => e.proficiency === 'K1').length}</span><span class="sk-stat-label">K1 · 知识(基础)</span></div>
        <div class="sk-stat-card"><span class="sk-stat-num" style="color:var(--red-400);">${_entries.filter(e => e.proficiency === 'K2').length}</span><span class="sk-stat-label">K2 · 知识(深度)</span></div>
      </div>

      <!-- 筛选栏 -->
      <div class="sk-filters">
        <div class="sk-filter-group">
          <label>考点筛选</label>
          <select id="skFilterTag" class="input-field" style="width:auto;min-width:140px;">
            ${tags.map(t => `<option value="${t}" ${t === _filterTag ? 'selected' : ''}>${t === 'all' ? '全部考点' : t}</option>`).join('')}
          </select>
        </div>
        <div class="sk-filter-group">
          <label>掌握程度</label>
          <select id="skFilterProficiency" class="input-field" style="width:auto;min-width:120px;">
            <option value="all" ${_filterProficiency === 'all' ? 'selected' : ''}>全部</option>
            <option value="S" ${_filterProficiency === 'S' ? 'selected' : ''}>S · 技能不足</option>
            <option value="K1" ${_filterProficiency === 'K1' ? 'selected' : ''}>K1 · 知识漏洞(基础)</option>
            <option value="K2" ${_filterProficiency === 'K2' ? 'selected' : ''}>K2 · 知识漏洞(深度)</option>
          </select>
        </div>
        <span class="sk-filter-count">${_entries.length} 条记录</span>
      </div>

      <!-- 错题列表 -->
      <div id="skList" class="sk-list"></div>
    `;

    els.container.innerHTML = html;
    els.listEl = document.getElementById('skList');
    renderList();

    /* 绑定筛选事件 */
    document.getElementById('skFilterTag')?.addEventListener('change', (e) => {
      _filterTag = e.target.value;
      renderList();
    });
    document.getElementById('skFilterProficiency')?.addEventListener('change', (e) => {
      _filterProficiency = e.target.value;
      renderList();
    });
  }

  function renderList() {
    if (!els.listEl) return;

    /* 筛选 */
    let filtered = [..._entries];
    if (_filterTag !== 'all') filtered = filtered.filter((e) => e.knowledgeTag === _filterTag);
    if (_filterProficiency !== 'all') filtered = filtered.filter((e) => e.proficiency === _filterProficiency);

    /* 按时间倒序 */
    filtered.sort((a, b) => b.addedAt - a.addedAt);

    if (filtered.length === 0) {
      els.listEl.innerHTML = '<div class="sk-empty">暂无匹配的错题记录。<br/>在学习或讲评后可以将题目加入错题本。</div>';
      return;
    }

    let html = '';
    filtered.forEach((entry) => {
      const prof = PROFICIENCY[entry.proficiency] || PROFICIENCY.K1;
      const date = new Date(entry.addedAt);
      const dateStr = `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
      const isEditingTag = _editingTag === entry.id;

      html += `
        <div class="sk-entry" data-id="${entry.id}">
          <div class="sk-entry-top">
            <span class="sk-source-badge sk-source-${entry.source}">${entry.source === 'learning' ? '学习' : '讲评'}</span>
            <span class="sk-date">${dateStr}</span>
            <span class="sk-topic" title="${entry.topic || ''}">${entry.topic || ''}</span>
            <div class="sk-entry-actions">
              <button class="sk-action-btn" data-action="view-source" data-id="${entry.id}" title="查看原始记录">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
              </button>
              <button class="sk-action-btn sk-action-delete" data-action="delete" data-id="${entry.id}" title="删除">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          </div>

          <!-- 考点标签（可编辑） -->
          <div class="sk-tag-row">
            <span class="sk-tag-label">考点：</span>
            ${isEditingTag
              ? `<input class="sk-tag-edit input-field" value="${entry.knowledgeTag}" data-id="${entry.id}" style="width:200px;padding:4px 8px;font-size:12px;" />
                 <button class="btn btn-primary btn-tag-save" style="padding:4px 10px;font-size:12px;">保存</button>
                 <button class="btn btn-ghost btn-tag-cancel" style="padding:4px 10px;font-size:12px;">取消</button>`
              : `<span class="sk-tag" data-id="${entry.id}">${entry.knowledgeTag}</span>
                 <button class="sk-tag-edit-btn" data-action="edit-tag" data-id="${entry.id}">
                   <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                 </button>`
            }
          </div>

          <!-- 题目内容 -->
          <div class="sk-content">${entry.content}</div>

          <!-- 掌握程度 & 操作 -->
          <div class="sk-bottom">
            <div class="sk-proficiency">
              ${Object.entries(PROFICIENCY).map(([key, val]) => `
                <button class="sk-prof-btn ${entry.proficiency === key ? 'active' : ''}"
                        data-action="set-proficiency" data-id="${entry.id}" data-prof="${key}"
                        style="${entry.proficiency === key ? `background:${val.color}15;color:${val.color};border-color:${val.color};` : ''}">
                  ${val.label}
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      `;
    });
    els.listEl.innerHTML = html;
    bindListEvents();
  }

  /* ====== Event binding ====== */
  function bindListEvents() {
    /* 修改掌握程度 */
    els.listEl.querySelectorAll('[data-action="set-proficiency"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        updateProficiency(btn.dataset.id, btn.dataset.prof);
      });
    });

    /* 编辑标签按钮 */
    els.listEl.querySelectorAll('[data-action="edit-tag"]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        _editingTag = btn.dataset.id;
        renderList();
        /* 自动聚焦输入框 */
        const input = els.listEl.querySelector('.sk-tag-edit');
        if (input) { input.focus(); input.select(); }
        e.stopPropagation();
      });
    });

    /* 保存标签 */
    els.listEl.querySelectorAll('.btn-tag-save').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const input = btn.closest('.sk-tag-row').querySelector('.sk-tag-edit');
        if (input) {
          updateTag(input.dataset.id, input.value);
          _editingTag = null;
        }
        e.stopPropagation();
      });
    });

    /* 取消编辑标签 */
    els.listEl.querySelectorAll('.btn-tag-cancel').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        _editingTag = null;
        renderList();
        e.stopPropagation();
      });
    });

    /* 删除 */
    els.listEl.querySelectorAll('[data-action="delete"]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        if (!confirm('确定从错题本中删除这条记录？')) return;
        deleteEntry(btn.dataset.id);
        e.stopPropagation();
      });
    });

    /* 查看原始记录 → 打开历史面板 */
    els.listEl.querySelectorAll('[data-action="view-source"]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const entry = _entries.find((x) => x.id === btn.dataset.id);
        if (entry) {
          /* 打开历史面板 */
          const histBtn = document.getElementById('historyToggle');
          if (histBtn) histBtn.click();
        }
        e.stopPropagation();
      });
    });
  }

  /* ====== Init ====== */
  function init() {
    els.container = document.getElementById('module-mistakes');
    load();
  }

  function destroy() {}

  return { init, render, destroy, addEntry, getUnmasteredCount };
})();
