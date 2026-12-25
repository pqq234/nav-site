# 轻舟导航 · 个人网址导航站

纯静态、零构建的个人导航页，改一个 `assets/config.js` 就能改全站。风格参考 `jsnzkpg.com`：深色极光玻璃拟态、头像 + 标语、社交大按钮、可折叠分类、胶囊式链接卡片；另加了搜索、复制链接、深浅主题、展开状态记忆。

## 目录结构

```
nav-site/
├─ index.html            页面骨架（一般不用改）
├─ assets/
│  ├─ config.js          ★ 全站数据都在这里：站名、头像、公告、社交、分类、链接
│  ├─ main.js            渲染与交互逻辑
│  ├─ style.css          样式（含深/浅色主题与响应式）
│  ├─ avatar.svg         默认头像
│  └─ favicon.svg        站点图标
├─ _headers              Cloudflare Pages 响应头（CSP、缓存）
├─ _redirects            任意路径回退首页
├─ robots.txt
├─ package.json          npm run dev / npm run deploy
└─ deploy.ps1            一键发布脚本
```

## 本地预览

需要 Node.js 18+，无需安装依赖：

```powershell
cd nav-site
npx wrangler@latest pages dev . --port=8788
```

打开 <http://localhost:8788>。也可以直接双击 `index.html`，但本地文件模式下 `_headers` / `_redirects` 不生效，交互与线上一致。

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

### 方式二：先建 Git 仓库（每次 push 自动部署）

1. 把 `nav-site` 目录推到 GitHub / GitLab；
2. Cloudflare 控制台 → Workers & Pages → Create → Pages → 连接 Git 仓库；
3. 构建命令留空，输出目录填 `/`（或 `.`）；
4. Save and Deploy。之后每次 `git push` 自动发布。

### 绑定自己的域名

Pages 项目 → Custom domains → Set up a custom domain，输入域名并按提示加一条 CNAME 记录即可，HTTPS 证书自动签发。

> 部署上线后，记得把 `assets/config.js` 里 `https://moji-blog.pages.dev/`、`https://t.me/your_channel`、`https://github.com/yourname`、`hello@example.com` 等示例地址换成你自己的；改完再执行一次 `.\deploy.ps1`。