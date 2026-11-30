import { listPosts, facets, type BlogLang } from '$lib/server/blog';

export const load = ({ url }) => {
  const lang = (url.searchParams.get('lang') === 'en' ? 'en' : 'nb') as BlogLang;
  const kategori = url.searchParams.get('kategori') ?? '';
  const tag = url.searchParams.get('tag') ?? '';
  const q = (url.searchParams.get('q') ?? '').toLowerCase().trim();

  let posts = listPosts(lang);
  if (kategori) posts = posts.filter((p) => p.category === kategori);
  if (tag) posts = posts.filter((p) => p.tags.includes(tag));
  if (q) {
    posts = posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.tldr.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)) ||
        p.body.toLowerCase().includes(q)
    );
  }

  return {
    lang,
    kategori,
    tag,
    q,
    posts: posts.map(({ body, ...rest }) => ({ ...rest })),
    facets: facets(lang)
  };
};
