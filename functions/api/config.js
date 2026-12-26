/* /api/config
   GET    → 读取后台保存的配置（KV）；没有保存过则返回 { config: null }，前端回退到 assets/config.js
   PUT    → 保存配置（需登录），写入 KV
   DELETE → 清除保存的配置，恢复 assets/config.js 默认值（需登录） */

import { json, isAuthed, sameOrigin, normalizeConfig, readStored, KV_KEY } from '../_lib/auth.js';

export async function onRequestGet(context) {
  const { env, request } = context;
  const url = new URL(request.url);
  /* 管理后台可以带 ?draft=1 绕过浏览器缓存拿最新值 */
  const stored = await readStored(env);
  if (stored && stored.config) {
    return json({ config: stored.config, updatedAt: stored.updatedAt || null, source: 'kv' });
  }
  return json({ config: null, updatedAt: null, source: 'default' });
}

export async function onRequestPut(context) {
  const { request, env } = context;
  if (!sameOrigin(request)) return json({ error: '跨站请求被拒绝' }, 403);
  if (!env.ADMIN_PASSWORD) return json({ error: '尚未配置管理员密码：请在 Pages 项目设置里添加环境变量 ADMIN_PASSWORD' }, 503);
  if (!(await isAuthed(request, env))) return json({ error: '未登录或登录已过期，请重新登录' }, 401);
  if (!env.NAV_KV) return json({ error: '尚未绑定 KV 命名空间：请在 Pages 项目设置里绑定变量名为 NAV_KV 的 KV' }, 503);

  const raw = await request.text();
  if (raw.length > 300 * 1024) return json({ error: '配置内容过大（上限 300KB）' }, 413);

  let body;
  try { body = JSON.parse(raw); } catch (e) { return json({ error: '请求内容不是合法的 JSON' }, 400); }

  let config;
  try { config = normalizeConfig(body && body.config); } catch (e) { return json({ error: e.message || '配置校验失败' }, 400); }

  const updatedAt = new Date().toISOString();
  await env.NAV_KV.put(KV_KEY, JSON.stringify({ config, updatedAt }));
  return json({ ok: true, config, updatedAt, source: 'kv' });
}

export async function onRequestDelete(context) {
  const { request, env } = context;
  if (!sameOrigin(request)) return json({ error: '跨站请求被拒绝' }, 403);
  if (!(await isAuthed(request, env))) return json({ error: '未登录或登录已过期，请重新登录' }, 401);
  if (!env.NAV_KV) return json({ error: '尚未绑定 KV 命名空间（变量名 NAV_KV）' }, 503);
  await env.NAV_KV.delete(KV_KEY);
  return json({ ok: true });
}

export async function onRequest() {
  return json({ error: '不支持的请求方法' }, 405, { Allow: 'GET, PUT, DELETE' });
}