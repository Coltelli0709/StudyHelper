/**
 * Learning Module (API-powered) — 学习模式
 *
 * 告别"预制菜"：现在真正调用 API 生成内容。
 *
 * Flow:
 *   输入主题 → 检查 API 配置 → 显示 loading → 调用 API →
 *   解析 JSON → 渲染 5 个步骤 → 分步引导
 */
const LearningModule = (() => {
  const store = Store.namespace('learning');

  let els = {};
  let _topic = '';
  let _exam = '';
  let _currentStep = 0;
  let _isLoading = false;

  /* ---- 工具 ---- */
  function _e(str) {
    const d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
  }

  const EXAMS = [
    { id: 'gk',       label: '高考数学' },
    { id: 'ky',       label: '考研数学' },
    { id: 'jingsai',  label: '高中数学竞赛' },
    { id: 'daxue',    label: '大学期末' },
    { id: 'zhongkao', label: '中考数学' },
  ];

  const STEPS = [
    { id: 'system',    label: '知识体系' },
    { id: 'types',     label: '题型与方法论' },
    { id: 'practice1', label: '半独立练习', badge: '选填' },
    { id: 'practice2', label: '全独立练习', badge: '应用题' },
    { id: 'mistakes',  label: '易错点',     badge: '如有' },
  ];

  /* ---- 构建 API 提示词（含认知风格适配）---- */
  function buildPrompt(topic, examLabel) {
    /* 获取学习风格 */
    let styleNote = '';
    try {
      const styleInfo = ProfileModule.getStyleInfo();
      styleInfo._cache = true;
    } catch (_) { /* 模块未加载 */ }

    if (typeof ProfileModule !== 'undefined' && ProfileModule.getStyle) {
      const styleId = ProfileModule.getStyle();
      const styleMap = {
        visual:  '该学生偏向**图像理解型**：多用图表、函数图像、几何示意图辅助讲解；优先从图像直观切入再过渡到公式。',
        logic:   '该学生偏向**逻辑推导型**：提供详细的推导过程和逻辑链条；解释每个步骤的"为什么"；多用"因为…所以…"结构。',
        pattern: '该学生偏向**题型归纳型**：重点分析题型特征和解题模式；多给变式题；总结"这类题的通用解法"。',
        mixed:   '该学生偏向**综合灵活型**：混合使用图像、推导和题型归纳三种方式；根据知识点选择最合适的讲解角度。',
      };
      styleNote = '\n\n【学习风格适配】' + (styleMap[styleId] || styleMap.mixed);
    }
    return [
      {
        role: 'system',
        content: `你是一位专注「${examLabel}」的资深应试辅导老师。
你的教学风格：
1. 考点先行 — 先分析该知识点的考查方式
2. 思路先行、答案后置 — 给出解题思路，答案留待学生自己验证
3. 题型解耦 — 把题目拆成题型、方法论、变式三个层面

请为知识点「${topic}」生成完整的学习材料。
返回 **严格的 JSON 格式**（不要 markdown 代码块标记，纯 JSON）：

{
  "knowledgeSystem": {
    "title": "${topic} · ${examLabel} 知识体系",
    "nodes": [
      { "name": "基本概念", "children": ["严格的定义", "核心性质", "表示方法"] },
      { "name": "核心公式与定理", "children": ["公式表述", "推导思路", "适用条件与易错点"] },
      { "name": "${examLabel}典型考法", "children": ["基础考查形式", "综合题型方向", "近年命题趋势"] },
      { "name": "解题通法", "children": ["标准解题流程", "快速检验方法", "特殊情形处理"] }
    ],
    "examinerTips": [
      "此知识点在${examLabel}中的常见考查方式（至少2条）",
      "学生最容易失分的地方（至少1条）"
    ]
  },
  "problemTypes": [
    { "type": "题型名称", "desc": "简短描述", "steps": ["步骤1", "步骤2", "步骤3"] }
  ],
  "semiPractice": [
    { "q": "选择题/填空题题目", "options": ["A. 选项A", "B. 选项B", "C. 选项C", "D. 选项D"], "answer": "正确答案字母", "hint": "解题思路提示，不要直接给答案" }
  ],
  "fullPractice": [
    { "title": "应用题标题", "desc": "题目描述", "approach": "解题路径概要（不包含详细解答）", "solution": "完整解答过程（隐藏，学生点查看才显示）" }
  ],
  "commonMistakes": [
    { "issue": "易错点名称", "detail": "具体表现", "fix": "改进对策" }
  ]
}

要求：
- 3 道选择题/填空题，2 道应用题
- 所有题目和内容必须针对「${topic}」具体生成，不要通用模板
- 选择题的 hint 是思路提示，不是直接答案
- 应用题的 solution 要完整但被隐藏
- 易错点 2-3 条
${styleNote}`
      },
      { role: 'user', content: `请为「${topic}」生成针对「${examLabel}」的完整学习材料。` },
    ];
  }

  function showApiWarning(customMsg) {
    _isLoading = false;
    els.outputContainer.style.display = 'block';
    els.outputContainer.innerHTML = `
      <div class="api-warning-card">
        <p>${customMsg || '请先在「接口管理」中配置 API 密钥和模型'}</p>
        <button class="btn btn-primary" onclick="App.navigateTo('api')">
          去配置 API →
        </button>
      </div>`;
  }

  function showNetworkError(err) {
    els.outputContainer.style.display = 'block';
    els.outputContainer.innerHTML = `
      <div class="api-warning-card" style="background:#fef2f2;border-color:#fca5a5;">
        <p>⚠️ ${err.message || '请求失败，请检查 API 配置和网络连接'}</p>
        <button id="btnRetryLearning" class="btn btn-primary" style="margin-top:12px;">重试</button>
      </div>`;
    document.getElementById('btnRetryLearning')?.addEventListener('click', startLearning);
  }

  /* ---- 渲染函数 ---- */
  function renderContent(data) {
    /* 转成我们需要的结构 */
    if (!data.knowledgeSystem || !data.problemTypes) {
      throw new Error('API 返回格式异常，缺少必需字段');
    }

    /* 重新构建 output 容器 */
    els.outputContainer.innerHTML = `
      <div id="stepNav"></div>

      <div class="card learn-section" data-section="system">
        <div class="section-header">
          <span class="section-step">1</span>
          <h3>知识体系</h3>
          <span class="section-subtitle">考点概览 · 出题人视角</span>
        </div>
        <div class="section-body" id="knowledgeSystem"></div>
      </div>

      <div class="card learn-section" data-section="types">
        <div class="section-header">
          <span class="section-step">2</span>
          <h3>题型与方法论、变式</h3>
          <span class="section-subtitle">解题框架 · 方法体系</span>
        </div>
        <div class="section-body" id="problemTypes"></div>
      </div>

      <div class="card learn-section" data-section="practice1">
        <div class="section-header">
          <span class="section-step">3</span>
          <h3>半独立练习 <span class="badge badge-choice">选填</span></h3>
          <span class="section-subtitle">先想思路 · 再对答案</span>
        </div>
        <div class="section-body" id="semiPractice"></div>
      </div>

      <div class="card learn-section" data-section="practice2">
        <div class="section-header">
          <span class="section-step">4</span>
          <h3>全独立练习 <span class="badge badge-app">应用题</span></h3>
          <span class="section-subtitle">独立完成 · 按需查看解答</span>
        </div>
        <div class="section-body" id="fullPractice"></div>
      </div>

      <div class="card learn-section" data-section="mistakes">
        <div class="section-header">
          <span class="section-step">5</span>
          <h3>易错点 <span class="badge badge-warn">如有</span></h3>
          <span class="section-subtitle">避坑指南</span>
        </div>
        <div class="section-body" id="commonMistakes"></div>
      </div>

      <div class="step-buttons">
        <button id="btnStepPrev" class="btn btn-outline" style="display:none;">← 上一步</button>
        <button id="btnStepNext" class="btn btn-primary">下一步：题型与方法论 →</button>
      </div>
    `;

    /* 重新绑定 DOM refs */
    els.knowledgeSystem = document.getElementById('knowledgeSystem');
    els.problemTypes = document.getElementById('problemTypes');
    els.semiPractice = document.getElementById('semiPractice');
    els.fullPractice = document.getElementById('fullPractice');
    els.mistakes = document.getElementById('commonMistakes');
    els.prevBtn = document.getElementById('btnStepPrev');
    els.nextBtn = document.getElementById('btnStepNext');

    /* 重新绑定 step 按钮 */
    els.prevBtn.addEventListener('click', () => gotoStep(_currentStep - 1));
    els.nextBtn.addEventListener('click', () => {
      if (_currentStep < STEPS.length - 1) gotoStep(_currentStep + 1);
    });

    /* 渲染各模块 */
    _renderKnowledgeSystem(data.knowledgeSystem);
    _renderProblemTypes(data.problemTypes);
    _renderSemiPractice(data.semiPractice || []);
    _renderFullPractice(data.fullPractice || []);
    _renderMistakes(data.commonMistakes || []);

    /* 回到第一步 */
    _currentStep = -1;
    gotoStep(0);

    /* 记录 */
    if (typeof VolumeTracker !== 'undefined') VolumeTracker.record('learning', _topic);
    document.dispatchEvent(new CustomEvent('ai-learning-start', { detail: { topic: _topic } }));
  }

  function _renderKnowledgeSystem(data) {
    const container = els.knowledgeSystem;
    if (!container) return;
    let html = `<p class="ks-title">${data.title || ''}</p>`;
    if (data.examinerTips && data.examinerTips.length) {
      html += `<div class="examiner-note">
        <span class="examiner-icon">🎯</span> 出题人视角：
        <ul>${data.examinerTips.map(t => `<li>${t}</li>`).join('')}</ul>
      </div>`;
    }
    if (data.nodes && data.nodes.length) {
      html += `<div class="ks-grid">`;
      data.nodes.forEach((node) => {
        html += `<div class="ks-card"><p class="ks-card-title">${node.name}</p><ul class="ks-card-list">
          ${(node.children || []).map(c => `<li>${c}</li>`).join('')}
        </ul></div>`;
      });
      html += `</div>`;
    }
    container.innerHTML = html;
  }

  function _renderProblemTypes(data) {
    const container = els.problemTypes;
    if (!container) return;
    let html = `<div class="pt-grid">`;
    (data || []).forEach((item) => {
      html += `<div class="pt-card">
        <p class="pt-type">${item.type}</p>
        <p class="pt-desc">${item.desc}</p>
        <p class="pt-steps">${(item.steps || []).join(' → ')}</p>
      </div>`;
    });
    html += `</div>`;
    container.innerHTML = html;
  }

  function _renderSemiPractice(data) {
    const container = els.semiPractice;
    if (!container || !data.length) return;
    let html = '';
    data.forEach((item, i) => {
      html += `<div class="pq-card">
        <p class="pq-q">${i + 1}. ${item.q}</p>
        <div class="pq-opts">${(item.options || []).map(o => `<span>${o}</span>`).join('')}</div>
        <div class="pq-approach"><span class="pq-label">💡 解题思路：</span>${item.hint || ''}</div>
        <div class="pq-answer-wrapper">
          <button class="btn btn-ghost btn-reveal" data-target="ans-${i}">查看答案</button>
          <div class="pq-answer" id="ans-${i}" style="display:none;">
            <span class="pq-correct">正确答案：${item.answer || ''}</span>
          </div>
        </div>
        <button class="btn-add-mistake" data-content="${_e(item.q)}" data-tag="${_e(_topic)}">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
          加入错题本
        </button>
      </div>`;
    });
    container.innerHTML = html;
    container.querySelectorAll('.btn-reveal').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.target);
        if (!target) return;
        const isHidden = target.style.display === 'none';
        target.style.display = 'block';
        btn.textContent = isHidden ? '隐藏答案' : '查看答案';
        gsap.fromTo(target, { autoAlpha: 0, y: -4 }, { autoAlpha: 1, y: 0, duration: 0.25 });
      });
    });

    /* Bind "加入错题本" buttons */
    container.querySelectorAll('.btn-add-mistake').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (typeof MistakesModule === 'undefined') return;
        const entry = MistakesModule.addEntry({
          sourceRecordId: 'learn_' + Date.now(),
          source: 'learning',
          topic: _topic,
          knowledgeTag: _topic,
          content: btn.dataset.content,
          proficiency: 'K1',
        });
        if (entry) {
          btn.textContent = '✓ 已加入';
          btn.disabled = true;
          btn.style.opacity = '0.6';
        }
      });
    });
  }

  function _renderFullPractice(data) {
    const container = els.fullPractice;
    if (!container || !data.length) return;
    let html = '';
    data.forEach((item, i) => {
      html += `<div class="fp-card">
        <p class="fp-title">${item.title}</p>
        <p class="fp-desc">${item.desc}</p>
        <div class="fp-approach"><span class="pq-label">📝 解题路径：</span>${item.approach || ''}</div>
        <div class="pq-answer-wrapper">
          <button class="btn btn-ghost btn-reveal" data-target="sol-${i}">查看详细解答</button>
          <div class="fp-solution" id="sol-${i}" style="display:none;">
            ${(item.solution || '').replace(/\n/g, '<br/>')}
          </div>
        </div>
        <button class="btn-add-mistake" data-content="${_e(item.title)}：${_e(item.desc)}" data-tag="${_e(_topic)}">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
          加入错题本
        </button>
      </div>`;
    });
    container.innerHTML = html;
    container.querySelectorAll('.btn-reveal').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.target);
        if (!target) return;
        const isHidden = target.style.display === 'none';
        target.style.display = 'block';
        btn.textContent = isHidden ? '隐藏详细解答' : '查看详细解答';
        gsap.fromTo(target, { autoAlpha: 0, y: -4 }, { autoAlpha: 1, y: 0, duration: 0.25 });
      });
    });

    /* Bind "加入错题本" for full practice */
    container.querySelectorAll('.btn-add-mistake').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (typeof MistakesModule === 'undefined') return;
        const entry = MistakesModule.addEntry({
          sourceRecordId: 'learn_fp_' + Date.now(),
          source: 'learning',
          topic: _topic,
          knowledgeTag: _topic,
          content: btn.dataset.content,
          proficiency: 'K1',
        });
        if (entry) {
          btn.textContent = '✓ 已加入';
          btn.disabled = true;
          btn.style.opacity = '0.6';
        }
      });
    });
  }

  function _renderMistakes(data) {
    const container = els.mistakes;
    if (!container) return;
    if (!data || !data.length) {
      container.innerHTML = '<p class="mistake-none">暂无常见易错点，掌握情况良好！</p>';
      return;
    }
    let html = '';
    data.forEach((item) => {
      html += `<div class="mistake-card">
        <p class="mistake-issue">${item.issue}</p>
        <p class="mistake-detail">${item.detail}</p>
        <p class="mistake-fix">对策：${item.fix}</p>
      </div>`;
    });
    container.innerHTML = html;
  }

  /* ---- 步骤导航 ---- */
  function renderStepNav(currentStep) {
    let html = `<div class="step-progress"><div class="step-track">`;
    STEPS.forEach((s, i) => {
      const done = i < currentStep;
      const active = i === currentStep;
      html += `<div class="step-dot ${active?'active':''} ${done?'done':''}">
        <div class="step-circle">${done ? '✓' : i + 1}</div>
        <span class="step-label">${s.label}</span>
      </div>${i < STEPS.length - 1 ? `<div class="step-line ${done ? 'done' : ''}"></div>` : ''}`;
    });
    html += `</div></div>`;
    return html;
  }

  function gotoStep(idx) {
    if (idx < 0 || idx >= STEPS.length) return;
    _currentStep = idx;
    const navEl = document.getElementById('stepNav');
    if (navEl) { navEl.innerHTML = renderStepNav(idx); }

    const sections = document.querySelectorAll('#learningOutput .learn-section');
    sections.forEach((sec, i) => {
      if (i === idx) {
        sec.style.display = 'block';
        gsap.fromTo(sec, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.3 });
      } else {
        sec.style.display = 'none';
      }
    });

    const prevBtn = document.getElementById('btnStepPrev');
    const nextBtn = document.getElementById('btnStepNext');
    if (prevBtn) prevBtn.style.display = idx === 0 ? 'none' : 'inline-flex';
    if (nextBtn) {
      nextBtn.textContent = idx === STEPS.length - 1 ? '完成 ✓' : `下一步：${STEPS[idx + 1].label} →`;
    }
  }

  /* ---- 考点选择器 ---- */
  function renderExamSelector() {
    const saved = store.get('exam', 'gk');
    _exam = saved;
    let html = `<div class="exam-selector"><span class="exam-label">🎯 目标考试</span><div class="exam-options">`;
    EXAMS.forEach((ex) => {
      html += `<button class="exam-btn${ex.id === _exam ? ' active' : ''}" data-exam="${ex.id}">${ex.label}</button>`;
    });
    html += `</div></div>`;
    return html;
  }

  function bindExamEvents() {
    document.querySelectorAll('.exam-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.exam-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        _exam = btn.dataset.exam;
        store.set('exam', _exam);
      });
    });
  }

  /* ---- 开始学习（核心入口）---- */
  async function startLearning() {
    if (_isLoading) return; /* 防止重复点击 */
    const topic = els.topicInput.value.trim();
    if (!topic) {
      els.topicInput.focus();
      els.topicInput.style.borderColor = 'var(--red-400)';
      setTimeout(() => { els.topicInput.style.borderColor = ''; }, 1500);
      return;
    }
    _topic = topic;
    _isLoading = true;
    store.set('lastTopic', topic);

    /* 检查 API 配置 */
    if (!ApiService.isConfigured()) {
      _isLoading = false;
      showApiWarning();
      return;
    }

    /* 显示 loading（完全重置输出区域） */
    els.outputContainer.style.display = 'block';
    els.outputContainer.innerHTML = `<div class="loading-card">
      <div class="loading-spinner">
        <span>🤔 思考中</span>
        <span class="spinner-dot"></span>
        <span class="spinner-dot"></span>
        <span class="spinner-dot"></span>
      </div>
      <div class="loading-text">正在调用 API 生成「${topic}」的学习内容…</div>
    </div>
    <div class="loading-card" style="margin-top:12px;">
      <div class="skeleton skeleton-block"></div>
      <div style="padding:12px 0;">
        <div class="skeleton skeleton-line w80"></div>
        <div class="skeleton skeleton-line w60"></div>
        <div class="skeleton skeleton-line w40"></div>
      </div>
    </div>`;

    const examLabel = (EXAMS.find(e => e.id === _exam) || EXAMS[0]).label;
    const messages = buildPrompt(topic, examLabel);

    try {
      const raw = await ApiService.chat(messages, { temperature: 0.6, maxTokens: 8192 });
      /* 尝试解析 JSON（API 有时返回 markdown 代码块） */
      let clean = raw.trim();
      if (clean.startsWith('```')) {
        clean = clean.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
      }
      const data = JSON.parse(clean);
      _isLoading = false;
      renderContent(data);
    } catch (err) {
      _isLoading = false;
      console.error('[Learning] API error:', err);
      showNetworkError(err);
    }
  }

  /* ---- 生命周期 ---- */
  function init() {
    els = {
      topicInput: document.getElementById('learningTopic'),
      startBtn: document.getElementById('btnStartLearning'),
      outputContainer: document.getElementById('learningOutput'),
      examSelector: document.getElementById('examSelector'),
      styleBadge: document.getElementById('styleBadge'),
    };

    /* 渲染学习风格标签 */
    if (els.styleBadge && typeof ProfileModule !== 'undefined') {
      const info = ProfileModule.getStyleInfo();
      els.styleBadge.innerHTML = `学习风格：<span class="sb-tag" style="background:${info.color}15;color:${info.color};">${info.icon} ${info.label}</span>
        <span style="font-size:11px;">（可在「认知风格」中修改）</span>`;
    }

    if (els.examSelector) {
      els.examSelector.innerHTML = renderExamSelector();
      bindExamEvents();
    }

    const last = store.get('lastTopic', '');
    if (last) els.topicInput.value = last;
    els.startBtn.addEventListener('click', startLearning);
    els.topicInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') startLearning();
    });
  }

  function render() {}

  function destroy() {}

  return { init, render, destroy };
})();
