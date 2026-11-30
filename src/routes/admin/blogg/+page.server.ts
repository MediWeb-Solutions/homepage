import { error, fail, redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { listPosts, getPost, writePost, deletePost, slugify, type BlogLang } from '$lib/server/blog';

const allowed = (email?: string | null) => {
  const list = (env.BLOG_ADMIN_EMAILS ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  return Boolean(email && list.length && list.includes(email.trim().toLowerCase()));
};

export const load = ({ locals, url }) => {
  const user = locals.user as { email?: string } | null;
  if (!user) throw redirect(303, '/logg-inn?redirect=/admin/blogg');
  if (!allowed(user.email)) throw error(403, 'Ingen tilgang');

  const lang = (url.searchParams.get('lang') === 'en' ? 'en' : 'nb') as BlogLang;
  const slug = url.searchParams.get('slug') ?? '';
  const post = slug ? getPost(slug, lang) : null;
  return {
    lang,
    slug,
    post: post ? { ...post, body: post.body } : null,
    posts: listPosts(lang, { includeDrafts: true }).map(({ body, ...rest }) => rest)
  };
};

export const actions = {
  save: async ({ request, locals }) => {
    const user = locals.user as { email?: string } | null;
    if (!user) throw error(401, 'Ikke innlogget');
    if (!allowed(user.email)) throw error(403, 'Ingen tilgang');

    const f = await request.formData();
    const lang = (f.get('lang') === 'en' ? 'en' : 'nb') as BlogLang;
    const title = String(f.get('title') ?? '').trim();
    const body = String(f.get('body') ?? '');
    if (!title) return fail(400, { message: 'Tittel mangler' });

    const slug = String(f.get('slug') ?? '').trim() || slugify(title);
    const post = {
      slug,
      lang,
      title,
      date: String(f.get('date') ?? new Date().toISOString().slice(0, 10)),
      category: String(f.get('category') ?? 'Webutvikling').trim() || 'Webutvikling',
      tags: String(f.get('tags') ?? '')
        .split(',')
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean),
      tldr: String(f.get('tldr') ?? '').trim(),
      draft: f.get('draft') === 'on',
      body,
      minutes: 0,
      words: 0
    };

    writePost(slug, lang, post);
    throw redirect(303, `/admin/blogg?lang=${lang}&slug=${slug}&lagret=1`);
  },

  remove: async ({ request, locals }) => {
    const user = locals.user as { email?: string } | null;
    if (!user) throw error(401, 'Ikke innlogget');
    if (!allowed(user.email)) throw error(403, 'Ingen tilgang');
    const f = await request.formData();
    const lang = (f.get('lang') === 'en' ? 'en' : 'nb') as BlogLang;
    deletePost(String(f.get('slug') ?? ''), lang);
    throw redirect(303, `/admin/blogg?lang=${lang}`);
  }
};
