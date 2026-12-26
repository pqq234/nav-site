/* ==========================================================================
   管理接口公共工具（Pages Functions 共享模块）
   放在 functions/_lib 下不会被当成路由；被 functions/api/*.js 通过相对路径引入。
   包含：JSON 响应、会话签名/校验、Cookie 读写、密码比对、配置字段校验。
   ========================================================================== */

export const KV_KEY = 'nav:config';
export const COOKIE_NAME = 'nav_admin';
export const SESSION_TTL_MS = 7 * 24 * 3600 * 1000; // 登录一次保持 7 天

/* ---------- 基础响应 ---------- */

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers,
    },
  });
}

/* ---------- 编码小工具 ---------- */

function toBase64Url(bytes) {
  let s = '';
  const arr = new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) s += String.fromCharCode(arr[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str) {
  const pad = str.length % 4 ? '='.repeat(4 - (str.length % 4)) : '';
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function hmac(secret, data) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/* ---------- 会话签名 ---------- */

/* 签名密钥：优先用 SESSION_SECRET；没配就用 ADMIN_PASSWORD 派生一个，保证只配密码也能跑 */
export function sessionSecret(env) {
  if (env.SESSION_SECRET) return String(env.SESSION_SECRET);
  if (env.ADMIN_PASSWORD) return 'nav-session::' + String(env.ADMIN_PASSWORD);
  return '';
}

export async function createToken(env) {
  const payload = toBase64Url(new TextEncoder().encode(JSON.stringify({ exp: Date.now() + SESSION_TTL_MS })));
  const sig = toBase64Url(await hmac(sessionSecret(env), payload));
  return payload + '.' + sig;
}

export async function verifyToken(env, token) {
  if (!token || typeof token !== 'string') return false;
  const secret = sessionSecret(env);
  if (!secret) return false;
  const dot = token.indexOf('.');
  if (dot <= 0) return false;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  try {
    const expect = toBase64Url(await hmac(secret, payload));
    if (!safeEqual(expect, sig)) return false;
    const data = JSON.parse(new TextDecoder().decode(fromBase64Url(payload)));
    return typeof data.exp === 'number' && Date.now() < data.exp;
  } catch (e) {
    return false;
  }
}

/* 密码比对：先各自做 HMAC 再比定长摘要，避免长度/时序泄露 */
export async function passwordMatches(env, input) {
  const expected = env.ADMIN_PASSWORD ? String(env.ADMIN_PASSWORD) : '';
  if (!expected || typeof input !== 'string' || !input) return false;
  const secret = sessionSecret(env) || 'nav-pw';
  const a = toBase64Url(await hmac(secret, 'pw:' + expected));
  const b = toBase64Url(await hmac(secret, 'pw:' + input));
  return safeEqual(a, b);
}

/* ---------- Cookie / 请求信息 ---------- */

export function getCookie(request, name) {
  const header = request.headers.get('Cookie') || '';
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) {
      try { return decodeURIComponent(part.slice(idx + 1).trim()); } catch (e) { return ''; }
    }
  }
  return '';
}

export async function isAuthed(request, env) {
  return verifyToken(env, getCookie(request, COOKIE_NAME));
}

export function cookieHeader(request, value, maxAgeSec) {
  let secure = '';
  try { if (new URL(request.url).protocol === 'https:') secure = '; Secure'; } catch (e) { /* ignore */ }
  return `${COOKIE_NAME}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSec}${secure}`;
}

/* 写操作的同源检查：浏览器跨站发来的请求会带 Origin，对不上就拒 */
export function sameOrigin(request) {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  try { return new URL(origin).host === new URL(request.url).host; } catch (e) { return false; }
}

export function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'unknown';
}

/* ---------- KV 读写 ---------- */

export async function readStored(env) {
  if (!env.NAV_KV) return null;
  try {
    const raw = await env.NAV_KV.get(KV_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || !data.config) return null;
    return data;
  } catch (e) {
    return null;
  }
}

/* ---------- 配置校验与归一化 ----------
   后台提交什么都会被重新按字段白名单裁剪：长度上限、URL 协议限制、分类 id 合法化。
   校验失败抛 Error（message 直接返回给后台页面展示）。 */

const ICON_MAX = 200;

function text(v, max) {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

/* 链接 / 社交地址：只允许 http(s) 与（可选的）mailto */
function safeUrl(v, allowMailto) {
  const s = typeof v === 'string' ? v.trim() : '';
  if (!s || s.length > 800 || /\s/.test(s)) return '';
  if (/^https?:\/\/[^\s]+$/i.test(s)) return s;
  if (allowMailto && /^mailto:[^\s]+$/i.test(s)) return s;
  return '';
}

/* 头像：允许 http(s) 图片地址，或站内相对路径 assets/... */
function safeAsset(v, fallback) {
  const s = typeof v === 'string' ? v.trim() : '';
  if (!s) return fallback;
  if (/^https?:\/\/[^\s]+$/i.test(s) && s.length <= 500) return s;
  if (/^assets\/[A-Za-z0-9._\/-]+$/.test(s) && s.length <= 200) return s;
  return fallback;
}

/* 图标字段：图标名 / emoji / 站内相对路径 / https 图片地址，统一当纯文本存，前端按规则渲染 */
function iconField(v) {
  const s = text(v, ICON_MAX);
  if (/^javascript:/i.test(s) || /^data:/i.test(s)) return '';
  return s;
}

export function normalizeConfig(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('配置格式不正确');
  }

  /* site */
  const s = input.site && typeof input.site === 'object' ? input.site : {};
  const site = {
    name: text(s.name, 40) || '我的导航',
    avatar: safeAsset(s.avatar, 'assets/avatar.svg'),
    tagline: text(s.tagline, 80),
    description: text(s.description, 300),
    updated: text(s.updated, 20),
    copyright: text(s.copyright, 60),
    footerNote: text(s.footerNote, 120),
  };

  /* notice */
  const n = input.notice && typeof input.notice === 'object' ? input.notice : {};
  const notice = {
    enabled: n.enabled !== false,
    text: text(n.text, 200),
    url: safeUrl(n.url, false),
  };

  /* socials */
  const socials = (Array.isArray(input.socials) ? input.socials : [])
    .slice(0, 24)
    .map((item) => ({
      name: text(item && item.name, 30),
      url: safeUrl(item && item.url, true),
      icon: iconField(item && item.icon) || 'link',
    }))
    .filter((item) => item.name && item.url);

  /* groups */
  const usedIds = new Set();
  let totalLinks = 0;
  const groups = (Array.isArray(input.groups) ? input.groups : [])
    .slice(0, 40)
    .map((g, gi) => {
      const src = g && typeof g === 'object' ? g : {};
      let id = text(src.id, 24).replace(/[^A-Za-z0-9_-]/g, '') || 'g' + (gi + 1);
      while (usedIds.has(id)) id = id + '_' + (gi + 1);
      usedIds.add(id);

      /* 加密分类：只接受密文块（PBKDF2-SHA256 + AES-256-GCM），明文链接一律忽略 */
      let locked = false;
      let cipher = null;
      if (src.locked === true && src.cipher && typeof src.cipher === 'object') {
        const c = src.cipher;
        const b64 = (v, max) => { const s = text(v, max); return /^[A-Za-z0-9+/]+={0,2}$/.test(s) ? s : ''; };
        const salt = b64(c.salt, 200);
        const iv = b64(c.iv, 200);
        const data = b64(c.data, 300000);
        const iter = Math.min(1000000, Math.max(10000, parseInt(c.iter, 10) || 150000));
        if (!salt || !iv || !data) {
          throw new Error(`分类「${text(src.title, 40) || '未命名'}」的加密数据不完整`);
        }
        locked = true;
        cipher = { v: 1, kdf: 'PBKDF2-SHA256', iter, salt, iv, data };
      }

      const links = locked ? [] : (Array.isArray(src.links) ? src.links : [])
        .slice(0, 300)
        .map((l) => {
          const link = l && typeof l === 'object' ? l : {};
          const url = safeUrl(link.url, true);
          if (link.url && !url) {
            throw new Error(`分类「${text(src.title, 40) || '未命名'}」里有链接地址不合法：只支持 http(s):// 或 mailto:`);
          }
          return {
            name: text(link.name, 60),
            url,
            desc: text(link.desc, 120),
            icon: iconField(link.icon),
            badge: text(link.badge, 12),
          };
        })
        .filter((l) => l.name && l.url)
        .filter(() => ++totalLinks <= 600);

      return {
        id,
        title: text(src.title, 40) || '未命名分类',
        icon: iconField(src.icon),
        open: src.open !== false,
        ...(locked ? { locked: true, cipher } : {}),
        links,
      };
    });

  if (!groups.length) throw new Error('至少需要保留一个分类');
  if (!groups.some((g) => g.locked || g.links.length)) throw new Error('至少需要保留一个有效链接');

  return { site, notice, socials, groups };
}