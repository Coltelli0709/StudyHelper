/**
 * ApiService — 真实 API 调用层
 *
 * 读取接口管理模块的配置，支持 OpenAI 兼容格式和 Anthropic 格式。
 *
 * 用法:
 *   const text = await ApiService.chat([
 *     { role: 'system', content: '...' },
 *     { role: 'user', content: '...' },
 *   ]);
 *
 * 错误:
 *   - 未配置密钥 → throw '请先在接口管理…'
 *   - 网络/HTTP 错误 → throw 具体信息
 */
const ApiService = (() => {
  const configStore = Store.namespace('api');

  /** 读取当前 API 配置 */
  function getConfig() {
    return configStore.get('config', null);
  }

  /** 检查是否有可用配置 */
  function isConfigured() {
    const cfg = getConfig();
    return !!(cfg && cfg.key && cfg.key.trim());
  }

  /** 主入口：根据 provider 自动选择调用格式 */
  async function chat(messages, options = {}) {
    const cfg = getConfig();
    if (!cfg || !cfg.key || !cfg.key.trim()) {
      throw new Error('请先在「接口管理」中配置 API 密钥');
    }

    const provider = cfg.provider || 'openai';
    const model = options.model || cfg.model || 'gpt-4o';

    if (provider === 'anthropic') {
      return _callAnthropic(cfg, messages, { ...options, model });
    }
    return _callOpenAICompatible(cfg, messages, { ...options, model });
  }

  /* ---- OpenAI 兼容格式 (OpenAI / DeepSeek / 自定义) ---- */
  async function _callOpenAICompatible(cfg, messages, opts) {
    const base = cfg.endpoint.replace(/\/+$/, '');
    const url = `${base}/chat/completions`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.key}`,
      },
      body: JSON.stringify({
        model: opts.model,
        messages,
        temperature: opts.temperature ?? 0.7,
        max_tokens: opts.maxTokens ?? 4096,
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`API 错误 (${res.status}): ${body.slice(0, 200)}`);
    }

    const data = await res.json();
    return data.choices?.[0]?.message?.content || '';
  }

  /* ---- Anthropic 格式 ---- */
  async function _callAnthropic(cfg, messages, opts) {
    const systemMsg = messages.find((m) => m.role === 'system');
    const nonSystem = messages.filter((m) => m.role !== 'system');

    const body = {
      model: opts.model,
      max_tokens: opts.maxTokens ?? 4096,
      messages: nonSystem.map((m) => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content,
      })),
    };
    if (systemMsg) body.system = systemMsg.content;

    const base = cfg.endpoint.replace(/\/+$/, '');
    const res = await fetch(`${base}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': cfg.key,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const t = await res.text().catch(() => '');
      throw new Error(`Anthropic 错误 (${res.status}): ${t.slice(0, 200)}`);
    }

    const data = await res.json();
    return data.content?.[0]?.text || '';
  }

  return { chat, getConfig, isConfigured };
})();
