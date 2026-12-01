<script lang="ts">
  import PageHero from '$lib/components/PageHero.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
  const qs = (extra: Record<string, string>) => {
    const p = new URLSearchParams();
    if (data.lang === 'en') p.set('lang', 'en');
    for (const [k, v] of Object.entries(extra)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/blogg?${s}` : '/blogg';
  };
  const fmt = (d: string) =>
    new Date(d).toLocaleDateString(data.lang === 'en' ? 'en-GB' : 'nb-NO', { day: 'numeric', month: 'long', year: 'numeric' });
  const isNb = $derived(data.lang === 'nb');
</script>

<svelte:head>
  <title>{isNb ? 'Blogg' : 'Blog'} — MediWeb Solutions</title>
  <meta
    name="description"
    content={isNb ? 'Fagstoff om webutvikling, helseteknologi og drift av nettsider.' : 'Writing on web development, health technology and running websites.'}
  />
</svelte:head>

<PageHero
  eyebrow="Blogg"
  title={isNb ? 'Notater fra MediWeb' : 'Notes from MediWeb'}
  lead={isNb
    ? 'Webutvikling, helseteknologi og det som ellers dukker opp. Vi snakker om det vi er interessert i - og det som rører seg om disse temaene. Har du forslag til noe vi bør ta opp, <a href="/kontakt" class="text-mint underline hover:no-underline">ta kontakt med oss</a>!'
    : 'Web development, health technology, and whatever else turns up. We talk about what we are interested in - and what is happening in these areas. If you have suggestions for topics we should cover, <a href="/kontakt" class="text-mint underline hover:no-underline">get in touch with us</a>!'}
>
  <div class="mt-6 flex flex-wrap items-center gap-3">
    <a href={qs({})} class="pill {data.lang === 'nb' ? 'border-mint text-fg' : ''}">Norsk</a>
    <a href={qs({ lang: 'en' })} class="pill {data.lang === 'en' ? 'border-mint text-fg' : ''}">English</a>
    <span class="text-xs text-muted">{data.facets.total} {isNb ? 'innlegg' : 'posts'}</span>
  </div>
</PageHero>

<section class="py-12 md:py-16">
  <div class="container-rhythm">
    <div class="flex flex-wrap items-center gap-2">
      <a href={qs({ tag: data.tag })} class="pill {data.kategori ? '' : 'border-mint text-fg'}">{isNb ? 'Alle' : 'All'}</a>
      {#each data.facets.categories as c}
        <a href={qs({ kategori: c.name })} class="pill {data.kategori === c.name ? 'border-mint text-fg' : 'hover:border-line2'}">
          {c.name} <span class="text-muted/70">{c.count}</span>
        </a>
      {/each}
    </div>

    {#if data.facets.tags.length}
      <div class="mt-3 flex flex-wrap items-center gap-2">
        {#each data.facets.tags as t}
          <a href={qs({ tag: t.name })} class="text-xs text-muted hover:text-mint transition-colors {data.tag === t.name ? 'text-mint' : ''}">#{t.name}</a>
        {/each}
      </div>
    {/if}

    <form method="GET" action="/blogg" class="mt-8 max-w-md">
      {#if data.lang === 'en'}<input type="hidden" name="lang" value="en" />{/if}
      {#if data.kategori}<input type="hidden" name="kategori" value={data.kategori} />{/if}
      {#if data.tag}<input type="hidden" name="tag" value={data.tag} />{/if}
      <label for="q" class="sr-only">{isNb ? 'Søk i innlegg' : 'Search posts'}</label>
      <input class="field" name="q" value={data.q} placeholder={isNb ? 'Søk i innlegg …' : 'Search posts …'} />
    </form>

    {#if data.posts.length === 0}
      <div class="card mt-10 text-center">
        <p class="text-muted">{isNb ? 'Ingen innlegg her ennå.' : 'No posts here yet.'}</p>
      </div>
    {:else}
      <div class="mt-10 grid gap-5 md:grid-cols-2">
        {#each data.posts as post}
          <a href="/blogg/{post.slug}{data.lang === 'en' ? '?lang=en' : ''}" class="card card-hover group block">
            <div class="flex items-center gap-2 text-xs">
              <span class="eyebrow">{post.category}</span>
              <span class="text-muted">·</span>
              <span class="text-muted">{post.minutes} min</span>
            </div>
            <h2 class="mt-3 text-xl font-semibold group-hover:text-mint transition-colors">{post.title}</h2>
            {#if post.tldr}<p class="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">{post.tldr}</p>{/if}
            <div class="mt-4 flex items-center justify-between text-xs text-muted">
              <span>{fmt(post.date)}</span>
              <span>{post.tags.slice(0, 3).map((t) => `#${t}`).join(' ')}</span>
            </div>
          </a>
        {/each}
      </div>
    {/if}
  </div>
</section>
