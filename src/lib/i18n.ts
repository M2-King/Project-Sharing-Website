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
  siteDescription: 'Apps and tools by Tim King for Windows, Apple devices, Android and the web. Every version, with checksums.',
  navApps: 'Apps',
  navAbout: 'About',
  search: 'Search',
  searchPlaceholder: 'Search apps',
  searchEmpty: 'No apps match',
  searchHintNav: 'to move',
  searchHintOpen: 'to open',
  searchHintClose: 'to close',
  language: 'Language',
  skip: 'Skip to content',

  heroLabel: 'Tim King — Apps & Projects',
  heroTitle: ['Software I build,', 'shared with friends.'],
  heroIntro: 'Small, focused tools for Windows, Apple devices, Android and the web. Free to download, every version kept, every file checksummed.',
  heroBrowse: 'Browse apps',
  heroLatest: 'Latest',
  statApps: 'Apps',
  statPlatforms: 'Platforms',
  statUpdated: 'Last update',

  latestLabel: 'Latest releases',
  latestTitle: 'Fresh off the build.',
  newBadge: 'New',

  appsLabel: 'All apps',
  appsTitle: 'Everything, in one place.',
  filterAll: 'All',
  filterLabel: 'Filter by platform',
  filterEmpty: 'No apps for this platform yet.',

  status: { stable: 'Stable', beta: 'Beta', experimental: 'Experimental' } as Record<Status, string>,
  template: 'Template',
  templateNote: 'This is a template app. It shows every part of an app page. Copy it with npm run app:new, or delete apps/sample when you no longer need it.',

  allApps: 'All apps',
  version: 'Version',
  released: 'Released',
  size: 'Size',
  platforms: 'Platforms',
  platform: 'Platform',
  statusLabel: 'Status',
  downloadFor: 'Download for',
  open: 'Open',
  openWebApp: 'Open web app',
  download: 'Download',
  otherPlatforms: 'Other platforms',
  allFiles: 'All files in this release',
  notForYou: (app: string, list: string) => `${app} runs on ${list}. Open this page there, or send it to that device.`,
  qr: 'Open on your phone',
  qrHint: 'Scan with your phone camera to open this page.',
  copyLink: 'Copy link',
  copied: 'Copied',
  copy: 'Copy',
  close: 'Close',
  sha: 'SHA-256',
  copySha: 'Copy SHA-256',
  links: 'Links',
  details: 'Details',
  latestVersion: 'Latest version',

  tabOverview: 'Overview',
  tabInstall: 'Install',
  tabChangelog: 'Changelog',
  tabScreenshots: 'Screenshots',
  tabVersions: 'All versions',

  installLabel: 'Install',
  installTitle: 'Up and running in a minute.',
  changelogLabel: 'Changelog',
  changelogTitle: 'What changed.',
  screenshotsLabel: 'Screenshots',
  screenshotsTitle: 'A closer look.',
  versionsLabel: 'All versions',
  versionsTitle: 'Every release, kept.',
  versionsNote: 'Older versions stay available. Check a file with its SHA-256 before you run it.',
  latest: 'Latest',
  files: (n: number) => (n === 1 ? '1 file' : `${n} files`),
  noDocs: 'Nothing here yet.',
  previous: 'Previous',
  next: 'Next',
  verifyTitle: 'Check a download',
  verifyWin: 'Windows (PowerShell)',
  verifyMac: 'macOS / Linux',

  aboutLabel: 'About',
  notFoundLabel: 'Error 404',
  notFoundTitle: 'Lost in orbit.',
  notFoundText: 'This page drifted off. The apps are still where you left them.',
  backHome: 'Back to all apps',
  footerNote: 'Made and shared by Tim King.',
};

type Dict = typeof en;

const zh: Dict = {
  brand: 'Tim King',
  siteTitle: 'Tim King — 应用',
  siteDescription: 'Tim King 制作的应用和工具，支持 Windows、Apple 设备、Android 和网页。保留每个版本，附带校验值。',
  navApps: '应用',
  navAbout: '关于',
  search: '搜索',
  searchPlaceholder: '搜索应用',
  searchEmpty: '没有匹配的应用',
  searchHintNav: '选择',
  searchHintOpen: '打开',
  searchHintClose: '关闭',
  language: '语言',
  skip: '跳到正文',

  heroLabel: 'Tim King — 应用与项目',
  heroTitle: ['我做的软件，', '分享给朋友。'],
  heroIntro: '为 Windows、Apple 设备、Android 和网页打造的小而专注的工具。免费下载，保留每个版本，每个文件都附带校验值。',
  heroBrowse: '浏览应用',
  heroLatest: '最新',
  statApps: '应用',
  statPlatforms: '平台',
  statUpdated: '最近更新',

  latestLabel: '最新发布',
  latestTitle: '刚刚出炉。',
  newBadge: '新',

  appsLabel: '全部应用',
  appsTitle: '所有作品，一处可见。',
  filterAll: '全部',
  filterLabel: '按平台筛选',
  filterEmpty: '这个平台还没有应用。',

  status: { stable: '稳定版', beta: '测试版', experimental: '实验性' },
  template: '模板',
  templateNote: '这是一个模板应用，用来展示应用页面的每个部分。可用 npm run app:new 复制，不需要时删除 apps/sample 即可。',

  allApps: '全部应用',
  version: '版本',
  released: '发布日期',
  size: '大小',
  platforms: '平台',
  platform: '平台',
  statusLabel: '状态',
  downloadFor: '下载',
  open: '打开',
  openWebApp: '打开网页版',
  download: '下载',
  otherPlatforms: '其他平台',
  allFiles: '此版本的全部文件',
  notForYou: (app: string, list: string) => `${app} 支持 ${list}。请在该设备上打开此页面，或把链接发送过去。`,
  qr: '在手机上打开',
  qrHint: '用手机相机扫描，即可打开此页面。',
  copyLink: '复制链接',
  copied: '已复制',
  copy: '复制',
  close: '关闭',
  sha: 'SHA-256',
  copySha: '复制 SHA-256',
  links: '链接',
  details: '详情',
  latestVersion: '最新版本',

  tabOverview: '概览',
  tabInstall: '安装',
  tabChangelog: '更新日志',
  tabScreenshots: '截图',
  tabVersions: '所有版本',

  installLabel: '安装',
  installTitle: '一分钟就能用上。',
  changelogLabel: '更新日志',
  changelogTitle: '改了什么。',
  screenshotsLabel: '截图',
  screenshotsTitle: '近距离看看。',
  versionsLabel: '所有版本',
  versionsTitle: '每个版本都保留着。',
  versionsNote: '旧版本一直可以下载。运行前可以用 SHA-256 校验文件。',
  latest: '最新',
  files: (n: number) => `${n} 个文件`,
  noDocs: '这里暂时还没有内容。',
  previous: '上一张',
  next: '下一张',
  verifyTitle: '校验下载的文件',
  verifyWin: 'Windows（PowerShell）',
  verifyMac: 'macOS / Linux',

  aboutLabel: '关于',
  notFoundLabel: '错误 404',
  notFoundTitle: '迷失在轨道上。',
  notFoundText: '这个页面飘走了。应用都还在原来的地方。',
  backHome: '返回全部应用',
  footerNote: '由 Tim King 制作并分享。',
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
