/* ==========================================================================
   轻舟导航 · 脚本（原生 JS，无依赖）
   配置来源：优先取 /api/config（管理后台保存到 Cloudflare KV 的版本），
   取不到时回退到 assets/config.js 里的 window.NAV_CONFIG 静态默认值。
   渲染整站：公告 / 主题切换 / 标题与头像 / 社交按钮 / 分类折叠 / 链接卡片 / 搜索 / 复制
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };

  /* ---------- 图标库（24x24 线性图标） ---------- */
  var ICONS = {
    chevron: '<path d="m6 9 6 6 6-6"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    tg: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4Z"/>',
    github: '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>',
    rss: '<path d="M4 11a9 9 0 0 1 9 9"/><path d="M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    video: '<path d="m22 8-6 4 6 4V8Z"/><rect x="2" y="6" width="14" height="12" rx="3"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
    star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>'
  };

  function svgIcon(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || ICONS.globe) + '</svg>';
  }

  /* ---------- 主题 ---------- */
  var THEME_KEY = 'nav-theme';
  var themeBtns = $$('[data-theme-toggle]');
  function currentTheme() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }
  function applyTheme(theme, persist) {
    root.setAttribute('data-theme', theme);
    if (persist) {
      try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* 忽略隐私模式报错 */ }
    }
    var label = theme === 'light' ? '切换到深色模式' : '切换到浅色模式';
    themeBtns.forEach(function (b) {
      b.setAttribute('aria-label', label);
      b.setAttribute('title', label);
    });
    var meta = doc.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#eef1fb' : '#070a15');
  }
  applyTheme(currentTheme(), false);
  themeBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyTheme(currentTheme() === 'dark' ? 'light' : 'dark', true);
    });
  });

  /* ---------- 加载配置 ---------- */
  /* /api/config 是 Pages Function：读 KV 里后台保存的配置；没保存过返回 { config: null }。
     file:// 直接打开、或接口不存在（404）时回退到 config.js 的静态默认值。 */
  function loadConfig() {
    if (!window.fetch || location.protocol === 'file:') return Promise.resolve(null);
    return fetch('/api/config', { cache: 'no-store', headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) { return (data && data.config) || null; })
      .catch(function () { return null; });
  }

  loadConfig().then(function (remote) {
    boot(remote || window.NAV_CONFIG || {});
  });

  /* 链接白名单：只允许 http(s) 与 mailto，挡住 javascript: 之类的地址 */
  function safeHref(url) {
    return /^(https?:\/\/|mailto:)/i.test(String(url || '')) ? String(url) : '#';
  }

  function boot(CFG) {
    /* ---------- 站点基础信息 ---------- */
    var site = CFG.site || {};
    var siteName = site.name || '我的导航';
    doc.title = siteName + (site.titleSuffix || ' · 网址导航');
    var setMeta = function (selector, attr, value) {
      var el = $(selector);
      if (el && value) el.setAttribute(attr, value);
    };
    setMeta('meta[name="description"]', 'content', site.description || site.tagline || '');
    setMeta('meta[property="og:title"]', 'content', siteName);
    setMeta('meta[property="og:description"]', 'content', site.description || site.tagline || '');
    setMeta('meta[name="twitter:title"]', 'content', siteName);
    setMeta('meta[name="twitter:description"]', 'content', site.description || site.tagline || '');

    var nameEl = $('#site-name');
    if (nameEl) nameEl.textContent = siteName;
    var avatarEl = $('#site-avatar');
    if (avatarEl) {
      avatarEl.src = site.avatar || 'assets/avatar.svg';
      avatarEl.alt = siteName + ' 的头像';
    }
    var taglineEl = $('#site-tagline');
    if (taglineEl) {
      taglineEl.textContent = site.tagline || '';
      if (!site.tagline) taglineEl.hidden = true;
    }

    /* ---------- 顶部公告 ---------- */
    var noticeCfg = CFG.notice || {};
    var noticeEl = $('#notice');
    if (noticeEl) {
      if (noticeCfg.enabled !== false && noticeCfg.text) {
        noticeEl.hidden = false;
        $$('.notice-text', noticeEl).forEach(function (s) { s.textContent = noticeCfg.text; });
        if (noticeCfg.url && /^https?:\/\//i.test(noticeCfg.url)) {
          noticeEl.href = noticeCfg.url;
          noticeEl.target = '_blank';
          noticeEl.rel = 'noopener noreferrer';
          noticeEl.setAttribute('aria-label', '公告：' + noticeCfg.text + '（点击打开链接）');
        } else {
          noticeEl.removeAttribute('href');
          noticeEl.classList.add('is-static');
        }
        var track = $('.notice-track', noticeEl);
        if (track) {
          var seconds = Math.max(14, Math.min(42, noticeCfg.text.length * 0.5));
          track.style.animationDuration = seconds + 's';
        }
      }
    }

    /* ---------- 小工具 ---------- */
    function firstChar(text) {
      var arr = Array.from(String(text || '').trim());
      return arr.length ? arr[0].toUpperCase() : '?';
    }
    function hueOf(text) {
      var h = 0, s = String(text || '');
      for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
      return h;
    }
    function isImageSpec(spec) {
      return /^(https?:\/\/|\/\/|data:image\/|\/|\.\/|\.\.\/|assets\/)/i.test(spec);
    }

    /* 生成链接图标：图标名 → SVG；图片地址 → img；其它短文本（如 emoji）→ 直接显示；否则首字彩色块 */
    function makeIcon(spec, label) {
      var el = doc.createElement('span');
      el.className = 'ico';
      el.setAttribute('aria-hidden', 'true');
      if (spec && ICONS[spec]) {
        el.classList.add('ico-svg');
        el.innerHTML = svgIcon(spec);
      } else if (spec && isImageSpec(spec)) {
        el.classList.add('ico-img');
        var img = doc.createElement('img');
        img.src = spec;
        img.alt = '';
        img.loading = 'lazy';
        img.addEventListener('error', function () {
          el.className = 'ico ico-letter';
          el.style.setProperty('--h', hueOf(label));
          el.textContent = firstChar(label);
        });
        el.appendChild(img);
      } else if (spec) {
        el.classList.add('ico-emoji');
        el.textContent = spec;
      } else {
        el.classList.add('ico-letter');
        el.style.setProperty('--h', hueOf(label));
        el.textContent = firstChar(label);
      }
      return el;
    }

    /* 社交按钮图标：只接受图标名或 emoji */
    function makeSocialIcon(spec) {
      var el = doc.createElement('span');
      el.className = 'social-ico';
      el.setAttribute('aria-hidden', 'true');
      if (ICONS[spec]) {
        el.innerHTML = svgIcon(spec);
      } else {
        el.classList.add('is-emoji');
        el.textContent = spec || '🔗';
      }
      return el;
    }

    /* ---------- Toast ---------- */
    var toastEl = $('#toast');
    var toastTimer = null;
    function showToast(msg) {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.classList.add('is-show');
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(function () { toastEl.classList.remove('is-show'); }, 1800);
    }

    /* ---------- 复制链接 ---------- */
    function copyText(text) {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
      }
      return Promise.resolve(legacyCopy(text));
    }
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

    /* ---------- 社交按钮 ---------- */
    var socialsEl = $('#socials');
    var socials = (CFG.socials || []).filter(function (s) { return s && s.name && /^(https?:\/\/|mailto:)/i.test(String(s.url || '')); });
    if (socialsEl) {
      if (!socials.length) {
        socialsEl.hidden = true;
      } else {
        socials.forEach(function (s) {
          var a = doc.createElement('a');
          a.className = 'social glass';
          a.href = safeHref(s.url);
          if (/^https?:\/\//i.test(s.url)) {
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
          }
          a.appendChild(makeSocialIcon(s.icon));
          var span = doc.createElement('span');
          span.textContent = s.name;
          a.appendChild(span);
          socialsEl.appendChild(a);
        });
      }
    }

    /* ---------- 分类与链接 ---------- */
    var groupsEl = $('#groups');
    var rawGroups = CFG.groups || [];
    var groups = [];
    var linkCount = 0;

    rawGroups.forEach(function (raw, index) {
      var locked = !!(raw && raw.locked && raw.cipher && typeof raw.cipher === 'object');
      var g = {
        id: String(raw.id || ('g' + (index + 1))),
        title: raw.title || '未命名分类',
        icon: raw.icon || '',
        open: raw.open !== false,
        locked: locked,
        cipher: locked ? raw.cipher : null,
        links: [],
        items: []
      };
      if (locked) {
        /* 加密分类：列表在密文里，解锁前保持空，不参与搜索 */
        groups.push(g);
        return;
      }
      g.links = (raw.links || []).filter(function (l) { return l && l.name && /^(https?:\/\/|mailto:)/i.test(String(l.url || '')); });
      if (!g.links.length) return; /* 没有有效链接的分类直接跳过 */
      groups.push(g);
    });

    /* 展开状态：默认值来自 config，用户手动切换后存进 localStorage */
    var OPEN_KEY = 'nav-open-v1';
    var savedOpen = {};
    try { savedOpen = JSON.parse(localStorage.getItem(OPEN_KEY) || '{}') || {}; } catch (e) { savedOpen = {}; }
    function isOpenByUser(g) {
      return Object.prototype.hasOwnProperty.call(savedOpen, g.id) ? !!savedOpen[g.id] : g.open;
    }
    function persistOpen() {
      try { localStorage.setItem(OPEN_KEY, JSON.stringify(savedOpen)); } catch (e) { /* ignore */ }
    }
    function setExpanded(sec, head, body, open) {
      sec.classList.toggle('is-open', open);
      head.setAttribute('aria-expanded', String(open));
      if (open) body.removeAttribute('inert');
      else body.setAttribute('inert', '');
    }

    /* ---------- 加密分类：WebCrypto 解密（PBKDF2-SHA256 + AES-256-GCM） ---------- */
    function b64Bytes(s) {
      var bin = window.atob(String(s || ''));
      var out = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    function decryptGroup(cipher, password) {
      if (!(window.crypto && window.crypto.subtle)) return Promise.reject(new Error('unsupported'));
      var c = cipher || {};
      var iter = Number(c.iter) || 150000;
      var enc = new TextEncoder();
      return window.crypto.subtle.importKey('raw', enc.encode(String(password || '')), 'PBKDF2', false, ['deriveKey'])
        .then(function (base) {
          return window.crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64Bytes(c.salt), iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
        })
        .then(function (key) { return window.crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64Bytes(c.iv) }, key, b64Bytes(c.data)); })
        .then(function (buf) { return JSON.parse(new TextDecoder().decode(buf)); })
        .then(function (obj) {
          var links = (obj && Array.isArray(obj.links) ? obj.links : []).filter(function (l) { return l && l.name && /^(https?:\/\/|mailto:)/i.test(String(l.url || '')); });
          if (!links.length) throw new Error('empty');
          return links;
        });
    }

    var query = '';
    var infoEl = $('#result-info');

    function buildLinkItem(link) {
      var item = doc.createElement('div');
      item.className = 'link-item';

      var a = doc.createElement('a');
      a.className = 'link-main';
      a.href = safeHref(link.url);
      if (/^https?:\/\//i.test(link.url)) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
      a.appendChild(makeIcon(link.icon, link.name));

      var textWrap = doc.createElement('span');
      textWrap.className = 'link-text';
      var nameRow = doc.createElement('span');
      nameRow.className = 'link-name-row';
      var name = doc.createElement('span');
      name.className = 'link-name';
      name.textContent = link.name;
      nameRow.appendChild(name);
      if (link.badge) {
        var badge = doc.createElement('span');
        badge.className = 'badge';
        badge.textContent = link.badge;
        nameRow.appendChild(badge);
      }
      textWrap.appendChild(nameRow);
      if (link.desc) {
        var desc = doc.createElement('span');
        desc.className = 'link-desc';
        desc.textContent = link.desc;
        textWrap.appendChild(desc);
      }
      a.appendChild(textWrap);
      item.appendChild(a);

      var btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'link-copy';
      btn.setAttribute('aria-label', '复制「' + link.name + '」的链接');
      btn.title = '复制链接';
      btn.innerHTML = svgIcon('copy');
      var resetTimer = null;
      btn.addEventListener('click', function () {
        copyText(link.url).then(function (ok) {
          if (ok) {
            btn.classList.add('is-copied');
            btn.innerHTML = svgIcon('check');
            showToast('已复制「' + link.name + '」的链接');
            window.clearTimeout(resetTimer);
            resetTimer = window.setTimeout(function () {
              btn.classList.remove('is-copied');
              btn.innerHTML = svgIcon('copy');
            }, 1600);
          } else {
            showToast('复制失败，请手动复制：' + link.url);
          }
        });
      });
      item.appendChild(btn);

      return { el: item, name: link.name, desc: link.desc || '', url: link.url };
    }

    if (groupsEl) {
      groups.forEach(function (g) {
        var sec = doc.createElement('section');
        sec.className = 'group glass';
        sec.dataset.group = g.id;

        var headId = 'ghead-' + g.id;
        var bodyId = 'gbody-' + g.id;

        var head = doc.createElement('button');
        head.type = 'button';
        head.className = 'group-head';
        head.id = headId;
        head.setAttribute('aria-controls', bodyId);

        var titleWrap = doc.createElement('span');
        titleWrap.className = 'group-title';
        if (g.icon) {
          var gi = doc.createElement('span');
          gi.className = 'group-icon';
          gi.setAttribute('aria-hidden', 'true');
          gi.textContent = g.icon;
          titleWrap.appendChild(gi);
        }
        var titleText = doc.createElement('span');
        titleText.className = 'group-title-text';
        titleText.textContent = g.title;
        titleWrap.appendChild(titleText);
        var count = doc.createElement('span');
        count.className = 'group-count';
        if (g.locked) {
          count.textContent = '🔒 加密';
          count.setAttribute('aria-label', '已加密');
        } else {
          count.textContent = String(g.links.length);
          count.setAttribute('aria-label', g.links.length + ' 个链接');
        }
        titleWrap.appendChild(count);
        head.appendChild(titleWrap);

        var chev = doc.createElement('span');
        chev.className = 'chev';
        chev.setAttribute('aria-hidden', 'true');
        chev.innerHTML = svgIcon('chevron');
        head.appendChild(chev);

        var body = doc.createElement('div');
        body.className = 'group-body';
        body.id = bodyId;
        body.setAttribute('role', 'region');
        body.setAttribute('aria-labelledby', headId);
        var inner = doc.createElement('div');
        inner.className = 'group-inner';
        var list = doc.createElement('div');
        list.className = 'links';

        if (g.locked) {
          sec.classList.add('is-locked');
          list.hidden = true;
          var lockBox = doc.createElement('div');
          lockBox.className = 'group-lock';
          var lockIco = doc.createElement('span');
          lockIco.className = 'group-lock-ico';
          lockIco.setAttribute('aria-hidden', 'true');
          lockIco.textContent = '🔒';
          var lockTxt = doc.createElement('span');
          lockTxt.className = 'group-lock-text';
          lockTxt.textContent = '此分类已加密，输入密码后查看链接';
          var lockForm = doc.createElement('form');
          lockForm.className = 'group-lock-form';
          lockForm.noValidate = true;
          var lockInput = doc.createElement('input');
          lockInput.type = 'password';
          lockInput.className = 'group-lock-input';
          lockInput.placeholder = '输入查看密码';
          lockInput.autocomplete = 'off';
          lockInput.setAttribute('aria-label', '查看密码');
          var lockBtn = doc.createElement('button');
          lockBtn.type = 'submit';
          lockBtn.className = 'group-lock-btn';
          lockBtn.textContent = '解锁';
          var lockMsg = doc.createElement('div');
          lockMsg.className = 'group-lock-msg';
          lockMsg.setAttribute('role', 'alert');
          lockForm.appendChild(lockInput);
          lockForm.appendChild(lockBtn);
          lockBox.appendChild(lockIco);
          lockBox.appendChild(lockTxt);
          lockBox.appendChild(lockForm);
          lockBox.appendChild(lockMsg);
          inner.appendChild(lockBox);

          lockForm.addEventListener('submit', function (e) {
            e.preventDefault();
            var pw = lockInput.value;
            if (!pw) { lockMsg.textContent = '请输入密码'; lockInput.focus(); return; }
            lockBtn.disabled = true;
            lockMsg.classList.remove('is-error');
            lockMsg.textContent = '正在解锁…';
            decryptGroup(g.cipher, pw).then(function (links) {
              g.locked = false;
              g.links = links;
              if (lockBox.parentNode) lockBox.parentNode.removeChild(lockBox);
              list.hidden = false;
              links.forEach(function (link) {
                var built = buildLinkItem(link);
                g.items.push(built);
                list.appendChild(built.el);
                linkCount++;
              });
              count.textContent = String(links.length);
              count.setAttribute('aria-label', links.length + ' 个链接');
              sec.classList.remove('is-locked');
              applySearch(searchInput ? searchInput.value : '');
            }, function (err) {
              lockBtn.disabled = false;
              lockMsg.classList.add('is-error');
              lockMsg.textContent = (err && err.message === 'unsupported') ? '当前浏览器不支持解密，请用 https 地址访问' : '密码不对，再试一次';
              lockInput.select();
            });
          });
        } else {
          g.links.forEach(function (link) {
            var built = buildLinkItem(link);
            g.items.push(built);
            list.appendChild(built.el);
            linkCount++;
          });
        }

        inner.appendChild(list);
        body.appendChild(inner);
        sec.appendChild(head);
        sec.appendChild(body);
        groupsEl.appendChild(sec);

        g._el = sec;
        g._head = head;
        g._body = body;

        setExpanded(sec, head, body, isOpenByUser(g));

        head.addEventListener('click', function () {
          if (query) return; /* 搜索时分类保持展开，避免结果被折叠 */
          var next = !sec.classList.contains('is-open');
          setExpanded(sec, head, body, next);
          savedOpen[g.id] = next;
          persistOpen();
        });
      });
    }

    /* ---------- 搜索 ---------- */
    var searchInput = $('#search');
    var searchClear = $('#search-clear');
    var emptyEl = $('#empty-state');
    var toolBtns = $$('.tool-btn');

    function updateInfo(found) {
      if (!infoEl) return;
      if (query) {
        infoEl.textContent = '找到 ' + found + ' 个链接';
      } else {
        var lockedCount = groups.filter(function (g) { return g.locked; }).length;
        infoEl.textContent = groups.length + ' 个分类 · ' + linkCount + ' 个链接' + (lockedCount ? ' · ' + lockedCount + ' 个已加密' : '') + (site.updated ? ' · 更新于 ' + site.updated : '');
      }
    }

    function applySearch(raw) {
      query = String(raw || '').trim().toLowerCase();
      var found = 0;

      groups.forEach(function (g) {
        var groupHit = false;
        g.items.forEach(function (it) {
          /* 名称、描述、网址、所属分类标题都参与匹配，搜「影音」能带出整个分类 */
          var hay = (it.name + ' ' + it.desc + ' ' + it.url + ' ' + g.title).toLowerCase();
          var hit = !query || hay.indexOf(query) !== -1;
          it.el.classList.toggle('is-hidden', !hit);
          if (hit) { found++; groupHit = true; }
        });
        /* 分类标题本身命中时，整个分类下的链接都算命中 */
        if (query && g.title.toLowerCase().indexOf(query) !== -1) {
          g.items.forEach(function (it) {
            if (it.el.classList.contains('is-hidden')) {
              it.el.classList.remove('is-hidden');
              found++;
            }
          });
          groupHit = g.items.length > 0;
        }
        g._el.classList.toggle('is-hidden', !!query && !groupHit);
        if (query) {
          if (groupHit) setExpanded(g._el, g._head, g._body, true);
        } else {
          setExpanded(g._el, g._head, g._body, isOpenByUser(g));
        }
      });

      if (emptyEl) emptyEl.hidden = !(query && found === 0);
      if (searchClear) searchClear.hidden = !query;
      toolBtns.forEach(function (b) { b.disabled = !!query; });
      updateInfo(found);
    }

    if (searchInput) {
      var debounceTimer = null;
      searchInput.addEventListener('input', function () {
        window.clearTimeout(debounceTimer);
        debounceTimer = window.setTimeout(function () { applySearch(searchInput.value); }, 70);
      });
    }
    if (searchClear) {
      searchClear.addEventListener('click', function () {
        if (searchInput) {
          searchInput.value = '';
          searchInput.focus();
        }
        applySearch('');
      });
    }

    /* 全部展开 / 全部收起 */
    $$('[data-expand]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (query) return;
        var open = btn.dataset.expand === 'all';
        groups.forEach(function (g) {
          setExpanded(g._el, g._head, g._body, open);
          savedOpen[g.id] = open;
        });
        persistOpen();
      });
    });

    /* 键盘：/ 聚焦搜索，Esc 清空 */
    doc.addEventListener('keydown', function (e) {
      var t = e.target || {};
      var tag = String(t.tagName || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea' || t.isContentEditable;
      if (e.key === '/' && !typing && searchInput) {
        e.preventDefault();
        searchInput.focus();
      } else if (e.key === 'Escape' && typing && searchInput) {
        searchInput.value = '';
        applySearch('');
        searchInput.blur();
      }
    });

    /* 首屏渲染一次（query 为空：按用户保存的展开状态显示） */
    applySearch('');

    /* ---------- 返回顶部 ---------- */
    var toTop = $('[data-to-top]');
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking || !toTop) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        toTop.classList.toggle('is-visible', (window.pageYOffset || 0) > 420);
        ticking = false;
      });
    }, { passive: true });
    if (toTop) {
      toTop.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    /* ---------- 页脚 ---------- */
    var yearEl = $('#year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();
    var copyEl = $('#footer-copy');
    if (copyEl) copyEl.textContent = '© ' + new Date().getFullYear() + ' ' + (site.copyright || siteName) + '. All Rights Reserved.';
    var subEl = $('#footer-sub');
    if (subEl) {
      if (site.footerNote) subEl.textContent = site.footerNote;
      else subEl.hidden = true;
    }
    } /* end boot */
})();