/* ==========================================================================
   轻舟导航 · 管理后台脚本（原生 JS，无依赖）
   登录后可在站内编辑：站点信息 / 公告 / 社交按钮 / 分类与链接 / 备份导入
   保存走 PUT /api/config → Cloudflare KV；首页读取 /api/config 渲染。
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };

  var DEFAULT_CFG = deepClone(window.NAV_CONFIG || {});
  var state = {
    cfg: null,
    dirty: false,
    saving: false,
    meta: { source: 'default', updatedAt: null }
  };

  function deepClone(o) { return JSON.parse(JSON.stringify(o || {})); }

  /* ---------- 主题（与首页共用 nav-theme 偏好） ---------- */
  var THEME_KEY = 'nav-theme';
  var themeBtns = $$('[data-theme-toggle]');
  function currentTheme() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }
  function applyTheme(theme, persist) {
    root.setAttribute('data-theme', theme);
    if (persist) {
      try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* 忽略隐私模式报错 */ }
    }
    var label = theme === 'light' ? '切换到深色模式' : '切换到浅色模式';
    themeBtns.forEach(function (b) { b.setAttribute('aria-label', label); b.setAttribute('title', label); });
    var meta = doc.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#eef1fb' : '#070a15');
  }
  applyTheme(currentTheme(), false);
  themeBtns.forEach(function (btn) {
    btn.addEventListener('click', function () { applyTheme(currentTheme() === 'dark' ? 'light' : 'dark', true); });
  });

  /* ---------- 小工具 ---------- */
  function el(tag, cls, text) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function textInput(value, placeholder, maxLen) {
    var i = doc.createElement('input');
    i.type = 'text';
    i.className = 'adm-input';
    i.value = value == null ? '' : String(value);
    if (placeholder) i.placeholder = placeholder;
    if (maxLen) i.maxLength = maxLen;
    return i;
  }
  function field(labelText, input, cls) {
    var l = el('label', 'adm-field' + (cls ? ' ' + cls : ''));
    l.appendChild(el('span', 'adm-field-label', labelText));
    l.appendChild(input);
    return l;
  }
  function opBtn(act, glyph, title, extraCls) {
    var b = doc.createElement('button');
    b.type = 'button';
    b.className = 'adm-btn adm-btn-icon' + (extraCls ? ' ' + extraCls : '');
    b.dataset.act = act;
    b.title = title;
    b.setAttribute('aria-label', title);
    b.textContent = glyph;
    return b;
  }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtTime(iso) {
    var d = iso ? new Date(iso) : null;
    if (!d || isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  /* ---------- Toast ---------- */
  var toastEl = $('#toast');
  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove('is-show'); }, 2200);
  }

  /* ---------- 接口封装 ---------- */
  function api(path, options) {
    var opts = options || {};
    opts.credentials = 'same-origin';
    opts.cache = 'no-store';
    return fetch(path, opts).then(function (res) {
      return res.text().then(function (text) {
        var data = {};
        try { data = text ? JSON.parse(text) : {}; } catch (e) { data = {}; }
        if (!res.ok) {
          var err = new Error(data.error || ('接口返回异常（HTTP ' + res.status + '）'));
          err.status = res.status;
          err.code = data.code || '';
          throw err;
        }
        return data;
      });
    });
  }
  function jsonPost(path, body) {
    return api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  }

  /* ---------- 分类加密（PBKDF2-SHA256 + AES-256-GCM，密文格式与前台 main.js 一致） ---------- */
  var LOCK_ITER = 150000;
  function bytesB64(bytes) {
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function b64Bytes(s) {
    var bin = atob(String(s || ''));
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function lockKey(password, salt, iter) {
    if (!(window.crypto && window.crypto.subtle)) return Promise.reject(new Error('当前浏览器不支持加密（需 https 访问）'));
    return window.crypto.subtle.importKey('raw', new TextEncoder().encode(String(password)), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return window.crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  function encryptLinks(links, password) {
    var salt = window.crypto.getRandomValues(new Uint8Array(16));
    var iv = window.crypto.getRandomValues(new Uint8Array(12));
    var data = new TextEncoder().encode(JSON.stringify({ v: 1, links: links }));
    return lockKey(password, salt, LOCK_ITER).then(function (key) {
      return window.crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, data);
    }).then(function (buf) {
      return { v: 1, kdf: 'PBKDF2-SHA256', iter: LOCK_ITER, salt: bytesB64(salt), iv: bytesB64(iv), data: bytesB64(new Uint8Array(buf)) };
    });
  }
  function decryptLinks(cipher, password) {
    var c = cipher || {};
    var iter = Number(c.iter) || LOCK_ITER;
    return lockKey(password, b64Bytes(c.salt), iter).then(function (key) {
      return window.crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64Bytes(c.iv) }, key, b64Bytes(c.data));
    }).then(function (buf) {
      var obj = JSON.parse(new TextDecoder().decode(buf));
      var links = obj && Array.isArray(obj.links) ? obj.links : [];
      if (!links.length) throw new Error('empty');
      return links.map(function (l) {
        l = l && typeof l === 'object' ? l : {};
        return { name: String(l.name || ''), url: String(l.url || ''), desc: String(l.desc || ''), icon: String(l.icon || ''), badge: String(l.badge || '') };
      });
    });
  }
  function askNewLockPassword(title) {
    var p1 = window.prompt(title || '设置查看密码（至少 4 位）', '');
    if (p1 === null) return null;
    p1 = String(p1).trim();
    if (p1.length < 4) { window.alert('密码至少 4 位'); return null; }
    var p2 = window.prompt('再输入一次确认', '');
    if (p2 === null) return null;
    if (String(p2).trim() !== p1) { window.alert('两次输入不一致，请重试'); return null; }
    return p1;
  }

  /* ---------- 配置归一（前端侧，补齐缺失结构） ---------- */
  function normalizeClient(cfg) {
    var c = deepClone(cfg || {});
    c.site = c.site && typeof c.site === 'object' ? c.site : {};
    c.notice = c.notice && typeof c.notice === 'object' ? c.notice : { enabled: true, text: '', url: '' };
    c.socials = Array.isArray(c.socials) ? c.socials : [];
    c.groups = Array.isArray(c.groups) ? c.groups : [];
    c.socials.forEach(function (s) { if (!s || typeof s !== 'object') return; });
    c.groups = c.groups.filter(function (g) { return g && typeof g === 'object'; });
    c.groups.forEach(function (g, i) {
      if (!g.id) g.id = 'g' + (i + 1);
      if (!Array.isArray(g.links)) g.links = [];
    });
    return c;
  }

  /* ==========================================================================
     登录 / 会话
     ========================================================================== */
  var loginView = $('#login-view');
  var appView = $('#app-view');
  var logoutBtn = $('#adm-logout');
  var saveBar = $('#adm-savebar');
  var loginMsg = $('#adm-login-msg');

  function showLoginMsg(msg) {
    if (!loginMsg) return;
    loginMsg.textContent = msg || '';
    loginMsg.hidden = !msg;
  }
  function showLogin(msg) {
    appView.hidden = true;
    saveBar.hidden = true;
    logoutBtn.hidden = true;
    loginView.hidden = false;
    state.dirty = false;
    showLoginMsg(msg || '');
    window.setTimeout(function () { var i = $('#adm-password'); if (i) i.focus(); }, 60);
  }

  function showSetupBanner(s) {
    var box = $('#adm-setup');
    if (!box) return;
    var items = [];
    if (!s.configured) {
      items.push('还没有设置管理员密码：Cloudflare Pages 项目 → <b>Settings → Variables and Secrets</b>，添加变量 <code>ADMIN_PASSWORD</code>（类型选 Secret），保存后重新部署。');
    }
    if (!s.kv) {
      items.push('还没有绑定 KV 存储：Pages 项目 → <b>Settings → Bindings</b>，添加 <b>KV namespace</b>，变量名填 <code>NAV_KV</code>，保存后重新部署。');
    }
    if (!items.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = '<b>管理后台还差配置才能使用</b><ul><li>' + items.join('</li><li>') + '</li></ul>';
  }

  function enterApp() {
    loginView.hidden = true;
    showLoginMsg('');
    appView.hidden = false;
    saveBar.hidden = false;
    logoutBtn.hidden = false;
    loadConfigIntoEditor();
  }

  function loadConfigIntoEditor() {
    setStatus('正在读取配置…');
    return api('/api/config').then(function (res) {
      state.meta = { source: res.source || 'default', updatedAt: res.updatedAt || null };
      state.cfg = normalizeClient(res.config || deepClone(DEFAULT_CFG));
      renderAll();
      setDirty(false);
    }).catch(function (err) {
      if (err.status === 401) { showLogin('登录已过期，请重新登录'); return; }
      toast('读取配置失败：' + err.message);
      setStatus('读取失败：' + err.message);
    });
  }

  $('#login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var input = $('#adm-password');
    var btn = $('#adm-login-btn');
    var pwd = input.value;
    if (!pwd) { showLoginMsg('请输入管理员密码'); input.focus(); return; }
    btn.disabled = true;
    btn.textContent = '登录中…';
    showLoginMsg('');
    jsonPost('/api/login', { password: pwd }).then(function () {
      input.value = '';
      toast('登录成功');
      enterApp();
    }).catch(function (err) {
      if (err.code === 'no_password') showLoginMsg('服务端还没有配置管理员密码（ADMIN_PASSWORD），请先完成上方提示里的配置并重新部署。');
      else if (err.status === 404) showLoginMsg('找不到管理接口（/api/login）。请通过部署在 Cloudflare Pages 上的 https://…/admin 访问，而不是直接打开本地文件。');
      else showLoginMsg(err.message || '登录失败，请重试');
      input.select();
    }).then(function () {
      btn.disabled = false;
      btn.textContent = '登录';
    });
  });

  logoutBtn.addEventListener('click', function () {
    api('/api/logout', { method: 'POST' }).then(function () {
      showLogin();
      toast('已退出登录');
    }).catch(function (err) { toast('退出失败：' + err.message); });
  });

  /* ==========================================================================
     标签页
     ========================================================================== */
  var tabs = $$('.adm-tab');
  var panels = $$('.adm-panel');
  function switchTab(name) {
    tabs.forEach(function (t) {
      var on = t.dataset.tab === name;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
    });
    panels.forEach(function (p) { p.hidden = p.dataset.panel !== name; });
    if (name === 'backup' && state.cfg) refreshJsonBox();
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { switchTab(t.dataset.tab); }); });

  /* ==========================================================================
     状态栏 / 脏标记
     ========================================================================== */
  var statusEl = $('#adm-status');
  var saveBtn = $('#adm-save');
  var revertBtn = $('#adm-revert');

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
  }
  function updateStatus() {
    if (state.saving) {
      setStatus('正在保存…');
      statusEl.classList.remove('is-dirty');
      return;
    }
    if (state.dirty) {
      setStatus('● 有未保存的修改');
      statusEl.classList.add('is-dirty');
    } else {
      statusEl.classList.remove('is-dirty');
      if (state.meta.source === 'kv') {
        setStatus('已发布' + (state.meta.updatedAt ? ' · 上次保存 ' + fmtTime(state.meta.updatedAt) : ''));
      } else {
        setStatus('当前为 config.js 默认配置，保存后会写入 KV 并覆盖默认值');
      }
    }
  }
  function setDirty(v) {
    state.dirty = !!v;
    saveBtn.disabled = !state.dirty || state.saving;
    revertBtn.disabled = !state.dirty || state.saving;
    updateStatus();
  }
  function markDirty() { if (!state.dirty) setDirty(true); else updateStatus(); }

  window.addEventListener('beforeunload', function (e) {
    if (state.dirty) { e.preventDefault(); e.returnValue = ''; }
  });

  /* ==========================================================================
     渲染：站点信息 / 公告（静态表单）
     ========================================================================== */
  function renderStatic() {
    $$('[data-site]').forEach(function (input) {
      var v = state.cfg.site[input.dataset.site];
      input.value = v == null ? '' : String(v);
    });
    var notice = state.cfg.notice || {};
    $$('[data-notice]').forEach(function (input) {
      if (input.type === 'checkbox') input.checked = notice.enabled !== false;
      else input.value = notice[input.dataset.notice] == null ? '' : String(notice[input.dataset.notice]);
    });
  }

  $$('[data-site]').forEach(function (input) {
    input.addEventListener('input', function () {
      state.cfg.site[input.dataset.site] = input.value;
      markDirty();
    });
  });
  $$('[data-notice]').forEach(function (input) {
    var handler = function () {
      var key = input.dataset.notice;
      state.cfg.notice = state.cfg.notice || {};
      state.cfg.notice[key] = input.type === 'checkbox' ? input.checked : input.value;
      markDirty();
    };
    input.addEventListener('input', handler);
    input.addEventListener('change', handler);
  });

  /* ==========================================================================
     渲染：社交按钮
     ========================================================================== */
  var socialsList = $('#socials-list');

  function renderSocials() {
    socialsList.innerHTML = '';
    var list = state.cfg.socials;
    if (!list.length) {
      socialsList.appendChild(el('div', 'adm-empty', '还没有社交按钮，点右上角「＋ 添加社交按钮」新增一个。'));
      return;
    }
    list.forEach(function (s, i) {
      var row = el('div', 'adm-social-row');
      row.dataset.idx = String(i);
      row.appendChild(el('span', 'adm-no', String(i + 1)));

      var nameIn = textInput(s.name, '如：TG 频道', 30);
      nameIn.dataset.field = 'name';
      row.appendChild(field('名称 *', nameIn, 'adm-field-name'));

      var urlIn = textInput(s.url, 'https://… 或 mailto:…', 800);
      urlIn.dataset.field = 'url';
      row.appendChild(field('地址 *', urlIn, 'adm-field-url'));

      var iconIn = textInput(s.icon, '图标名 / emoji', 200);
      iconIn.dataset.field = 'icon';
      row.appendChild(field('图标', iconIn, 'adm-field-icon'));

      var ops = el('span', 'adm-ops');
      ops.appendChild(opBtn('s-up', '↑', '上移'));
      ops.appendChild(opBtn('s-down', '↓', '下移'));
      ops.appendChild(opBtn('s-del', '✕', '删除这个按钮', 'adm-btn-danger'));
      row.appendChild(ops);
      socialsList.appendChild(row);
    });
  }

  socialsList.addEventListener('input', function (e) {
    var t = e.target;
    var row = t.closest('.adm-social-row');
    if (!row || !t.dataset.field) return;
    state.cfg.socials[Number(row.dataset.idx)][t.dataset.field] = t.value;
    markDirty();
  });
  socialsList.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act]');
    if (!btn) return;
    var row = btn.closest('.adm-social-row');
    var i = Number(row.dataset.idx);
    var act = btn.dataset.act;
    var list = state.cfg.socials;
    if (act === 's-up' && i > 0) { var a = list[i - 1]; list[i - 1] = list[i]; list[i] = a; }
    else if (act === 's-down' && i < list.length - 1) { var b = list[i + 1]; list[i + 1] = list[i]; list[i] = b; }
    else if (act === 's-del') {
      if (!window.confirm('删除社交按钮「' + (list[i].name || '未命名') + '」？')) return;
      list.splice(i, 1);
    } else return;
    renderSocials();
    markDirty();
  });

  $('[data-add-social]').addEventListener('click', function () {
    state.cfg.socials.push({ name: '', url: 'https://', icon: 'link' });
    renderSocials();
    markDirty();
    var rows = $$('.adm-social-row', socialsList);
    var last = rows[rows.length - 1];
    if (last) { var inp = $('input[data-field="name"]', last); if (inp) inp.focus(); }
  });

  /* ==========================================================================
     渲染：分类与链接
     ========================================================================== */
  var groupsList = $('#groups-list');

  function renderGroups() {
    groupsList.innerHTML = '';
    var list = state.cfg.groups;
    if (!list.length) {
      groupsList.appendChild(el('div', 'adm-empty', '还没有分类，点右上角「＋ 添加分类」新建一个。'));
      return;
    }
    list.forEach(function (g, gi) {
      var card = el('section', 'adm-group');
      card.dataset.gi = String(gi);

      /* 分类头 */
      var head = el('div', 'adm-group-head');
      var titleIn = textInput(g.title, '如：常用工具', 40);
      titleIn.dataset.gfield = 'title';
      head.appendChild(field('分类标题 *', titleIn));

      var iconIn = textInput(g.icon, 'emoji，可留空', 32);
      iconIn.dataset.gfield = 'icon';
      head.appendChild(field('图标', iconIn));

      var openLabel = el('label', 'adm-check');
      var openIn = doc.createElement('input');
      openIn.type = 'checkbox';
      openIn.checked = g.open !== false;
      openIn.dataset.gfield = 'open';
      openLabel.appendChild(openIn);
      openLabel.appendChild(el('span', '', '默认展开'));
      head.appendChild(openLabel);

      var ops = el('span', 'adm-ops');
      if (!(g.locked && g.cipher)) {
        var lockBtn = el('button', 'adm-btn adm-btn-sm', '🔒 加密');
        lockBtn.type = 'button';
        lockBtn.dataset.act = 'g-lock';
        lockBtn.title = '给这个分类设置查看密码，前台需输入密码才能看到里面的链接';
        ops.appendChild(lockBtn);
      }
      ops.appendChild(opBtn('g-up', '↑', '上移分类'));
      ops.appendChild(opBtn('g-down', '↓', '下移分类'));
      var delBtn = opBtn('g-del', '删除分类', '删除这个分类', 'adm-btn-sm adm-btn-danger adm-btn-icon');
      delBtn.classList.remove('adm-btn-icon');
      ops.appendChild(delBtn);
      head.appendChild(ops);
      card.appendChild(head);

      /* 链接列表 */
      var body = el('div', 'adm-group-links');
      if (g.locked && g.cipher) {
        /* 已加密分类：不展示明文链接，只给改密码 / 取消加密入口 */
        var lockPanel = el('div', 'adm-lock');
        lockPanel.appendChild(el('div', 'adm-lock-title', '🔒 此分类已加密'));
        lockPanel.appendChild(el('div', 'adm-muted', '前台访客需输入查看密码才能看到这个分类里的链接。链接内容以密文保存在配置里；修改密码或取消加密都要先验证当前密码。'));
        var lockOps = el('span', 'adm-ops');
        var rekeyBtn = el('button', 'adm-btn adm-btn-sm', '修改密码');
        rekeyBtn.type = 'button';
        rekeyBtn.dataset.act = 'g-rekey';
        var unlockBtn = el('button', 'adm-btn adm-btn-sm adm-btn-danger', '取消加密');
        unlockBtn.type = 'button';
        unlockBtn.dataset.act = 'g-unlock';
        lockOps.appendChild(rekeyBtn);
        lockOps.appendChild(unlockBtn);
        lockPanel.appendChild(lockOps);
        body.appendChild(lockPanel);
        card.appendChild(body);
        groupsList.appendChild(card);
        return;
      }
      if (!g.links.length) {
        body.appendChild(el('div', 'adm-empty', '这个分类还没有链接，点下方「＋ 添加链接」新增。'));
      }
      g.links.forEach(function (l, li) {
        var row = el('div', 'adm-link');
        row.dataset.li = String(li);

        var top = el('div', 'adm-link-top');
        var nameIn2 = textInput(l.name, '链接名称', 60);
        nameIn2.dataset.field = 'name';
        top.appendChild(field('名称 *', nameIn2, 'adm-field-name'));

        var urlIn2 = textInput(l.url, 'https://…', 800);
        urlIn2.dataset.field = 'url';
        top.appendChild(field('地址 *（http:// / https:// / mailto:）', urlIn2, 'adm-field-url'));

        var lops = el('span', 'adm-ops');
        lops.appendChild(opBtn('l-up', '↑', '上移链接'));
        lops.appendChild(opBtn('l-down', '↓', '下移链接'));
        lops.appendChild(opBtn('l-del', '✕', '删除这条链接', 'adm-btn-danger'));
        top.appendChild(lops);
        row.appendChild(top);

        var bottom = el('div', 'adm-link-bottom');
        var descIn = textInput(l.desc, '一句话说明（可留空）', 120);
        descIn.dataset.field = 'desc';
        bottom.appendChild(field('说明', descIn, 'adm-field-desc'));

        var iconIn2 = textInput(l.icon, '图标名 / emoji / 图片地址', 200);
        iconIn2.dataset.field = 'icon';
        bottom.appendChild(field('图标（可留空）', iconIn2, 'adm-field-icon'));

        var badgeIn = textInput(l.badge, '如：推荐', 12);
        badgeIn.dataset.field = 'badge';
        bottom.appendChild(field('小标签（可留空）', badgeIn, 'adm-field-badge'));
        row.appendChild(bottom);

        body.appendChild(row);
      });

      var addBtn = el('button', 'adm-btn adm-btn-sm adm-add-link', '＋ 添加链接');
      addBtn.type = 'button';
      addBtn.dataset.act = 'l-add';
      body.appendChild(addBtn);

      card.appendChild(body);
      groupsList.appendChild(card);
    });
  }

  groupsList.addEventListener('input', function (e) {
    var t = e.target;
    var card = t.closest('.adm-group');
    if (!card) return;
    var gi = Number(card.dataset.gi);
    var g = state.cfg.groups[gi];
    if (t.dataset.gfield) {
      g[t.dataset.gfield] = t.value;
      markDirty();
      return;
    }
    var row = t.closest('.adm-link');
    if (row && t.dataset.field) {
      g.links[Number(row.dataset.li)][t.dataset.field] = t.value;
      markDirty();
    }
  });

  groupsList.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.gfield !== 'open') return;
    var card = t.closest('.adm-group');
    if (!card) return;
    state.cfg.groups[Number(card.dataset.gi)].open = t.checked;
    markDirty();
  });

  /* ---------- 分类加密 / 改密码 / 取消加密 ---------- */
  var LINK_URL_RE = /^(https?:\/\/[^\s]+|mailto:[^\s]+)$/i;

  function handleLockGroup(g) {
    var links = (g.links || []).filter(function (l) {
      return l && String(l.name || '').trim() && String(l.url || '').trim() && !/^https?:\/\/$/.test(String(l.url || '').trim());
    });
    if (!links.length) { toast('这个分类还没有可加密的有效链接'); return; }
    var bad = links.filter(function (l) { return !LINK_URL_RE.test(String(l.url || '').trim()); })[0];
    if (bad) { toast('链接「' + bad.name + '」的地址无效，先改好再加密'); return; }
    var pw = askNewLockPassword('设置「' + (g.title || '该分类') + '」的查看密码（至少 4 位）');
    if (!pw) return;
    var clean = links.map(function (l) {
      return { name: String(l.name || '').trim(), url: String(l.url || '').trim(), desc: String(l.desc || '').trim(), icon: String(l.icon || '').trim(), badge: String(l.badge || '').trim() };
    });
    encryptLinks(clean, pw).then(function (cipher) {
      g.locked = true;
      g.cipher = cipher;
      g.links = [];
      renderGroups();
      markDirty();
      toast('已加密，记得点下方「保存并发布」生效');
    }).catch(function (err) {
      toast('加密失败：' + ((err && err.message) || err));
    });
  }

  function handleRekeyGroup(g) {
    var oldPw = window.prompt('先输入当前查看密码', '');
    if (oldPw === null) return;
    decryptLinks(g.cipher, oldPw).then(function (links) {
      var pw = askNewLockPassword('设置新的查看密码（至少 4 位）');
      if (!pw) return null;
      return encryptLinks(links, pw).then(function (cipher) {
        g.cipher = cipher;
        renderGroups();
        markDirty();
        toast('查看密码已修改，记得点下方「保存并发布」生效');
      });
    }).catch(function () {
      window.alert('当前密码不对');
    });
  }

  function handleUnlockGroup(g) {
    var pw = window.prompt('输入当前查看密码，验证后取消加密', '');
    if (pw === null) return;
    decryptLinks(g.cipher, pw).then(function (links) {
      if (!window.confirm('已解密出 ' + links.length + ' 条链接，确定取消加密吗？\n取消后链接会以明文保存，点「保存并发布」后生效。')) return;
      g.links = links;
      delete g.locked;
      delete g.cipher;
      renderGroups();
      markDirty();
      toast('已取消加密，记得点下方「保存并发布」生效');
    }).catch(function () {
      window.alert('当前密码不对');
    });
  }

  groupsList.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act]');
    if (!btn) return;
    var act = btn.dataset.act;
    var card = btn.closest('.adm-group');
    var gi = Number(card.dataset.gi);
    var list = state.cfg.groups;
    var g = list[gi];
    var row = btn.closest('.adm-link');
    var li = row ? Number(row.dataset.li) : -1;

    if (act === 'g-up' && gi > 0) {
      list[gi - 1] = list.splice(gi, 1, list[gi - 1])[0];
    } else if (act === 'g-down' && gi < list.length - 1) {
      list[gi + 1] = list.splice(gi, 1, list[gi + 1])[0];
    } else if (act === 'g-del') {
      if (!window.confirm('确定删除分类「' + (g.title || '未命名分类') + '」' + (g.locked ? '（加密分类）' : '及其下的 ' + g.links.length + ' 条链接') + '吗？')) return;
      list.splice(gi, 1);
    } else if (act === 'g-lock') {
      handleLockGroup(g);
      return;
    } else if (act === 'g-rekey') {
      handleRekeyGroup(g);
      return;
    } else if (act === 'g-unlock') {
      handleUnlockGroup(g);
      return;
    } else if (act === 'l-add') {
      g.links.push({ name: '', url: '', desc: '', icon: '', badge: '' });
    } else if (act === 'l-up' && li > 0) {
      g.links[li - 1] = g.links.splice(li, 1, g.links[li - 1])[0];
    } else if (act === 'l-down' && li < g.links.length - 1) {
      g.links[li + 1] = g.links.splice(li, 1, g.links[li + 1])[0];
    } else if (act === 'l-del') {
      g.links.splice(li, 1);
    } else {
      return;
    }

    renderGroups();
    markDirty();
    if (act === 'l-add') {
      var cfg = state.cfg.groups[gi];
      var newIndex = cfg && cfg.links ? cfg.links.length - 1 : -1;
      var cards = $$('.adm-group', groupsList);
      var target = cards.filter(function (c) { return Number(c.dataset.gi) === gi; })[0];
      if (target && newIndex >= 0) {
        var rows = $$('.adm-link', target);
        var lastRow = rows[newIndex];
        if (lastRow) { var inp = $('input[data-field="name"]', lastRow); if (inp) { inp.focus(); inp.scrollIntoView({ block: 'center' }); } }
      }
    }
  });

  $('[data-add-group]').addEventListener('click', function () {
    state.cfg.groups.push({
      id: 'g' + Date.now().toString(36),
      title: '新分类',
      icon: '',
      open: true,
      links: [{ name: '', url: '', desc: '', icon: '', badge: '' }]
    });
    renderGroups();
    markDirty();
    var cards = $$('.adm-group', groupsList);
    var lastCard = cards[cards.length - 1];
    if (lastCard) {
      var titleIn = $('input[data-gfield="title"]', lastCard);
      if (titleIn) { titleIn.focus(); titleIn.select(); titleIn.scrollIntoView({ block: 'center' }); }
    }
  });

  /* ==========================================================================
     渲染总入口
     ========================================================================== */
  function refreshJsonBox() {
    var box = $('#adm-json');
    if (!box || !state.cfg) return;
    box.value = JSON.stringify(state.cfg, null, 2);
  }
  function renderAll() {
    renderStatic();
    renderSocials();
    renderGroups();
    refreshJsonBox();
    updateStatus();
  }

  /* ==========================================================================
     校验 + 保存 / 撤销 / 恢复默认
     ========================================================================== */
  var URL_RE = /^(https?:\/\/[^\s]+|mailto:[^\s]+)$/i;

  function buildPayload() {
    var cfg = deepClone(state.cfg);
    var errs = [];

    /* site */
    cfg.site = cfg.site || {};
    ['name', 'avatar', 'tagline', 'description', 'updated', 'copyright', 'footerNote', 'titleSuffix'].forEach(function (k) {
      cfg.site[k] = String(cfg.site[k] == null ? '' : cfg.site[k]).trim();
    });
    if (!cfg.site.name) cfg.site.name = (DEFAULT_CFG.site && DEFAULT_CFG.site.name) || '我的导航';
    if (cfg.site.avatar && !/^(https?:\/\/[^\s]+|assets\/[A-Za-z0-9._\/-]+)$/.test(cfg.site.avatar)) {
      errs.push('头像地址只支持 assets/… 相对路径或 http(s):// 图片地址');
    }

    /* notice */
    cfg.notice = cfg.notice || {};
    cfg.notice.text = String(cfg.notice.text || '').trim();
    cfg.notice.url = String(cfg.notice.url || '').trim();
    cfg.notice.enabled = cfg.notice.enabled !== false;
    if (cfg.notice.url && !/^https?:\/\/[^\s]+$/i.test(cfg.notice.url)) {
      errs.push('公告跳转地址需以 http:// 或 https:// 开头（或留空）');
    }

    /* socials */
    var socials = [];
    (cfg.socials || []).forEach(function (s, i) {
      var name = String(s.name || '').trim();
      var url = String(s.url || '').trim();
      var icon = String(s.icon || '').trim();
      if (!name && (!url || url === 'https://' || url === 'http://')) return; /* 空行忽略 */
      if (!name) { errs.push('第 ' + (i + 1) + ' 个社交按钮缺少名称'); return; }
      if (!URL_RE.test(url)) { errs.push('社交按钮「' + name + '」的地址需以 http://、https:// 或 mailto: 开头'); return; }
      socials.push({ name: name, url: url, icon: icon || 'link' });
    });
    cfg.socials = socials;

    /* groups */
    var groups = [];
    (cfg.groups || []).forEach(function (g, gi) {
      var title = String(g.title || '').trim();
      var label = title || ('第 ' + (gi + 1) + ' 个分类');
      if (!title) errs.push('第 ' + (gi + 1) + ' 个分类缺少标题');
      if (g.locked && g.cipher && typeof g.cipher === 'object') {
        groups.push({
          id: g.id,
          title: title,
          icon: String(g.icon || '').trim(),
          open: g.open !== false,
          locked: true,
          cipher: g.cipher,
          links: [],
        });
        return;
      }
      var links = [];
      (g.links || []).forEach(function (l, li) {
        var name = String(l.name || '').trim();
        var url = String(l.url || '').trim();
        if (!name && (!url || url === 'https://' || url === 'http://')) return; /* 空行忽略 */
        if (!name) { errs.push('分类「' + label + '」第 ' + (li + 1) + ' 条链接缺少名称'); return; }
        if (!URL_RE.test(url)) { errs.push('分类「' + label + '」的「' + name + '」地址无效：需以 http://、https:// 或 mailto: 开头'); return; }
        links.push({
          name: name,
          url: url,
          desc: String(l.desc || '').trim(),
          icon: String(l.icon || '').trim(),
          badge: String(l.badge || '').trim(),
        });
      });
      groups.push({
        id: g.id,
        title: title,
        icon: String(g.icon || '').trim(),
        open: g.open !== false,
        links: links,
      });
    });
    cfg.groups = groups;

    if (!groups.length) errs.push('至少需要保留一个分类');
    else if (!groups.some(function (g) { return g.locked || g.links.length > 0; })) errs.push('至少需要保留一条有效链接');

    if (errs.length) {
      var err = new Error(errs[0]);
      err.details = errs;
      throw err;
    }
    return cfg;
  }

  function setSaving(on) {
    state.saving = on;
    saveBtn.disabled = on || !state.dirty;
    revertBtn.disabled = on || !state.dirty;
    saveBtn.textContent = on ? '保存中…' : '保存并发布';
    updateStatus();
  }

  saveBtn.addEventListener('click', function () {
    if (state.saving) return;
    var payload;
    try {
      payload = buildPayload();
    } catch (err) {
      if (err.details && err.details.length > 1) {
        window.alert('请先修正以下问题：\n\n· ' + err.details.join('\n· '));
      } else {
        toast('请先修正：' + err.message);
      }
      return;
    }
    setSaving(true);
    api('/api/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ config: payload }),
    }).then(function (res) {
      state.cfg = normalizeClient(res.config);
      state.meta = { source: res.source || 'kv', updatedAt: res.updatedAt || null };
      renderAll();
      setSaving(false);
      setDirty(false);
      toast('已保存并发布，访客刷新页面即可看到');
    }).catch(function (err) {
      setSaving(false);
      if (err.status === 401) {
        showLogin('登录已过期，请重新登录后再保存');
        return;
      }
      toast('保存失败：' + err.message);
    });
  });

  revertBtn.addEventListener('click', function () {
    if (!state.dirty) return;
    if (!window.confirm('放弃当前所有未保存的修改，重新读取线上配置？')) return;
    loadConfigIntoEditor().then(function () { toast('已撤销未保存的修改'); });
  });

  /* ==========================================================================
     备份 / 导入 / 恢复默认
     ========================================================================== */
  function legacyCopy(text) {
    try {
      var ta = doc.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      doc.body.appendChild(ta);
      ta.select();
      var ok = doc.execCommand('copy');
      doc.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }

  $('#adm-copy-json').addEventListener('click', function () {
    refreshJsonBox();
    var text = $('#adm-json').value;
    var done = function (ok) { toast(ok ? '已复制 JSON 到剪贴板' : '复制失败，请手动全选文本框内容复制'); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(legacyCopy(text)); });
    } else {
      done(legacyCopy(text));
    }
  });

  $('#adm-download-json').addEventListener('click', function () {
    refreshJsonBox();
    var text = $('#adm-json').value;
    var blob = new Blob([text], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var d = new Date();
    var stamp = d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes());
    var a = doc.createElement('a');
    a.href = url;
    a.download = 'nav-config-' + stamp + '.json';
    doc.body.appendChild(a);
    a.click();
    doc.body.removeChild(a);
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toast('已开始下载备份文件');
  });

  $('#adm-import-json').addEventListener('click', function () {
    var text = $('#adm-json').value;
    var data;
    try { data = JSON.parse(text); } catch (e) { toast('JSON 格式有误：' + e.message); return; }
    if (!data || typeof data !== 'object' || Array.isArray(data) || !Array.isArray(data.groups)) {
      toast('JSON 结构不对：至少需要包含 groups 数组');
      return;
    }
    if (!window.confirm('用文本框里的 JSON 覆盖当前编辑器内容？（还需要点底部「保存并发布」才会生效）')) return;
    state.cfg = normalizeClient(data);
    renderAll();
    setDirty(true);
    toast('已导入到编辑器，确认无误后点「保存并发布」');
  });

  $('#adm-reset-default').addEventListener('click', function () {
    if (!window.confirm('确定清除后台保存的配置，恢复为 assets/config.js 里的默认内容吗？\n此操作立即生效，不可撤销。')) return;
    api('/api/config', { method: 'DELETE' }).then(function () {
      state.meta = { source: 'default', updatedAt: null };
      state.cfg = normalizeClient(deepClone(DEFAULT_CFG));
      renderAll();
      setDirty(false);
      toast('已恢复为 config.js 默认配置');
    }).catch(function (err) {
      if (err.status === 401) { showLogin('登录已过期，请重新登录'); return; }
      toast('恢复失败：' + err.message);
    });
  });

  /* ==========================================================================
     启动
     ========================================================================== */
  api('/api/session').then(function (s) {
    showSetupBanner(s);
    if (s.authed) enterApp();
    else showLogin('');
  }).catch(function () {
    /* 没有 /api（比如直接打开本地文件或纯静态托管）：提示原因 */
    $('#adm-setup').hidden = true;
    showLogin('无法连接管理接口（/api/session）。请通过部署在 Cloudflare Pages 上的 https://你的域名/admin 访问本页面。');
  });
})();