/* POST /api/logout → 清除登录 Cookie */

import { json, cookieHeader, sameOrigin } from '../_lib/auth.js';

export async function onRequestPost(context) {
  const { request } = context;
  if (!sameOrigin(request)) return json({ error: '跨站请求被拒绝' }, 403);
  return json({ ok: true }, 200, { 'Set-Cookie': cookieHeader(request, '', 0) });
}

export async function onRequest() {
  return json({ error: '不支持的请求方法' }, 405, { Allow: 'POST' });
}