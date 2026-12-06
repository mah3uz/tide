<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { Popover } from 'bits-ui';
  import { Check, Copy, Info, Robot } from 'phosphor-svelte';
  import { botSession } from '#lib/api/client.js';

  let {
    url,
    slug = '',
    isOwner = false
  }: {
    url: string;
    slug?: string;
    /** Offers a bot session; the server checks for itself (docs/internals/auth.md). */
    isOwner?: boolean;
  } = $props();

  let open = $state(false);
  let copied = $state(false);
  let copyFailed = $state(false);
  let link = $state<HTMLElement>();
  let copiedTimer: ReturnType<typeof setTimeout> | undefined;
  let sessionBusy = $state(false);
  let sessionCopied = $state(false);
  let sessionError = $state('');
  // Only on screen when the clipboard refused it, to be copied by hand.
  let sessionText = $state('');
  let session = $state<HTMLElement>();
  let sessionTimer: ReturnType<typeof setTimeout> | undefined;

  /** A selection copy of what an element shows, which stays selected if it fails. */
  function copySelection(element: HTMLElement | undefined): void {
    const selection = window.getSelection();
    if (!element || !selection) throw new Error('No clipboard.');
    selection.selectAllChildren(element);
    if (!document.execCommand('copy')) throw new Error('No clipboard.');
  }

  /** Clipboard API where the page is a secure context, a selection copy where it isn't. */
  async function writeClipboard(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Plain-http deployments have no navigator.clipboard.
    }
    copySelection(link);
  }

  /** The way a program without moil gets its session.json (docs/user/bots.md). */
  async function copySession(): Promise<void> {
    clearTimeout(sessionTimer);
    sessionBusy = true;
    sessionCopied = false;
    sessionError = '';
    sessionText = '';
    try {
      const text = JSON.stringify(await botSession(slug), null, 2);
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        sessionText = text;
        await tick();
        copySelection(session);
        sessionText = '';
      }
      sessionCopied = true;
      sessionTimer = setTimeout(() => (sessionCopied = false), 1_500);
    } catch (cause) {
      sessionError = sessionText
        ? "Couldn't copy. The session is selected; copy it by hand."
        : cause instanceof Error
          ? cause.message
          : 'Could not start a bot session. Try again.';
    } finally {
      sessionBusy = false;
    }
  }

  async function copy(): Promise<void> {
    clearTimeout(copiedTimer);
    copyFailed = false;
    try {
      await writeClipboard(url);
      copied = true;
    } catch {
      // Leave the link selected so it can be copied by hand.
      copied = false;
      copyFailed = true;
    }
    copiedTimer = setTimeout(() => {
      copied = false;
      copyFailed = false;
    }, 1_500);
  }

  $effect(() => {
    if (open) return;
    clearTimeout(copiedTimer);
    copied = false;
    copyFailed = false;
    clearTimeout(sessionTimer);
    sessionCopied = false;
    sessionError = '';
    sessionText = '';
  });

  onDestroy(() => {
    clearTimeout(copiedTimer);
    clearTimeout(sessionTimer);
  });
</script>

<Popover.Root bind:open>
  <Popover.Trigger>
    {#snippet child({ props })}
      <button
        {...props}
        type="button"
        class="details-trigger"
        aria-label="Meeting details"
        title="Meeting details"
      >
        <Info size={16} weight="regular" aria-hidden="true" />
      </button>
    {/snippet}
  </Popover.Trigger>
  <Popover.Content side="bottom" align="start" sideOffset={6} collisionPadding={12}>
    {#snippet child({ wrapperProps, props, open: shown })}
      {#if shown}
        <div {...wrapperProps}>
          <div {...props} class="details" role="dialog" aria-label="Meeting details">
            <p class="details-label">Meeting link</p>
            <span class="link" bind:this={link}>{url}</span>
            <button type="button" class="copy" class:done={copied} onclick={() => void copy()}>
              {#if copied}
                <Check size={16} weight="regular" aria-hidden="true" />
                Copied
              {:else}
                <Copy size={16} weight="regular" aria-hidden="true" />
                Copy link
              {/if}
            </button>
            <span class="visually-hidden" role="status">
              {copied ? 'Link copied' : sessionCopied ? 'Bot session copied' : ''}
            </span>
            {#if copyFailed}
              <p class="details-error">Couldn't copy. The link is selected; copy it by hand.</p>
            {/if}
            {#if isOwner}
              <p class="details-label bot-label">Bot</p>
              <button
                type="button"
                class="copy"
                class:done={sessionCopied}
                disabled={sessionBusy}
                onclick={() => void copySession()}
              >
                {#if sessionCopied}
                  <Check size={16} weight="regular" aria-hidden="true" />
                  Copied
                {:else}
                  <Robot size={16} weight="regular" aria-hidden="true" />
                  Copy bot session
                {/if}
              </button>
              <p class="details-hint">
                A program can connect with it for 10 minutes. Everyone sees it.
              </p>
              {#if sessionText}<pre class="session" bind:this={session}>{sessionText}</pre>{/if}
              {#if sessionError}<p class="details-error" role="alert">{sessionError}</p>{/if}
            {/if}
          </div>
        </div>
      {/if}
    {/snippet}
  </Popover.Content>
</Popover.Root>

<style>
  .details-trigger {
    display: grid;
    flex: none;
    width: 32px;
    height: 32px;
    padding: 0;
    place-items: center;
    color: var(--ink-2);
    background: transparent;
    border: 1px solid var(--line-strong);
    border-radius: 50%;
    transition:
      color var(--dur-1) var(--ease-out),
      background-color var(--dur-1) var(--ease-out);
  }

  .details-trigger:hover,
  .details-trigger[aria-expanded='true'] {
    color: var(--ink);
    background: var(--surface-2);
  }

  .copy {
    display: inline-flex;
    justify-self: start;
    align-items: center;
    gap: 8px;
    height: 36px;
    padding: 0 14px;
    color: var(--ink);
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    background: var(--surface-2);
    border: 0;
    border-radius: var(--r-pill);
    transition: background-color var(--dur-1) var(--ease-out);
  }

  .copy:hover {
    background: color-mix(in srgb, var(--ink) 8%, var(--surface-2));
  }

  .copy.done {
    color: var(--ok);
  }

  .copy:disabled {
    cursor: default;
    opacity: 0.45;
  }

  .bot-label {
    padding-top: 8px;
    border-top: 1px solid var(--line);
  }

  .session {
    max-height: 96px;
    margin: 0;
    overflow: auto;
    color: var(--ink-2);
    font-family: var(--font-mono);
    font-size: 11px;
    line-height: 16px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    user-select: all;
  }

  .details {
    /* bits-ui lifts its floating wrapper to the content's z-index: above
       tiles, side sheets and the control capsule. */
    position: relative;
    z-index: 40;
    display: grid;
    gap: 10px;
    width: min(320px, calc(100vw - 24px));
    padding: 16px;
    color: var(--ink);
    background: var(--surface);
    border-radius: var(--r-md);
    box-shadow: var(--shadow-float);
  }

  .details:focus {
    outline: none;
  }

  .details-label {
    margin: 0;
    color: var(--ink-3);
    font-size: 12px;
    line-height: 16px;
  }

  /* The whole link, wrapped where it must: a link cut off by an ellipsis
     can't be read or checked before it is shared. */
  .link {
    color: var(--ink);
    font-family: var(--font-mono);
    font-size: 13px;
    overflow-wrap: anywhere;
    user-select: all;
  }

  .details-hint,
  .details-error {
    margin: 0;
    color: var(--ink-2);
    font-size: 12px;
    line-height: 16px;
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
