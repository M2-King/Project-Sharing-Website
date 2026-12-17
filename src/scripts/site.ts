// Site-wide behaviour. Small on purpose: the pages work without it.

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Reveal on scroll */
function initReveal() {
  const items = document.querySelectorAll<HTMLElement>('.reveal:not(.is-in)');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  );
  items.forEach((el) => io.observe(el));
}

/* Copy buttons: [data-copy="text"] and code blocks */
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
}
function flash(btn: HTMLElement) {
  btn.classList.add('is-copied');
  const label = btn.querySelector<HTMLElement>('[data-copy-label]') ?? (btn.hasAttribute('data-copy-code') ? btn : null);
  const before = label?.textContent;
  const done = document.documentElement.lang.startsWith('zh') ? '已复制' : 'Copied';
  if (label) label.textContent = done;
  setTimeout(() => {
    btn.classList.remove('is-copied');
    if (label && before) label.textContent = before;
  }, 1600);
}
document.addEventListener('click', (e) => {
  const target = e.target as HTMLElement;
  const btn = target.closest<HTMLElement>('[data-copy], [data-copy-code]');
  if (!btn) return;
  const text = btn.hasAttribute('data-copy-code')
    ? btn.parentElement?.querySelector('pre')?.innerText ?? ''
    : btn.dataset.copy === 'url'
      ? location.href.split('#')[0]
      : btn.dataset.copy ?? '';
  copyText(text.trim()).then(() => flash(btn));
});

/* Remember the language the visitor picks */
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLElement>('[data-set-lang]');
  if (a) {
    try {
      localStorage.setItem('lang', a.dataset.setLang!);
    } catch {}
  }
});

/* ⌘K / Ctrl+K search */
interface SearchApp {
  slug: string;
  name: string;
  tagline: string;
  alt: string;
  version: string;
  icon: string;
}
function initSearch() {
  const dialog = document.getElementById('search') as HTMLDialogElement | null;
  const input = document.getElementById('search-input') as HTMLInputElement | null;
  const list = document.getElementById('search-results');
  const dataEl = document.getElementById('search-data');
  if (!dialog || !input || !list || !dataEl) return;
  const data = JSON.parse(dataEl.textContent || '{}') as { base: string; empty: string; apps: SearchApp[] };
  let active = 0;
  let results: SearchApp[] = data.apps;

  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  document.querySelectorAll('[data-kbd-mod]').forEach((el) => (el.textContent = isMac ? '⌘K' : 'Ctrl K'));

  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

  function render() {
    const q = input!.value.trim().toLowerCase();
    results = !q
      ? data.apps
      : data.apps
          .map((a) => {
            const name = a.name.toLowerCase();
            const score = name.startsWith(q) ? 3 : name.includes(q) ? 2 : (a.tagline + ' ' + a.alt).toLowerCase().includes(q) ? 1 : 0;
            return { a, score };
          })
          .filter((x) => x.score > 0)
          .sort((x, y) => y.score - x.score)
          .map((x) => x.a);
    active = Math.min(active, Math.max(results.length - 1, 0));
    list!.innerHTML = results.length
      ? results
          .map(
            (a, i) => `<li role="option" id="sr-${i}" aria-selected="${i === active}">
              <a href="${data.base}/${a.slug}" tabindex="-1">
                <img src="${a.icon}" alt="" width="40" height="40">
                <span class="sr-text"><span class="sr-name">${esc(a.name)}</span><br><span class="sr-tag">${esc(a.tagline)}</span></span>
                <span class="sr-ver num">v${esc(a.version)}</span>
              </a></li>`,
          )
          .join('')
      : `<li class="sr-empty">${esc(data.empty)} “${esc(input!.value.trim())}”</li>`;
    input!.setAttribute('aria-activedescendant', results.length ? `sr-${active}` : '');
  }

  function open() {
    if (dialog!.open) return;
    input!.value = '';
    active = 0;
    render();
    dialog!.showModal();
    input!.focus();
  }
  function move(d: number) {
    if (!results.length) return;
    active = (active + d + results.length) % results.length;
    list!.querySelectorAll('[role="option"]').forEach((li, i) => li.setAttribute('aria-selected', String(i === active)));
    list!.querySelector(`#sr-${active}`)?.scrollIntoView({ block: 'nearest' });
    input!.setAttribute('aria-activedescendant', `sr-${active}`);
  }

  input.addEventListener('input', () => {
    active = 0;
    render();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      move(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      move(-1);
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault();
      location.href = `${data.base}/${results[active].slug}`;
    }
  });
  list.addEventListener('mousemove', (e) => {
    const li = (e.target as HTMLElement).closest('[role="option"]');
    if (!li) return;
    const i = [...list.children].indexOf(li);
    if (i !== active && i >= 0) {
      active = i;
      list.querySelectorAll('[role="option"]').forEach((el, k) => el.setAttribute('aria-selected', String(k === active)));
    }
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  document.querySelectorAll('[data-close-search]').forEach((b) => b.addEventListener('click', () => dialog.close()));
  document.querySelectorAll('[data-open-search]').forEach((b) => b.addEventListener('click', open));
  document.addEventListener('keydown', (e) => {
    const typing = (e.target as HTMLElement).closest('input, textarea, [contenteditable]');
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      dialog.open ? dialog.close() : open();
    } else if (e.key === '/' && !typing && !dialog.open) {
      e.preventDefault();
      open();
    }
  });
}

initReveal();
initSearch();
