// Point every download button at the right file for the visitor's device.
// A box is any element with data-download='[files…]'; inside it (or on it) the link is [data-dl-main].

export type Plat = 'windows' | 'macos' | 'ios' | 'ipados' | 'android' | 'web' | 'linux';
export interface DlFile {
  platform: Plat;
  arch: string;
  url: string;
  title: string;
  sub: string;
  kind: 'download' | 'link';
}

export function detectOS(): Plat | null {
  const ua = navigator.userAgent;
  const p = (navigator as any).userAgentData?.platform || navigator.platform || '';
  if (/android/i.test(ua)) return 'android';
  if (/iPad/.test(ua) || (/Mac/.test(p) && navigator.maxTouchPoints > 1)) return 'ipados';
  if (/iPhone|iPod/.test(ua)) return 'ios';
  if (/Win/i.test(p) || /Windows/.test(ua)) return 'windows';
  if (/Mac/i.test(p)) return 'macos';
  if (/Linux|CrOS/i.test(p)) return 'linux';
  return null;
}

const FALLBACK: Record<Plat, Plat[]> = {
  windows: ['windows', 'web'],
  macos: ['macos', 'web'],
  ios: ['ios', 'web'],
  ipados: ['ipados', 'ios', 'web'],
  android: ['android', 'web'],
  linux: ['linux', 'web'],
  web: ['web'],
};

let armPromise: Promise<boolean> | null = null;
function isArm(): Promise<boolean> {
  armPromise ??= (async () => {
    try {
      const d = await (navigator as any).userAgentData?.getHighEntropyValues?.(['architecture']);
      return d?.architecture === 'arm';
    } catch {
      return false;
    }
  })();
  return armPromise;
}

export async function pickFile(files: DlFile[]): Promise<DlFile | undefined> {
  const os = detectOS();
  if (!os) return undefined;
  for (const p of FALLBACK[os]) {
    const candidates = files.filter((f) => f.platform === p);
    if (!candidates.length) continue;
    if (candidates.length > 1 && p === 'windows') {
      const arm = await isArm();
      return candidates.find((f) => (arm ? /arm/i.test(f.arch) : /x64|amd64|x86_64/i.test(f.arch))) ?? candidates[0];
    }
    return candidates[0];
  }
  return undefined;
}

function point(a: HTMLAnchorElement, f: DlFile) {
  a.href = f.url;
  a.classList.toggle('is-link', f.kind === 'link');
  if (f.kind === 'download') {
    a.setAttribute('download', '');
    a.removeAttribute('target');
  } else {
    a.removeAttribute('download');
    a.target = '_blank';
    a.rel = 'noopener';
  }
}

export async function initDownloads(root: ParentNode = document) {
  const boxes = root.querySelectorAll<HTMLElement>('[data-download]');
  for (const box of boxes) {
    const files = JSON.parse(box.dataset.download!) as DlFile[];
    const match = await pickFile(files);
    const links = box.matches('[data-dl-main]') ? [box as HTMLAnchorElement] : [...box.querySelectorAll<HTMLAnchorElement>('[data-dl-main]')];
    if (match) {
      links.forEach((a) => {
        point(a, match);
        const prefix = a.dataset.dlPrefix;
        if (prefix !== undefined) {
          const label = prefix ? `${prefix}: ${match.title}` : match.title;
          a.setAttribute('aria-label', label);
          a.title = label;
        }
      });
      box.querySelectorAll('[data-dl-title]').forEach((el) => (el.textContent = match.title));
      box.querySelectorAll('[data-dl-sub]').forEach((el) => (el.textContent = match.sub));
    } else if (detectOS()) {
      const note = box.querySelector<HTMLElement>('[data-dl-note]');
      if (note) {
        const zh = document.documentElement.lang.startsWith('zh');
        const app = box.dataset.app ?? '';
        const list = box.dataset.platforms ?? '';
        note.textContent = zh ? `${app} 支持 ${list}。请在该设备上打开此页面，或扫码 / 复制链接发送过去。` : `${app} runs on ${list}. Open this page there, or send it with the QR code or link.`;
        note.hidden = false;
      }
    }
  }
}
