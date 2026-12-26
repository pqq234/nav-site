# 轻舟导航 · 个人网址导航站

纯静态、零构建的个人导航页，改一个 `assets/config.js` 就能改全站。风格参考 `jsnzkpg.com`：深色极光玻璃拟态、头像 + 标语、社交大按钮、可折叠分类、胶囊式链接卡片；另加了搜索、复制链接、深浅主题、展开状态记忆。

## 目录结构

```
nav-site/
├─ index.html            页面骨架（一般不用改）
├─ admin.html            站内管理后台页面（/admin）
├─ functions/            ★ Cloudflare Pages Functions：管理接口
│  ├─ api/config.js      GET 读配置 / PUT 保存 / DELETE 恢复默认（存 KV）
│  ├─ api/login.js       登录（校验 ADMIN_PASSWORD，失败限速）
│  ├─ api/logout.js      退出登录
│  ├─ api/session.js     登录状态与配置检查
│  └─ _lib/auth.js       签名会话、Cookie、密码比对、配置校验
├─ assets/
│  ├─ config.js          ★ 默认配置：站名、头像、公告、社交、分类、链接（后台没保存过时用它）
│  ├─ main.js            首页渲染与交互（优先读 /api/config）
│  ├─ admin.js / admin.css  管理后台的脚本与样式
│  ├─ style.css          样式（含深/浅色主题与响应式）
│  ├─ avatar.svg         默认头像
│  └─ favicon.svg        站点图标
├─ _headers              Cloudflare Pages 响应头（CSP、缓存）
├─ _redirects            任意路径回退首页
├─ robots.txt
├─ package.json          npm run dev / npm run deploy
├─ deploy.ps1            一键发布脚本（直传，方式一）
├─ publish.ps1           提交并推送到 Git 仓库（自动部署，方式二）
├─ .gitignore / .gitattributes
└─ .git/                 已初始化好的 Git 仓库（分支 main，首次提交已做好）
```

## 本地预览

需要 Node.js 18+，无需安装依赖。本地预览管理后台时要同时挂上 KV 并准备本地密码文件：

```powershell
cd nav-site
Copy-Item .dev.vars.example .dev.vars   # 首次：改里面的 ADMIN_PASSWORD
npx wrangler@latest pages dev . --port=8788 --kv=NAV_KV
```

打开 <http://localhost:8788>，后台在 <http://localhost:8788/admin>（密码就是 `.dev.vars` 里的 `ADMIN_PASSWORD`）。也可以直接双击 `index.html` 看首页，但本地文件模式下不支持后台。

## 站内管理后台（/admin）

登录后可以在网页里直接改站点信息、公告、社交按钮、分类与链接、增删改排序，点「保存并发布」立即对访客生效；改的内容保存在 Cloudflare KV，不用再动 `assets/config.js`、不用重新部署。

- 首页读取顺序：`GET /api/config`（KV 里后台保存的版本）→ 没有就用 `assets/config.js` 的默认值；
- 「备份 / 导入」页可以复制或下载当前配置 JSON、粘贴导入、或一键恢复为 `config.js` 默认配置；
- 登录状态用 HMAC 签名的 HttpOnly Cookie（`SameSite=Strict`，有效期 7 天）；同一 IP 连续输错 8 次密码锁定 10 分钟。

### 首次启用要做的一次性配置（在 Cloudflare 控制台）

1. **建 KV 命名空间**：Cloudflare 控制台 → Storage & Databases → **KV** → Create a namespace，名字随意（如 `nav-kv`）。
2. **绑定到 Pages 项目**：你的 Pages 项目 → Settings → **Bindings** → Add → **KV namespace**，Variable name 填 **`NAV_KV`**，选刚建的空间。
3. **设置管理员密码**：Settings → **Variables and Secrets** → Add → 名字 **`ADMIN_PASSWORD`**，类型选 **Secret**（建议 12 位以上，别用生日/123456）。
4. 可选：再加一个 **`SESSION_SECRET`**（任意随机长字符串，类型 Secret）。不配也行，会自动用 `ADMIN_PASSWORD` 派生签名密钥；但配了之后改密码不会让已登录的会话立刻失效。
5. 保存后 **重新部署** 一次（`.\publish.ps1` 或控制台 Retry deployment）让绑定生效，然后打开 `https://<你的域名>/admin` 登录。

> 只用 `.\deploy.ps1` 直传也能用：Functions 在 `functions/` 目录里，会随目录一起上传，KV 与变量同样在控制台配。
>
> 安全说明：这是「单管理员 + 密码」的轻量方案，适合个人站点。后台接口全部做了登录校验、同源检查和字段白名单（链接地址只允许 http(s) 与 mailto，`javascript:` 之类会被拒绝），但请务必设置足够强的 `ADMIN_PASSWORD`；如果以后想用账号体系或 GitHub 登录，再换成 Cloudflare Access 即可。

## 改成你自己的内容

打开 `assets/config.js`，里面分四块，每块都有中文注释：

1. **site** —— 站名 `name`、头像 `avatar`（本地路径或 `https://` 图片）、副标题 `tagline`、页脚 `copyright` / `footerNote`。
2. **notice** —— 顶部滚动公告，`enabled: false` 可关闭，`url` 填了就能点击跳转。
3. **socials** —— 头像下方的社交按钮，`icon` 填图标名或 emoji。
4. **groups** —— 分类数组：`id`、`title`、`icon`（emoji）、`open`（默认展开）、`links`。
   每条链接：`name`、`url`（支持 `https://` 与 `mailto:`）、`desc`、`icon`、`badge`。

可用图标名：`tg` `github` `mail` `rss` `globe` `link` `video` `music` `cloud` `book` `star` `search` `download` `chat` `image`；`icon` 也可以填 emoji 或 `https://` 图片地址，不填则自动用名称首字的彩色图标。

改完保存、刷新即可。也可以换成你自己的 `assets/avatar.svg`（方形最好，显示时会被裁成圆形）。

## 内置功能

| 功能 | 说明 |
| --- | --- |
| 分类折叠 | 点击分类标题展开/收起，选择记在 `localStorage`（`nav-open-v1`），下次打开保持 |
| 搜索 | 输入即过滤所有分类下的名称、描述、网址；输入分类名（如「影音」）会带出该分类全部链接；按 `/` 聚焦搜索框，`Esc` 清空 |
| 复制链接 | 每条链接右侧按钮一键复制，并弹出提示条 |
| 全部展开 / 收起 | 工具条按钮批量操作 |
| 深浅主题 | 右上角月亮/太阳按钮切换，默认深色，选择记在 `localStorage`（`nav-theme`） |
| 更新即刻生效 | `_headers` 里 HTML 与 `/assets/*` 都是 `max-age=0, must-revalidate`（靠 ETag 协商缓存），改完 `config.js` 重新部署后访客刷新即见新版，不需要手动加 `?v=` |
| 回到顶部 | 下滑后右下角出现按钮 |
| 无障碍 | 键盘可操作、`aria-expanded` 状态、跳转正文链接、`prefers-reduced-motion` 降级 |

## 部署到 Cloudflare Pages

### 方式一：一键脚本（推荐）

```powershell
cd nav-site
.\deploy.ps1
```

首次会打开浏览器登录 Cloudflare；默认项目名 `nav-site`，想换名字：`.\deploy.ps1 -Project my-nav`。成功后终端会输出 `https://<项目名>.pages.dev`。

### 方式二：Git 仓库自动部署（本目录已初始化好，每次 push 自动发布）

本目录已经是一个 Git 仓库（分支 `main`，首次提交已做好）。剩下两步：把它推到远端、在 Cloudflare 里连上它。

**第 1 步：推送仓库**

先在 GitHub 或 GitLab 新建一个**空仓库**（不要勾选添加 README / .gitignore / License），拿到仓库地址后在本目录执行：

```powershell
cd nav-site
# GitLab（国内网络更稳，推荐）
.\publish.ps1 -Repo https://gitlab.com/<你的用户名>/nav-site.git
# 或者 GitHub
.\publish.ps1 -Repo https://github.com/<你的用户名>/nav-site.git
```

- 脚本会自动找到 git（PATH 里没有时用本机的便携版 `%LOCALAPPDATA%\Programs\MinGit\cmd\git.exe`），有未提交改动会先自动 commit，再设好 `origin` 并推送 `main`；
- 第一次推送会弹出该平台的账号登录 / 授权窗口；
- 以后每次更新（改完 `assets/config.js` 等）：直接 `.\publish.ps1`，脚本会自动提交并推送。

**第 2 步：Cloudflare Pages 连接仓库（只做一次）**

1. 登录 Cloudflare 控制台 → 左侧 **Workers & Pages** → **Create** → 切到 **Pages** → **Connect to Git**；
2. 选 GitHub 或 GitLab → 授权并选中刚推送的 `nav-site` 仓库 → Begin setup；
3. 填项目名（如 `nav-site`）；**构建命令留空**（不用构建）；**构建输出目录**填 `/`；
4. **Save and Deploy**，等一两分钟，`https://<项目名>.pages.dev` 即可访问。

之后每次 `.\publish.ps1` 推上去，Cloudflare 自动构建发布，通常一两分钟内生效；`config.js` 与 HTML 都是协商缓存，访客刷新即见新版。

### 绑定自己的域名

Pages 项目 → Custom domains → Set up a custom domain，输入域名并按提示加一条 CNAME 记录即可，HTTPS 证书自动签发。

> 部署上线后，记得把 `assets/config.js` 里 `https://moji-notes-ew3.pages.dev/`、`https://t.me/your_channel`、`https://github.com/yourname`、`hello@example.com` 等示例地址换成你自己的；改完执行 `.\publish.ps1`（或 `.\deploy.ps1`）更新。