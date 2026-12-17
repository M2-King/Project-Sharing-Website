import { reduceMotion } from './motion';
import { detectOS } from './download';

// App page behaviour: pick the right download, tabs, scroll-spy, screenshots lightbox, QR.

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
  let current = -1;
  const select = (i: number, focus = false) => {
    tabs.forEach((t, k) => {
      t.setAttribute('aria-selected', String(k === i));
      t.tabIndex = k === i ? 0 : -1;
    });
    // The new panel slides in from the side of the tab you came from.
    root.style.setProperty('--dir', current < 0 ? '0' : i > current ? '1' : '-1');
    panels.forEach((p, k) => p.classList.toggle('is-active', k === i));
    current = i;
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
  // Open and close with a shared-element view transition: the thumbnail grows into the
  // lightbox and shrinks back into its place.
  const canVT = !reduceMotion && 'startViewTransition' in document;
  const vt = (update: () => void) =>
    canVT ? (document as any).startViewTransition({ update, types: ['lightbox'] }) : (update(), null);
  const thumbOf = (i: number) => items[i].querySelector<HTMLImageElement>('img');
  const open = async (i: number) => {
    show(i, false);
    try {
      await img.decode();
    } catch {}
    const thumb = thumbOf(index);
    if (thumb) thumb.style.viewTransitionName = 'lb-shot';
    const t = vt(() => {
      if (thumb) thumb.style.viewTransitionName = '';
      img.style.viewTransitionName = 'lb-shot';
      dialog.showModal();
    });
    t?.finished.finally(() => (img.style.viewTransitionName = ''));
    if (!t) img.style.viewTransitionName = '';
  };
  const close = () => {
    if (!dialog.open) return;
    const thumb = thumbOf(index);
    thumb?.closest('li')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    img.style.viewTransitionName = 'lb-shot';
    const t = vt(() => {
      img.style.viewTransitionName = '';
      dialog.close();
      if (thumb) thumb.style.viewTransitionName = 'lb-shot';
    });
    const done = () => thumb && (thumb.style.viewTransitionName = '');
    t ? t.finished.finally(done) : done();
  };
  items.forEach((it, i) => it.addEventListener('click', () => open(i)));
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  dialog.querySelector('[data-lb-close]')!.addEventListener('click', close);
  dialog.querySelector('[data-lb-prev]')!.addEventListener('click', () => show(index - 1));
  dialog.querySelector('[data-lb-next]')!.addEventListener('click', () => show(index + 1));
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });
  const stage = dialog.querySelector<HTMLElement>('[data-lb-stage]')!;
  stage.addEventListener('click', (e) => e.target === stage && close());
  let x0: number | null = null;
  stage.addEventListener('pointerdown', (e) => (x0 = e.clientX));
  stage.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
  });
}

initMenu();
initQr();
initTabs();
initShots();
