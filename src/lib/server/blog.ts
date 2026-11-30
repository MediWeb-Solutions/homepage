import fs from 'node:fs';
import path from 'node:path';
import { env } from '$env/dynamic/private';
import { parseFrontmatter, renderMarkdown, readingTime } from '$lib/blog/markdown.js';

export type BlogLang = 'nb' | 'en';
export type Post = {
  slug: string;
  lang: BlogLang;
  title: string;
  date: string;
  category: string;
  tags: string[];
  tldr: string;
  draft: boolean;
  minutes: number;
  body: string;
  html?: string;
  words: number;
};

/** Innholdet leses fra disk ved hvert kall, ikke ved bygg. Da virker editoren. */
export const BLOG_ROOT = path.resolve(process.cwd(), env.BLOG_DIR ?? 'src/content/blogg');

const dir = (lang: BlogLang) => path.join(BLOG_ROOT, lang);

export function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function readFile(file: string): Post | null {
  try {
    const raw = fs.readFileSync(file, 'utf8');
    const { data, body } = parseFrontmatter(raw);
    const lang = (path.basename(path.dirname(file)) as BlogLang) ?? 'nb';
    const slug = data.slug || path.basename(file, '.md');
    const words = body.trim().split(/\s+/).filter(Boolean).length;
    return {
      slug,
      lang,
      title: data.title ?? slug,
      date: data.date ?? '1970-01-01',
      category: data.category ?? 'Ukategorisert',
      tags: Array.isArray(data.tags) ? data.tags : data.tags ? [String(data.tags)] : [],
      tldr: data.tldr ?? '',
      draft: data.draft === true,
      minutes: data.minutes ? Number(data.minutes) : readingTime(body, lang),
      body,
      words
    };
  } catch {
    return null;
  }
}

export function listPosts(lang: BlogLang = 'nb', opts: { includeDrafts?: boolean } = {}): Post[] {
  let files: string[] = [];
  try {
    files = fs.readdirSync(dir(lang)).filter((f) => f.endsWith('.md'));
  } catch {
    return [];
  }
  return files
    .map((f) => readFile(path.join(dir(lang), f)))
    .filter((p): p is Post => Boolean(p))
    .filter((p) => opts.includeDrafts || !p.draft)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.title.localeCompare(b.title, 'nb')));
}

export function getPost(slug: string, lang: BlogLang = 'nb'): (Post & { html: string; fallback: boolean }) | null {
  const file = path.join(dir(lang), `${slug}.md`);
  let post = fs.existsSync(file) ? readFile(file) : null;
  let fallback = false;

  if (!post && lang === 'en') {
    const nbFile = path.join(dir('nb'), `${slug}.md`);
    if (fs.existsSync(nbFile)) { post = readFile(nbFile); fallback = true; }
  }
  if (!post) return null;

  return { ...post, html: renderMarkdown(post.body), fallback };
}

export function facets(lang: BlogLang = 'nb') {
  const posts = listPosts(lang);
  const categories = new Map<string, number>();
  const tags = new Map<string, number>();
  for (const p of posts) {
    categories.set(p.category, (categories.get(p.category) ?? 0) + 1);
    for (const t of p.tags) tags.set(t, (tags.get(t) ?? 0) + 1);
  }
  const byCount = (m: Map<string, number>) =>
    [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'nb')).map(([name, count]) => ({ name, count }));
  return { categories: byCount(categories), tags: byCount(tags), total: posts.length };
}

export function hasTranslation(slug: string, lang: BlogLang) {
  return fs.existsSync(path.join(dir(lang), `${slug}.md`));
}

export function writePost(slug: string, lang: BlogLang, post: Post) {
  fs.mkdirSync(dir(lang), { recursive: true });
  const front = [
    '---',
    `title: ${JSON.stringify(post.title)}`,
    `date: ${post.date}`,
    `category: ${JSON.stringify(post.category)}`,
    `tags: [${post.tags.map((t) => JSON.stringify(t)).join(', ')}]`,
    `tldr: ${JSON.stringify(post.tldr)}`,
    `lang: ${lang}`,
    `draft: ${post.draft}`,
    '---'
  ].join('\n');
  fs.writeFileSync(path.join(dir(lang), `${slug}.md`), `${front}\n\n${post.body.trim()}\n`, 'utf8');
}

export function deletePost(slug: string, lang: BlogLang) {
  const file = path.join(dir(lang), `${slug}.md`);
  if (fs.existsSync(file)) fs.unlinkSync(file);
}
