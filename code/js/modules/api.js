/**
 * API Module — 接口管理 + 模型选择器
 *
 * Lifecycle:
 *   init()    → bind events, restore saved config
 *   render()  → no-op
 *   destroy() → no-op
 *
 * Features:
 *   - Multi-provider selection
 *   - API key (with show/hide toggle)
 *   - Custom endpoint & model
 *   - Model picker modal with categorized cards
 *   - Save & test-connection stubs
 */
const ApiModule = (() => {
  const store = Store.namespace('api');

  let els = {};
  let _keyVisible = false;

  /* ====== Provider presets ====== */
  const PRESETS = {
    openai: { endpoint: 'https://api.openai.com/v1', model: 'gpt-4o' },
    anthropic: { endpoint: 'https://api.anthropic.com/v1', model: 'claude-sonnet-4-20250514' },
    deepseek: { endpoint: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
    custom: { endpoint: '', model: '' },
  };

  /* ====== Model catalog ====== */
  const MODELS = [
    { id: 'gpt-4o',        provider: 'openai',    name: 'GPT-4o',         desc: 'OpenAI 旗舰多模态模型', tags: ['多模态', '快速', '推理'] },
    { id: 'gpt-4o-mini',   provider: 'openai',    name: 'GPT-4o mini',    desc: '轻量快速版 GPT-4o', tags: ['快速', '经济'] },
    { id: 'gpt-4-turbo',   provider: 'openai',    name: 'GPT-4 Turbo',    desc: '高能力文本模型', tags: ['推理', '长文本'] },
    { id: 'o1',            provider: 'openai',    name: 'o1',             desc: 'OpenAI 深度推理模型', tags: ['推理', '数学'] },
    { id: 'o1-mini',       provider: 'openai',    name: 'o1-mini',        desc: '轻量推理模型', tags: ['推理', '经济'] },
    { id: 'o3-mini',       provider: 'openai',    name: 'o3-mini',        desc: '最新推理小模型', tags: ['推理', '代码', '经济'] },
    { id: 'claude-sonnet-4-20250514', provider: 'anthropic', name: 'Claude Sonnet 4', desc: 'Anthropic 平衡型旗舰', tags: ['推理', '代码', '长文本'] },
    { id: 'claude-haiku-3-5',        provider: 'anthropic', name: 'Claude Haiku 3.5', desc: '快速轻量、低延迟', tags: ['快速', '经济'] },
    { id: 'claude-opus-4',           provider: 'anthropic', name: 'Claude Opus 4', desc: 'Anthropic 最强模型', tags: ['推理', '数学', '长文本'] },
    { id: 'deepseek-chat',  provider: 'deepseek',  name: 'DeepSeek V3',   desc: 'DeepSeek 通用对话模型', tags: ['快速', '经济', '长文本'] },
    { id: 'deepseek-reasoner', provider: 'deepseek', name: 'DeepSeek R1', desc: '深度推理模型', tags: ['推理', '数学'] },
    { id: 'deepseek-coder', provider: 'deepseek', name: 'DeepSeek Coder', desc: '代码专用模型', tags: ['代码', '推理'] },
    { id: 'gemini-2.5-pro', provider: 'other',    name: 'Gemini 2.5 Pro', desc: 'Google 多模态旗舰', tags: ['多模态', '推理', '长文本'] },
    { id: 'gemini-2.5-flash', provider: 'other',  name: 'Gemini 2.5 Flash', desc: 'Google 快速模型', tags: ['快速', '多模态', '经济'] },
  ];

  /* ====== Load / Save ====== */
  function loadConfig() {
    const config = store.get('config', null);
    if (config) {
      els.providerSelect.value = config.provider || 'openai';
      els.keyInput.value = config.key || '';
      els.endpointInput.value = config.endpoint || '';
      els.modelInput.value = config.model || '';
    }
    applyPreset(els.providerSelect.value);
  }

  function saveConfig() {
    const config = {
      provider: els.providerSelect.value,
      key: els.keyInput.value,
      endpoint: els.endpointInput.value,
      model: els.modelInput.value,
    };
    store.set('config', config);
    showStatus('配置已保存 ✓', 'success');
  }

  function applyPreset(provider) {
    const preset = PRESETS[provider];
    if (!preset) return;
    if (!els.endpointInput.value) els.endpointInput.value = preset.endpoint;
    if (!els.modelInput.value) els.modelInput.value = preset.model;
  }

  /* ====== UI helpers ====== */
  function toggleKeyVisibility() {
    _keyVisible = !_keyVisible;
    els.keyInput.type = _keyVisible ? 'text' : 'password';
  }

  function showStatus(msg, type) {
    els.statusEl.textContent = msg;
    els.statusEl.className = 'api-status ' + (type || '');
    setTimeout(() => {
      els.statusEl.textContent = '';
      els.statusEl.className = 'api-status';
    }, 3000);
  }

  /* ====== Test connection (real) ====== */
  async function testConnection() {
    const key = els.keyInput.value.trim();
    const endpoint = els.endpointInput.value.trim();
    const model = els.modelInput.value.trim() || 'gpt-4o';
    if (!key) { showStatus('请先填写 API 密钥', 'error'); return; }
    if (!endpoint) { showStatus('请先填写 API 端点', 'error'); return; }

    showStatus('正在测试连接……', '');
    try {
      const base = endpoint.replace(/\/+$/, '');
      const res = await fetch(`${base}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: '回复"ok"表示连接正常' }],
          max_tokens: 10,
        }),
      });
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status}: ${body.slice(0, 100)}`);
      }
      showStatus('连接成功 ✓', 'success');
    } catch (err) {
      showStatus(`连接失败: ${err.message.slice(0, 60)}`, 'error');
    }
  }

  /* ====== Model Picker ====== */
  let _modalEl = null;
  let _gridEl = null;
  let _overlayEl = null;
  let _currentFilter = 'all';

  function openModelPicker() {
    _overlayEl.style.display = 'flex';
    renderModelGrid(_currentFilter);
    gsap.fromTo(_modalEl, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.25 });
    gsap.to(_overlayEl, { autoAlpha: 1, duration: 0.2 });
  }

  function closeModelPicker() {
    gsap.to(_modalEl, { autoAlpha: 0, y: 10, duration: 0.15 });
    gsap.to(_overlayEl, { autoAlpha: 0, duration: 0.15, onComplete: () => {
      _overlayEl.style.display = 'none';
    }});
  }

  function renderModelGrid(filter) {
    const filtered = filter === 'all'
      ? MODELS
      : MODELS.filter((m) => m.provider === filter);

    let html = '';
    filtered.forEach((m) => {
      const tagHtml = m.tags.map((t) => `<span class="model-tag">${t}</span>`).join('');
      html += `
        <div class="model-card" data-model-id="${m.id}" data-provider="${m.provider}">
          <div class="model-card-name">${m.name}</div>
          <div class="model-card-provider">${m.providerLabel || m.provider}</div>
          <div class="model-card-desc">${m.desc}</div>
          <div class="model-card-tags">${tagHtml}</div>
        </div>
      `;
    });
    _gridEl.innerHTML = html || '<p style="grid-column:1/-1;text-align:center;padding:40px;color:var(--gray-400);">该类别暂无模型</p>';

    /* Click to select */
    _gridEl.querySelectorAll('.model-card').forEach((card) => {
      card.addEventListener('click', () => {
        const modelId = card.dataset.modelId;
        const provider = card.dataset.provider;

        els.modelInput.value = modelId;
        els.providerSelect.value = provider;
        applyPreset(provider);

        /* Highlight selected */
        _gridEl.querySelectorAll('.model-card').forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');

        closeModelPicker();
        saveConfig();
      });
    });
  }

  /* ====== Init ====== */
  function init() {
    els = {
      providerSelect: document.getElementById('apiProvider'),
      keyInput: document.getElementById('apiKey'),
      endpointInput: document.getElementById('apiEndpoint'),
      modelInput: document.getElementById('apiModel'),
      saveBtn: document.getElementById('btnSaveApi'),
      testBtn: document.getElementById('btnTestApi'),
      toggleBtn: document.getElementById('btnToggleKey'),
      statusEl: document.getElementById('apiStatus'),
      openPickerBtn: document.getElementById('btnOpenModelPicker'),
    };

    _overlayEl = document.getElementById('modelPickerOverlay');
    _modalEl = document.getElementById('modelPickerModal');
    _gridEl = document.getElementById('modelGrid');

    /* Add provider labels */
    const PROVIDER_LABELS = { openai: 'OpenAI', anthropic: 'Anthropic', deepseek: 'DeepSeek', other: '其他' };
    MODELS.forEach((m) => { m.providerLabel = PROVIDER_LABELS[m.provider] || m.provider; });

    loadConfig();

    /* Events */
    els.saveBtn.addEventListener('click', saveConfig);
    els.testBtn.addEventListener('click', testConnection);
    els.toggleBtn.addEventListener('click', toggleKeyVisibility);

    els.providerSelect.addEventListener('change', () => {
      applyPreset(els.providerSelect.value);
    });

    /* Model picker */
    els.openPickerBtn.addEventListener('click', openModelPicker);
    document.getElementById('btnCloseModelPicker').addEventListener('click', closeModelPicker);
    _overlayEl.addEventListener('click', (e) => { if (e.target === _overlayEl) closeModelPicker(); });

    /* Model tabs */
    document.querySelectorAll('.model-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.model-tab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        _currentFilter = tab.dataset.provider;
        renderModelGrid(_currentFilter);
      });
    });
  }

  function render() {}
  function destroy() {}

  return { init, render, destroy };
})();
