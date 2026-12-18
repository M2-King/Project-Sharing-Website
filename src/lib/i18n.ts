// UI text for both languages. App content lives in apps/<slug>/*.md.
import type { Localized, Platform, Status } from './schema';

export const LANGS = ['en', 'zh'] as const;
export type Lang = (typeof LANGS)[number];

export const HTML_LANG: Record<Lang, string> = { en: 'en', zh: 'zh-CN' };

/** "/apps/cguard" → "/zh/apps/cguard" */
export function localePath(lang: Lang, p: string): string {
  const clean = p === '/' ? '' : p.replace(/\/$/, '');
  if (lang === 'en') return clean || '/';
  return `/zh${clean}`;
}

/** Strip a /zh prefix: "/zh/apps/x" → "/apps/x" */
export function basePath(p: string): string {
  return p.replace(/^\/zh(?=\/|$)/, '') || '/';
}

export function pick(value: Localized | undefined, lang: Lang): string {
  if (value === undefined) return '';
  if (typeof value === 'string') return value;
  return (lang === 'zh' && value.zh) || value.en;
}

export const PLATFORM_LABEL: Record<Platform, string> = {
  windows: 'Windows',
  macos: 'macOS',
  ios: 'iOS',
  ipados: 'iPadOS',
  android: 'Android',
  web: 'Web',
  linux: 'Linux',
};

const en = {
  brand: 'Tim King',
  siteTitle: 'Tim King — Apps',
  siteDescription: 'Apps by Tim King for Windows, Apple devices, Android and the web. Free downloads, every version kept, SHA-256 for every file.',
  navApps: 'Apps',
  navReleases: 'Releases',
  navAbout: 'About',
  search: 'Search',
  searchPlaceholder: 'Search apps',
  searchEmpty: 'No apps match',
  searchHintNav: 'move',
  searchHintOpen: 'open',
  searchHintClose: 'close',
  language: 'Language',
  skip: 'Skip to content',

  heroKicker: 'Apps & projects',
  heroIntro: 'Apps I make for Windows, Apple devices, Android and the web. Free to download, and every past version stays here.',
  heroLatest: 'Latest release',
  platformCount: (n: number) => `${n} ${n === 1 ? 'platform' : 'platforms'}`,
  kickerLatest: (name: string, v: string) => `Latest: ${name} ${v}`,
  heroCount: (n: number) => (n === 1 ? '1 app' : `${n} apps`),

  appsTitle: 'Apps',
  filterAll: 'All',
  filterLabel: 'Filter by platform',
  filterEmpty: 'No apps for this platform yet.',
  releasesTitle: 'Releases',
  colDate: 'Date',
  colApp: 'App',
  colVersion: 'Version',
  colNotes: 'Notes',

  status: { stable: 'Stable', beta: 'Beta', experimental: 'Experimental' } as Record<Status, string>,
  template: 'Template',
  templateNote: 'Template app. Not listed on the site, only reachable by this link. Copy the folder apps/sample to start a new app, or delete it.',

  allApps: 'All apps',
  version: 'Version',
  released: 'Released',
  size: 'Size',
  platforms: 'Platforms',
  platform: 'Platform',
  requires: 'Requires',
  price: 'Price',
  free: 'Free',
  statusLabel: 'Status',
  downloadFor: 'Download for',
  open: 'Open',
  openWebApp: 'Open web app',
  download: 'Download',
  otherPlatforms: 'Other platforms',
  allFiles: 'All files',
  qr: 'QR code',
  qrTitle: 'Open on your phone',
  qrHint: 'Point your phone camera at the code to open this page.',
  copyLink: 'Copy link',
  copied: 'Copied',
  copy: 'Copy',
  close: 'Close',
  sha: 'SHA-256',
  copySha: 'Copy SHA-256',
  links: 'Links',

  tabOverview: 'Overview',
  tabScreenshots: 'Screenshots',
  tabInstall: 'Install',
  tabChangelog: 'Changelog',
  tabVersions: 'All versions',

  latest: 'Latest',
  files: (n: number) => (n === 1 ? '1 file' : `${n} files`),
  noDocs: 'Nothing here yet.',
  previous: 'Previous',
  next: 'Next',
  verifyTitle: 'Check a download',
  verifyWin: 'Windows (PowerShell)',
  verifyMac: 'macOS / Linux',
  olderVersions: (n: number) => `Show ${n} older ${n === 1 ? 'version' : 'versions'}`,

  home: 'Home',
  library: 'Apps',
  libraryEmpty: 'No apps for this platform yet.',
  findPlaceholder: 'What do you want to download?',
  developer: 'Developer',
  statLine: (apps: number, platforms: number) => `${apps} ${apps === 1 ? 'app' : 'apps'} · ${platforms} ${platforms === 1 ? 'platform' : 'platforms'}`,
  downloadLatest: (name: string, v: string) => `Download ${name} ${v}`,
  showAll: 'Show all',
  latestReleases: 'Latest releases',
  moreBy: 'More by Tim King',
  appType: (p: string) => `${p} app`,
  appTypeMulti: 'App',
  colFile: 'File',
  colPlatform: 'Platform',
  colSize: 'Size',
  colReleased: 'Released',
  versionGroup: (v: string) => `Version ${v}`,
  aboutCard: 'I build small, focused apps and share them here for friends. Every version stays available.',
  readMore: 'More about me',
  copyright: (y: number) => `© ${y} Tim King`,
  statement: 'Apps for Windows, Apple devices, Android and the web',
  browseApps: 'Browse apps',
  scrollHint: 'Scroll',
  details: 'Details',
  hello: 'Hi, I’m Tim',
  sectionsLabel: 'On this page',
  aboutTitle: 'About',
  notFoundTitle: 'Page not found',
  notFoundText: 'The page you asked for is not here. It may have moved.',
  backHome: 'All apps',
  aboutPageTitle: 'About',
  aboutDescription: 'Who makes these apps, how to install them safely, and where to report a bug.',
  statApps: 'Apps',
  statPlatforms: 'Platforms',
  statVersions: 'Versions',
  statSince: 'Sharing since',
  theApps: 'The apps',
  sayHello: 'Say hello',
  contactGithub: 'GitHub',
  contactEmail: 'Email',
  searchApps: 'Search apps',
  feedback: 'Feedback',
  feedbackTitle: 'Send feedback',
  feedbackIntro: 'Found a bug or have an idea? It goes straight to my phone.',
  feedbackApp: 'About',
  feedbackGeneral: 'This website / something else',
  feedbackMessage: 'Message',
  feedbackMessagePh: 'What happened? Which device and version?',
  feedbackContact: 'Your name or contact (optional)',
  feedbackContactPh: 'So I can reply: name, WeChat, email…',
  feedbackSend: 'Send',
  feedbackSending: 'Sending…',
  feedbackDone: 'Sent',
  feedbackSent: 'Sent. Thank you, I’ll take a look soon.',
  feedbackError: 'Couldn’t send. Please try again in a minute.',
  feedbackTooMany: 'Too many messages at once. Please wait a minute.',
  feedbackOff: 'Feedback isn’t switched on yet.',
  feedbackShort: 'Please write a little more.',
  reportTitle: 'Something not working?',
  reportText: 'Tell me what happened. It reaches my phone right away.',
};

type Dict = typeof en;

const zh: Dict = {
  brand: 'Tim King',
  siteTitle: 'Tim King — 应用',
  siteDescription: 'Tim King 制作的应用，支持 Windows、Apple 设备、Android 和网页。免费下载，保留每个版本，每个文件附 SHA-256。',
  navApps: '应用',
  navReleases: '发布记录',
  navAbout: '关于',
  search: '搜索',
  searchPlaceholder: '搜索应用',
  searchEmpty: '没有匹配的应用',
  searchHintNav: '选择',
  searchHintOpen: '打开',
  searchHintClose: '关闭',
  language: '语言',
  skip: '跳到正文',

  heroKicker: '应用与项目',
  heroIntro: '这里是我为 Windows、Apple 设备、Android 和网页做的应用。免费下载，旧版本也一直保留。',
  heroLatest: '最新发布',
  platformCount: (n: number) => `${n} 个平台`,
  kickerLatest: (name: string, v: string) => `最新 ${name} ${v}`,
  heroCount: (n: number) => `${n} 个应用`,

  appsTitle: '应用',
  filterAll: '全部',
  filterLabel: '按平台筛选',
  filterEmpty: '这个平台还没有应用。',
  releasesTitle: '发布记录',
  colDate: '日期',
  colApp: '应用',
  colVersion: '版本',
  colNotes: '说明',

  status: { stable: '稳定版', beta: '测试版', experimental: '实验版' },
  template: '模板',
  templateNote: '模板应用。不会出现在网站列表里，只能通过这个链接打开。复制 apps/sample 文件夹即可开始一个新应用，不需要时可以删除。',

  allApps: '全部应用',
  version: '版本',
  released: '发布日期',
  size: '大小',
  platforms: '平台',
  platform: '平台',
  requires: '系统要求',
  price: '价格',
  free: '免费',
  statusLabel: '状态',
  downloadFor: '下载',
  open: '打开',
  openWebApp: '打开网页版',
  download: '下载',
  otherPlatforms: '其他平台',
  allFiles: '全部文件',
  qr: '二维码',
  qrTitle: '在手机上打开',
  qrHint: '用手机相机扫一扫，就能打开这个页面。',
  copyLink: '复制链接',
  copied: '已复制',
  copy: '复制',
  close: '关闭',
  sha: 'SHA-256',
  copySha: '复制 SHA-256',
  links: '链接',

  tabOverview: '概览',
  tabScreenshots: '截图',
  tabInstall: '安装',
  tabChangelog: '更新日志',
  tabVersions: '所有版本',

  latest: '最新',
  files: (n: number) => `${n} 个文件`,
  noDocs: '这里暂时还没有内容。',
  previous: '上一张',
  next: '下一张',
  verifyTitle: '校验下载的文件',
  verifyWin: 'Windows（PowerShell）',
  verifyMac: 'macOS / Linux',
  olderVersions: (n: number) => `显示更早的 ${n} 个版本`,

  home: '首页',
  library: '应用',
  libraryEmpty: '这个平台还没有应用。',
  findPlaceholder: '想下载什么？',
  developer: '开发者',
  statLine: (apps: number, platforms: number) => `${apps} 个应用 · ${platforms} 个平台`,
  downloadLatest: (name: string, v: string) => `下载 ${name} ${v}`,
  showAll: '显示全部',
  latestReleases: '最新发布',
  moreBy: 'Tim King 的更多应用',
  appType: (p: string) => `${p} 应用`,
  appTypeMulti: '应用',
  colFile: '文件',
  colPlatform: '平台',
  colSize: '大小',
  colReleased: '发布日期',
  versionGroup: (v: string) => `版本 ${v}`,
  aboutCard: '我会做一些小而专注的应用，放在这里分享给朋友。每个版本都会保留。',
  readMore: '了解更多',
  copyright: (y: number) => `© ${y} Tim King`,
  statement: '为 Windows、Apple、Android 和网页而做',
  browseApps: '浏览应用',
  scrollHint: '向下滚动',
  details: '详情',
  hello: '你好，我是 Tim',
  sectionsLabel: '本页内容',
  aboutTitle: '关于',
  notFoundTitle: '页面不存在',
  notFoundText: '你要找的页面不在这里，可能已经搬走了。',
  backHome: '全部应用',
  aboutPageTitle: '关于',
  aboutDescription: '谁在做这些应用、如何安全安装，以及在哪里反馈问题。',
  statApps: '应用',
  statPlatforms: '平台',
  statVersions: '版本',
  statSince: '首次发布',
  theApps: '所有应用',
  sayHello: '联系我',
  contactGithub: 'GitHub',
  contactEmail: '邮箱',
  searchApps: '搜索应用',
  feedback: '反馈',
  feedbackTitle: '发送反馈',
  feedbackIntro: '发现问题或有想法？消息会直接推送到我的手机。',
  feedbackApp: '关于',
  feedbackGeneral: '这个网站 / 其他',
  feedbackMessage: '内容',
  feedbackMessagePh: '发生了什么？用的是什么设备和版本？',
  feedbackContact: '你的名字或联系方式（可选）',
  feedbackContactPh: '方便我回复：名字、微信、邮箱…',
  feedbackSend: '发送',
  feedbackSending: '发送中…',
  feedbackDone: '已发送',
  feedbackSent: '已发送，谢谢！我会尽快看。',
  feedbackError: '发送失败，请过一会儿再试。',
  feedbackTooMany: '短时间内发得太多了，请等一分钟。',
  feedbackOff: '反馈功能还没开启。',
  feedbackShort: '请多写几个字。',
  reportTitle: '遇到问题？',
  reportText: '告诉我发生了什么，消息会马上推送到我的手机。',
};

export const t: Record<Lang, Dict> = { en, zh };

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-12-17" → "17 Dec 2026" / "2026年12月17日" */
export function formatDate(iso: string, lang: Lang): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (lang === 'zh') return `${y}年${m}月${d}日`;
  return `${d} ${MONTHS_EN[m - 1]} ${y}`;
}

export function formatSize(bytes: number | undefined): string {
  if (!bytes) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let n = bytes;
  while (n >= 1000 && i < units.length - 1) {
    n /= 1000;
    i++;
  }
  return `${n >= 100 || i === 0 ? Math.round(n) : n.toFixed(1)} ${units[i]}`;
}
