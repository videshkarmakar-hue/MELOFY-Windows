<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { getCurrentWindow } from '@tauri-apps/api/window';
  import { detectHostPlatform } from '$src/features/audio_output/platformAudio';
  import { isTauriRuntime } from '$src/lib/ipc';
  import { settingsStore } from '$src/state/settings.svelte';
  import { windowState } from '$src/app/window.svelte';
  import { waveTooltip } from '$src/ui/components/tooltip';
  import WaveIcon from '$src/ui/theme/WaveIcon.svelte';

  interface Props {
    /** Fired once the Continue wash has covered the screen: mount the app underneath. */
    onContinue: () => void;
    /** Fired when the splash fade-out has finished and it can unmount. */
    onDone: () => void;
  }

  let { onContinue, onDone }: Props = $props();

  const appWindow = isTauriRuntime() ? getCurrentWindow() : null;
  const isMac = detectHostPlatform() === 'macos';

  let starting = $state(false);
  let screenFill = $state(false);
  let fading = $state(false);
  let buttonEl = $state<HTMLButtonElement | null>(null);
  let timers: ReturnType<typeof setTimeout>[] = [];

  onMount(() => {
    buttonEl?.focus({ preventScroll: true });
  });

  onDestroy(() => {
    for (const t of timers) clearTimeout(t);
    timers = [];
  });

  function later(fn: () => void, ms: number) {
    timers.push(setTimeout(fn, ms));
  }

  function continueToApp() {
    if (starting) return;
    starting = true;
    const reduced = settingsStore.reduceMotion;
    // 1. The button fills with the accent colour.
    // 2. The colour expands to cover the whole screen.
    // 3. The app fades up underneath while the splash fades out over it.
    later(() => { screenFill = true; }, reduced ? 30 : 380);
    later(() => { onContinue(); fading = true; }, reduced ? 60 : 850);
    later(() => { onDone(); }, reduced ? 120 : 1380);
  }
</script>

<div
  class="greeting"
  class:fading
  role="dialog"
  aria-modal="true"
  aria-labelledby="greeting-title"
>
  <div class="ambient" aria-hidden="true">
    <span class="orb orb-accent"></span>
    <span class="orb orb-neutral"></span>
  </div>

  <div class="screen-fill" class:on={screenFill} aria-hidden="true"></div>

  <header class="greeting-chrome" data-tauri-drag-region>
    {#if appWindow && !isMac}
      <div class="ml-auto flex h-full items-center">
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

  <div class="content lw-scroll min-h-0 flex-1" class:dimmed={screenFill}>
    <div class="flex min-h-full flex-col items-center justify-center px-6 py-10 text-center">
      <div class="logo-wrap rise" style="--d: 60ms">
        <span class="logo-ring" aria-hidden="true"></span>
        <img
          src="/melofy-logo.png"
          alt=""
          width="72"
          height="72"
          class="logo-img"
          draggable="false"
        />
      </div>

      <p class="eyebrow rise" style="--d: 160ms">MELOFY</p>

      <h1
        id="greeting-title"
        class="title rise"
        style="--d: 240ms"
      >
        Thank you for being with us
      </h1>

      <p class="subtitle rise" style="--d: 330ms">
        Your music, beautifully simple.
      </p>

      <span class="divider rise" style="--d: 410ms" aria-hidden="true"></span>

      <button
        bind:this={buttonEl}
        type="button"
        onclick={continueToApp}
        disabled={starting}
        class="continue-btn lw-press lw-btn-label rise"
        class:filled={starting}
        style="--d: 490ms"
        aria-live="polite"
      >
        <span class="btn-fill" aria-hidden="true"></span>
        <span class="btn-label">{starting ? 'Opening' : 'Continue'}</span>
        <span class="btn-arrow" aria-hidden="true">
          <WaveIcon name="arrowRight" size={16} />
        </span>
      </button>
    </div>
  </div>

  <footer class="credit rise" style="--d: 580ms" class:dimmed={screenFill}>
    Crafted By <strong>VIDESH KARMAKAR</strong>
  </footer>
</div>

<style>
  .greeting {
    position: relative;
    display: flex;
    height: 100%;
    width: 100%;
    flex-direction: column;
    overflow: hidden;
    background: var(--lw-bg);
    color: var(--lw-text-primary);
    opacity: 1;
    transition: opacity 520ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .greeting.fading {
    opacity: 0;
    pointer-events: none;
  }

  /* Soft drifting ambience behind everything. */
  .ambient {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
  }

  .orb {
    position: absolute;
    border-radius: 999px;
    filter: blur(90px);
    opacity: 0.5;
  }

  .orb-accent {
    width: 380px;
    height: 380px;
    left: 50%;
    top: 34%;
    transform: translate(-50%, -50%);
    background: color-mix(in srgb, var(--lw-accent) 20%, transparent);
    animation: orbFloat 11s ease-in-out infinite alternate;
  }

  .orb-neutral {
    width: 300px;
    height: 300px;
    right: 12%;
    bottom: 6%;
    background: color-mix(in srgb, var(--lw-surface-overlay) 65%, transparent);
    animation: orbFloat 15s ease-in-out infinite alternate-reverse;
  }

  /* The accent wash that expands from the button to cover the whole screen. */
  .screen-fill {
    position: absolute;
    inset: 0;
    z-index: 4;
    pointer-events: none;
    background: linear-gradient(
      160deg,
      color-mix(in srgb, var(--lw-accent) 88%, white 6%),
      var(--lw-accent) 55%,
      color-mix(in srgb, var(--lw-accent) 92%, black 10%)
    );
    clip-path: circle(0% at 50% 68%);
    transition: clip-path 720ms cubic-bezier(0.65, 0, 0.25, 1);
  }

  .screen-fill.on {
    clip-path: circle(125% at 50% 68%);
  }

  .greeting-chrome {
    position: relative;
    z-index: 5;
    display: flex;
    height: var(--lw-titlebar-h, 44px);
    flex: none;
  }

  .win-btn {
    display: flex;
    width: 44px;
    height: var(--lw-titlebar-h, 44px);
    align-items: center;
    justify-content: center;
    color: var(--lw-text-secondary);
    cursor: pointer;
    transition:
      background-color 110ms ease,
      color 110ms ease;
  }

  .win-btn:hover {
    background: var(--lw-wash-hover);
    color: var(--lw-text-primary);
  }

  .win-btn.danger:hover {
    background: var(--lw-danger);
    color: #fff;
  }

  .content {
    position: relative;
    z-index: 3;
    transition:
      opacity 360ms ease 120ms,
      transform 360ms ease 120ms;
  }

  .content.dimmed {
    opacity: 0;
    transform: translateY(-10px) scale(0.99);
    pointer-events: none;
  }

  .logo-wrap {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .logo-ring {
    position: absolute;
    width: 104px;
    height: 104px;
    border-radius: 32px;
    border: 1px solid color-mix(in srgb, var(--lw-accent) 45%, transparent);
    animation: ringPulse 3.2s cubic-bezier(0.22, 1, 0.36, 1) infinite;
  }

  .logo-img {
    width: 72px;
    height: 72px;
    border-radius: 20px;
    object-fit: cover;
    box-shadow:
      0 18px 44px -12px color-mix(in srgb, var(--lw-accent) 45%, transparent),
      0 2px 0 0 rgba(255, 255, 255, 0.1) inset;
    animation: logoFloat 5s ease-in-out infinite alternate;
  }

  .eyebrow {
    margin-top: 26px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.42em;
    padding-left: 0.42em;
    color: var(--lw-accent);
  }

  .title {
    margin-top: 14px;
    max-width: 520px;
    font-family: var(--lw-font-display);
    font-size: clamp(28px, 5vw, 40px);
    line-height: 1.15;
    font-weight: 650;
    letter-spacing: -0.02em;
    color: var(--lw-text-primary);
    text-wrap: balance;
  }

  .subtitle {
    margin-top: 12px;
    font-size: 14.5px;
    line-height: 1.6;
    color: var(--lw-text-secondary);
  }

  .divider {
    display: block;
    width: 44px;
    height: 2px;
    margin-top: 26px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--lw-accent) 70%, transparent);
    transform-origin: center;
    animation:
      riseIn 700ms cubic-bezier(0.22, 1, 0.36, 1) both,
      dividerGrow 2.6s cubic-bezier(0.22, 1, 0.36, 1) 700ms infinite alternate;
  }

  /* Outline pill that floods with the accent colour on tap. */
  .continue-btn {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    margin-top: 30px;
    min-width: 168px;
    height: 44px;
    padding: 0 26px;
    border-radius: 999px;
    border: 1px solid color-mix(in srgb, var(--lw-accent) 55%, var(--lw-outline));
    background: color-mix(in srgb, var(--lw-card-fill) 55%, transparent);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    color: var(--lw-text-primary);
    font-size: 14px;
    font-weight: 650;
    cursor: pointer;
    transition:
      color 260ms ease 140ms,
      border-color 300ms ease,
      transform 160ms cubic-bezier(0.22, 1, 0.36, 1),
      box-shadow 300ms ease;
  }

  .continue-btn:not(:disabled):hover {
    border-color: var(--lw-accent);
    transform: translateY(-1px);
    box-shadow: 0 10px 28px -10px color-mix(in srgb, var(--lw-accent) 55%, transparent);
  }

  .continue-btn:not(:disabled):active {
    transform: scale(0.97);
  }

  .continue-btn:disabled {
    cursor: default;
  }

  .btn-fill {
    position: absolute;
    inset: 0;
    z-index: -1;
    background: var(--lw-accent);
    transform: scaleX(0);
    transform-origin: left center;
    transition: transform 480ms cubic-bezier(0.65, 0, 0.25, 1);
  }

  .continue-btn.filled {
    color: var(--lw-on-accent);
    border-color: transparent;
    box-shadow: 0 14px 36px -10px color-mix(in srgb, var(--lw-accent) 65%, transparent);
  }

  .continue-btn.filled .btn-fill {
    transform: scaleX(1);
  }

  .btn-label {
    line-height: 1;
  }

  .btn-arrow {
    display: flex;
    transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .continue-btn:not(:disabled):hover .btn-arrow {
    transform: translateX(3px);
  }

  .continue-btn.filled .btn-arrow {
    animation: arrowNudge 480ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .credit {
    position: relative;
    z-index: 3;
    flex: none;
    padding: 0 24px 22px;
    text-align: center;
    font-size: 11px;
    letter-spacing: 0.24em;
    color: var(--lw-text-tertiary);
    transition: opacity 300ms ease 120ms;
  }

  .credit strong {
    font-weight: 700;
    color: var(--lw-text-secondary);
  }

  .credit.dimmed {
    opacity: 0;
  }

  .rise {
    animation: riseIn 700ms cubic-bezier(0.22, 1, 0.36, 1) both;
    animation-delay: var(--d, 0ms);
  }

  /* The divider carries its own rise; keep the grow pulse after it lands. */
  .divider.rise {
    animation-delay: var(--d, 0ms), calc(var(--d, 0ms) + 700ms);
  }

  @keyframes riseIn {
    from {
      opacity: 0;
      transform: translate3d(0, 16px, 0);
      filter: blur(4px);
    }
    to {
      opacity: 1;
      transform: translate3d(0, 0, 0);
      filter: blur(0);
    }
  }

  @keyframes logoFloat {
    from {
      translate: 0 -3px;
    }
    to {
      translate: 0 4px;
    }
  }

  @keyframes ringPulse {
    0% {
      opacity: 0.85;
      transform: scale(0.82);
    }
    70% {
      opacity: 0;
      transform: scale(1.18);
    }
    100% {
      opacity: 0;
      transform: scale(1.18);
    }
  }

  @keyframes dividerGrow {
    from {
      transform: scaleX(0.7);
      opacity: 0.65;
    }
    to {
      transform: scaleX(1.25);
      opacity: 1;
    }
  }

  @keyframes arrowNudge {
    0% {
      transform: translateX(0);
    }
    45% {
      transform: translateX(5px);
    }
    100% {
      transform: translateX(2px);
    }
  }

  @keyframes orbFloat {
    from {
      translate: -14px -10px;
    }
    to {
      translate: 16px 14px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .greeting,
    .screen-fill,
    .btn-fill,
    .content,
    .credit,
    .continue-btn {
      transition-duration: 60ms;
    }

    .rise,
    .logo-img,
    .logo-ring,
    .divider,
    .orb,
    .btn-arrow {
      animation: none !important;
    }
  }

  :global(:root[data-reduced-motion]) .rise,
  :global(:root[data-reduced-motion]) .logo-img,
  :global(:root[data-reduced-motion]) .logo-ring,
  :global(:root[data-reduced-motion]) .divider,
  :global(:root[data-reduced-motion]) .orb,
  :global(:root[data-reduced-motion]) .btn-arrow {
    animation: none !important;
  }

  :global(:root[data-reduced-motion]) .greeting,
  :global(:root[data-reduced-motion]) .screen-fill,
  :global(:root[data-reduced-motion]) .btn-fill,
  :global(:root[data-reduced-motion]) .content,
  :global(:root[data-reduced-motion]) .credit,
  :global(:root[data-reduced-motion]) .continue-btn {
    transition-duration: 60ms;
  }
</style>
