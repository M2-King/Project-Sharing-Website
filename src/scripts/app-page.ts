// App page behaviour: pick the right download, tabs, scroll-spy, screenshots lightbox, QR.

type Plat = 'windows' | 'macos' | 'ios' | 'ipados' | 'android' | 'web' | 'linux';
interface DlFile {
  platform: Plat;
  arch: string;
  url: string;
  title: string;
  sub: string;
  kind: 'download' | 'link';
}

function detectOS(): Plat | null {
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

async function isArm(): Promise<boolean> {
  try {
    const d = await (navigator as any).userAgentData?.getHighEntropyValues?.(['architecture']);
    return d?.architecture === 'arm';
  } catch {
    return false;
  }
}

async function pickDownload() {
  const box = document.querySelector<HTMLElement>('[data-download]');
  if (!box) return;
  const files = JSON.parse(box.dataset.download!) as DlFile[];
  const os = detectOS();
  const fallbacks: Record<Plat, Plat[]> = {
    windows: ['windows', 'web'],
    macos: ['macos', 'web'],
    ios: ['ios', 'web'],
    ipados: ['ipados', 'ios', 'web'],
    android: ['android', 'web'],
    linux: ['linux', 'web'],
    web: ['web'],
  };
  let match: DlFile | undefined;
  if (os) {
    for (const p of fallbacks[os]) {
      const candidates = files.filter((f) => f.platform === p);
      if (!candidates.length) continue;
      if (candidates.length > 1 && p === 'windows') {
        const arm = await isArm();
        match = candidates.find((f) => (arm ? /arm/i.test(f.arch) : /x64|amd64|x86_64/i.test(f.arch))) ?? candidates[0];
      } else {
        match = candidates[0];
      }
      break;
    }
  }
  const main = box.querySelector<HTMLAnchorElement>('[data-dl-main]')!;
  const mini = document.querySelector<HTMLAnchorElement>('[data-dl-mini]');
  const apply = (a: HTMLAnchorElement, f: DlFile) => {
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
  };
  if (match) {
    apply(main, match);
    box.querySelector('[data-dl-title]')!.textContent = match.title;
    box.querySelector('[data-dl-sub]')!.textContent = match.sub;
    if (mini) {
      apply(mini, match);
      const zh = document.documentElement.lang.startsWith('zh');
      mini.textContent = match.kind === 'link' ? (zh ? '打开' : 'Open') : zh ? '下载' : 'Download';
    }
  } else if (os) {
    const note = box.querySelector<HTMLElement>('[data-dl-note]');
    if (note) {
      const zh = document.documentElement.lang.startsWith('zh');
      const app = box.dataset.app!;
      const list = box.dataset.platforms!;
      note.textContent = zh ? `${app} 支持 ${list}。请在该设备上打开此页面，或扫码 / 复制链接发送过去。` : `${app} runs on ${list}. Open this page there, or send it with the QR code or link.`;
      note.hidden = false;
    }
  }
}

/* "Other platforms" popover: anchor it under its button on wide screens. */
function initMenu() {
  const menu = document.getElementById('dl-menu');
  const btn = document.querySelector<HTMLElement>('[popovertarget="dl-menu"]');
  if (!menu || !btn) return;
  const place = () => {
    if (matchMedia('(max-width: 640px)').matches) {
      menu.style.top = menu.style.left = '';
      return;
    }
    const r = btn.getBoundingClientRect();
    const w = Math.min(440, innerWidth - 24);
    const h = menu.offsetHeight;
    menu.style.left = `${Math.max(12, Math.min(r.left, innerWidth - w - 12))}px`;
    const below = r.bottom + 8;
    menu.style.top = `${below + h > innerHeight - 12 && r.top - 8 - h > 12 ? r.top - 8 - h : below}px`;
  };
  menu.addEventListener('toggle', (e: any) => e.newState === 'open' && place());
  addEventListener('scroll', () => (menu as any).matches?.(':popover-open') && (menu as any).hidePopover(), { passive: true });
}

function initQr() {
  const dialog = document.querySelector<HTMLDialogElement>('[data-qr-dialog]');
  if (!dialog) return;
  document.querySelectorAll('[data-open-qr]').forEach((b) => b.addEventListener('click', () => dialog.showModal()));
  dialog.querySelector('[data-qr-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => e.target === dialog && dialog.close());
}

/* Install tabs: one platform at a time, starting with the visitor's own. */
function initTabs() {
  const root = document.querySelector<HTMLElement>('[data-install-tabs]');
  if (!root) return;
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const panels = [...root.querySelectorAll<HTMLElement>('[data-panel]')];
  const select = (i: number, focus = false) => {
    tabs.forEach((t, k) => {
      t.setAttribute('aria-selected', String(k === i));
      t.tabIndex = k === i ? 0 : -1;
    });
    panels.forEach((p, k) => p.classList.toggle('is-active', k === i));
    if (focus) tabs[i].focus();
  };
  const os = detectOS();
  const order: (string | null)[] = os === 'ipados' ? ['ipados', 'ios'] : [os];
  let start = 0;
  for (const o of order) {
    const k = tabs.findIndex((t) => t.dataset.platform === o);
    if (k >= 0) {
      start = k;
      break;
    }
  }
  select(start);
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(i));
    t.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') select((i + 1) % tabs.length, true);
      if (e.key === 'ArrowLeft') select((i - 1 + tabs.length) % tabs.length, true);
    });
  });
}

/* Highlight the section in view in the local nav. */
function initSpy() {
  const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-spy]')];
  if (!links.length || !('IntersectionObserver' in window)) return;
  const byId = new Map(links.map((a) => [a.dataset.spy!, a]));
  const visible = new Set<string>();
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id)));
      const current = links.map((a) => a.dataset.spy!).find((id) => visible.has(id));
      links.forEach((a) => a.setAttribute('aria-current', String(a.dataset.spy === current)));
      const active = current && byId.get(current);
      const bar = links[0].closest('ul');
      if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: active ? active.offsetLeft - 16 : 0, behavior: 'smooth' });
    },
    { rootMargin: '-120px 0px -55% 0px' },
  );
  byId.forEach((_, id) => {
    const el = document.getElementById(id);
    if (el) io.observe(el);
  });
}

/* Screenshots: arrow buttons and lightbox. */
function initShots() {
  const wrap = document.querySelector<HTMLElement>('[data-shots]');
  if (!wrap) return;
  const step = () => Math.max(320, wrap.clientWidth * 0.7);
  document.querySelector('[data-shots-prev]')?.addEventListener('click', () => wrap.scrollBy({ left: -step(), behavior: 'smooth' }));
  document.querySelector('[data-shots-next]')?.addEventListener('click', () => wrap.scrollBy({ left: step(), behavior: 'smooth' }));

  const dialog = document.querySelector<HTMLDialogElement>('[data-lightbox-dialog]');
  if (!dialog) return;
  const items = [...document.querySelectorAll<HTMLElement>('[data-lightbox]')];
  const img = dialog.querySelector<HTMLImageElement>('[data-lb-img]')!;
  const count = dialog.querySelector('[data-lb-count]')!;
  const caption = dialog.querySelector('[data-lb-caption]')!;
  let index = 0;
  const pad = (n: number) => String(n).padStart(2, '0');
  const show = (i: number, animate = true) => {
    index = (i + items.length) % items.length;
    const it = items[index];
    const swap = () => {
      img.src = it.dataset.src!;
      img.alt = it.dataset.caption || '';
      count.textContent = `${pad(index + 1)} / ${pad(items.length)}`;
      caption.textContent = it.dataset.caption || '';
      img.classList.remove('is-swapping');
    };
    if (animate && dialog.open) {
      img.classList.add('is-swapping');
      setTimeout(swap, 180);
    } else swap();
  };
  items.forEach((it, i) =>
    it.addEventListener('click', () => {
      show(i, false);
      dialog.showModal();
    }),
  );
  dialog.querySelector('[data-lb-close]')!.addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-lb-prev]')!.addEventListener('click', () => show(index - 1));
  dialog.querySelector('[data-lb-next]')!.addEventListener('click', () => show(index + 1));
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });
  const stage = dialog.querySelector<HTMLElement>('[data-lb-stage]')!;
  stage.addEventListener('click', (e) => e.target === stage && dialog.close());
  let x0: number | null = null;
  stage.addEventListener('pointerdown', (e) => (x0 = e.clientX));
  stage.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
  });
}

pickDownload();
initMenu();
initQr();
initTabs();
initSpy();
initShots();
