<script lang="ts">
  import { onMount } from 'svelte';
  import { formatDuration } from '#lib/rtc/meetingTime.js';

  let { startedAt }: { startedAt: number } = $props();

  // The wall clock as WallClock shows it, beside how long the meeting has run.
  const format = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });
  const pad = (value: number) => String(value).padStart(2, '0');

  let now = $state(new Date());

  onMount(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    // On the second boundary, measured afresh each tick so drift corrects itself.
    const tick = () => {
      clearTimeout(timer);
      now = new Date();
      timer = setTimeout(tick, 1000 - (now.getTime() % 1000));
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') tick();
    };
    tick();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  });
</script>

<span class="clock">
  <time data-testid="stage-clock" datetime={`${pad(now.getHours())}:${pad(now.getMinutes())}`}
    >{format.format(now)}</time
  >
  <span class="dot" aria-hidden="true">·</span>
  <span data-testid="meeting-duration" title="Meeting time"
    ><span class="visually-hidden">Meeting time </span>{formatDuration(
      now.getTime() - startedAt
    )}</span
  >
</span>

<style>
  .clock {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 8px;
    padding: 6px 12px;
    color: var(--ink);
    font-family: var(--font-mono);
    font-size: 15px;
    line-height: 22px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    border: 1px solid var(--line-strong);
    border-radius: var(--r-pill);
  }

  .dot {
    color: var(--ink-3);
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (max-width: 639.98px) {
    .clock {
      gap: 6px;
      padding: 0;
      color: var(--ink-2);
      font-size: 13px;
      border: 0;
    }
  }
</style>
