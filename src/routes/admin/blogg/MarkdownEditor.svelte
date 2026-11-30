<script lang="ts">
  import { onMount } from 'svelte';
  import { uploadConfig } from '@milkdown/kit/plugin/upload';
  import type { Crepe as CrepeEditor } from '@milkdown/crepe';
  import '@milkdown/crepe/theme/common/style.css';
  import '@milkdown/crepe/theme/classic-dark.css';

  let {
    value = $bindable(''),
    initialValue,
    labelledby,
    onChange
  }: { value?: string; initialValue: string; labelledby: string; onChange: () => void } = $props();

  let root: HTMLDivElement;
  let ready = $state(false);
  let errorMessage = $state('');

  onMount(() => {
    value = initialValue;
    let disposed = false;
    let created = false;
    let destroyed = false;
    let editor: CrepeEditor | undefined;

    const destroy = async () => {
      if (!editor || !created || destroyed) return;
      destroyed = true;
      await editor.destroy();
    };

    const initialize = async () => {
      try {
        const { Crepe } = await import('@milkdown/crepe');
        if (disposed) return;

        editor = new Crepe({
          root,
          defaultValue: initialValue,
          features: {
            [Crepe.Feature.TopBar]: true,
            [Crepe.Feature.ImageBlock]: false,
            [Crepe.Feature.Latex]: false
          }
        });
        editor.editor.config((ctx) => {
          ctx.update(uploadConfig.key, (config) => ({
            ...config,
            uploader: async () => []
          }));
        });
        editor.on((listener) => {
          listener.markdownUpdated((_ctx, markdown) => {
            value = markdown;
            onChange();
          });
        });

        await editor.create();
        created = true;
        if (disposed) {
          await destroy();
          return;
        }

        root.querySelector('.ProseMirror')?.setAttribute('aria-labelledby', labelledby);
        ready = true;
      } catch (error) {
        console.error('Failed to initialize the blog Markdown editor', error);
        if (!disposed) {
          errorMessage = 'Kunne ikke laste Markdown-editoren. Prøv å laste siden på nytt.';
        }
      }
    };

    void initialize();

    return () => {
      disposed = true;
      void destroy().catch((error: unknown) => {
        console.error('Failed to destroy the blog Markdown editor', error);
      });
    };
  });
</script>

<div class="editor-shell mt-2 overflow-hidden rounded-lg border border-line2">
  <div bind:this={root} class="min-h-[420px]"></div>
  {#if errorMessage}
    <p class="px-4 py-3 text-sm text-danger" role="alert">{errorMessage}</p>
  {:else if !ready}
    <p class="px-4 py-3 text-sm text-muted" role="status">Laster editor …</p>
  {/if}
</div>

<style>
  .editor-shell :global(.milkdown) {
    --crepe-color-background: #0a1416;
    --crepe-color-on-background: #e6ecea;
    --crepe-color-surface: #111c1f;
    --crepe-color-surface-low: #152327;
    --crepe-color-on-surface: #e6ecea;
    --crepe-color-on-surface-variant: #c9d5d2;
    --crepe-color-outline: #8a9a97;
    --crepe-color-primary: #5fd4b4;
    --crepe-color-secondary: #1e3d36;
    --crepe-color-on-secondary: #e6ecea;
    --crepe-color-inverse: #e6ecea;
    --crepe-color-on-inverse: #0a1416;
    --crepe-color-inline-code: #7de0c5;
    --crepe-color-error: #ffb4ab;
    --crepe-color-hover: #1a292c;
    --crepe-color-selected: #1e3d36;
    --crepe-color-inline-area: #1e2c30;
  }

  .editor-shell :global(.milkdown .ProseMirror) {
    min-height: 420px;
    padding: 1.25rem;
    outline: none;
  }
</style>
