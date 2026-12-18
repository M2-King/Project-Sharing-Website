// Markdown → HTML for README / INSTALL / CHANGELOG files.
// Kept independent of Astro's own Markdown pipeline so the content format stays stable for years.
import fs from 'node:fs';
import path from 'node:path';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeSlug from 'rehype-slug';
import rehypeStringify from 'rehype-stringify';
import { visit } from 'unist-util-visit';
import type { Root as MdRoot, RootContent, Heading, Paragraph, Text } from 'mdast';
import type { Root as HRoot, Element } from 'hast';
import type { Lang } from './i18n';
import type { Platform } from './schema';

const ROOT = process.cwd();
const BLOCKS_DIR = path.join(ROOT, 'blocks');
const BLOCK_RE = /^\{\{\s*block\s+([a-z0-9-]+)\s*\}\}$/i;

const parser = unified().use(remarkParse).use(remarkGfm);

/** Read `<base>.zh.md` for Chinese (falling back to `<base>.md`), or `<base>.md` for English. */
export function readLocalized(dir: string, base: string, lang: Lang): { text: string; file: string; lang: Lang } | null {
  const candidates: [string, Lang][] = lang === 'zh' ? [[`${base}.zh.md`, 'zh'], [`${base}.md`, 'en']] : [[`${base}.md`, 'en']];
  for (const [name, l] of candidates) {
    const file = path.join(dir, name);
    if (fs.existsSync(file)) return { text: fs.readFileSync(file, 'utf8'), file, lang: l };
  }
  return null;
}

function textOf(node: any): string {
  if (!node) return '';
  if (typeof node.value === 'string') return node.value;
  if (Array.isArray(node.children)) return node.children.map(textOf).join('');
  return '';
}

/** Replace paragraphs like `{{ block windows-smartscreen }}` with the shared block from /blocks. */
function expandBlocks(tree: MdRoot, lang: Lang, from: string) {
  const out: RootContent[] = [];
  for (const node of tree.children) {
    const m = node.type === 'paragraph' ? textOf(node).trim().match(BLOCK_RE) : null;
    if (!m) {
      out.push(node);
      continue;
    }
    const name = m[1].toLowerCase();
    const src = readLocalized(BLOCKS_DIR, name, lang);
    if (!src) throw new Error(`${path.relative(ROOT, from)}: unknown block "${name}". Add blocks/${name}.md or fix the name.`);
    const blockTree = parser.parse(src.text) as MdRoot;
    let title = '';
    if (blockTree.children[0]?.type === 'heading') {
      title = textOf(blockTree.children.shift());
    }
    const children: RootContent[] = [];
    if (title) {
      children.push({
        type: 'paragraph',
        data: { hName: 'p', hProperties: { className: ['block-title', 'label'] } },
        children: [{ type: 'text', value: title } as Text],
      } as Paragraph);
    }
    children.push(...blockTree.children);
    out.push({
      type: 'blockquote',
      data: { hName: 'div', hProperties: { className: ['install-block'], 'data-block': name } },
      children: children as any,
    } as any);
  }
  tree.children = out;
}

/** Small rehype plugin: open external links in a new tab, wrap code blocks with a copy button. */
function rehypeSiteTweaks() {
  return (tree: HRoot) => {
    visit(tree, 'element', (node: Element, index, parent: any) => {
      if (node.tagName === 'a') {
        const href = String(node.properties?.href ?? '');
        if (/^https?:\/\//.test(href)) {
          node.properties = { ...node.properties, target: '_blank', rel: ['noopener', 'noreferrer'] };
        }
      }
      if (node.tagName === 'ol' && node.properties?.start) {
        const start = Number(node.properties.start);
        if (start > 1) node.properties = { ...node.properties, style: `counter-reset: step ${start - 1}` };
      }
      if (node.tagName === 'pre' && parent && typeof index === 'number' && !parent.properties?.className?.includes?.('code')) {
        const wrapper: Element = {
          type: 'element',
          tagName: 'div',
          properties: { className: ['code'] },
          children: [
            node,
            {
              type: 'element',
              tagName: 'button',
              properties: { type: 'button', className: ['code-copy', 'label'], 'data-copy-code': '' },
              children: [{ type: 'text', value: 'Copy' }],
            },
          ],
        };
        parent.children[index] = wrapper;
        return 'skip';
      }
      if (node.tagName === 'table' && parent && typeof index === 'number') {
        parent.children[index] = {
          type: 'element',
          tagName: 'div',
          properties: { className: ['table-wrap'] },
          children: [node],
        };
        return 'skip';
      }
    });
  };
}

const toHtml = unified()
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeSlug)
  .use(rehypeSiteTweaks)
  .use(rehypeStringify, { allowDangerousHtml: true });

function render(children: RootContent[]): string {
  const root: MdRoot = { type: 'root', children };
  const hast = toHtml.runSync(root as any);
  return String(toHtml.stringify(hast as any));
}

// Chinese characters and full-width punctuation (、，。「」（）etc.).
const CJK_CHAR = /[\u2E80-\u9FFF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]/;
const CJK_SOFT_BREAK = /([\u2E80-\u9FFF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF])[ \t]*\n[ \t]*(?=[\u2E80-\u9FFF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF])/g;

/** A line break inside a paragraph shows as a space. Chinese has no spaces between words, so a
 *  break between two Chinese characters in the .md file is joined instead ("磁盘，\n而且" → "磁盘，而且"). */
function joinCjkLines(tree: MdRoot) {
  visit(tree, 'text', (node: Text, index, parent: any) => {
    let v = node.value.replace(CJK_SOFT_BREAK, '$1');
    const prev = parent && typeof index === 'number' ? parent.children[index - 1] : null;
    const next = parent && typeof index === 'number' ? parent.children[index + 1] : null;
    if (prev && /^[ \t]*\n[ \t]*/.test(v) && CJK_CHAR.test(textOf(prev).slice(-1)) && CJK_CHAR.test(v.replace(/^\s+/, '').charAt(0))) {
      v = v.replace(/^[ \t]*\n[ \t]*/, '');
    }
    if (next && /[ \t]*\n[ \t]*$/.test(v) && CJK_CHAR.test(v.replace(/\s+$/, '').slice(-1)) && CJK_CHAR.test(textOf(next).charAt(0))) {
      v = v.replace(/[ \t]*\n[ \t]*$/, '');
    }
    node.value = v;
  });
}

function parse(text: string, lang: Lang, file: string): MdRoot {
  const tree = parser.parse(text) as MdRoot;
  joinCjkLines(tree);
  // A leading "# App name" repeats the page title, so drop it.
  if (tree.children[0]?.type === 'heading' && (tree.children[0] as Heading).depth === 1) tree.children.shift();
  expandBlocks(tree, lang, file);
  return tree;
}

/** Split the tree into sections at each `##` heading. */
function splitAtH2(tree: MdRoot) {
  const intro: RootContent[] = [];
  const sections: { title: string; children: RootContent[] }[] = [];
  for (const node of tree.children) {
    if (node.type === 'heading' && (node as Heading).depth === 2) {
      sections.push({ title: textOf(node).trim(), children: [] });
    } else if (sections.length) {
      sections[sections.length - 1].children.push(node);
    } else {
      intro.push(node);
    }
  }
  return { intro, sections };
}

export function renderDoc(text: string, lang: Lang, file: string): string {
  return render(parse(text, lang, file).children);
}

/** README.md: the text before the first `##` is the intro; each `##` becomes a row on the page. */
export function renderReadme(text: string, lang: Lang, file: string): { intro: string; sections: { title: string; html: string }[] } {
  const { intro, sections } = splitAtH2(parse(text, lang, file));
  return {
    intro: intro.length ? render(intro) : '',
    sections: sections.map((sec) => ({ title: sec.title, html: render(sec.children) })),
  };
}

const PLATFORM_WORDS: [RegExp, Platform][] = [
  [/ipados|ipad/i, 'ipados'],
  [/ios|iphone/i, 'ios'],
  [/mac/i, 'macos'],
  [/windows|\bwin\b|pc/i, 'windows'],
  [/android/i, 'android'],
  [/web|browser|网页|浏览器/i, 'web'],
  [/linux/i, 'linux'],
];

export interface InstallSection {
  id: string;
  title: string;
  platform: Platform | null;
  html: string;
}

/** INSTALL.md: one `## <Platform>` section per platform; text before the first `##` is an intro. */
export function renderInstall(text: string, lang: Lang, file: string): { intro: string; sections: InstallSection[] } {
  const { intro, sections } = splitAtH2(parse(text, lang, file));
  return {
    intro: intro.length ? render(intro) : '',
    sections: sections.map((s, i) => {
      const platform = PLATFORM_WORDS.find(([re]) => re.test(s.title))?.[1] ?? null;
      return { id: `install-${platform ?? i}`, title: s.title, platform, html: render(s.children) };
    }),
  };
}

export interface ChangelogEntry {
  version: string;
  date: string | null;
  title: string;
  html: string;
}

/** CHANGELOG.md: `## 1.6.1 — 2026-12-17` headings become timeline entries. */
export function renderChangelog(text: string, lang: Lang, file: string): { intro: string; entries: ChangelogEntry[] } {
  const { intro, sections } = splitAtH2(parse(text, lang, file));
  return {
    intro: intro.length ? render(intro) : '',
    entries: sections.map((s) => {
      const version = s.title.match(/v?(\d+\.\d+(?:\.\d+)?(?:[-+][0-9A-Za-z.-]+)?)/)?.[1] ?? s.title;
      const date = s.title.match(/(\d{4}-\d{2}-\d{2})/)?.[1] ?? null;
      return { version, date, title: s.title, html: render(s.children) };
    }),
  };
}
