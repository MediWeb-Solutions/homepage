import { error } from '@sveltejs/kit';
import { getPost, listPosts, hasTranslation, type BlogLang } from '$lib/server/blog';

export const load = ({ params, url }) => {
  const lang = (url.searchParams.get('lang') === 'en' ? 'en' : 'nb') as BlogLang;
  const post = getPost(params.slug, lang);
  if (!post) throw error(404, lang === 'en' ? 'Post not found' : 'Fant ikke innlegget');

  const related = listPosts(lang)
    .filter((p) => p.slug !== post.slug)
    .map((p) => ({
      ...p,
      body: undefined,
      score:
        (p.category === post.category ? 2 : 0) + p.tags.filter((t) => post.tags.includes(t)).length
    }))
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return {
    lang,
    post: { ...post, body: undefined },
    html: post.html,
    fallback: post.fallback,
    related,
    hasEn: hasTranslation(params.slug, 'en'),
    hasNb: hasTranslation(params.slug, 'nb')
  };
};
