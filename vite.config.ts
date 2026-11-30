import { enhancedImages } from '@sveltejs/enhanced-img';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// LEAN_IMG=1: bygg uten sharp/enhanced-img. Brukes på maskiner med lite minne
// (Rool-maskinen har 491 MB). `?enhanced`-importene blir vanlige URL-er og
// <enhanced:img> blir <img>. Produksjonsbygget skal kjøre uten dette flagget.
const lean = process.env.LEAN_IMG === '1';

const leanImages = {
  name: 'lean-images',
  enforce: 'pre' as const,
  resolveId(source: string, importer?: string) {
    if (!lean || !source.includes('?enhanced')) return null;
    return this.resolve(source.replace('?enhanced', ''), importer, { skipSelf: true });
  },
  transform(code: string, id: string) {
    if (!lean || !id.endsWith('.svelte')) return null;
    if (!code.includes('<enhanced:img')) return null;
    return code.replace(/<enhanced:img/g, '<img');
  }
};

export default defineConfig({
  plugins: [...(lean ? [leanImages] : [enhancedImages()]), sveltekit()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: true,
    hmr: { clientPort: 443, protocol: 'wss' }
  }
});
