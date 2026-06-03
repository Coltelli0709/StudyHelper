/**
 * Profile Module — 认知风格分析
 *
 * 通过简单的问卷判断用户的数学学习风格，
 * 用于个性化 API 提示词以适配个人认知模式。
 *
 * 四种风格:
 *   图像理解型 (visual)   — 偏爱图像/几何直观
 *   逻辑推导型 (logic)    — 偏爱推导/逻辑证明
 *   题型归纳型 (pattern)  — 偏爱题型分类/模式识别
 *   综合灵活型 (mixed)    — 混合切换
 *
 * Lifecycle: init() → render() → destroy()
 */
const ProfileModule = (() => {
  const store = Store.namespace('profile');

  /* ---- 评估题目 ---- */
  const QUESTIONS = [
    {
      q: '学一个新数学概念时，你更习惯？',
      options: [
        { id: 'visual',  label: '看函数图像 / 几何图形来感受', icon: '📈' },
        { id: 'logic',   label: '读公式推导 / 逻辑证明来理解', icon: '📐' },
        { id: 'pattern', label: '看做过的例题 / 题型来类比', icon: '📋' },
        { id: 'mixed',   label: '以上方式都会用', icon: '🔄' },
      ],
    },
    {
      q: '复习时，你感觉最高效的方式是？',
      options: [
        { id: 'visual',  label: '画思维导图 / 知识图谱', icon: '🗺️' },
        { id: 'logic',   label: '独立重新推导一遍公式', icon: '✏️' },
        { id: 'pattern', label: '刷题 + 归纳错题本', icon: '📝' },
        { id: 'mixed',   label: '综合使用多种方式', icon: '🎯' },
      ],
    },
    {
      q: '遇到不会做的题，你通常？',
      options: [
        { id: 'visual',  label: '画图 / 列表 / 建模型来具象化', icon: '🎨' },
        { id: 'logic',   label: '从定义出发，逐步推理', icon: '🧩' },
        { id: 'pattern', label: '回忆做过的类似题型的解法', icon: '🔍' },
        { id: 'mixed',   label: '各种方法都试试', icon: '💡' },
      ],
    },
    {
      q: '记公式时，你更依赖？',
      options: [
        { id: 'visual',  label: '公式的几何意义 / 图像记忆', icon: '🧠' },
        { id: 'logic',   label: '理解推导过程来自然记住', icon: '🔗' },
        { id: 'pattern', label: '反复做题在运用中记住', icon: '🔄' },
        { id: 'mixed',   label: '多种方式结合起来', icon: '⭐' },
      ],
    },
    {
      q: '你最喜欢的学习资料是？',
      options: [
        { id: 'visual',  label: '图解丰富、颜色标注清晰的', icon: '🎨' },
        { id: 'logic',   label: '逻辑严谨、步骤分明的讲解', icon: '📖' },
        { id: 'pattern', label: '题型分类清晰、配有变式的', icon: '📑' },
        { id: 'mixed',   label: '图文并茂 + 例题 + 推导', icon: '📚' },
      ],
    },
  ];

  const STYLE_INFO = {
    visual: {
      label: '图像理解型',
      icon: '📈',
      color: '#0891b2',
      desc: '你擅长通过图像、图表和空间关系来理解数学概念。学习时多借助几何直观、函数图像和思维导图效果最好。',
      tip: '建议：学习新概念时先看图像/动画演示，再读公式。复习时多画思维导图。',
    },
    logic: {
      label: '逻辑推导型',
      icon: '📐',
      color: '#7c3aed',
      desc: '你喜欢从基本定义出发、通过严密的逻辑推导来理解数学。看公式时一定想弄清"为什么"。',
      tip: '建议：先理解定义和公理，再跟着推导走一遍。合上书本自己推一遍效果最佳。',
    },
    pattern: {
      label: '题型归纳型',
      icon: '📋',
      color: '#ea580c',
      desc: '你通过做题和总结题型模式来学习数学，擅长举一反三、发现题目之间的规律。',
      tip: '建议：每学一个板块先看典型例题，做完题后花时间归纳"这类题的共同解法"。',
    },
    mixed: {
      label: '综合灵活型',
      icon: '🔄',
      color: '#16a34a',
      desc: '你不会局限于单一的学习方式，而是根据不同的知识点灵活切换方法，适应性很强。',
      tip: '建议：保持灵活的同时，可以刻意练习每种方法。图像→推导→做题三步走最扎实。',
    },
  };

  /* ---- State ---- */
  let els = {};
  let _answers = {};
  let _result = null;
  let _currentQ = 0;

  /* ---- Load / Save ---- */
  function loadProfile() {
    const saved = store.get('profile', null);
    if (saved) {
      _result = saved.result;
      _answers = saved.answers || {};
    }
  }

  function saveProfile() {
    store.set('profile', { result: _result, answers: _answers });
  }

  /** 计算风格：统计各风格被选次数 */
  function computeResult() {
    const counts = { visual: 0, logic: 0, pattern: 0, mixed: 0 };
    Object.values(_answers).forEach((id) => {
      if (counts[id] !== undefined) counts[id]++;
    });
    /* 取最高分 */
    let maxCount = 0;
    let best = 'mixed';
    Object.entries(counts).forEach(([style, count]) => {
      if (count > maxCount) { maxCount = count; best = style; }
    });
    return best;
  }

  /** 获取当前学习风格 ID */
  function getStyle() {
    if (_result) return _result;
    loadProfile();
    return _result || 'mixed';
  }

  /** 获取学习风格信息对象 */
  function getStyleInfo() {
    return STYLE_INFO[getStyle()] || STYLE_INFO.mixed;
  }

  /** 获取当前答案 */
  function getAnswers() {
    return _answers;
  }

  /* ---- 渲染 ---- */
  function render() {
    if (!els.container) return;
    const info = getStyleInfo();
    const hasResult = !!_result;

    let html = `
      <div class="module-header">
        <h1 class="module-title">认知风格分析</h1>
        <p class="module-desc">了解你的数学学习风格，AI 将据此个性化生成内容</p>
      </div>

      <div class="profile-card profile-result-card" style="border-left:4px solid ${info.color};">
        <div class="pr-header">
          <span style="font-size:32px;">${info.icon}</span>
          <div>
            <div class="pr-style">${info.label}</div>
            <div class="pr-desc">${info.desc}</div>
          </div>
        </div>
        <div class="pr-tip">💡 ${info.tip}</div>
      </div>
    `;

    if (!hasResult) {
      /* 问卷 */
      html += `<div class="profile-card"><h3 class="card-title">完成以下 5 题，判断你的学习风格</h3>`;
      QUESTIONS.forEach((item, qi) => {
        const selected = _answers[qi];
        html += `<div class="pq-card profile-q" data-q="${qi}">
          <p class="pq-q" style="margin-bottom:10px;">${qi + 1}. ${item.q}</p>
          <div class="profile-opts">`;
        item.options.forEach((opt) => {
          const isSelected = selected === opt.id;
          html += `<button class="profile-opt ${isSelected ? 'selected' : ''}" data-q="${qi}" data-opt="${opt.id}">
            <span class="po-icon">${opt.icon}</span>
            <span class="po-label">${opt.label}</span>
            ${isSelected ? '<span class="po-check">✓</span>' : ''}
          </button>`;
        });
        html += `</div></div>`;
      });
      html += `
        <button id="btnCalcProfile" class="btn btn-primary btn-lg" style="width:100%;">确定我的学习风格</button>
      </div>`;
    } else {
      html += `<div class="profile-card">
        <p style="font-size:13px;color:var(--gray-500);margin-bottom:12px;">已保存你的学习风格。AI 将根据此风格调整内容生成方式。</p>
        <button id="btnResetProfile" class="btn btn-outline">重新测评</button>
      </div>`;
    }

    /* 风格说明 */
    html += `<div class="style-reference"><h3 class="card-title">四种数学学习风格</h3>
      <div class="style-grid">`;
    Object.entries(STYLE_INFO).forEach(([key, s]) => {
      const isActive = getStyle() === key;
      html += `<div class="style-card ${isActive ? 'active' : ''}">
        <div class="sc-icon" style="background:${s.color}20;color:${s.color};">${s.icon}</div>
        <div class="sc-name">${s.label}</div>
        <div class="sc-desc">${s.desc}</div>
      </div>`;
    });
    html += `</div></div>`;

    els.container.innerHTML = html;
    bindEvents();
  }

  /* ---- 事件绑定 ---- */
  function bindEvents() {
    /* 选择题 */
    document.querySelectorAll('.profile-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qi = parseInt(btn.dataset.q);
        const optId = btn.dataset.opt;
        _answers[qi] = optId;
        /* 更新选中样式 */
        const parent = btn.closest('.profile-q');
        parent.querySelectorAll('.profile-opt').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        btn.innerHTML += '<span class="po-check">✓</span>';
        /* 更新其他同组按钮的 check */
        parent.querySelectorAll('.profile-opt').forEach((b) => {
          const check = b.querySelector('.po-check');
          if (b !== btn && check) check.remove();
        });
      });
    });

    document.getElementById('btnCalcProfile')?.addEventListener('click', () => {
      /* 检查是否全部作答 */
      const answered = Object.keys(_answers).length;
      if (answered < QUESTIONS.length) {
        alert(`还有 ${QUESTIONS.length - answered} 题未作答`);
        return;
      }
      _result = computeResult();
      saveProfile();
      render();
      gsap.fromTo(els.container.querySelector('.profile-result-card'),
        { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.4 });
    });

    document.getElementById('btnResetProfile')?.addEventListener('click', () => {
      _result = null;
      _answers = {};
      _currentQ = 0;
      store.remove('profile');
      render();
    });
  }

  /* ====== Init ====== */
  function init() {
    els.container = document.getElementById('module-profile');
    loadProfile();
  }

  function destroy() {}

  return { init, render, destroy, getStyle, getStyleInfo, getAnswers };
})();
