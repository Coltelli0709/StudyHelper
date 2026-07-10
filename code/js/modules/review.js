/**
 * Review Module (API-powered) — 讲评模式
 *
 * 现在真正调用 API 分析错题，不再用"预制菜"。
 *
 * Flow:
 *   输入错题 → 检查 API → loading → 调用 API →
 *   解析 JSON → 渲染分析 → 保存印象库
 */
const ReviewModule = (() => {
  const store = Store.namespace('review');
  const impressionStore = Store.namespace('impression');

  let els = {};
  let _lastReviewText = '';
  let _lastReviewTopic = '';
  let _isLoading = false;

  /* ---- 工具 ---- */
  function _e(str) {
    const d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
  }

  /* ---- 印象库 ---- */
  function loadImpression() { return impressionStore.get('tags', []); }
  function saveImpression(tags) { impressionStore.set('tags', tags); }

  function addImpression(newTag) {
    const tags = loadImpression();
    tags.push({ tag: newTag, timestamp: Date.now(), id: Date.now().toString(36) });
    if (tags.length > 50) tags.splice(0, tags.length - 50);
    saveImpression(tags);
    return tags;
  }

  function renderImpressionBank() {
    if (!els.impressionSection) return;
    const tags = loadImpression();
    if (!tags.length) {
      els.impressionSection.innerHTML = '<p class="placeholder-text">暂无印象记录。完成讲评后会自动积累。</p>';
      return;
    }
    const recent = [...tags].reverse().slice(0, 10);
    let html = '<div class="impression-list">';
    recent.forEach((item) => {
      const d = new Date(item.timestamp);
      html += `<div class="impression-item">
        <span class="impression-tag">${item.tag}</span>
        <span class="impression-time">${d.toLocaleDateString('zh-CN')}</span>
      </div>`;
    });
    html += '</div>';
    if (tags.length > 10) html += `<p style="font-size:12px;color:var(--gray-400);margin-top:6px;">共 ${tags.length} 条记录</p>`;
    els.impressionSection.innerHTML = html;
  }

  /* ---- 构建 API 提示词 ---- */
  function buildPrompt(text) {
    /* 获取学习风格 */
    let styleNote = '';
    if (typeof ProfileModule !== 'undefined' && ProfileModule.getStyle) {
      const styleId = ProfileModule.getStyle();
      const styleMap = {
        visual:  '该学生偏向图像理解型：反馈时多用图像/图表类比帮助理解错误原因。',
        logic:   '该学生偏向逻辑推导型：指出逻辑链条中哪一步出错，给出修正的推导路径。',
        pattern: '该学生偏向题型归纳型：指出该题属于什么题型，和哪些题类似，归纳通用解法。',
        mixed:   '该学生偏向综合灵活型：综合使用以上方式给出反馈。',
      };
      styleNote = '\n\n【学习风格适配】' + (styleMap[styleId] || styleMap.mixed);
    }

    return [
      {
        role: 'system',
        content: `你是一位资深的应试教育学科诊断老师。${styleNote}

你的任务：分析学生提交的答题过程/错题描述，给出诊断。

请返回 **严格的 JSON**（不要 markdown 代码块，纯 JSON）：

{
  "approach": {
    "clarity": "良好/待完善/清晰",
    "score": 7,
    "feedback": "详细的答题思路评价（中文）",
    "details": ["具体建议1", "具体建议2"]
  },
  "detail": {
    "missing": ["遗漏项1", "遗漏项2"],
    "precision": "高/中等/偏低"
  },
  "summary": {
    "problemType": "判断的题型名称",
    "generalSteps": ["通用步骤1", "通用步骤2", "通用步骤3"],
    "deficiency": "题型熟练度不足 或 知识掌握不牢固 或其他明确诊断",
    "abilityTag": "一句话能力画像（如：基础扎实，需强化综合应用）"
  },
  "practice": [
    { "type": "概念巩固/方法拓展/变式训练/题型巩固", "q": "针对性练习题目" }
  ]
}

要求：
- 诊断要具体，结合学生提交的内容
- practice 生成 3 道针对性练习，基于诊断出的薄弱点
- 所有文本使用中文`
      },
      { role: 'user', content: `请分析我解这道题的过程：\n\n${text}` },
    ];
  }

  /* ---- loading ---- */
  function showApiWarning() {
    _isLoading = false;
    els.outputContainer.style.display = 'block';
    els.outputContainer.innerHTML = `
      <div class="api-warning-card">
        <p>请先在「接口管理」中配置 API 密钥和模型</p>
        <button class="btn btn-primary" onclick="App.navigateTo('api')">去配置 API →</button>
      </div>`;
  }

  function showNetworkError(err) {
    _isLoading = false;
    els.outputContainer.style.display = 'block';
    els.outputContainer.innerHTML = `
      <div class="api-warning-card" style="background:#fef2f2;border-color:#fca5a5;">
        <p>⚠️ ${err.message || '请求失败，请检查 API 配置和网络连接'}</p>
        <button id="btnRetryReview" class="btn btn-primary" style="margin-top:12px;">重试</button>
      </div>`;
    document.getElementById('btnRetryReview')?.addEventListener('click', startReview);
  }

  /* ---- 渲染 ---- */
  function renderContent(data) {
    if (!data.approach || !data.summary) {
      throw new Error('API 返回格式异常，缺少必需字段');
    }

    /* 重建 output */
    els.outputContainer.innerHTML = `
      <div class="card review-section">
        <div class="section-header">
          <span class="section-step"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg></span>
          <h3>答题思路分析</h3>
        </div>
        <div class="section-body" id="answerAnalysis"></div>
      </div>

      <div class="card review-section">
        <div class="section-header">
          <span class="section-step"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg></span>
          <h3>细节检查</h3>
        </div>
        <div class="section-body" id="detailCheck"></div>
      </div>

      <div class="card review-section">
        <div class="section-header">
          <span class="section-step"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg></span>
          <h3>总结</h3>
        </div>
        <div class="section-body" id="reviewSummary"></div>
      </div>

      <div class="card review-section">
        <div class="section-header">
          <span class="section-step"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="16 12 12 8 8 12"/><line x1="12" y1="16" x2="12" y2="8"/></svg></span>
          <h3>针对性练习</h3>
          <span style="font-size:12px;color:var(--gray-400);margin-left:4px;">基于薄弱点生成</span>
        </div>
        <div class="section-body" id="targetPractice"></div>
      </div>
    `;

    els.answerAnalysis = document.getElementById('answerAnalysis');
    els.detailCheck = document.getElementById('detailCheck');
    els.reviewSummary = document.getElementById('reviewSummary');
    els.targetPractice = document.getElementById('targetPractice');

    _renderApproach(data.approach);
    _renderDetail(data.detail);
    _renderSummary(data.summary);
    _renderPractice(data.practice || []);

    /* 印象库 */
    addImpression(data.summary.abilityTag);
    renderImpressionBank();

    /* 记录 */
    if (typeof VolumeTracker !== 'undefined') VolumeTracker.record('review', data.summary.problemType);
    document.dispatchEvent(new CustomEvent('ai-review-start', { detail: { text: '' } }));

    /* 动画 */
    const sections = els.outputContainer.querySelectorAll('.review-section');
    GsapAnim.staggerIn(sections, 0.1);
  }

  function _renderApproach(d) {
    if (!els.answerAnalysis) return;
    els.answerAnalysis.innerHTML = `
      <div class="analysis-metrics">
        <div class="metric"><span class="metric-label">框架清晰度</span><span class="metric-val">${d.clarity || ''}</span></div>
        <div class="metric"><span class="metric-label">评分</span><span class="metric-val"><strong>${d.score || 0}</strong>/10</span></div>
      </div>
      <p class="analysis-text">${d.feedback || ''}</p>
      <ul class="analysis-list">${(d.details || []).map(x => `<li>${x}</li>`).join('')}</ul>`;
  }

  function _renderDetail(d) {
    if (!els.detailCheck) return;
    if (!d) { els.detailCheck.innerHTML = ''; return; }
    els.detailCheck.innerHTML = `
      <div class="detail-badge ${d.precision === '偏低' ? 'warn' : 'ok'}">精度评估：${d.precision || ''}</div>
      <p class="detail-subtitle">遗漏/改进项：</p>
      <ul class="analysis-list">${(d.missing || []).map(x => `<li>${x}</li>`).join('')}</ul>`;
  }

  function _renderSummary(d) {
    if (!els.reviewSummary) return;
    _lastReviewTopic = d.problemType || '';
    const snippet = _lastReviewText.length > 60 ? _lastReviewText.slice(0, 60) + '…' : _lastReviewText;
    els.reviewSummary.innerHTML = `
      <div class="summary-grid">
        <div class="summary-card"><span class="sc-label">题型判断</span><span class="sc-val">${d.problemType || ''}</span></div>
        <div class="summary-card"><span class="sc-label">诊断结果</span><span class="sc-val ${(d.deficiency||'').includes('知识') ? 'warn' : 'ok'}">${d.deficiency || ''}</span></div>
      </div>
      <p class="detail-subtitle">通用解题步骤：</p>
      <ol class="analysis-list">${(d.generalSteps || []).map(s => `<li>${s}</li>`).join('')}</ol>
      <div class="ability-card"><p>能力画像：${d.abilityTag || ''}</p></div>
      <button class="btn-add-mistake" data-content="${_e(snippet)}" data-tag="${_e(d.problemType || 'default')}" style="margin-top:12px;">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
        加入错题本
      </button>`;

    /* Bind mistake button */
    const btn = els.reviewSummary.querySelector('.btn-add-mistake');
    if (btn && typeof MistakesModule !== 'undefined') {
      btn.addEventListener('click', () => {
        const entry = MistakesModule.addEntry({
          sourceRecordId: 'review_' + Date.now(),
          source: 'review',
          topic: _lastReviewTopic,
          knowledgeTag: btn.dataset.tag,
          content: btn.dataset.content,
          proficiency: 'K1',
        });
        if (entry) {
          btn.textContent = '✓ 已加入错题本';
          btn.disabled = true;
          btn.style.opacity = '0.6';
        }
      });
    }
  }

  function _renderPractice(practice) {
    if (!els.targetPractice) return;
    if (!practice || !practice.length) {
      els.targetPractice.innerHTML = '<p class="placeholder-text">未生成针对性练习</p>';
      return;
    }
    let html = '<p class="practice-intro">基于本次分析，建议完成以下针对性练习：</p>';
    practice.forEach((item, i) => {
      html += `<div class="practice-item">
        <span class="practice-badge">${item.type || '练习'}</span>
        <span>${i + 1}. ${item.q}</span>
      </div>`;
    });
    els.targetPractice.innerHTML = html;
  }

  /* ---- 文件上传 ---- */
  function handleFileUpload(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    const imgExts = ['jpg', 'jpeg', 'png', 'gif', 'webp'];

    if (imgExts.includes(ext)) {
      const reader = new FileReader();
      reader.onload = (e) => {
        els.reviewInput.value += `\n[已上传图片: ${file.name}]`;
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        els.reviewInput.value += `\n[已上传文件: ${file.name} (${(file.size / 1024).toFixed(1)}KB)]`;
      };
      reader.readAsText(file, 'utf-8');
    }
    els.fileInput.value = '';
  }

  /* ---- 开始分析 ---- */
  async function startReview() {
    if (_isLoading) return; /* 防止重复 */
    const text = els.reviewInput.value.trim();
    if (!text) {
      els.reviewInput.focus();
      els.reviewInput.style.borderColor = 'var(--red-400)';
      setTimeout(() => { els.reviewInput.style.borderColor = ''; }, 1500);
      return;
    }
    _isLoading = true;
    store.set('lastReviewText', text);
    _lastReviewText = text;

    if (!ApiService.isConfigured()) {
      _isLoading = false;
      showApiWarning();
      return;
    }

    /* 完全重置输出区域 */
    els.outputContainer.style.display = 'block';
    els.outputContainer.innerHTML = `<div class="loading-card">
      <div class="loading-spinner">
        <span>🔍 分析中</span>
        <span class="spinner-dot"></span>
        <span class="spinner-dot"></span>
        <span class="spinner-dot"></span>
      </div>
      <div class="loading-text">正在调用 API 分析答题过程…</div>
    </div>
    <div class="loading-card" style="margin-top:12px;">
      <div class="skeleton skeleton-block"></div>
      <div style="padding:12px 0;">
        <div class="skeleton skeleton-line w80"></div>
        <div class="skeleton skeleton-line w60"></div>
        <div class="skeleton skeleton-line w40"></div>
      </div>
    </div>`;

    const messages = buildPrompt(text);

    try {
      const raw = await ApiService.chat(messages, { temperature: 0.5, maxTokens: 4096 });
      let clean = raw.trim();
      if (clean.startsWith('```')) {
        clean = clean.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
      }
      const data = JSON.parse(clean);
      _isLoading = false;
      renderContent(data);
    } catch (err) {
      _isLoading = false;
      console.error('[Review] API error:', err);
      showNetworkError(err);
    }
  }

  /* ---- 生命周期 ---- */
  function init() {
    els = {
      reviewInput: document.getElementById('reviewContent'),
      fileInput: document.getElementById('reviewFileInput'),
      startBtn: document.getElementById('btnStartReview'),
      outputContainer: document.getElementById('reviewOutput'),
      answerAnalysis: document.getElementById('answerAnalysis'),
      detailCheck: document.getElementById('detailCheck'),
      reviewSummary: document.getElementById('reviewSummary'),
      targetPractice: document.getElementById('targetPractice'),
      impressionSection: document.getElementById('impressionSection'),
    };

    const last = store.get('lastReviewText', '');
    if (last) els.reviewInput.value = last;
    els.startBtn.addEventListener('click', startReview);

    if (els.fileInput) {
      els.fileInput.addEventListener('change', (e) => {
        if (e.target.files.length) handleFileUpload(e.target.files[0]);
      });
    }

    renderImpressionBank();
  }

  function render() { renderImpressionBank(); }
  function destroy() {}

  return { init, render, destroy };
})();
