<script lang="ts">
  import { Select } from 'bits-ui';
  import { CaretDown, Check } from 'phosphor-svelte';

  // A pill field that opens a list in the shell's own look, in place of the
  // browser's native popup. `status`, when set, stands in for the selection
  // (e.g. "Unavailable"); the list can still be opened to pick another item.
  let {
    value = $bindable(''),
    items,
    label,
    placeholder = 'Select',
    status = '',
    disabled = false,
    onchange
  }: {
    value?: string;
    items: { value: string; label: string }[];
    /** The accessible name; the visible label is the caller's. */
    label: string;
    placeholder?: string;
    status?: string;
    disabled?: boolean;
    onchange?: (value: string) => void;
  } = $props();

  const selected = $derived(items.find((item) => item.value === value));
</script>

<Select.Root
  type="single"
  bind:value
  {items}
  disabled={disabled || items.length === 0}
  onValueChange={(next) => onchange?.(next)}
>
  <Select.Trigger class="select-trigger" aria-label={label} data-value={value}>
    <span class="select-value" class:muted={status || !selected}>
      {status || selected?.label || placeholder}
    </span>
    <CaretDown size={14} weight="regular" aria-hidden="true" />
  </Select.Trigger>
  <Select.Portal>
    <Select.Content class="select-content" sideOffset={6} collisionPadding={12}>
      <Select.Viewport class="select-viewport">
        {#each items as item (item.value)}
          <Select.Item class="select-item" value={item.value} label={item.label}>
            {#snippet children({ selected: isSelected })}
              <span class="select-item-label">{item.label}</span>
              {#if isSelected}<Check size={16} weight="regular" aria-hidden="true" />{/if}
            {/snippet}
          </Select.Item>
        {/each}
      </Select.Viewport>
    </Select.Content>
  </Select.Portal>
</Select.Root>

<style>
  :global(.select-trigger) {
    display: flex;
    width: 100%;
    height: 44px;
    min-width: 0;
    align-items: center;
    gap: 8px;
    padding: 0 14px 0 16px;
    color: var(--ink);
    font: inherit;
    text-align: left;
    background: var(--surface);
    border: 1px solid var(--line-strong);
    border-radius: var(--r-pill);
    transition: border-color var(--dur-1) var(--ease-out);
  }

  :global(.select-trigger:hover:not(:disabled)),
  :global(.select-trigger[data-state='open']) {
    border-color: var(--ink-3);
  }

  :global(.select-trigger:disabled) {
    cursor: default;
  }

  :global(.select-trigger > svg) {
    flex: none;
    color: var(--ink-3);
    transition: transform var(--dur-1) var(--ease-out);
  }

  :global(.select-trigger[data-state='open'] > svg) {
    transform: rotate(180deg);
  }

  .select-value {
    min-width: 0;
    flex: 1;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .select-value.muted {
    color: var(--ink-3);
  }

  :global(.select-content) {
    /* bits-ui lifts its floating wrapper to the content's z-index. */
    z-index: 50;
    min-width: var(--bits-floating-anchor-width, auto);
    max-width: min(360px, calc(100vw - 24px));
    padding: 6px;
    color: var(--ink);
    background: var(--surface);
    border-radius: var(--r-md);
    box-shadow: var(--shadow-float);
  }

  :global(.select-content[data-state='open']) {
    animation: select-in var(--dur-2) var(--ease-out);
  }

  :global(.select-viewport) {
    display: grid;
    gap: 2px;
    max-height: min(320px, var(--bits-floating-available-height, 320px));
    overflow-y: auto;
  }

  :global(.select-item) {
    display: flex;
    min-height: 36px;
    padding: 6px 10px;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    font-size: 13px;
    border-radius: var(--r-sm);
    cursor: default;
    outline: none;
  }

  :global(.select-item[data-highlighted]) {
    background: var(--surface-2);
  }

  :global(.select-item > svg) {
    flex: none;
    color: var(--accent);
  }

  .select-item-label {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  @keyframes select-in {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.select-content[data-state='open']) {
      animation: none;
    }
  }
</style>
