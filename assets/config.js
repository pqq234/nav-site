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
    name: "轻舟导航",
    avatar: "assets/avatar.svg",
    tagline: "请收藏本页域名，永不迷路",
    description: "轻舟导航 —— 一个干净好用的个人网址导航，收录常用工具、影音娱乐与学习资源。",
    updated: "2026-12-31",
    copyright: "轻舟",
    footerNote: "本站为纯静态页面，托管于 Cloudflare Pages"
  },

  /* ---------- 2. 顶部滚动公告 ---------- */
  notice: {
    enabled: true,
    text: "🎉 本站已全新改版，所有链接均已校对，欢迎收藏并分享给朋友～",
    url: ""
  },

  /* ---------- 3. 社交按钮（头像下方，2 列 / 4 列自适应） ---------- */
  socials: [
    { name: "TG 频道", url: "https://t.me/+0mcof7fOiFMwY2Q1", icon: "tg" },
    { name: "TG 群聊", url: "https://t.me/+_4Ti7KzldqljODM1", icon: "tg" },
    { name: "GitHub", url: "https://github.com/pqq234", icon: "github" },
    { name: "我的博客", url: "https://moji-notes-ew3.pages.dev/", icon: "globe" }
  ],

  /* ---------- 4. 分类与链接 ---------- */
  groups: [
    {
      id: "tools",
      title: "常用工具",
      icon: "🧰",
      open: true,
      links: [
        { name: "GitHub", url: "https://github.com/", desc: "代码托管与开源社区", icon: "github", badge: "推荐" },
        { name: "Cloudflare", url: "https://dash.cloudflare.com/", desc: "域名与 Pages 控制台", icon: "cloud", badge: "" },
        { name: "开源软件商店", url: "https://git.hiwiki.org/zh-CN", desc: "GitHub 开源软件聚合", icon: "link", badge: "NEW" },
        { name: "APK 搜索器", url: "https://apk.pixcat.cn/", desc: "多来源安卓应用搜索下载", icon: "link", badge: "NEW" },
        { name: "Cloud Mail", url: "https://qrf.ccwu.cc/", desc: "云端邮箱登录", icon: "mail", badge: "NEW" },
        { name: "裤佬jsnzkpg", url: "https://jsnzkpg.com/", desc: "裤佬个人博客站点", icon: "globe", badge: "NEW" },
        { name: "不死鸟资源合集", url: "https://b.oe.do/", desc: "不死鸟资源合集导航", icon: "link", badge: "NEW" },
        { name: "4275 云文件中转", url: "https://4275.com/", desc: "极速云文件中转站", icon: "cloud", badge: "NEW" },
        { name: "个人导航", url: "https://sp.jierry.ccwu.cc/", desc: "sp.jierry 个人导航站", icon: "link", badge: "NEW" },
        { name: "cmliussss 博客", url: "https://blog.cmliussss.com/", desc: "VPS / Cloudflare 折腾教程与技术博客", icon: "globe", badge: "NEW" },
        { name: "CF Mailbox 邮箱", url: "https://mail.adcv-mail.ccwu.cc/", desc: "自建 CF Mailbox 网页邮箱", icon: "mail", badge: "NEW" }
      ]
    },
    {
      id: "media",
      title: "影音娱乐",
      icon: "🎬",
      open: false,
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
        { name: "宝宝巴士", url: "https://tmd.920410.xyz/", desc: "宝宝巴士HTML订阅", icon: "tg", badge: "" },
        { name: "聚合楼凤", url: "https://jhlf-web.pages.dev/", desc: "楼凤性息", icon: "book", badge: "" },
        { name: "EDT 管理后台", url: "https://edt.adcv.ccwu.cc/admin", desc: "edgetunnel 节点后台 · 配置与订阅管理", icon: "link", badge: "NEW" },
        { name: "TG 电报代理后台", url: "https://tg-proxy-adcv.pages.dev/admin", desc: "CF 电报 WEB 代理 · 密钥与流量统计后台", icon: "tg", badge: "NEW" }
      ]
    },
    {
      id: "mine",
      title: "我的站点",
      icon: "🔗",
      open: false,
      locked: true, /* 🔒 已加密：链接以密文保存，前台输密码后用 PBKDF2-SHA256 + AES-256-GCM 解密 */
      cipher: { v: 1, kdf: "PBKDF2-SHA256", iter: 150000, salt: "XMMM3eegqSOLeAPdpZ7HKQ==", iv: "V554T/jYdFQiXxhI", data: "5wrzc3bud2MomP6ufPG21UrKUJurvd2/M/4gXwipAUo4MIAbg3cVoILtU3xS52Y1+Yxwf3keMluE9kzsL9xUM/3jOs/fn5y+yDraAPM+n7ckBmOlgTfNAkB2kcjvSKpl2osL0e4ZfAJRsXMy+DSrxF1sCzC4bwUjoPDFPERPSporM2vcZOrLuM5Z3ZBKhFTaZlCCVnIAFP3kcpumHXE9Ku0qZOKK9rL521FJoOqhRuY0JfIY5jwLipKkAkwJvEHi21aOuOoIlXL6kPQwbhwsO5sRI8ox2qBddGYYt06BT5G0l1XPpDs/XBUIJkoYOIIdwWS0l8LAx0MS5Xod7jwWxuEvYrhpBLV5eRbgnfv7bc/JO0l5uK7xAIb/3P857PBkvV9xu5LA" },
      links: []
    },
    {
      id: "netdisk",
      title: "我的网盘",
      icon: "☁️",
      open: false,
      links: [
        { name: "云盘 · TG 版", url: "https://netdisk-tg-pages.pages.dev/", desc: "Telegram 存储的私人网盘", icon: "cloud", badge: "NEW" },
        { name: "云盘 · KV 版", url: "https://netdisk-kv-pages.pages.dev/", desc: "Cloudflare KV 存储的私人网盘", icon: "cloud", badge: "" }
      ]
    }
  ]
};
