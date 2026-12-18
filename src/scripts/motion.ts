// Motion: scroll reveals, text decode, pointer tilt, magnetic buttons, sliding indicators.
// Everything moves with transform/opacity only. With prefers-reduced-motion, all of it is skipped
// and the page is shown in its final state.

export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ───────────── Reveal on scroll ───────────── */
const REVEAL = '.reveal, .rv-mask, .rv-line, .rv-media, .rv-rows, .rv-pop, .rv-swing, .bt, [data-scramble]';

function reveal(el: Element) {
  el.classList.add('is-in');
  if (el.hasAttribute('data-scramble')) scramble(el as HTMLElement);
}

export function initReveal(root: ParentNode = document) {
  const items = root.querySelectorAll<HTMLElement>(REVEAL);
  if (reduceMotion || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          reveal(e.target);
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: '0px 0px -10% 0px', threshold: 0.12 },
  );
  items.forEach((el) => {
    // Elements inside a sequenced intro are started by the page, not by scrolling.
    if (el.closest('[data-intro]')) return;
    io.observe(el);
  });
}

/** Start an intro sequence (the hero): reveal everything inside it now, in order. */
export function playIntro(root: HTMLElement) {
  root.classList.add('intro-go');
  const items = root.querySelectorAll<HTMLElement>(REVEAL);
  if (reduceMotion) {
    items.forEach((el) => el.classList.add('is-in'));
    return;
  }
  items.forEach((el) => {
    const delay = Number(getComputedStyle(el).getPropertyValue('--at') || 0);
    setTimeout(() => reveal(el), delay);
  });
}

/* ───────────── Text decode (D-DIN labels and numbers) ───────────── */
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const CJK = /[\u3000-\u9fff\uff00-\uffef]/;

function scramble(el: HTMLElement) {
  if (el.dataset.scrambled) return;
  el.dataset.scrambled = '1';
  const final = el.textContent ?? '';
  if (reduceMotion || CJK.test(final) || !final.trim()) return;
  // Keep the final text in place (invisible) so the line never changes width.
  const ghost = document.createElement('span');
  ghost.className = 'scr-ghost';
  ghost.textContent = final;
  const live = document.createElement('span');
  live.className = 'scr-live';
  live.setAttribute('aria-hidden', 'true');
  el.textContent = '';
  el.append(ghost, live);
  const duration = Math.min(650, 260 + final.length * 22);
  const start = performance.now();
  const chars = [...final];
  const tick = (now: number) => {
    const p = Math.min(1, (now - start) / duration);
    const settled = Math.floor(p * chars.length * 1.15);
    live.textContent = chars
      .map((c, i) => (i < settled || c === ' ' || /[^A-Za-z0-9]/.test(c) ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]))
      .join('');
    if (p < 1) requestAnimationFrame(tick);
    else {
      el.textContent = final;
    }
  };
  requestAnimationFrame(tick);
}

/* ───────────── Springs for pointer-driven motion ───────────── */
type Spring = { x: number; y: number; vx: number; vy: number; tx: number; ty: number };
function step(s: Spring, k = 0.12, d = 0.72) {
  s.vx = (s.vx + (s.tx - s.x) * k) * d;
  s.vy = (s.vy + (s.ty - s.y) * k) * d;
  s.x += s.vx;
  s.y += s.vy;
  return Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) + Math.abs(s.vx) + Math.abs(s.vy) > 0.001;
}

/* Tilt: [data-tilt="6"] rotates toward the pointer; a .glare child follows it. */
export function initTilt(root: ParentNode = document) {
  if (reduceMotion || !finePointer) return;
  root.querySelectorAll<HTMLElement>('[data-tilt]').forEach((el) => {
    const max = Number(el.dataset.tilt) || 6;
    const glare = el.querySelector<HTMLElement>('.glare');
    const s: Spring = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
    let raf = 0;
    let rect: DOMRect | null = null;
    const loop = () => {
      const moving = step(s, 0.1, 0.7);
      // Tilt toward the pointer: rotate about the axis (-y, x) by an angle that grows with distance.
      const mag = Math.min(1, Math.hypot(s.x, s.y) * 2);
      if (mag < 0.002) {
        el.style.setProperty('--ang', '0deg');
      } else {
        el.style.setProperty('--ax', (-s.y).toFixed(4));
        el.style.setProperty('--ay', s.x.toFixed(4));
        el.style.setProperty('--ang', `${(mag * max).toFixed(3)}deg`);
      }
      if (glare) glare.style.transform = `translate3d(${(s.x * 60).toFixed(2)}%, ${(s.y * 60).toFixed(2)}%, 0)`;
      raf = moving ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    el.addEventListener('pointerenter', () => {
      rect = el.getBoundingClientRect();
      el.classList.add('is-tilting');
    });
    el.addEventListener('pointermove', (e) => {
      rect ??= el.getBoundingClientRect();
      s.tx = (e.clientX - rect.left) / rect.width - 0.5;
      s.ty = (e.clientY - rect.top) / rect.height - 0.5;
      kick();
    });
    el.addEventListener('pointerleave', () => {
      s.tx = 0;
      s.ty = 0;
      rect = null;
      el.classList.remove('is-tilting');
      kick();
    });
  });
}

/* Magnetic: [data-magnetic] buttons lean a few pixels toward the pointer. */
export function initMagnetic(root: ParentNode = document) {
  if (reduceMotion || !finePointer) return;
  root.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    const s: Spring = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
    let raf = 0;
    const loop = () => {
      const moving = step(s, 0.16, 0.68);
      el.style.translate = `${s.x.toFixed(2)}px ${s.y.toFixed(2)}px`;
      raf = moving ? requestAnimationFrame(loop) : 0;
    };
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      s.tx = ((e.clientX - r.left) / r.width - 0.5) * Math.min(14, r.width * 0.06);
      s.ty = ((e.clientY - r.top) / r.height - 0.5) * 8;
      if (!raf) raf = requestAnimationFrame(loop);
    });
    el.addEventListener('pointerleave', () => {
      s.tx = 0;
      s.ty = 0;
      if (!raf) raf = requestAnimationFrame(loop);
    });
  });
}

/* Sliding indicator: one line under a row of tabs/links that glides to the active one. */
export function createIndicator(bar: HTMLElement) {
  let ind = bar.querySelector<HTMLElement>(':scope > .ind');
  if (!ind) {
    ind = document.createElement('span');
    ind.className = 'ind';
    ind.setAttribute('aria-hidden', 'true');
    bar.append(ind);
  }
  bar.classList.add('has-ind');
  let first = true;
  return (target: HTMLElement | null) => {
    if (!target) {
      ind!.style.opacity = '0';
      return;
    }
    const b = bar.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    const x = r.left - b.left + bar.scrollLeft;
    if (first || reduceMotion) ind!.style.transition = 'none';
    ind!.style.opacity = '1';
    ind!.style.transform = `translateX(${x}px) scaleX(${r.width / 100})`;
    if (first) {
      void ind!.offsetWidth;
      ind!.style.transition = '';
      first = false;
    }
  };
}

/* Windows (dialogs with class "sheet") grow out of the control that opened them: the point you
   pressed, or the focused button when opened from the keyboard. Sets --ox/--oy for global.css. */
export function initDialogOrigins() {
  let pressed: { x: number; y: number; t: number } | null = null;
  addEventListener(
    'pointerdown',
    (e) => {
      const el = (e.target as HTMLElement).closest?.('button, a, [role="button"]');
      pressed = el ? { x: e.clientX, y: e.clientY, t: performance.now() } : null;
    },
    { capture: true, passive: true },
  );
  const proto = HTMLDialogElement.prototype;
  const showModal = proto.showModal;
  proto.showModal = function (this: HTMLDialogElement) {
    const from = document.activeElement as HTMLElement | null;
    showModal.call(this);
    if (!this.classList.contains('sheet')) return;
    let x: number | null = null;
    let y: number | null = null;
    if (pressed && performance.now() - pressed.t < 1000) {
      x = pressed.x;
      y = pressed.y;
    } else if (from && from !== document.body && !this.contains(from)) {
      const r = from.getBoundingClientRect();
      x = r.left + r.width / 2;
      y = r.top + r.height / 2;
    }
    if (x === null || y === null) {
      this.style.removeProperty('--ox');
      this.style.removeProperty('--oy');
      return;
    }
    // offsetLeft/Top ignore the starting scale, so this is the window's final position.
    this.style.setProperty('--ox', `${Math.round(x - this.offsetLeft)}px`);
    this.style.setProperty('--oy', `${Math.round(y - this.offsetTop)}px`);
  };
}

/* Chip groups and tabs: one white highlight slides to the selected option, like an iOS
   segmented control. It is a full-size layer clipped to the selected chip, so it never stretches. */
export function initSegmented(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>('.chips').forEach((group) => {
    if (group.classList.contains('has-seg')) return;
    if (!group.querySelector('.chip[aria-pressed], .chip[aria-selected]')) return;
    const hl = document.createElement('span');
    hl.className = 'seg-hl';
    hl.setAttribute('aria-hidden', 'true');
    group.prepend(hl);
    group.classList.add('has-seg');

    const place = (animate: boolean) => {
      const on = group.querySelector<HTMLElement>('.chip[aria-pressed="true"], .chip[aria-selected="true"]');
      if (!on || !on.offsetWidth) {
        hl.style.opacity = '0';
        return;
      }
      const w = group.scrollWidth;
      const h = group.scrollHeight;
      hl.style.width = `${w}px`;
      hl.style.height = `${h}px`;
      const l = on.offsetLeft;
      const t = on.offsetTop;
      const clip = `inset(${t}px ${w - l - on.offsetWidth}px ${h - t - on.offsetHeight}px ${l}px round 999px)`;
      const instant = !animate || reduceMotion || hl.style.opacity !== '1';
      if (instant) hl.style.transition = 'none';
      hl.style.clipPath = clip;
      hl.style.opacity = '1';
      if (instant) {
        void hl.offsetWidth;
        hl.style.transition = '';
      }
    };
    place(false);
    new MutationObserver(() => place(true)).observe(group, { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-selected'] });
    new ResizeObserver(() => place(false)).observe(group);
  });
}

export function initMotion() {
  initReveal();
  initTilt();
  initMagnetic();
  initDialogOrigins();
  initSegmented();
}
