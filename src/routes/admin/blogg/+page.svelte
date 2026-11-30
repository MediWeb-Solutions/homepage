<script lang="ts">
  import { enhance } from '$app/forms';
  import { untrack } from 'svelte';
  import MarkdownEditor from './MarkdownEditor.svelte';

  let { data, form } = $props();
  const p = untrack(() => data.post);

  let title = $state(p?.title ?? '');
  let body = $state(p?.body ?? '');
  let draft = $state(p ? p.draft : true);
  let date = $state(p?.date ?? new Date().toISOString().slice(0, 10));
  let category = $state(p?.category ?? 'Webutvikling');
  let tags = $state(p ? p.tags.join(', ') : '');
  let tldr = $state(p?.tldr ?? '');
  let saved = $state(false);
  let dirty = $state(false);

  $effect(() => {
    const post = data.post;
    title = post?.title ?? '';
    body = post?.body ?? '';
    draft = post ? post.draft : true;
    date = post?.date ?? new Date().toISOString().slice(0, 10);
    category = post?.category ?? 'Webutvikling';
    tags = post ? post.tags.join(', ') : '';
    tldr = post?.tldr ?? '';
    dirty = false;
  });

  const words = $derived(body.trim().split(/\s+/).filter(Boolean).length);
  const minutes = $derived(Math.max(1, Math.round(words / (data.lang === 'en' ? 220 : 200))));

  // Ulagrede endringer: advar før fane lukkes, men ikke før innsending.
  $effect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) { e.preventDefault(); e.returnValue = ''; }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  });
</script>

<svelte:head><title>Bloggadmin — MediWeb</title></svelte:head>

<section class="py-10">
  <div class="container-rhythm">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <div class="eyebrow">Redaktør</div>
        <h1 class="section-title mt-2">Blogg</h1>
      </div>
      <div class="flex items-center gap-2">
        <a href="/admin/blogg?lang=nb" class="pill {data.lang === 'nb' ? 'border-mint text-fg' : ''}">Norsk</a>
        <a href="/admin/blogg?lang=en" class="pill {data.lang === 'en' ? 'border-mint text-fg' : ''}">English</a>
        <a href="/admin/blogg?lang={data.lang}" class="btn-outline !py-1.5 !px-3">Nytt innlegg</a>
        <a href="/blogg{data.lang === 'en' ? '?lang=en' : ''}" class="btn-primary !py-1.5 !px-3" target="_blank">Se bloggen</a>
      </div>
    </div>

    {#if form?.message}
      <p class="mt-6 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{form.message}</p>
    {/if}

    <div class="mt-8 grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside>
        <div class="eyebrow mb-3">Innlegg ({data.posts.length})</div>
        <div class="flex flex-col gap-1">
          {#each data.posts as item}
            <a
              href="/admin/blogg?lang={data.lang}&slug={item.slug}"
              class="rounded-lg px-3 py-2 text-sm transition-colors {item.slug === data.slug ? 'bg-panel text-fg' : 'text-muted hover:bg-panel/60 hover:text-fg'}"
            >
              <div class="truncate">{item.title}</div>
              <div class="mt-0.5 text-xs text-muted/70">
                {item.date}{#if item.draft} · <span class="text-danger">utkast</span>{/if}
              </div>
            </a>
          {:else}
            <p class="text-sm text-muted">Ingen innlegg ennå.</p>
          {/each}
        </div>
      </aside>

      <form
        method="POST"
        action="?/save"
        use:enhance={() => {
          dirty = false;
          return async ({ update }) => { await update(); saved = true; setTimeout(() => (saved = false), 2500); };
        }}
        oninput={() => (dirty = true)}
        class="space-y-4"
      >
        <input type="hidden" name="lang" value={data.lang} />
        <input type="hidden" name="slug" value={data.slug} />

        <div>
          <label class="field-label" for="title">Tittel</label>
          <input id="title" name="title" class="field" bind:value={title} required />
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="field-label" for="date">Dato</label>
              <input id="date" name="date" type="date" class="field" bind:value={date} />
          </div>
          <div>
            <label class="field-label" for="category">Kategori</label>
              <input id="category" name="category" class="field" bind:value={category} list="kategorier" />
            <datalist id="kategorier">
              {#each data.posts.map((x) => x.category) as c}<option value={c}></option>{/each}
            </datalist>
          </div>
        </div>

        <div>
          <label class="field-label" for="tags">Tags (kommaseparert)</label>
          <input id="tags" name="tags" class="field" bind:value={tags} placeholder="webutvikling, sikkerhet" />
        </div>

        <div>
          <label class="field-label" for="tldr">TL;DR — én til tre setninger</label>
          <textarea id="tldr" name="tldr" rows="3" class="field" bind:value={tldr}></textarea>
        </div>

        <div>
          <div class="flex items-center justify-between">
            <div class="field-label" id="body-label">Brødtekst (Markdown)</div>
            <span class="text-xs text-muted">{words} ord · {minutes} min lesing</span>
          </div>
          <input id="body" name="body" type="hidden" bind:value={body} />
          {#key `${data.lang}:${data.slug}`}
            <MarkdownEditor
              bind:value={body}
              initialValue={data.post?.body ?? ''}
              labelledby="body-label"
              onChange={() => (dirty = true)}
            />
          {/key}
          <p class="mt-2 text-xs text-muted">Opplasting av bilder og matematikk er ikke støttet ennå.</p>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <label class="flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" name="draft" bind:checked={draft} class="accent-mint" />
            Utkast (ikke synlig på bloggen)
          </label>
          <div class="flex items-center gap-2">
            {#if saved}<span class="text-xs text-mint">Lagret</span>{/if}
            {#if data.slug}
              <button
                type="submit"
                formaction="?/remove"
                class="btn-outline !border-danger/40 !text-danger !py-1.5 !px-3"
                onclick={(e) => { if (!confirm('Slette innlegget?')) e.preventDefault(); }}
              >Slett</button>
            {/if}
            <button type="submit" class="btn-primary">Lagre</button>
          </div>
        </div>
      </form>
    </div>
  </div>
</section>
