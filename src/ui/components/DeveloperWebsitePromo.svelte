<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { windowState } from '$src/app/window.svelte';
  import { isTauriRuntime } from '$src/lib/ipc';
  import { settingsStore } from '$src/state/settings.svelte';
  import WaveIcon from '$src/ui/theme/WaveIcon.svelte';

  const WEBSITE_URL = 'https://videshkarmakarlive.vercel.app/';
  // Shared schedule across launches: nextAt is stored the moment the popup opens.
  const NEXT_KEY = 'melofy.websitepromo.next.v1';
  const FIRST_MIN_MS = 3 * 60 * 1000;
  const FIRST_MAX_MS = 7 * 60 * 1000;
  const DUE_MIN_MS = 45 * 1000;
  const DUE_MAX_MS = 150 * 1000;
  const GAP_MIN_MS = 6 * 60 * 60 * 1000;
  const GAP_MAX_MS = 12 * 60 * 60 * 1000;
  const EXIT_MS = 240;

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
  // Never open right at launch: 3-7 minutes on the first run, or 45-150 seconds
  // once a previous cooldown has already elapsed.
  const openingDelay = storedNextAt
    ? randomBetween(DUE_MIN_MS, DUE_MAX_MS)
    : randomBetween(FIRST_MIN_MS, FIRST_MAX_MS);
  let eligibleAt = Math.max(storedNextAt, Date.now() + openingDelay);
  let visible = $state(false);
  let closing = $state(false);
  let shownThisSession = false;
  let closeBtn = $state<HTMLButtonElement | null>(null);
  let cardEl = $state<HTMLElement | null>(null);
  let closeTimer: ReturnType<typeof setTimeout> | undefined;

  function canShowNow(): boolean {
    if (visible || closing || shownThisSession) return false;
    if (Date.now() < eligibleAt) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;
    // Only while the user is actually in the app, never over a playing video or another dialog.
    if (typeof document !== 'undefined' && !document.hasFocus()) return false;
    if (windowState.isMiniPlayer || windowState.welcomeOpen) return false;
    if (typeof document !== 'undefined' && document.querySelector('dialog[open]')) return false;
    return true;
  }

  async function showPopup() {
    visible = true;
    closing = false;
    shownThisSession = true;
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
    const firstCheck = setTimeout(tickTimer, 5000);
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
        cardEl.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]')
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
</script>

<svelte:window onkeydown={onKeydown} />

{#if visible}
  <div
    class="promo-backdrop"
    class:closing
    role="presentation"
    onclick={(e) => {
      if (e.target === e.currentTarget) closePopup();
    }}
  >
    <div class="promo-ambient" aria-hidden="true">
      <span class="orb orb-accent"></span>
      <span class="orb orb-neutral"></span>
    </div>

    <section
      bind:this={cardEl}
      class="promo-card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="promo-title"
      aria-describedby="promo-subtitle"
    >
      <button
        bind:this={closeBtn}
        type="button"
        class="promo-close lw-press"
        aria-label="Close"
        onclick={closePopup}
      >
        <WaveIcon name="close" size={13} />
      </button>

      <div class="promo-banner stagger" style="--d: 30ms">
        <img
          src="/developer-credit.png"
          alt="Videsh Karmakar, developer and music producer"
          width="1106"
          height="622"
          draggable="false"
        />
        <span class="banner-sheen" aria-hidden="true"></span>
      </div>

      <div class="promo-copy stagger" style="--d: 100ms">
        <h2 id="promo-title" class="promo-title">
          Visit My Official Website &amp; Explore More Apps.
        </h2>
        <p id="promo-subtitle" class="promo-sub">Explore beyond. Discover more.</p>
      </div>

      <button
        type="button"
        class="url-pill stagger"
        style="--d: 170ms"
        aria-label="Open videshkarmakarlive.vercel.app in your browser"
        onclick={() => void openLink(WEBSITE_URL)}
      >
        <span class="url-text">{WEBSITE_URL}</span>
        <span class="url-icon" aria-hidden="true">
          <WaveIcon name="external" size={13} />
        </span>
      </button>

      <footer class="promo-actions stagger" style="--d: 240ms">
        <button type="button" class="ghost-btn lw-press" onclick={closePopup}>
          Close
        </button>
        <button
          type="button"
          class="cta-btn lw-press"
          onclick={() => void openLink(WEBSITE_URL)}
        >
          <span>Visit Website</span>
          <span class="cta-arrow" aria-hidden="true">
            <WaveIcon name="arrowRight" size={13} />
          </span>
        </button>
      </footer>
    </section>
  </div>
{/if}

<style>
  .promo-backdrop {
    position: fixed;
    inset: 0;
    z-index: 80;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    background: rgba(0, 0, 0, 0.5);
    -webkit-backdrop-filter: blur(10px);
    backdrop-filter: blur(10px);
    animation: backdropIn 300ms ease-out both;
  }

  .promo-backdrop.closing {
    animation: backdropOut 240ms ease-in both;
    pointer-events: none;
  }

  .promo-ambient {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
  }

  .orb {
    position: absolute;
    border-radius: 999px;
    filter: blur(90px);
    opacity: 0.55;
  }

  .orb-accent {
    width: 360px;
    height: 360px;
    left: 50%;
    top: 26%;
    transform: translate(-50%, -50%);
    background: color-mix(in srgb, var(--lw-accent) 26%, transparent);
    animation: orbFloat 12s ease-in-out infinite alternate;
  }

  .orb-neutral {
    width: 300px;
    height: 300px;
    right: 18%;
    bottom: 12%;
    background: color-mix(in srgb, var(--lw-surface-overlay) 70%, transparent);
    animation: orbFloat 16s ease-in-out infinite alternate-reverse;
  }

  .promo-card {
    position: relative;
    width: 100%;
    max-width: 440px;
    max-height: calc(100vh - 48px);
    overflow-y: auto;
    scrollbar-width: none;
    display: flex;
    flex-direction: column;
    gap: 18px;
    padding: 20px;
    border-radius: 28px;
    color: var(--lw-text-primary);
    background: color-mix(in srgb, var(--lw-surface) 82%, transparent);
    -webkit-backdrop-filter: blur(34px) saturate(1.5);
    backdrop-filter: blur(34px) saturate(1.5);
    border: 1px solid color-mix(in srgb, var(--lw-outline) 80%, transparent);
    box-shadow:
      0 36px 80px -24px rgba(0, 0, 0, 0.8),
      0 2px 0 0 rgba(255, 255, 255, 0.04) inset,
      0 1px 0 rgba(255, 255, 255, 0.12) inset;
    animation: cardEnter 520ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .promo-card::-webkit-scrollbar {
    display: none;
  }

  .promo-backdrop.closing .promo-card {
    animation: cardExit 240ms cubic-bezier(0.4, 0, 1, 1) both;
  }

  .promo-close {
    position: absolute;
    top: 30px;
    right: 30px;
    z-index: 3;
    display: flex;
    width: 30px;
    height: 30px;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    color: rgba(255, 255, 255, 0.82);
    background: rgba(10, 10, 14, 0.42);
    border: 1px solid rgba(255, 255, 255, 0.14);
    -webkit-backdrop-filter: blur(14px);
    backdrop-filter: blur(14px);
    cursor: pointer;
    transition:
      background-color 160ms ease,
      color 160ms ease,
      transform 160ms ease;
  }

  .promo-close:hover {
    background: rgba(10, 10, 14, 0.62);
    color: #fff;
  }

  .promo-close:active {
    transform: scale(0.92);
  }

  .promo-banner {
    position: relative;
    overflow: hidden;
    border-radius: 18px;
    border: 1px solid color-mix(in srgb, var(--lw-outline) 70%, transparent);
    background: var(--lw-bg-deep, #010308);
    aspect-ratio: 1106 / 622;
  }

  .promo-banner img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    transform: scale(1.045);
    animation: bannerSettle 900ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .banner-sheen {
    position: absolute;
    inset: 0;
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.1), transparent 28%),
      linear-gradient(0deg, rgba(0, 0, 0, 0.34), transparent 45%);
    pointer-events: none;
  }

  .promo-copy {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 0 4px;
  }

  .promo-title {
    margin: 0;
    font-family: var(--lw-font-display);
    font-size: clamp(20px, 4.6vw, 25px);
    line-height: 1.2;
    font-weight: 650;
    letter-spacing: -0.022em;
    text-wrap: balance;
    color: var(--lw-text-primary);
  }

  .promo-sub {
    margin: 0;
    font-family: var(--lw-font-family);
    font-size: 10.5px;
    line-height: 1.5;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--lw-text-tertiary);
  }

  .url-pill {
    display: flex;
    width: 100%;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 11px 14px;
    border-radius: 14px;
    border: 1px solid color-mix(in srgb, var(--lw-outline) 75%, transparent);
    background: color-mix(in srgb, var(--lw-card-fill) 90%, transparent);
    color: var(--lw-text-primary);
    cursor: pointer;
    text-align: left;
    transition:
      border-color 160ms ease,
      background-color 160ms ease,
      transform 160ms ease;
  }

  .url-pill:hover,
  .url-pill:focus-visible {
    border-color: color-mix(in srgb, var(--lw-accent) 62%, var(--lw-outline));
    background: color-mix(in srgb, var(--lw-accent) 8%, var(--lw-card-fill));
  }

  .url-pill:active {
    transform: scale(0.985);
  }

  .url-text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12.5px;
    font-weight: 500;
    letter-spacing: 0.01em;
    color: var(--lw-text-secondary);
  }

  .url-icon {
    flex: none;
    display: flex;
    color: var(--lw-text-tertiary);
    transition:
      color 160ms ease,
      transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .url-pill:hover .url-icon {
    color: var(--lw-accent);
    transform: translate(1px, -1px);
  }

  .promo-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 0 2px 2px;
  }

  .ghost-btn {
    padding: 9px 16px;
    border-radius: 999px;
    font-size: 12.5px;
    font-weight: 600;
    color: var(--lw-text-secondary);
    cursor: pointer;
    transition:
      color 150ms ease,
      background-color 150ms ease;
  }

  .ghost-btn:hover {
    color: var(--lw-text-primary);
    background: var(--lw-wash-hover);
  }

  .cta-btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 10px 20px;
    border-radius: 999px;
    font-size: 12.5px;
    font-weight: 650;
    letter-spacing: 0.01em;
    color: var(--lw-on-accent);
    background: var(--lw-accent);
    cursor: pointer;
    box-shadow:
      0 12px 30px -8px color-mix(in srgb, var(--lw-accent) 55%, transparent),
      0 1px 0 rgba(255, 255, 255, 0.22) inset;
    transition:
      transform 150ms cubic-bezier(0.22, 1, 0.36, 1),
      filter 150ms ease,
      box-shadow 200ms ease;
  }

  .cta-btn:hover {
    filter: brightness(1.07);
    box-shadow:
      0 16px 36px -8px color-mix(in srgb, var(--lw-accent) 65%, transparent),
      0 1px 0 rgba(255, 255, 255, 0.26) inset;
  }

  .cta-btn:active {
    transform: scale(0.955);
  }

  .cta-arrow {
    display: flex;
    transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .cta-btn:hover .cta-arrow {
    transform: translateX(3px);
  }

  .stagger {
    animation: riseIn 520ms cubic-bezier(0.22, 1, 0.36, 1) both;
    animation-delay: var(--d, 0ms);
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

  @keyframes cardEnter {
    0% {
      opacity: 0;
      transform: scale(0.92) translate3d(0, 24px, 0);
      filter: blur(8px);
    }
    62% {
      opacity: 1;
      transform: scale(1.012) translate3d(0, -3px, 0);
      filter: blur(0);
    }
    100% {
      opacity: 1;
      transform: scale(1) translate3d(0, 0, 0);
      filter: blur(0);
    }
  }

  @keyframes cardExit {
    0% {
      opacity: 1;
      transform: scale(1) translate3d(0, 0, 0);
    }
    100% {
      opacity: 0;
      transform: scale(0.95) translate3d(0, 14px, 0);
    }
  }

  @keyframes riseIn {
    from {
      opacity: 0;
      transform: translate3d(0, 14px, 0);
    }
    to {
      opacity: 1;
      transform: translate3d(0, 0, 0);
    }
  }

  @keyframes bannerSettle {
    from {
      transform: scale(1.09);
      filter: saturate(0.92);
    }
    to {
      transform: scale(1.045);
      filter: saturate(1);
    }
  }

  @keyframes orbFloat {
    from {
      translate: -12px -8px;
    }
    to {
      translate: 14px 12px;
    }
  }

  @media (max-width: 520px) {
    .promo-backdrop {
      padding: 16px;
    }
    .promo-card {
      padding: 16px;
      border-radius: 24px;
      gap: 14px;
    }
    .promo-close {
      top: 24px;
      right: 24px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .promo-backdrop,
    .promo-card,
    .stagger,
    .promo-banner img,
    .orb {
      animation: none !important;
    }
    .url-pill,
    .cta-btn,
    .cta-arrow,
    .promo-close {
      transition: none !important;
    }
  }

  :global(:root[data-reduced-motion]) .promo-backdrop,
  :global(:root[data-reduced-motion]) .promo-card,
  :global(:root[data-reduced-motion]) .stagger,
  :global(:root[data-reduced-motion]) .promo-banner img,
  :global(:root[data-reduced-motion]) .orb {
    animation: none !important;
  }

  :global(:root[data-reduced-motion]) .url-pill,
  :global(:root[data-reduced-motion]) .cta-btn,
  :global(:root[data-reduced-motion]) .cta-arrow,
  :global(:root[data-reduced-motion]) .promo-close {
    transition: none !important;
  }
</style>
