<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { page } from '$app/state';
  import { connectionChrome } from '#lib/rtc/connection.svelte.js';
  // Chrome offers install once, possibly while another page is open: the
  // store has to be listening from the first page, not from the dashboard's.
  import '#lib/pwa/install.svelte.js';
  import { registerServiceWorker } from '#lib/pwa/register.js';
  import Hairline from '#lib/ui/Hairline.svelte';
  import { theme } from '#lib/ui/theme.svelte.js';
  import '@fontsource-variable/roboto';
  import '@fontsource-variable/jetbrains-mono';
  import '../app.css';

  let { children }: { children: Snippet } = $props();
  let isEgressTemplate = $derived(page.url.pathname === '/egress-template');

  // Recordings are always dark, whatever the viewer chose.
  $effect(() => {
    const resolved = isEgressTemplate ? 'dark' : theme.resolved;
    document.documentElement.dataset.theme = resolved;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', resolved === 'dark' ? '#070b0a' : '#e8ebe4');
  });

  onMount(registerServiceWorker);
</script>

<div class="app-shell">
  {#if !isEgressTemplate}<Hairline mode={connectionChrome.state} bot={connectionChrome.bot} />{/if}
  {@render children()}
</div>
