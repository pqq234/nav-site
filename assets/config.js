/* ==========================================================================
   导航站配置文件 —— 改这个文件就能改全站，不需要动 index.html
   --------------------------------------------------------------------------
   1. site     站点信息：站名、头像、标语、页脚
   2. notice   顶部滚动公告
   3. socials  头像下方那排大按钮
   4. groups   分类与链接（可以任意增删分类和链接）
   改完保存，刷新页面即可看到效果；部署后再执行一次发布命令即可上线。
   ========================================================================== */

window.NAV_CONFIG = {

  /* ---------- 1. 站点信息 ---------- */
  site: {
    name: "轻舟导航",                       // 站点标题（头像下方的大字）
    // titleSuffix: " · 网址导航",          // 可选：浏览器标签标题后缀，不写默认是 " · 网址导航"
    avatar: "assets/avatar.svg",            // 头像：本地图片路径或 https 图片地址
    tagline: "请收藏本页域名，永不迷路",      // 副标题
    description: "轻舟导航 —— 一个干净好用的个人网址导航，收录常用工具、影音娱乐与学习资源。",
    updated: "2026-12-25",                  // 最近更新日期（显示在统计信息里）
    copyright: "轻舟",                       // 页脚 © 后面的名字
    footerNote: "本站为纯静态页面，托管于 Cloudflare Pages"  // 页脚第二行，留空则不显示
  },

  /* ---------- 2. 顶部滚动公告 ---------- */
  notice: {
    enabled: true,                          // false 则隐藏公告条
    text: "🎉 本站已全新改版，所有链接均已校对，欢迎收藏并分享给朋友～",
    url: ""                                 // 点击公告跳转的地址，留空则不可点击
  },

  /* ---------- 3. 社交按钮（头像下方，2 列 / 4 列自适应） ---------- */
  /* icon 可以填图标名（tg / github / mail / rss / globe / link / video / music /
     cloud / book / star / search / download / chat / image），也可以直接填一个 emoji */
  socials: [
    { name: "TG 频道", url: "https://t.me/+0mcof7fOiFMwY2Q1", icon: "tg" },
    { name: "TG 群聊", url: "https://t.me/+_4Ti7KzldqljODM1", icon: "tg" },
    { name: "GitHub",  url: "https://github.com/pqq234", icon: "github" },
    { name: "我的博客", url: "https://moji-notes-ew3.pages.dev/", icon: "globe" }
  ],

  /* ---------- 4. 分类与链接 ---------- */
  /* 每个分类：
       id     唯一标识（英文字母/数字，用于记住展开状态，可省略，省略时自动生成）
       title  分类标题
       icon   标题前的 emoji（可省略）
       open   默认是否展开（true / false）；用户手动展开/收起后会记住用户的选择
       links  链接数组，每条：
                name   显示名称（必填）
                url    跳转地址（必填，支持 https:// 和 mailto:）
                desc   一句话说明（可省略）
                icon   图标名 / emoji / 图片地址（可省略，省略时显示名称首字的彩色图标）
                badge  右侧小标签，如 "推荐"、"NEW"（可省略）
  */
  groups: [
    {
      id: "tools",
      title: "常用工具",
      icon: "🧰",
      open: true,
      links: [
        { name: "GitHub",        url: "https://github.com/",            desc: "代码托管与开源社区", icon: "github", badge: "推荐" },
        { name: "Cloudflare",    url: "https://dash.cloudflare.com/",   desc: "域名与 Pages 控制台", icon: "cloud" },
        { name: "Excalidraw",    url: "https://excalidraw.com/",        desc: "手绘风在线白板",       icon: "✏️" },
        { name: "TinyPNG",       url: "https://tinypng.com/",           desc: "图片无损压缩",         icon: "image" },
        { name: "Regex101",      url: "https://regex101.com/",          desc: "正则表达式调试",       icon: "search" },
        { name: "菜鸟教程",      url: "https://www.runoob.com/",        desc: "编程基础教程",         icon: "book" }
      ]
    },
    {
      id: "media",
      title: "影音娱乐",
      icon: "🎬",
      open: true,
      links: [
        { name: "哔哩哔哩",      url: "https://www.bilibili.com/",      desc: "弹幕视频社区",         icon: "video" },
        { name: "豆瓣电影",      url: "https://movie.douban.com/",      desc: "评分与影评",           icon: "🎞️" },
        { name: "央视网",        url: "https://www.cctv.com/",          desc: "新闻与直播",           icon: "📺" },
        { name: "虎牙直播",      url: "https://www.huya.com/",          desc: "游戏直播",             icon: "🎮" },
        { name: "斗鱼直播",      url: "https://www.douyu.com/",         desc: "游戏直播",             icon: "🐟" },
        { name: "网易云音乐",    url: "https://music.163.com/",         desc: "在线音乐播放器",       icon: "music" }
      ]
    },
    {
      id: "learn",
      title: "学习与阅读",
      icon: "📚",
      open: false,
      links: [
        { name: "MDN Web Docs", url: "https://developer.mozilla.org/zh-CN/", desc: "前端权威文档",   icon: "book" },
        { name: "阮一峰的网络日志", url: "https://www.ruanyifeng.com/blog/", desc: "技术与随笔",     icon: "✍️" },
        { name: "少数派",        url: "https://sspai.com/",             desc: "效率与数码",           icon: "📝" },
        { name: "Hacker News",   url: "https://news.ycombinator.com/",  desc: "极客新闻社区",         icon: "📰" },
        { name: "维基百科",      url: "https://zh.wikipedia.org/",      desc: "自由的百科全书",       icon: "globe" }
      ]
    },
    {
      id: "mine",
      title: "我的站点",
      icon: "🔗",
      open: false,
      links: [
        { name: "墨记",           url: "https://moji-notes-ew3.pages.dev/",            desc: "写下来，才算真正想过", icon: "link", badge: "NEW" },
        { name: "墨记 · RSS 订阅", url: "https://moji-notes-ew3.pages.dev/feed.xml",   desc: "用阅读器订阅更新",     icon: "rss" },
        { name: "联系邮箱",      url: "mailto:hello@example.com",                desc: "有事写信",             icon: "mail" },
        { name: "GitHub 主页",   url: "https://github.com/yourname",             desc: "我的开源项目",         icon: "github" },
        { name: "黄果短剧",      url: "https://huangguo-9jt.pages.dev/",        desc: "AI 短剧在线看",        icon: "link", badge: "NEW" },
        { name: "夜社短剧",      url: "https://yeshetv.pages.dev/",             desc: "AI 短剧在线看",        icon: "link", badge: "NEW" },
        { name: "黄色仓库",      url: "https://hsck-yos.pages.dev/",            desc: "影视资源站",           icon: "link", badge: "NEW" },
        { name: "每日大赛",      url: "https://mrds-ba9.pages.dev/",            desc: "影视资源站",           icon: "link", badge: "NEW" }
      ]
    },
    {
      id: "netdisk",
      title: "我的网盘",
      icon: "☁️",
      open: true,
      links: [
        { name: "云盘 · TG 版",  url: "https://netdisk-tg.xiaomapan.workers.dev/", desc: "Telegram 存储的私人网盘",    icon: "cloud", badge: "NEW" },
        { name: "云盘 · KV 版",  url: "https://netdisk-kv.xiaomapan.workers.dev/", desc: "Cloudflare KV 存储的私人网盘", icon: "cloud" }
      ]
    }
  ]
};