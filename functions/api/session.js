/* GET /api/session → 管理后台用来判断是否已登录，以及服务端是否配置完整 */

import { json, isAuthed } from '../_lib/auth.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const configured = !!env.ADMIN_PASSWORD;
  return json({
    authed: configured ? await isAuthed(request, env) : false,
    configured,
    kv: !!env.NAV_KV,
  });
}

export async function onRequest() {
  return json({ error: '不支持的请求方法' }, 405, { Allow: 'GET' });
}