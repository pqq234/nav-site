/* POST /api/login  { password }
   校验通过后下发 HttpOnly + SameSite=Strict 的签名 Cookie（nav_admin），有效期 7 天。
   连续输错 8 次锁定 10 分钟（按 IP 计数，存 KV；未绑定 KV 时只是不限次数）。 */

import {
  json, passwordMatches, createToken, cookieHeader, sameOrigin, clientIp, SESSION_TTL_MS,
} from '../_lib/auth.js';

const MAX_FAILS = 8;
const LOCK_SECONDS = 600;

export async function onRequestPost(context) {
  const { request, env } = context;

  if (!sameOrigin(request)) return json({ error: '跨站请求被拒绝' }, 403);
  if (!env.ADMIN_PASSWORD) {
    return json({
      error: '尚未配置管理员密码：请在 Cloudflare Pages 项目设置 → Variables and Secrets 里添加 ADMIN_PASSWORD',
      code: 'no_password',
    }, 503);
  }

  let body;
  try { body = await request.json(); } catch (e) { return json({ error: '请求格式不正确' }, 400); }
  const password = body && typeof body.password === 'string' ? body.password : '';

  const ip = clientIp(request);
  const failKey = 'login:fail:' + ip.replace(/[^0-9a-fA-F:.]/g, '').slice(0, 45);

  if (env.NAV_KV) {
    const fails = parseInt((await env.NAV_KV.get(failKey)) || '0', 10) || 0;
    if (fails >= MAX_FAILS) {
      return json({ error: `密码错误次数过多，请 ${Math.round(LOCK_SECONDS / 60)} 分钟后再试` }, 429);
    }
  }

  if (!password || !(await passwordMatches(env, password))) {
    if (env.NAV_KV) {
      const fails = (parseInt((await env.NAV_KV.get(failKey)) || '0', 10) || 0) + 1;
      await env.NAV_KV.put(failKey, String(fails), { expirationTtl: LOCK_SECONDS });
    }
    await new Promise((r) => setTimeout(r, 400)); // 拖慢暴力尝试
    return json({ error: '密码不正确' }, 401);
  }

  if (env.NAV_KV) await env.NAV_KV.delete(failKey);

  const token = await createToken(env);
  return json(
    { ok: true, expiresInDays: SESSION_TTL_MS / 86400000 },
    200,
    { 'Set-Cookie': cookieHeader(request, token, SESSION_TTL_MS / 1000) }
  );
}

export async function onRequest() {
  return json({ error: '不支持的请求方法' }, 405, { Allow: 'POST' });
}