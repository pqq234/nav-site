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
        { name: "开源软件商店",  url: "https://git.hiwiki.org/zh-CN",   desc: "GitHub 开源软件聚合", icon: "link", badge: "NEW" },
        { name: "APK 搜索器",    url: "https://apk.pixcat.cn/",         desc: "多来源安卓应用搜索下载", icon: "link", badge: "NEW" },
        { name: "Cloud Mail",    url: "https://stymei.cc.cd/login",     desc: "云端邮箱登录",         icon: "mail", badge: "NEW" },
        { name: "jsnzkpg",       url: "https://jsnzkpg.com/",           desc: "个人博客站点",         icon: "globe", badge: "NEW" },
        { name: "资源合集",      url: "https://b.oe.do/",               desc: "资源合集导航",         icon: "link", badge: "NEW" },
        { name: "4275 云文件中转", url: "https://4275.com/",             desc: "极速云文件中转站",     icon: "cloud", badge: "NEW" },
        { name: "个人导航",      url: "https://sp.jierry.ccwu.cc/",     desc: "sp.jierry 个人导航站", icon: "link", badge: "NEW" },
        { name: "cmliussss 博客", url: "https://blog.cmliussss.com/",    desc: "VPS / Cloudflare 折腾教程与技术博客", icon: "globe", badge: "NEW" },
        { name: "CF Mailbox 邮箱", url: "https://mail.adcv-mail.ccwu.cc/", desc: "自建 CF Mailbox 网页邮箱", icon: "mail", badge: "NEW" }
      ]
    },
    {
      id: "media",
      title: "影音娱乐",
      icon: "🎬",
      open: true,
      links: [
        { name: "FongMi 下载中心", url: "https://githubxz.pages.dev/", desc: "FongMi 系列版本下载", icon: "download", badge: "NEW" },
        { name: "WebHomeTV", url: "https://github.com/webhtv/webhtv", desc: "基于 FongMi 二次开发，支持 WebHome 自定义首页", icon: "github", badge: "NEW" },
        { name: "WebHomeTV · 改版", url: "https://github.com/Silent1566/webhtv", desc: "基于鱼佬 WebHomeTV 二次开发，支持 TMDB 海报", icon: "github", badge: "NEW" },
        { name: "Koreplay", url: "https://ingriddaleusag-dotcom.github.io/Koreplay-site/#download", desc: "Koreplay 下载", icon: "download", badge: "NEW" },
        { name: "MisaTV", url: "https://github.com/yagami-hue/MisaTV", desc: "GitHub 开源项目", icon: "github", badge: "NEW" },
        { name: "YUMILO-WINDOWS", url: "https://github.com/LLL198/YUMILO-WINDOWS", desc: "GitHub 开源项目", icon: "github", badge: "NEW" },
        { name: "LaiCuiBa", url: "https://github.com/zhujinrun/LaiCuiBa", desc: "GitHub 开源项目", icon: "github", badge: "NEW" },
        { name: "HGhubX", url: "https://github.com/zxsos/HGhubX", desc: "GitHub 开源项目", icon: "github", badge: "NEW" },
        { name: "AvPlay", url: "https://www.javrocket.top/", desc: "观影 APP 下载", icon: "link", badge: "NEW" },
        { name: "fqapp1", url: "https://github.com/duongden/fqapp1", desc: "小说/短剧/漫剧/听书/漫画聚合客户端", icon: "github", badge: "NEW" },
        { name: "MyDouyin", url: "https://github.com/margbug01/MyDouyin", desc: "开源抖音桌面客户端 · 红果短剧电脑版", icon: "github", badge: "NEW" },
        { name: "SPlayer 音乐", url: "https://music.zrfme.com/#/", desc: "在线音乐播放器", icon: "star", badge: "NEW" }
      ]
    },
    {
      id: "learn",
      title: "学习与阅读",
      icon: "📚",
      open: false,
      links: [
        { name: "TVBox 接口备份", url: "https://lubin776.github.io/tvbox-api-backup/", desc: "海量接口搬运备份", icon: "book", badge: "NEW" },
        { name: "源仓库", url: "https://yckceo.vip/", desc: "开源阅读书源 · TVBox 接口地址发布页", icon: "book", badge: "NEW" },
        { name: "EDT 管理后台", url: "https://edt.adcv.ccwu.cc/admin", desc: "edgetunnel 节点后台 · 配置与订阅管理", icon: "link", badge: "NEW" }
      ]
    },
    {
      id: "mine",
      title: "我的站点",
      icon: "🔗",
      open: false,
      locked: true, /* 🔒 已加密：链接以密文保存，前台输密码后用 PBKDF2-SHA256 + AES-256-GCM 解密 */
      cipher: { v: 1, kdf: "PBKDF2-SHA256", iter: 150000, salt: "uYbxdRbrmFnkAd4xH3x7GQ==", iv: "5NWM12sAi+FpnuN/", data: "ReMMaVjGwaAvVE330CHo91dZv8C1gZGM4mKX3A76VVwPIX0XLmvAJSnUjowd4ss5fdKGDGRlnJgOWsBfFaYTBiJ21xR6ZZ1l4qFi7xc27sATj/PscrrdepyyYLqtKi+3ILPOBLLhLIrYcM35PXpr9D9hEVaH5f2n53Egst3+J5KKVhoz/2otD6qGKKsYECLvZfpIAahJzZWWtpwK33SnEfVgJcu3i3Tik8f7YaZFsT1J/aKdRrfiRt7e/3rF0jLxOhvIwHpcn2SRzOlLCuQ81AslcILDbtGrGapmzlDA/YVX9gcH6qEyDwcF7/niDA9b4+SfJVpOvh7xJKSy9e3+thRyVeJztLLkrUf1wh2LdFQrnwa32+xutc093mNrxHBYZ40msWcPgMDFQPxvyqRY8nOHT9DCQJRBuuQui40q3CvEBOe/hQiRMvUb8rjhJWbdZUiaCdnI5Q6zbHma11Zpo+cHb8dzEe0VPE/KbhxBsAiCPW2q8gToNI/0RKULyb1WqL7mfFXDbYk1IpQJXneA6p4a2yBu8b4zvQ2ipEQLrzjLCqFqOxXHvhzzT9ja4oKGxTKCALKwC3tZWcxXHjt9y4SlPeyoTnjxHRUQLrVHJ0er5in4slVbDY13OlUoyywVeBiSo5qOuuwkP43MjWqKT/95aecS80uXxYtYbfEcBnP6/dEiGx2DiaAfm3RC2Hy2kWUUhVvqQQl19ajVs+ChQWoqEoO2GM4zTOJJYhIJaH7SAwvnUGPbB3bDchQ4M8f7si8bWcB58KRVZEtCxtToFu+8itrTyf+FBv6ltkk3BxyzZWFwBC+6ZbcxwyprwCFGvILYySXPt0BcIVB/+ggFez85a4DbD2JvSfrSoqH/3paKIBHI4osNkm6S0R4ak9W8m4G91tmLstbue9/R3zYXMal0cbiOzhmxIrHeCCj3ad0jA1MlvvXxgviV35aoCLRQ5JziY7fNPCLkkMdC+oWMch4LD0BPXJnDdghOVn1YH2TnaH0u18EwLrbaFQG5Uof9lD83B7qL/zM2FK5zSZzOO5nMArrBJgKJ1vjXw1pB8ngL5rritVzcE5oj4uNf7DbMIzdPeFdGMp6nvb+fYu1ONreAv0DTY6F9j1pgpedH2gZ1N4mH6rXV" },
      links: []
    },
    {
      id: "netdisk",
      title: "我的网盘",
      icon: "☁️",
      open: true,
      links: [
        { name: "云盘 · TG 版",  url: "https://netdisk-tg-pages.pages.dev/", desc: "Telegram 存储的私人网盘",    icon: "cloud", badge: "NEW" },
        { name: "云盘 · KV 版",  url: "https://netdisk-kv-pages.pages.dev/", desc: "Cloudflare KV 存储的私人网盘", icon: "cloud" }
      ]
    }
  ]
};