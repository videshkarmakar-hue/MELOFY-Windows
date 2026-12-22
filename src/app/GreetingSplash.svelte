<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte';
  import { getCurrentWindow } from '@tauri-apps/api/window';
  import { detectHostPlatform } from '$src/features/audio_output/platformAudio';
  import { isTauriRuntime } from '$src/lib/ipc';
  import { settingsStore } from '$src/state/settings.svelte';
  import { windowState } from '$src/app/window.svelte';
  import { waveTooltip } from '$src/ui/components/tooltip';
  import WaveIcon from '$src/ui/theme/WaveIcon.svelte';

  interface Props {
    /** Fired once the colour flood has covered the screen: mount the app underneath. */
    onContinue: () => void;
    /** Fired when the splash fade-out has finished and it can unmount. */
    onDone: () => void;
  }

  let { onContinue, onDone }: Props = $props();

  const appWindow = isTauriRuntime() ? getCurrentWindow() : null;
  const isMac = detectHostPlatform() === 'macos';

  // The flood animation in CSS uses these times: 380ms to fill the button,
  // then 1000ms to fill the screen (27.54% keyframe = FILL_MS / FLOOD_TOTAL).
  const FILL_MS = 380;
  const FLOOD_MS = 1000;
  const FLOOD_TOTAL = FILL_MS + FLOOD_MS;
  const HOLD_MS = 160;
  const FADE_MS = 560;

  let starting = $state(false);
  let draining = $state(false);
  let flooding = $state(false);
  let fading = $state(false);
  let floodStyle = $state('');
  let buttonEl = $state<HTMLButtonElement | null>(null);
  let timers: ReturnType<typeof setTimeout>[] = [];
  let disposed = false;
  let covered = false;

  onMount(() => {
    buttonEl?.focus({ preventScroll: true });
  });

  onDestroy(() => {
    disposed = true;
    for (const t of timers) clearTimeout(t);
    timers = [];
  });

  function later(fn: () => void, ms: number) {
    timers.push(setTimeout(fn, ms));
  }

  // The colour has reached all edges of the window: mount the app under it,
  // hold for a moment, then fade the colour out and let the app rise.
  function coverScreen() {
    if (covered || disposed) return;
    covered = true;
    later(() => {
      if (disposed) return;
      onContinue();
      fading = true;
    }, HOLD_MS);
    later(onDone, HOLD_MS + FADE_MS);
  }

  async function continueToApp() {
    if (starting) return;
    starting = true;

    if (settingsStore.reduceMotion) {
      onContinue();
      fading = true;
      later(onDone, 160);
      return;
    }

    const rect = buttonEl?.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (rect) {
      const t = Math.max(0, Math.round(rect.top));
      const r = Math.max(0, Math.round(vw - rect.right));
      const b = Math.max(0, Math.round(vh - rect.bottom));
      const l = Math.max(0, Math.round(rect.left));
      const cx = Math.max(0, Math.min(vw, Math.round(rect.left + rect.width / 2)));
      const cy = Math.max(0, Math.min(vh, Math.round(rect.top + rect.height / 2)));
      floodStyle = [
        `--flood-t:${t}px`,
        `--flood-r:${r}px`,
        `--flood-b:${b}px`,
        `--flood-l:${l}px`,
        `--flood-ct:${cy}px`,
        `--flood-cr:${vw - cx}px`,
        `--flood-cb:${vh - cy}px`,
        `--flood-cl:${cx}px`,
      ].join(';') + ';';
    }

    // 1. The colour grows from the centre of the Continue button and fills it.
    // 2. Without a stop, the same rounded shape grows until it covers the window.
    // 3. Only after the animation ends does the colour fade out over the app.
    await tick();
    if (disposed) return;
    draining = true;
    flooding = true;
    // Fallback in case the animation end event does not fire.
    later(coverScreen, FLOOD_TOTAL + 320);
  }
</script>

<div
  class="splash"
  class:fading
  class:starting
  role="dialog"
  aria-modal="true"
  aria-labelledby="splash-title"
>
  <header class="chrome" class:leaving={draining} data-tauri-drag-region>
    {#if appWindow && !isMac}
      <div class="window-actions">
        <button
          type="button"
          onclick={() => appWindow.minimize()}
          use:waveTooltip={'Minimize'}
          aria-label="Minimize"
          class="win-btn"
        >
          <WaveIcon name="chromeMinimize" size={12} />
        </button>
        <button
          type="button"
          onclick={() => void appWindow.toggleMaximize()}
          use:waveTooltip={windowState.isMaximized ? 'Restore' : 'Maximize'}
          aria-label={windowState.isMaximized ? 'Restore' : 'Maximize'}
          class="win-btn"
        >
          <WaveIcon name={windowState.isMaximized ? 'chromeRestore' : 'chromeMaximize'} size={12} />
        </button>
        <button
          type="button"
          onclick={() => appWindow.close()}
          use:waveTooltip={'Close'}
          aria-label="Close"
          class="win-btn danger"
        >
          <WaveIcon name="close" size={12} />
        </button>
      </div>
    {/if}
  </header>

  <main class="stage">
    <img
      class="mark rise"
      class:leaving={draining}
      style="--delay: 60ms"
      src="/melofy-logo.png"
      alt=""
      width="64"
      height="64"
      draggable="false"
    />

    <h1 id="splash-title" class="wordmark rise" class:leaving={draining} style="--delay: 120ms">
      MELOFY
    </h1>

    <p class="tagline rise" class:leaving={draining} style="--delay: 180ms">Your music, ready</p>

    <button
      bind:this={buttonEl}
      type="button"
      class="continue rise"
      class:filled={starting}
      style="--delay: 240ms"
      disabled={starting}
      aria-label={starting ? 'Opening MELOFY' : 'Continue'}
      onclick={() => void continueToApp()}
    >
      <span class="btn-text" aria-hidden="true">
        <span class="btn-roll">
          <span class="btn-line">Continue</span>
          <span class="btn-line">Opening</span>
        </span>
      </span>
      <span class="btn-arrow" aria-hidden="true">
        <WaveIcon name="arrowRight" size={16} />
      </span>
    </button>
  </main>

  <footer class="credit rise" class:leaving={draining} style="--delay: 320ms">
    Crafted by <span class="credit-name">VIDESH KARMAKAR</span>
  </footer>

  {#if flooding}
    <div
      class="flood"
      style={floodStyle}
      onanimationend={(e) => {
        if (e.animationName === 'flood') coverScreen();
      }}
      aria-hidden="true"
    ></div>
  {/if}
</div>

<style>
  .splash {
    position: relative;
    display: flex;
    width: 100%;
    height: 100%;
    flex-direction: column;
    overflow: hidden;
    background: var(--lw-bg);
    color: var(--lw-text-primary);
    opacity: 1;
    transition: opacity 560ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .splash.fading {
    opacity: 0;
    pointer-events: none;
  }

  .chrome {
    position: relative;
    z-index: 2;
    display: flex;
    height: var(--lw-titlebar-h, 44px);
    flex: none;
    justify-content: flex-end;
    transition: opacity 200ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .chrome.leaving,
  .splash.starting .chrome {
    opacity: 0;
    pointer-events: none;
  }

  .window-actions {
    display: flex;
    height: 100%;
  }

  .win-btn {
    display: flex;
    width: 44px;
    height: var(--lw-titlebar-h, 44px);
    align-items: center;
    justify-content: center;
    color: var(--lw-text-secondary);
    background: transparent;
    border: 0;
    padding: 0;
    cursor: pointer;
    transition:
      background-color 120ms ease,
      color 120ms ease;
  }

  .win-btn:hover {
    background: var(--lw-wash-hover);
    color: var(--lw-text-primary);
  }

  .win-btn.danger:hover {
    background: var(--lw-danger);
    color: #ffffff;
  }

  .stage {
    position: relative;
    z-index: 3;
    display: flex;
    min-height: 0;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 0 24px;
  }

  .mark,
  .wordmark,
  .tagline {
    transition: opacity 180ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .mark.leaving,
  .wordmark.leaving,
  .tagline.leaving {
    opacity: 0;
  }

  .mark {
    display: block;
    width: 64px;
    height: 64px;
    border-radius: 16px;
    object-fit: cover;
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--lw-text-primary) 8%, transparent);
  }

  .wordmark {
    margin: 24px 0 0;
    padding-left: 0.16em;
    font-family: 'Space Grotesk', var(--lw-font-family);
    font-size: 28px;
    line-height: 32px;
    font-weight: 500;
    letter-spacing: 0.16em;
    color: var(--lw-text-primary);
  }

  .tagline {
    margin: 8px 0 0;
    font-size: 14px;
    line-height: 20px;
    font-weight: 400;
    color: var(--lw-text-secondary);
  }

  .continue {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    min-width: 168px;
    height: 44px;
    margin-top: 36px;
    padding: 0 24px;
    border: 1px solid color-mix(in srgb, var(--lw-text-primary) 16%, transparent);
    border-radius: 10px;
    background: transparent;
    color: var(--lw-text-primary);
    font-family: inherit;
    font-size: 14px;
    font-weight: 500;
    letter-spacing: 0;
    cursor: pointer;
    transition:
      background-color 140ms cubic-bezier(0.22, 1, 0.36, 1),
      border-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
      color 200ms cubic-bezier(0.22, 1, 0.36, 1) 100ms,
      transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .continue:not(:disabled):hover {
    background-color: color-mix(in srgb, var(--lw-text-primary) 6%, transparent);
    border-color: color-mix(in srgb, var(--lw-text-primary) 30%, transparent);
  }

  .continue:not(:disabled):active {
    transform: scale(0.985);
  }

  .continue:disabled {
    cursor: default;
  }

  .continue.filled {
    color: var(--lw-on-accent);
    border-color: transparent;
    pointer-events: none;
  }

  .btn-text {
    display: block;
    height: 20px;
    overflow: hidden;
  }

  .btn-roll {
    display: flex;
    flex-direction: column;
    transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .continue.filled .btn-roll {
    transform: translate3d(0, -20px, 0);
  }

  .btn-line {
    display: block;
    height: 20px;
    line-height: 20px;
    white-space: nowrap;
  }

  .btn-arrow {
    display: flex;
    transition:
      transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
      opacity 180ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .continue:not(:disabled):hover .btn-arrow {
    transform: translateX(2px);
  }

  .continue.filled .btn-arrow {
    opacity: 0;
    transform: translateX(4px);
  }

  .credit {
    position: relative;
    z-index: 2;
    flex: none;
    padding: 0 24px 24px;
    text-align: center;
    font-size: 12px;
    line-height: 16px;
    letter-spacing: 0;
    color: var(--lw-text-tertiary);
    transition: opacity 200ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .credit.leaving {
    opacity: 0;
  }

  .credit-name {
    font-weight: 500;
    color: var(--lw-text-secondary);
  }

  /* The flood sits above the splash background and below the Continue button.
     It grows from a point at the button centre to the button rectangle (380ms),
     then keeps growing until it covers the whole window (1000ms). */
  .flood {
    position: absolute;
    inset: 0;
    z-index: 1;
    pointer-events: none;
    background: var(--lw-accent);
    clip-path: inset(
      var(--flood-ct, 50%) var(--flood-cr, 50%) var(--flood-cb, 50%) var(--flood-cl, 50%) round 10px
    );
    animation: flood 1380ms linear both;
    will-change: clip-path;
  }

  @keyframes flood {
    0% {
      clip-path: inset(
        var(--flood-ct, 50%) var(--flood-cr, 50%) var(--flood-cb, 50%) var(--flood-cl, 50%) round 10px
      );
      animation-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
    }
    27.54% {
      clip-path: inset(
        var(--flood-t, 0px) var(--flood-r, 0px) var(--flood-b, 0px) var(--flood-l, 0px) round 10px
      );
      animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1);
    }
    100% {
      clip-path: inset(0px 0px 0px 0px round 0px);
    }
  }

  /* One entrance for the whole screen: a short fade and rise, staggered top to bottom. */
  .rise {
    animation: rise 560ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
    animation-delay: var(--delay, 0ms);
  }

  @keyframes rise {
    from {
      opacity: 0;
      transform: translate3d(0, 12px, 0);
    }
    to {
      opacity: 1;
      transform: translate3d(0, 0, 0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .splash,
    .chrome,
    .stage,
    .credit,
    .mark,
    .wordmark,
    .tagline,
    .continue,
    .btn-roll,
    .btn-arrow,
    .flood {
      transition-duration: 60ms;
      transition-delay: 0ms;
    }

    .rise {
      animation: none;
    }
  }

  :global(:root[data-reduced-motion]) .splash,
  :global(:root[data-reduced-motion]) .chrome,
  :global(:root[data-reduced-motion]) .stage,
  :global(:root[data-reduced-motion]) .credit,
  :global(:root[data-reduced-motion]) .mark,
  :global(:root[data-reduced-motion]) .wordmark,
  :global(:root[data-reduced-motion]) .tagline,
  :global(:root[data-reduced-motion]) .continue,
  :global(:root[data-reduced-motion]) .btn-roll,
  :global(:root[data-reduced-motion]) .btn-arrow,
  :global(:root[data-reduced-motion]) .flood {
    transition-duration: 60ms;
    transition-delay: 0ms;
  }

  :global(:root[data-reduced-motion]) .rise {
    animation: none;
  }
</style>
