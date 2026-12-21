<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { windowState } from '$src/app/window.svelte';
  import { isTauriRuntime } from '$src/lib/ipc';
  import { playerStore } from '$src/state/player.svelte';
  import { settingsStore } from '$src/state/settings.svelte';
  import WaveIcon from '$src/ui/theme/WaveIcon.svelte';

  type LinkKey = 'website' | 'spotify' | 'instagram' | 'youtube' | 'facebook';

  interface SocialLink {
    key: LinkKey;
    label: string;
    url: string;
    brand: string;
    wide?: boolean;
  }

  const LINKS: SocialLink[] = [
    {
      key: 'website',
      label: 'Website',
      url: 'https://videshkarmakarlive.vercel.app/',
      brand: 'var(--lw-accent-ink)',
      wide: true,
    },
    {
      key: 'spotify',
      label: 'Spotify',
      url: 'https://open.spotify.com/artist/2eJEzi0mzJB60zVJf0OjWP',
      brand: '#1db954',
    },
    {
      key: 'instagram',
      label: 'Instagram',
      url: 'https://www.instagram.com/code.red_videsh/',
      brand: '#e1306c',
    },
    {
      key: 'youtube',
      label: 'YouTube',
      url: 'https://www.youtube.com/@videshkarmakar2000',
      brand: '#ff0033',
    },
    {
      key: 'facebook',
      label: 'Facebook',
      url: 'https://www.facebook.com/gfx.videsh',
      brand: '#1877f2',
    },
  ];

  const NEXT_KEY = 'melofy.devpopup.next.v1';
  const FIRST_MIN_MS = 2 * 60 * 1000;
  const FIRST_MAX_MS = 5 * 60 * 1000;
  const GAP_MIN_MS = 4 * 60 * 60 * 1000;
  const GAP_MAX_MS = 8 * 60 * 60 * 1000;
  const EXIT_MS = 220;

  function randomBetween(min: number, max: number): number {
    return min + Math.random() * (max - min);
  }

  function readNextAt(): number {
    try {
      const raw = localStorage.getItem(NEXT_KEY);
      if (!raw) return 0;
      const parsed = JSON.parse(raw) as { nextAt?: unknown };
      return typeof parsed.nextAt === 'number' ? parsed.nextAt : 0;
    } catch {
      return 0;
    }
  }

  function saveNextAt(nextAt: number) {
    try {
      localStorage.setItem(NEXT_KEY, JSON.stringify({ nextAt }));
    } catch {
      // Storage can be blocked; the popup still works for this session.
    }
  }

  const storedNextAt = readNextAt();
  // Never open right at launch: wait 2-5 minutes on the first run, or 45-150 seconds
  // once the cooldown has already passed.
  const openingDelay = storedNextAt
    ? randomBetween(45 * 1000, 150 * 1000)
    : randomBetween(FIRST_MIN_MS, FIRST_MAX_MS);
  let eligibleAt = Math.max(storedNextAt, Date.now() + openingDelay);
  let visible = $state(false);
  let closing = $state(false);
  let closeBtn = $state<HTMLButtonElement | null>(null);
  let cardEl = $state<HTMLElement | null>(null);
  let closeTimer: ReturnType<typeof setTimeout> | undefined;

  function canShowNow(): boolean {
    if (visible || closing) return false;
    if (Date.now() < eligibleAt) return false;
    if (playerStore.isPlaying || playerStore.isBuffering) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;
    if (windowState.isMiniPlayer || windowState.welcomeOpen) return false;
    if (typeof document !== 'undefined' && document.querySelector('dialog[open]')) return false;
    return true;
  }

  async function showPopup() {
    visible = true;
    closing = false;
    eligibleAt = Date.now() + randomBetween(GAP_MIN_MS, GAP_MAX_MS);
    saveNextAt(eligibleAt);
    await tick();
    closeBtn?.focus({ preventScroll: true });
  }

  function closePopup() {
    if (!visible || closing) return;
    closing = true;
    clearTimeout(closeTimer);
    const wait = settingsStore.reduceMotion ? 0 : EXIT_MS;
    closeTimer = setTimeout(() => {
      visible = false;
      closing = false;
    }, wait);
  }

  function tickTimer() {
    if (canShowNow()) void showPopup();
  }

  onMount(() => {
    const interval = setInterval(tickTimer, 8000);
    const firstCheck = setTimeout(tickTimer, 4000);
    return () => {
      clearInterval(interval);
      clearTimeout(firstCheck);
      clearTimeout(closeTimer);
    };
  });

  function onKeydown(e: KeyboardEvent) {
    if (!visible) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closePopup();
      return;
    }
    if (e.key === 'Tab' && cardEl) {
      const nodes = Array.from(
        cardEl.querySelectorAll<HTMLElement>('button:not([disabled])')
      ).filter((el) => el.offsetParent !== null);
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  async function openLink(url: string) {
    try {
      if (isTauriRuntime()) {
        const { openUrl } = await import('@tauri-apps/plugin-opener');
        await openUrl(url);
      } else {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    } catch {
      try {
        window.open(url, '_blank', 'noopener,noreferrer');
      } catch {
        // Ignore blocked opens.
      }
    }
  }

  function onTilt(e: PointerEvent) {
    if (settingsStore.reduceMotion || e.pointerType === 'touch') return;
    const el = e.currentTarget as HTMLElement;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty('--rx', `${(-py * 12).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${(px * 16).toFixed(2)}deg`);
    el.style.setProperty('--gx', `${((px + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty('--gy', `${((py + 0.5) * 100).toFixed(1)}%`);
  }

  function resetTilt(e: Event) {
    const el = e.currentTarget as HTMLElement;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--gx', '50%');
    el.style.setProperty('--gy', '50%');
  }
</script>

<svelte:window onkeydown={onKeydown} />

{#if visible}
  <div
    class="popup-backdrop"
    class:closing
    role="presentation"
    onclick={(e) => {
      if (e.target === e.currentTarget) closePopup();
    }}
  >
    <section
      bind:this={cardEl}
      class="popup-card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dev-credit-title"
      aria-describedby="dev-credit-name"
    >
      <button
        bind:this={closeBtn}
        type="button"
        class="popup-close lw-press lw-btn-label"
        aria-label="Close"
        onclick={closePopup}
      >
        <WaveIcon name="close" size={13} />
      </button>

      <div class="stagger" style="--d: 40ms">
        <div class="mb-4 h-1 w-8 rounded-full bg-[var(--lw-accent-ink)]" aria-hidden="true"></div>
        <h2
          id="dev-credit-title"
          class="pr-8 text-[21px] leading-[1.2] font-semibold tracking-[-0.02em] text-[var(--lw-text-primary)]"
        >
          Thanks for using my project
        </h2>
        <p
          id="dev-credit-name"
          class="mt-1.5 text-[14px] font-semibold tracking-[-0.005em] text-[var(--lw-text-primary)]"
        >
          Videsh Karmakar
        </p>
        <p class="mt-0.5 text-[12px] text-[var(--lw-text-tertiary)]">Developer of MELOFY</p>
      </div>

      <div class="stagger mt-4" style="--d: 100ms">
        <div
          class="overflow-hidden rounded-[16px] border border-[var(--lw-outline)] bg-[var(--lw-surface)] p-1.5"
        >
          <img
            src="/developer-credit.png"
            alt="Videsh Karmakar"
            width="1106"
            height="622"
            class="mx-auto block aspect-[1106/622] w-full max-w-[300px] rounded-[10px] object-cover"
            draggable="false"
          />
        </div>
      </div>

      <div class="stagger mt-5 flex items-center gap-3" style="--d: 170ms">
        <span class="text-[12px] font-medium text-[var(--lw-text-secondary)]">Connect me</span>
        <span class="h-px flex-1 bg-[var(--lw-divider)]" aria-hidden="true"></span>
      </div>

      <div class="social-stage mt-3 grid grid-cols-2 gap-2">
        {#each LINKS as link, i (link.key)}
          <div
            class="social-enter {link.wide ? 'col-span-2' : ''}"
            style="--i: {i}"
          >
            <button
              type="button"
              class="social-card group lw-press lw-btn-label"
              style="--brand: {link.brand}"
              aria-label="Open {link.label}"
              onclick={() => void openLink(link.url)}
              onpointermove={onTilt}
              onpointerleave={resetTilt}
              onblur={resetTilt}
            >
              <span class="social-icon" aria-hidden="true">
                {#if link.key === 'website'}
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" />
                  </svg>
                {:else if link.key === 'spotify'}
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M7.6 9.8c3-.8 6.2-.5 8.7 1M8.2 12.7c2.5-.6 5-.4 7 .8M9 15.5c1.8-.4 3.6-.3 5.2.5" />
                  </svg>
                {:else if link.key === 'instagram'}
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17" cy="7" r="1" fill="currentColor" stroke="none" />
                  </svg>
                {:else if link.key === 'youtube'}
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="2.8" y="5.5" width="18.4" height="13" rx="4" />
                    <path d="M10.2 9.2 15 12l-4.8 2.8V9.2Z" fill="currentColor" stroke="none" />
                  </svg>
                {:else if link.key === 'facebook'}
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M14.5 4h-2.2A3.3 3.3 0 0 0 9 7.3V10H6.8v3H9v7h3.2v-7h2.4l.5-3h-2.9V7.6c0-.4.3-.6.7-.6h1.6V4Z" />
                  </svg>
                {/if}
              </span>
              <span class="social-label">{link.label}</span>
              <span class="social-arrow" aria-hidden="true">
                <WaveIcon name="external" size={13} />
              </span>
            </button>
          </div>
        {/each}
      </div>
    </section>
  </div>
{/if}

<style>
  .popup-backdrop {
    position: fixed;
    inset: 0;
    z-index: 80;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    background: rgba(0, 0, 0, 0.46);
    -webkit-backdrop-filter: blur(8px);
    backdrop-filter: blur(8px);
    animation: backdropIn 280ms ease-out both;
  }

  .popup-backdrop.closing {
    animation: backdropOut 220ms ease-in both;
    pointer-events: none;
  }

  .popup-card {
    position: relative;
    width: 100%;
    max-width: 420px;
    max-height: calc(100vh - 48px);
    overflow-y: auto;
    scrollbar-width: none;
    border-radius: 24px;
    padding: 24px;
    background: color-mix(in srgb, var(--lw-surface) 88%, transparent);
    -webkit-backdrop-filter: blur(30px) saturate(1.4);
    backdrop-filter: blur(30px) saturate(1.4);
    border: 1px solid var(--lw-outline);
    box-shadow:
      0 28px 64px -18px rgba(0, 0, 0, 0.65),
      inset 0 1px 0 rgba(255, 255, 255, 0.08);
    animation: sheetIn 480ms cubic-bezier(0.22, 1, 0.36, 1) both;
    color: var(--lw-text-primary);
  }

  .popup-card::-webkit-scrollbar {
    display: none;
  }

  .popup-backdrop.closing .popup-card {
    animation: sheetOut 220ms cubic-bezier(0.4, 0, 1, 1) both;
  }

  .popup-close {
    position: absolute;
    top: 14px;
    right: 14px;
    z-index: 2;
    display: flex;
    width: 32px;
    height: 32px;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    color: var(--lw-text-secondary);
    cursor: pointer;
    transition:
      background-color 140ms ease,
      color 140ms ease,
      transform 140ms ease;
  }

  .popup-close:hover {
    background: var(--lw-wash-hover);
    color: var(--lw-text-primary);
  }

  .popup-close:active {
    transform: scale(0.94);
  }

  .stagger {
    animation: riseIn 460ms cubic-bezier(0.22, 1, 0.36, 1) both;
    animation-delay: var(--d, 0ms);
  }

  .social-stage {
    perspective: 800px;
  }

  .social-enter {
    animation: cardIn 460ms cubic-bezier(0.22, 1, 0.36, 1) both;
    animation-delay: calc(210ms + var(--i, 0) * 55ms);
  }

  .social-card {
    position: relative;
    display: flex;
    width: 100%;
    height: 52px;
    align-items: center;
    gap: 10px;
    padding: 0 12px;
    border-radius: 12px;
    border: 1px solid var(--lw-outline);
    background: var(--lw-card-fill, rgba(255, 255, 255, 0.05));
    color: var(--lw-text-primary);
    font-size: 13px;
    font-weight: 500;
    text-align: left;
    cursor: pointer;
    transform-style: preserve-3d;
    transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) translateZ(0);
    transition:
      transform 260ms cubic-bezier(0.22, 1, 0.36, 1),
      border-color 180ms ease,
      background-color 180ms ease,
      box-shadow 260ms cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform;
    overflow: hidden;
    isolation: isolate;
  }

  .social-card::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: inherit;
    background: radial-gradient(
      120% 90% at var(--gx, 50%) var(--gy, 50%),
      color-mix(in srgb, var(--brand) 24%, transparent),
      transparent 62%
    );
    opacity: 0;
    transition: opacity 220ms ease;
    pointer-events: none;
  }

  .social-card:hover,
  .social-card:focus-visible {
    border-color: color-mix(in srgb, var(--brand) 55%, var(--lw-outline));
    transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) translateZ(6px);
    box-shadow:
      0 16px 28px -16px rgba(0, 0, 0, 0.7),
      inset 0 1px 0 rgba(255, 255, 255, 0.12);
  }

  .social-card:hover::after,
  .social-card:focus-visible::after {
    opacity: 1;
  }

  .social-card:active {
    transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) translateZ(2px) scale3d(0.97, 0.97, 0.97);
    transition-duration: 110ms;
  }

  .social-icon {
    display: flex;
    width: 32px;
    height: 32px;
    flex: none;
    align-items: center;
    justify-content: center;
    border-radius: 10px;
    border: 1px solid var(--lw-outline);
    background: var(--lw-surface-overlay);
    color: var(--lw-text-secondary);
    transform: translateZ(18px);
    transition:
      color 180ms ease,
      border-color 180ms ease,
      transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .social-card:hover .social-icon,
  .social-card:focus-visible .social-icon {
    color: var(--brand);
    border-color: color-mix(in srgb, var(--brand) 42%, var(--lw-outline));
  }

  .social-label {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    transform: translateZ(10px);
  }

  .social-arrow {
    display: flex;
    color: var(--lw-text-tertiary);
    opacity: 0;
    transform: translateZ(12px) translateX(-4px);
    transition:
      opacity 180ms ease,
      transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
      color 180ms ease;
  }

  .social-card:hover .social-arrow,
  .social-card:focus-visible .social-arrow {
    opacity: 1;
    color: var(--brand);
    transform: translateZ(12px) translateX(0);
  }

  @keyframes backdropIn {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  @keyframes backdropOut {
    from {
      opacity: 1;
    }
    to {
      opacity: 0;
    }
  }

  @keyframes sheetIn {
    0% {
      opacity: 0;
      transform: translate3d(0, 22px, 0) scale(0.92);
    }
    65% {
      opacity: 1;
      transform: translate3d(0, -3px, 0) scale(1.012);
    }
    100% {
      opacity: 1;
      transform: translate3d(0, 0, 0) scale(1);
    }
  }

  @keyframes sheetOut {
    0% {
      opacity: 1;
      transform: translate3d(0, 0, 0) scale(1);
    }
    100% {
      opacity: 0;
      transform: translate3d(0, 16px, 0) scale(0.94);
    }
  }

  @keyframes riseIn {
    from {
      opacity: 0;
      transform: translate3d(0, 12px, 0);
    }
    to {
      opacity: 1;
      transform: translate3d(0, 0, 0);
    }
  }

  @keyframes cardIn {
    from {
      opacity: 0;
      transform: translate3d(0, 14px, 0) scale(0.96);
    }
    to {
      opacity: 1;
      transform: translate3d(0, 0, 0) scale(1);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .popup-backdrop,
    .popup-card,
    .stagger,
    .social-enter {
      animation: none !important;
    }
    .social-card,
    .social-icon,
    .social-arrow {
      transition: none !important;
      transform: none !important;
    }
  }

  :global(:root[data-reduced-motion]) .popup-backdrop,
  :global(:root[data-reduced-motion]) .popup-card,
  :global(:root[data-reduced-motion]) .stagger,
  :global(:root[data-reduced-motion]) .social-enter {
    animation: none !important;
  }

  :global(:root[data-reduced-motion]) .social-card,
  :global(:root[data-reduced-motion]) .social-icon,
  :global(:root[data-reduced-motion]) .social-arrow {
    transition: none !important;
    transform: none !important;
  }
</style>
