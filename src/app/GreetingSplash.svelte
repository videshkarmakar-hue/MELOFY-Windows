<script lang="ts">
  import { onMount } from 'svelte';
  import { getCurrentWindow } from '@tauri-apps/api/window';
  import { detectHostPlatform } from '$src/features/audio_output/platformAudio';
  import { isTauriRuntime } from '$src/lib/ipc';
  import { windowState } from '$src/app/window.svelte';
  import { waveTooltip } from '$src/ui/components/tooltip';
  import WaveIcon from '$src/ui/theme/WaveIcon.svelte';

  interface Props {
    onContinue: () => void;
  }

  let { onContinue }: Props = $props();

  const appWindow = isTauriRuntime() ? getCurrentWindow() : null;
  const isMac = detectHostPlatform() === 'macos';
  const EXIT_MS = 240;

  let leaving = $state(false);
  let starting = $state(false);
  let buttonEl = $state<HTMLButtonElement | null>(null);

  onMount(() => {
    buttonEl?.focus({ preventScroll: true });
  });

  function continueToApp() {
    if (starting) return;
    starting = true;
    leaving = true;
    setTimeout(onContinue, EXIT_MS);
  }
</script>

<div class="greeting" class:leaving role="dialog" aria-modal="true" aria-labelledby="greeting-title">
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

  <div class="lw-scroll min-h-0 flex-1">
    <div class="flex min-h-full items-center justify-center px-6 py-8 md:px-10">
      <div class="w-full max-w-[920px]">
        <div class="flex items-center gap-2.5">
          <img
            src="/melofy-logo.png"
            alt=""
            width="28"
            height="28"
            class="h-7 w-7 rounded-[8px] object-cover"
            draggable="false"
          />
          <span class="text-[14px] font-semibold tracking-[0.08em] text-[var(--lw-text-primary)]">
            MELOFY
          </span>
        </div>

        <div class="mt-8 grid items-center gap-8 md:mt-10 md:grid-cols-[minmax(0,1fr)_minmax(0,360px)] md:gap-12">
          <section>
            <h1
              id="greeting-title"
              class="max-w-[440px] text-[32px] leading-[1.15] font-semibold tracking-[-0.02em] text-[var(--lw-text-primary)]"
            >
              Thank you for being with us
            </h1>

            <div class="mt-4 max-w-[460px] space-y-3 text-[14px] leading-[1.7] text-[var(--lw-text-secondary)]">
              <p>
                Thank you for choosing our application and being a valuable part of our journey.
                Your support, trust, and encouragement mean everything to us.
              </p>
              <p>
                We sincerely appreciate your time and hope you enjoy every moment of using our app.
                We will continue working hard to bring you a better, smoother, and more enjoyable
                experience.
              </p>
            </div>

            <div class="mt-6 flex flex-col gap-0.5">
              <span class="text-[13px] text-[var(--lw-text-secondary)]">
                With gratitude and appreciation,
              </span>
              <span class="text-[14px] font-semibold text-[var(--lw-text-primary)]">
                Videsh Karmakar
              </span>
            </div>

            <button
              bind:this={buttonEl}
              type="button"
              onclick={continueToApp}
              disabled={starting}
              class="greeting-btn lw-press lw-btn-label mt-7 inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[var(--lw-accent)] px-5 text-[14px] font-semibold text-[var(--lw-on-accent)] disabled:cursor-default"
            >
              <span>{starting ? 'Opening' : 'Continue'}</span>
              <WaveIcon name="arrowRight" size={16} />
            </button>
          </section>

          <figure>
            <div class="overflow-hidden rounded-[16px] border border-[var(--lw-outline)] bg-[var(--lw-surface)] p-2">
              <img
                src="/developer-credit.png"
                alt="Videsh Karmakar, creator of MELOFY"
                width="1106"
                height="622"
                class="block aspect-[1106/622] w-full rounded-[8px] object-cover"
                draggable="false"
              />
            </div>
            <figcaption class="mt-3 text-[12px] text-[var(--lw-text-tertiary)]">
              Videsh Karmakar, creator of MELOFY
            </figcaption>
          </figure>
        </div>
      </div>
    </div>
  </div>
</div>

<style>
  .greeting {
    display: flex;
    height: 100%;
    width: 100%;
    flex-direction: column;
    background: var(--lw-bg);
    color: var(--lw-text-primary);
    opacity: 1;
    transform: scale(1);
    transition:
      opacity 240ms var(--ease-native),
      transform 240ms var(--ease-native);
  }

  .greeting.leaving {
    opacity: 0;
    transform: scale(0.985);
    pointer-events: none;
  }

  .greeting-chrome {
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

  .greeting-btn:not(:disabled):hover {
    opacity: 0.9;
  }

  .greeting-btn:not(:disabled):active {
    transform: scale(0.98);
  }

  .greeting-btn {
    transition:
      opacity 110ms ease,
      transform 110ms ease;
  }

  @media (prefers-reduced-motion: reduce) {
    .greeting {
      transition: none;
    }
  }
</style>
