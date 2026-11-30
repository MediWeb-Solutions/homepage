<script lang="ts">
  let { data } = $props();
  const isNb = data.lang === 'nb';
  const fmt = (d: string) =>
    new Date(d).toLocaleDateString(isNb ? 'nb-NO' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: data.post.title,
    datePublished: data.post.date,
    inLanguage: data.lang,
    author: { '@type': 'Organization', name: 'MediWeb Solutions' },
    publisher: { '@type': 'Organization', name: 'MediWeb Solutions' },
    keywords: data.post.tags.join(', '),
    description: data.post.tldr
  });
</script>

<svelte:head>
  <title>{data.post.title} — MediWeb Solutions</title>
  <meta name="description" content={data.post.tldr} />
  <link rel="canonical" href="https://mediweb.no/blogg/{data.post.slug}" />
  {#if data.hasNb}<link rel="alternate" hreflang="nb" href="https://mediweb.no/blogg/{data.post.slug}" />{/if}
  {#if data.hasEn}<link rel="alternate" hreflang="en" href="https://mediweb.no/blogg/{data.post.slug}?lang=en" />{/if}
</svelte:head>

<article>
  <header class="relative overflow-hidden border-b border-line">
    <div class="pointer-events-none absolute inset-0 grid-faint opacity-50"></div>
    <div class="container-rhythm relative py-14 md:py-20">
      <a href="/blogg{data.lang === 'en' ? '?lang=en' : ''}" class="text-xs text-muted hover:text-mint transition-colors">
        ← {isNb ? 'Alle innlegg' : 'All posts'}
      </a>
      <div class="mt-6 flex flex-wrap items-center gap-2 text-xs text-muted">
        <span class="eyebrow">{data.post.category}</span>
        <span>·</span>
        <time datetime={data.post.date}>{fmt(data.post.date)}</time>
        <span>·</span>
        <span>{data.post.minutes} min {isNb ? 'lesing' : 'read'}</span>
        {#if data.post.draft}<span class="pill !border-danger !text-danger">utkast</span>{/if}
      </div>
      <h1 class="mt-4 max-w-3xl text-3xl md:text-5xl leading-[1.1]">{data.post.title}</h1>
      {#if data.fallback}
        <p class="mt-4 pill">Ikke oversatt til engelsk ennå — viser norsk versjon</p>
      {/if}
    </div>
  </header>

  <div class="container-rhythm py-12 md:py-16">
    <div class="grid gap-12 md:grid-cols-[minmax(0,1fr)_220px] md:gap-16">
      <div class="min-w-0">
        {#if data.post.tldr}
          <aside class="mb-10 rounded-xl border border-mint/30 bg-mint/[0.06] p-5">
            <div class="eyebrow mb-2">TL;DR</div>
            <p class="text-sm leading-relaxed text-fg">{data.post.tldr}</p>
          </aside>
        {/if}

        <div class="prose-post">
          {@html data.html}
        </div>

        <footer class="mt-14 border-t border-line pt-8">
          <div class="flex flex-wrap gap-2">
            {#each data.post.tags as tag}
              <a href="/blogg?tag={encodeURIComponent(tag)}" class="pill hover:border-mint hover:text-fg transition-colors">#{tag}</a>
            {/each}
          </div>
          <div class="mt-6 flex flex-wrap items-center gap-3 text-sm">
            {#if data.hasEn && data.lang === 'nb'}
              <a href="?lang=en" class="btn-outline !py-1.5 !px-3">Read in English</a>
            {:else if data.hasNb && data.lang === 'en'}
              <a href="/blogg/{data.post.slug}" class="btn-outline !py-1.5 !px-3">Les på norsk</a>
            {/if}
            <a href="/kontakt" class="btn-primary !py-1.5 !px-3">{isNb ? 'Ta kontakt' : 'Get in touch'}</a>
          </div>
        </footer>
      </div>

      <aside class="hidden md:block">
        <div class="sticky top-24">
          <div class="eyebrow mb-3">{isNb ? 'Om innlegget' : 'About'}</div>
          <p class="text-xs leading-relaxed text-muted">
            {isNb
              ? 'Skrevet og faktasjekket av MediWeb Solutions. Alle påstander er kontrollert mot kilden før publisering.'
              : 'Written and fact-checked by MediWeb Solutions. Every claim is checked against its source before publishing.'}
          </p>
          <div class="mt-6 text-xs text-muted">{data.post.words} {isNb ? 'ord' : 'words'}</div>
        </div>
      </aside>
    </div>

    {#if data.related.length}
      <div class="mt-20 border-t border-line pt-10">
        <h2 class="section-title text-2xl">{isNb ? 'Les også' : 'Read next'}</h2>
        <div class="mt-6 grid gap-4 md:grid-cols-3">
          {#each data.related as r}
            <a href="/blogg/{r.slug}{data.lang === 'en' ? '?lang=en' : ''}" class="card card-hover group block">
              <div class="eyebrow">{r.category}</div>
              <h3 class="mt-2 text-base font-semibold group-hover:text-mint transition-colors">{r.title}</h3>
              <div class="mt-3 text-xs text-muted">{r.minutes} min</div>
            </a>
          {/each}
        </div>
      </div>
    {/if}
  </div>
  <script type="application/ld+json">{@html jsonLd}</script>
</article>
