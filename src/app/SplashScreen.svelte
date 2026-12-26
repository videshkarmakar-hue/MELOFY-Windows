<script lang="ts">
  import { onMount } from 'svelte';

  interface Props {
    /** Called once the exit animation has finished and the splash is removed. */
    onfinish?: () => void;
  }

  let { onfinish }: Props = $props();

  // Total on-screen time ~4.85s: one continuous 4.2s reveal/zoom arc, then a
  // 650ms zoom-through exit into the app.
  const SHOW_MS = 4200;
  const EXIT_MS = 650;
  const REDUCED_SHOW_MS = 900;
  const WORDMARK = 'MELOFY';

  let exiting = $state(false);
  let reduced = $state(false);
  let finished = false;

  function finish() {
    if (finished) return;
    finished = true;
    onfinish?.();
  }

  onMount(() => {
    reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const showMs = reduced ? REDUCED_SHOW_MS : SHOW_MS;
    const exitMs = reduced ? 150 : EXIT_MS;

    const exitTimer = window.setTimeout(() => {
      exiting = true;
    }, showMs);
    const doneTimer = window.setTimeout(finish, showMs + exitMs);

    const skip = () => {
      if (exiting) return;
      exiting = true;
      window.setTimeout(finish, exitMs);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') skip();
    };

    const onPointer = () => skip();
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
    };
  });
</script>

<div
  class="splash"
  class:exiting
  class:reduced
  style="--splash-show-ms: {reduced ? REDUCED_SHOW_MS : SHOW_MS}ms"
  role="status"
  aria-label="MELOFY loading"
>
  <div class="splash-glow" aria-hidden="true"></div>
  <div class="splash-orbit splash-orbit-lg" aria-hidden="true"></div>
  <div class="splash-orbit splash-orbit-sm" aria-hidden="true"></div>

  <main class="splash-stage">
    <div class="splash-logo-wrap">
      <div class="splash-pulse" aria-hidden="true"></div>
      <div class="splash-pulse splash-pulse-delayed" aria-hidden="true"></div>

      <svg class="splash-ring-svg" viewBox="0 0 176 176" aria-hidden="true">
        <defs>
          <linearGradient id="splash-ring-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ff4d6d" />
            <stop offset="100%" stop-color="#c50337" />
          </linearGradient>
        </defs>
        <circle class="splash-ring-track" cx="88" cy="88" r="82" />
        <circle class="splash-ring-progress" cx="88" cy="88" r="82" />
      </svg>

      <div class="splash-logo">
        <img src="/melofy-splash-logo.png" alt="" draggable="false" />
      </div>
    </div>

    <div class="splash-word">
      <h1 class="splash-wordmark" aria-label={WORDMARK}>
        {#each WORDMARK.split('') as ch, i (ch + i)}
          <span class="splash-letter" style="--i: {i}" aria-hidden="true">{ch}</span>
        {/each}
      </h1>
      <p class="splash-tag" aria-hidden="true">Music</p>
    </div>
  </main>
</div>

<style>
  .splash {
    --splash-show-ms: 4200ms;
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    background:
      radial-gradient(120% 90% at 50% 0%, #0a1220 0%, #02060e 55%),
      #02060e;
    color: #fdfcff;
    font-family: 'Space Grotesk', 'Segoe UI', system-ui, sans-serif;
    transition: opacity 650ms cubic-bezier(0.4, 0, 0.2, 1);
    will-change: opacity;
  }

  .splash.exiting {
    opacity: 0;
    pointer-events: none;
  }

  .splash.reduced {
    transition-duration: 150ms;
  }

  /* Centre stage pushes toward the viewer on exit: zoom-through into the app. */
  .splash-stage {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 38px;
    padding: 0 40px;
    transition:
      transform 650ms cubic-bezier(0.55, 0, 0.55, 1),
      filter 650ms cubic-bezier(0.55, 0, 0.55, 1),
      opacity 650ms cubic-bezier(0.4, 0, 0.2, 1);
    will-change: transform, filter, opacity;
  }

  .splash.exiting .splash-stage {
    opacity: 0;
    transform: scale3d(1.18, 1.18, 1) translate3d(0, -6px, 0);
    filter: blur(10px);
  }

  .splash.reduced .splash-stage {
    transition-duration: 150ms;
  }

  /* --- Ambient layers -------------------------------------------------- */

  .splash-glow {
    position: absolute;
    width: 560px;
    height: 560px;
    border-radius: 9999px;
    background: radial-gradient(
      circle,
      rgba(197, 3, 55, 0.3) 0%,
      rgba(197, 3, 55, 0.1) 42%,
      transparent 68%
    );
    pointer-events: none;
    animation: splash-glow var(--splash-show-ms) cubic-bezier(0.22, 1, 0.36, 1) both;
    will-change: transform, opacity;
  }

  .splash.exiting .splash-glow {
    opacity: 0;
    transition: opacity 650ms cubic-bezier(0.4, 0, 0.2, 1);
  }

  .splash-orbit {
    position: absolute;
    border-radius: 9999px;
    border: 1px solid rgba(253, 252, 255, 0.05);
    pointer-events: none;
    animation: splash-orbit 2400ms cubic-bezier(0.22, 1, 0.36, 1) both;
    will-change: transform, opacity;
  }

  .splash-orbit-lg {
    width: 760px;
    height: 760px;
  }

  .splash-orbit-sm {
    width: 500px;
    height: 500px;
    border-color: rgba(253, 252, 255, 0.07);
    animation-delay: 150ms;
  }

  /* --- Logo + progress ring -------------------------------------------- */

  .splash-logo-wrap {
    position: relative;
    width: 176px;
    height: 176px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .splash-ring-svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    transform: rotate(-90deg);
    pointer-events: none;
  }

  .splash-ring-track {
    fill: none;
    stroke: rgba(253, 252, 255, 0.09);
    stroke-width: 2;
  }

  .splash-ring-progress {
    fill: none;
    stroke: url(#splash-ring-gradient);
    stroke-width: 3;
    stroke-linecap: round;
    filter: drop-shadow(0 0 7px rgba(224, 17, 74, 0.65));
    /* r=82 -> circumference 515.22 */
    stroke-dasharray: 515.22;
    stroke-dashoffset: 515.22;
    animation: splash-ring-draw var(--splash-show-ms) linear both;
    will-change: stroke-dashoffset;
  }

  .splash-pulse {
    position: absolute;
    width: 136px;
    height: 136px;
    border-radius: 9999px;
    border: 1px solid rgba(197, 3, 55, 0.45);
    opacity: 0;
    pointer-events: none;
    animation: splash-pulse 1700ms cubic-bezier(0.22, 1, 0.36, 1) 350ms both;
    will-change: transform, opacity;
  }

  .splash-pulse-delayed {
    animation-delay: 1150ms;
  }

  .splash-logo {
    width: 128px;
    height: 128px;
    border-radius: 9999px;
    overflow: hidden;
    background: #fdfcff;
    box-shadow:
      0 28px 72px -10px rgba(197, 3, 55, 0.5),
      0 0 0 1px rgba(253, 252, 255, 0.16),
      0 0 90px -18px rgba(197, 3, 55, 0.55);
    animation: splash-logo-timeline var(--splash-show-ms) both;
    will-change: transform, opacity, filter;
  }

  .splash-logo img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    pointer-events: none;
    user-select: none;
  }

  /* --- Wordmark -------------------------------------------------------- */

  .splash-word {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }

  .splash-wordmark {
    margin: 0;
    font-size: 46px;
    font-weight: 700;
    line-height: 1;
    text-transform: uppercase;
    color: #fdfcff;
  }

  .splash-letter {
    display: inline-block;
    margin-right: 0.34em;
    opacity: 0;
    animation:
      splash-letter-in 780ms cubic-bezier(0.22, 1, 0.36, 1) calc(550ms + var(--i) * 95ms) both,
      splash-letter-tracking 1900ms cubic-bezier(0.22, 1, 0.36, 1) 550ms both;
    will-change: transform, opacity, filter;
  }

  .splash-letter:last-child {
    margin-right: 0;
    animation-name: splash-letter-in;
  }

  .splash-tag {
    margin: 0;
    padding-left: 0.72em;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.72em;
    text-transform: uppercase;
    color: rgba(253, 252, 255, 0.5);
    opacity: 0;
    animation: splash-tag-in 900ms cubic-bezier(0.22, 1, 0.36, 1) 1550ms both;
    will-change: transform, opacity;
  }

  /* --- Timeline --------------------------------------------------------- */
  /* One continuous arc: zoom in past resting size, settle back (zoom out),
     then a slow push-in. Per-segment easing keeps it free of loop restart. */

  @keyframes splash-logo-timeline {
    0% {
      opacity: 0;
      transform: scale3d(0.72, 0.72, 1) translate3d(0, 12px, 0);
      filter: blur(10px);
      animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
    }
    14% {
      opacity: 1;
      transform: scale3d(1.07, 1.07, 1) translate3d(0, 0, 0);
      filter: blur(0px);
      animation-timing-function: cubic-bezier(0.45, 0, 0.55, 1);
    }
    27% {
      transform: scale3d(0.995, 0.995, 1);
      animation-timing-function: cubic-bezier(0.45, 0, 0.55, 1);
    }
    55% {
      transform: scale3d(1.035, 1.035, 1);
      animation-timing-function: cubic-bezier(0.45, 0, 0.55, 1);
    }
    82% {
      transform: scale3d(1.06, 1.06, 1);
      animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
    }
    100% {
      opacity: 1;
      transform: scale3d(1.06, 1.06, 1);
      filter: blur(0px);
    }
  }

  @keyframes splash-letter-in {
    0% {
      opacity: 0;
      transform: translate3d(0, 18px, 0) scale3d(0.92, 0.92, 1);
      filter: blur(6px);
    }
    100% {
      opacity: 1;
      transform: translate3d(0, 0, 0) scale3d(1, 1, 1);
      filter: blur(0px);
    }
  }

  @keyframes splash-letter-tracking {
    from {
      margin-right: 0.08em;
    }
    to {
      margin-right: 0.34em;
    }
  }

  @keyframes splash-tag-in {
    from {
      opacity: 0;
      transform: translate3d(0, 8px, 0);
    }
    to {
      opacity: 1;
      transform: translate3d(0, 0, 0);
    }
  }

  @keyframes splash-ring-draw {
    0% {
      stroke-dashoffset: 515.22;
    }
    100% {
      stroke-dashoffset: 0;
    }
  }

  @keyframes splash-pulse {
    0% {
      opacity: 0.4;
      transform: scale3d(0.74, 0.74, 1);
    }
    100% {
      opacity: 0;
      transform: scale3d(1.38, 1.38, 1);
    }
  }

  @keyframes splash-glow {
    0% {
      opacity: 0.35;
      transform: scale3d(0.82, 0.82, 1);
    }
    45% {
      opacity: 0.8;
      transform: scale3d(1.08, 1.08, 1);
    }
    100% {
      opacity: 0.95;
      transform: scale3d(1.16, 1.16, 1);
    }
  }

  @keyframes splash-orbit {
    from {
      opacity: 0;
      transform: scale3d(1.07, 1.07, 1);
    }
    to {
      opacity: 1;
      transform: scale3d(1, 1, 1);
    }
  }

  /* --- Reduced motion --------------------------------------------------- */

  .splash.reduced
    :is(
      .splash-glow,
      .splash-orbit,
      .splash-pulse,
      .splash-logo,
      .splash-letter,
      .splash-tag,
      .splash-ring-progress
    ) {
    animation: none !important;
    opacity: 1 !important;
    transform: none !important;
    filter: none !important;
  }

  .splash.reduced .splash-ring-progress {
    opacity: 0 !important;
  }

  @media (prefers-reduced-motion: reduce) {
    .splash {
      transition-duration: 150ms;
    }

    .splash-stage {
      transition-duration: 150ms;
    }

    .splash
      :is(
        .splash-glow,
        .splash-orbit,
        .splash-pulse,
        .splash-logo,
        .splash-letter,
        .splash-tag,
        .splash-ring-progress
      ) {
      animation: none !important;
      opacity: 1 !important;
      transform: none !important;
      filter: none !important;
    }

    .splash .splash-ring-progress {
      opacity: 0 !important;
    }
  }
</style>
