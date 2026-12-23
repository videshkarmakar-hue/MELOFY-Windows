<script lang="ts">
  import { onMount } from 'svelte';
  import { router } from '$src/app/router.svelte';
  import { windowState } from '$src/app/window.svelte';
  import { t } from '$src/core/l10n/appLocalizations.svelte';
  import { uiSlots } from '$src/lib/plugins/uiSlots.svelte';
  import { waveTooltip } from '$src/ui/components/tooltip';
  import WaveHaze from '$src/ui/theme/WaveHaze.svelte';
  import WaveIcon, { type WaveIconName } from '$src/ui/theme/WaveIcon.svelte';
  import { waveSmoothScroll } from '$src/ui/theme/smoothScroll';
  import { NAV_DESTINATIONS, type NavDestination } from './destinations';

  const top = NAV_DESTINATIONS.filter((item) => item.group === 'top');
  const listen = NAV_DESTINATIONS.filter((item) => item.group === 'listen');
  const collection = NAV_DESTINATIONS.filter((item) => item.group === 'collection');
  const offline = NAV_DESTINATIONS.filter((item) => item.group === 'offline');
  const system = NAV_DESTINATIONS.filter((item) => item.group === 'system');

  let expanded = $derived(windowState.railExpanded);

  let activePath = $derived.by(() => {
    const path = router.path;
    if (['/downloads', '/albums', '/album', '/artists', '/artist'].some((route) => router.matches(route))) return '/library';
    if (['/liked', '/playlist', '/yt-playlist', '/spotify-playlist'].some((route) => router.matches(route))) return '/playlists';
    if (router.matches('/history')) return '/stats';
    if (router.matches('/genres') || router.matches('/genre')) return '/search';
    return path;
  });

  // The capsule floats below the title bar. Most themes keep the title bar in normal flow
  // (so the rail already starts under it); a few overlay it as `position: fixed`. Measure the
  // actual overlap instead of guessing, so the brand header can never hide behind the bar.
  let capsuleEl = $state<HTMLDivElement | null>(null);

  onMount(() => {
    let raf = 0;
    let observedBar: Element | null = null;
    const ro = new ResizeObserver(schedule);
    function sync() {
      raf = 0;
      const rail = capsuleEl?.parentElement;
      if (!rail) return;
      const bar = document.querySelector<HTMLElement>('[data-lw="title-bar"]');
      if (bar && bar !== observedBar) {
        if (observedBar) ro.unobserve(observedBar);
        observedBar = bar;
        ro.observe(bar);
      }
      const railTop = rail.getBoundingClientRect().top;
      const barRect = bar?.getBoundingClientRect();
      const overlap = barRect ? Math.max(0, Math.round(barRect.bottom - railTop)) : 0;
      rail.style.setProperty('--rail-top', `${overlap + 10}px`);
    }
    function schedule() {
      if (!raf) raf = requestAnimationFrame(sync);
    }

    ro.observe(document.documentElement);
    const mo = new MutationObserver(schedule);
    mo.observe(document.head, { childList: true, subtree: true, attributes: true });
    mo.observe(document.documentElement, { attributes: true });
    window.addEventListener('resize', schedule);
    const settle = window.setInterval(schedule, 1200);
    schedule();
    const firstPaint = requestAnimationFrame(schedule);

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(firstPaint);
      window.clearInterval(settle);
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener('resize', schedule);
    };
  });
</script>

<WaveHaze level="l1" enableBlur={false} dataLw="sidebar" class="rail {expanded ? 'expanded' : ''}">
  <div class="rail-capsule" bind:this={capsuleEl}>
    <span class="capsule-sheen" aria-hidden="true"></span>
    <nav class="rail-nav" aria-label="Primary navigation">
      {#snippet navItem(route: string, label: string, icon: WaveIconName, active: boolean)}
        <button
          type="button"
          data-lw="sidebar-item"
          data-active={active}
          aria-current={active ? 'page' : undefined}
          aria-label={label}
          use:waveTooltip={expanded ? null : label}
          onclick={() => router.navigate(route)}
          class="rail-item"
        >
          <span class="rail-glow" aria-hidden="true"></span>
          <span class="rail-icon"><WaveIcon name={icon} size={21} /></span>
          <span class="rail-label">{label}</span>
        </button>
      {/snippet}

      {#snippet destination(item: NavDestination)}
        {@render navItem(item.route, t(item.labelKey, item.fallbackLabel), item.icon, activePath === item.route || activePath.startsWith(`${item.route}/`))}
      {/snippet}

      <div class="rail-head">
        <button
          type="button"
          class="rail-brand"
          aria-label="MELOFY home"
          use:waveTooltip={expanded ? null : 'MELOFY'}
          onclick={() => router.navigate('/home')}
        >
          <span class="brand-mark">
            <img src="/melofy-logo.png" alt="" width="32" height="32" draggable="false" />
          </span>
          <span class="brand-copy">
            <span class="brand-word">MELOFY</span>
            <span class="brand-sub">Music</span>
          </span>
        </button>
        <button
          type="button"
          class="rail-collapse"
          aria-label={expanded ? 'Collapse navigation' : 'Expand navigation'}
          aria-expanded={expanded}
          use:waveTooltip={expanded ? null : 'Expand navigation'}
          onclick={() => windowState.toggleRail()}
        >
          <WaveIcon name={expanded ? 'chevronLeft' : 'chevronRight'} size={14} />
        </button>
      </div>

      <div class="rail-scroll" use:waveSmoothScroll={{ axis: 'y' }}>
        <div class="rail-group">
          {#each top as item (item.id)}{@render destination(item)}{/each}
        </div>

        <div class="rail-sep" aria-hidden="true"></div>

        <div class="rail-group">
          {#each listen as item (item.id)}{@render destination(item)}{/each}
        </div>

        <div class="rail-sep" aria-hidden="true"></div>

        <div class="rail-group">
          {#each collection as item (item.id)}{@render destination(item)}{/each}
          {#each offline as item (item.id)}{@render destination(item)}{/each}
        </div>

        {#if uiSlots.sidebarItems.length}
          <div class="rail-sep" aria-hidden="true"></div>
          <div class="rail-group">
            {#each uiSlots.sidebarItems as slot (slot.id)}
              {@render navItem(slot.route, slot.label, (slot.icon as WaveIconName) || 'plugin', router.path === slot.route)}
            {/each}
          </div>
        {/if}

        <div class="rail-signal" aria-hidden="true">
          <span></span><span></span><span></span><span></span><span></span>
        </div>
      </div>

      <div class="rail-foot">
        <div class="rail-group">
          {#each system as item (item.id)}{@render destination(item)}{/each}
        </div>
      </div>
    </nav>
  </div>
</WaveHaze>

<style>
  /* The rail carries its own palette — deep navy glass and a crimson accent — so the capsule
     reads the same under every app theme. Plugin themes style [data-lw="sidebar"] and
     [data-lw="sidebar-item"] with !important, so overrides below are scoped and weighted. */
  :global(html [data-lw='sidebar'].rail) {
    --rail-bg: #02060e;
    --rail-bg-lift: #0b1730;
    --rail-accent: #c50337;
    --rail-accent-hi: #e60a46;
    --rail-accent-lo: #93022a;
    --rail-ink: #f5f8fd;
    --rail-ink-dim: rgba(190, 204, 226, 0.82);
    --rail-line: rgba(158, 184, 228, 0.16);
    --rail-spring: cubic-bezier(0.34, 1.56, 0.64, 1);

    flex: 0 0 var(--lw-shell-rail-width);
    width: var(--lw-shell-rail-width);
    min-width: 0;
    margin-bottom: var(--lw-rail-dock-gap, 0px);
    /* Override plugin themes that pad, border or blur the raw sidebar element. */
    padding: var(--rail-top, 10px) 8px 10px !important;
    background: transparent !important;
    border: 0 !important;
    box-shadow: none !important;
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
    box-sizing: border-box;
    transition:
      flex-basis 220ms var(--ease-wave),
      width 220ms var(--ease-wave),
      padding-top 220ms var(--ease-wave);
  }

  .rail-capsule {
    position: relative;
    display: flex;
    height: 100%;
    width: 100%;
    min-height: 0;
    overflow: hidden;
    border-radius: 30px;
    border: 1px solid rgba(255, 255, 255, 0.12);
    background:
      radial-gradient(125% 34% at 50% -4%, rgba(197, 3, 55, 0.42), rgba(197, 3, 55, 0) 70%),
      radial-gradient(110% 42% at 50% 108%, rgba(28, 62, 128, 0.36), rgba(28, 62, 128, 0) 72%),
      linear-gradient(180deg, rgba(11, 24, 48, 0.86) 0%, rgba(4, 11, 25, 0.9) 42%, rgba(2, 6, 14, 0.95) 100%);
    -webkit-backdrop-filter: blur(26px) saturate(1.65);
    backdrop-filter: blur(26px) saturate(1.65);
    box-shadow:
      0 34px 64px -30px rgba(0, 0, 0, 0.95),
      0 18px 48px -24px rgba(197, 3, 55, 0.55),
      0 1px 0 0 rgba(255, 255, 255, 0.17) inset,
      0 -18px 34px -24px rgba(0, 0, 0, 0.85) inset;
  }

  /* Top specular edge + vertical glass sheen along the left side. */
  .rail-capsule::after {
    position: absolute;
    inset: 11px auto 11px 4px;
    width: 1px;
    border-radius: 999px;
    background: linear-gradient(
      180deg,
      transparent,
      rgba(255, 255, 255, 0.26) 18%,
      rgba(255, 255, 255, 0.07) 68%,
      transparent
    );
    pointer-events: none;
    content: '';
  }

  .capsule-sheen {
    position: absolute;
    inset: 0 0 auto 0;
    height: 96px;
    pointer-events: none;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0));
    border-radius: 30px 30px 0 0;
  }

  .rail-nav {
    position: relative;
    z-index: 1;
    display: flex;
    min-height: 0;
    width: 100%;
    flex-direction: column;
    padding: 10px 6px 8px;
  }

  /* Brand header ------------------------------------------------------------- */
  .rail-head {
    position: relative;
    display: flex;
    flex: none;
    align-items: center;
    gap: 8px;
    padding: 2px 2px 12px;
  }

  :global(html [data-lw='sidebar'].rail:not(.expanded)) .rail-head {
    justify-content: center;
    padding: 2px 0 12px;
  }

  .rail-brand {
    display: flex;
    min-width: 0;
    flex: 1;
    align-items: center;
    gap: 10px;
    padding: 0;
    border: none;
    background: none;
    color: var(--rail-ink);
    cursor: pointer;
  }

  :global(html [data-lw='sidebar'].rail:not(.expanded)) .rail-brand {
    flex: none;
    justify-content: center;
  }

  .brand-mark {
    position: relative;
    display: grid;
    width: 46px;
    height: 46px;
    flex: none;
    place-items: center;
    border-radius: 16px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    background:
      linear-gradient(155deg, rgba(255, 255, 255, 0.2) 0%, rgba(255, 255, 255, 0.04) 46%, rgba(197, 3, 55, 0.38) 100%),
      #061024;
    box-shadow:
      0 12px 24px -12px rgba(197, 3, 55, 0.95),
      0 6px 14px -8px rgba(0, 0, 0, 0.7),
      0 1px 0 0 rgba(255, 255, 255, 0.26) inset;
    transition:
      transform 260ms var(--rail-spring),
      box-shadow 220ms ease;
  }

  .rail-brand:hover .brand-mark {
    transform: translateY(-1px) scale(1.04);
    box-shadow:
      0 14px 28px -12px rgba(197, 3, 55, 1),
      0 8px 16px -8px rgba(0, 0, 0, 0.7),
      0 1px 0 0 rgba(255, 255, 255, 0.32) inset;
  }

  .rail-brand:active .brand-mark {
    transform: scale(0.96);
  }

  .brand-mark img {
    width: 32px;
    height: 32px;
    border-radius: 10px;
    object-fit: cover;
    pointer-events: none;
    filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.45));
  }

  .brand-copy {
    display: flex;
    min-width: 0;
    max-width: 0;
    flex-direction: column;
    align-items: flex-start;
    gap: 3px;
    overflow: hidden;
    opacity: 0;
    transform: translateX(-6px);
    transition:
      max-width 220ms var(--ease-wave),
      opacity 180ms var(--ease-wave),
      transform 220ms var(--ease-wave);
  }

  :global(html [data-lw='sidebar'].rail.expanded) .brand-copy {
    max-width: 150px;
    opacity: 1;
    transform: none;
  }

  .brand-word {
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.24em;
    line-height: 1.1;
    white-space: nowrap;
    color: var(--rail-ink);
  }

  .brand-sub {
    font-size: 8.5px;
    font-weight: 700;
    letter-spacing: 0.3em;
    text-transform: uppercase;
    line-height: 1;
    white-space: nowrap;
    color: #ff5b7d;
  }

  /* Collapse / expand control: a chevron pill at the right of the header when expanded,
     and a small badge tucked on the logo tile's corner when collapsed. */
  .rail-collapse {
    display: grid;
    width: 28px;
    height: 28px;
    flex: none;
    place-items: center;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.04));
    color: var(--rail-ink-dim);
    cursor: pointer;
    transition:
      background-color 160ms ease,
      border-color 160ms ease,
      color 160ms ease,
      transform 220ms var(--rail-spring),
      box-shadow 200ms ease;
  }

  .rail-collapse:hover {
    border-color: rgba(255, 255, 255, 0.3);
    background: linear-gradient(180deg, var(--rail-accent-hi), var(--rail-accent));
    color: #fff;
    box-shadow: 0 8px 18px -8px rgba(197, 3, 55, 0.95);
    transform: scale(1.06);
  }

  .rail-collapse:active {
    transform: scale(0.92);
  }

  .rail-collapse:focus-visible {
    outline: 2px solid rgba(255, 255, 255, 0.78);
    outline-offset: 2px;
  }

  :global(html [data-lw='sidebar'].rail:not(.expanded)) .rail-collapse {
    position: absolute;
    right: 2px;
    bottom: 6px;
    width: 22px;
    height: 22px;
    border-color: rgba(255, 255, 255, 0.2);
    background: linear-gradient(180deg, #1a3058, #0a1730);
    box-shadow:
      0 0 0 2px rgba(4, 11, 25, 0.95),
      0 6px 12px -4px rgba(0, 0, 0, 0.8),
      0 1px 0 0 rgba(255, 255, 255, 0.2) inset;
  }

  /* Scrollable destinations -------------------------------------------------- */
  .rail-scroll {
    display: flex;
    min-height: 0;
    flex: 1;
    flex-direction: column;
    overflow-x: hidden;
    overflow-y: auto;
    padding: 2px 0;
    scrollbar-width: none;
    -ms-overflow-style: none;
    will-change: scroll-position;
  }

  .rail-scroll::-webkit-scrollbar {
    display: none;
  }

  .rail-group {
    display: flex;
    flex: none;
    flex-direction: column;
    gap: 5px;
  }

  .rail-sep {
    flex: none;
    width: 24px;
    height: 1px;
    margin: 9px auto;
    border-radius: 1px;
    background: linear-gradient(90deg, transparent, rgba(152, 180, 226, 0.4), transparent);
    transition:
      width 240ms var(--ease-wave),
      margin 240ms var(--ease-wave);
  }

  :global(html [data-lw='sidebar'].rail.expanded) .rail-sep {
    width: auto;
    margin: 10px 14px;
    background: linear-gradient(
      90deg,
      rgba(152, 180, 226, 0.03),
      rgba(152, 180, 226, 0.28) 18%,
      rgba(152, 180, 226, 0.28) 82%,
      rgba(152, 180, 226, 0.03)
    );
  }

  /* Quiet signature mark that settles into the open space above the footer. */
  .rail-signal {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    gap: 4px;
    margin-top: auto;
    padding: 6px 0 0;
    opacity: 0.62;
  }

  .rail-signal span {
    width: 3px;
    border-radius: 999px;
    background: linear-gradient(180deg, rgba(178, 200, 238, 0.55), rgba(178, 200, 238, 0.12));
  }

  .rail-signal span:nth-child(1),
  .rail-signal span:nth-child(5) {
    height: 6px;
  }

  .rail-signal span:nth-child(2),
  .rail-signal span:nth-child(4) {
    height: 10px;
  }

  .rail-signal span:nth-child(3) {
    height: 16px;
    background: linear-gradient(180deg, #ff4468, var(--rail-accent));
    box-shadow: 0 0 10px rgba(197, 3, 55, 0.65);
  }

  .rail-foot {
    position: relative;
    flex: none;
    margin-top: 4px;
    padding-top: 10px;
  }

  .rail-foot::before {
    position: absolute;
    top: 0;
    left: 12px;
    right: 12px;
    height: 1px;
    background: linear-gradient(
      90deg,
      rgba(152, 180, 226, 0.04),
      rgba(152, 180, 226, 0.26) 22%,
      rgba(152, 180, 226, 0.26) 78%,
      rgba(152, 180, 226, 0.04)
    );
    content: '';
  }

  :global(html [data-lw='sidebar'].rail.expanded) .rail-foot::before {
    left: 14px;
    right: 14px;
  }

  /* Destination pills --------------------------------------------------------- */
  .rail-item {
    position: relative;
    display: flex;
    flex: none;
    width: 100%;
    min-width: 0;
    height: 44px;
    align-items: center;
    gap: 12px;
    padding: 0 15px;
    border: 1px solid transparent;
    border-radius: 999px;
    background: transparent;
    color: var(--rail-ink-dim);
    text-align: left;
    cursor: pointer;
    overflow: hidden;
  }

  :global(html [data-lw='sidebar'].rail) .rail-item {
    border: 1px solid transparent !important;
    border-radius: 999px !important;
    background: transparent !important;
    box-shadow: none !important;
    transition:
      background-color 180ms ease,
      border-color 180ms ease,
      color 180ms ease,
      box-shadow 240ms ease,
      transform 260ms var(--rail-spring) !important;
  }

  :global(html [data-lw='sidebar'].rail:not(.expanded)) .rail-item {
    width: 46px;
    height: 46px;
    justify-content: center;
    gap: 0;
    margin: 0 auto;
    padding: 0;
  }

  .rail-item:focus-visible {
    outline: 2px solid rgba(255, 255, 255, 0.78);
    outline-offset: 2px;
  }

  .rail-glow {
    position: absolute;
    inset: 0;
    z-index: 0;
    pointer-events: none;
    opacity: 0;
    background: radial-gradient(75% 60% at 26% 8%, rgba(255, 255, 255, 0.4), rgba(255, 255, 255, 0) 70%);
    transition: opacity 220ms ease;
  }

  .rail-icon {
    position: relative;
    z-index: 1;
    display: grid;
    width: 22px;
    height: 22px;
    flex: none;
    place-items: center;
    line-height: 0;
    opacity: 0.9;
    transition:
      transform 240ms var(--rail-spring),
      opacity 180ms ease;
  }

  .rail-label {
    position: relative;
    z-index: 1;
    min-width: 0;
    max-width: 0;
    overflow: hidden;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.01em;
    line-height: 1.2;
    white-space: nowrap;
    text-overflow: ellipsis;
    opacity: 0;
    transform: translateX(calc(-6px * var(--lw-motion-factor)));
    transition:
      max-width 220ms var(--ease-wave),
      opacity 160ms var(--ease-wave),
      transform 220ms var(--ease-wave);
  }

  :global(html [data-lw='sidebar'].rail.expanded) .rail-label {
    max-width: 170px;
    opacity: 1;
    transform: none;
  }

  /* Active destination: a glossy crimson pill with a lit rim and a soft neon bloom. */
  :global(html [data-lw='sidebar'].rail) .rail-item[data-active='true'] {
    border-color: rgba(255, 255, 255, 0.28) !important;
    background:
      radial-gradient(120% 95% at 22% 0%, rgba(255, 255, 255, 0.34), rgba(255, 255, 255, 0) 56%),
      linear-gradient(180deg, #e30a45 0%, #c50337 54%, #96022b 100%) !important;
    color: #fff !important;
    box-shadow:
      0 0 0 1px rgba(197, 3, 55, 0.5),
      0 0 24px rgba(197, 3, 55, 0.55),
      0 12px 28px -10px rgba(197, 3, 55, 0.95),
      0 1px 0 0 rgba(255, 255, 255, 0.44) inset,
      0 -10px 16px -10px rgba(72, 0, 18, 0.7) inset !important;
  }

  :global(html [data-lw='sidebar'].rail) .rail-item[data-active='true'] .rail-glow {
    opacity: 1;
  }

  :global(html [data-lw='sidebar'].rail) .rail-item[data-active='true'] .rail-icon {
    opacity: 1;
    filter: drop-shadow(0 2px 5px rgba(64, 0, 16, 0.5));
  }

  :global(html [data-lw='sidebar'].rail) .rail-item[data-active='true'] .rail-label {
    font-weight: 700;
    letter-spacing: 0.015em;
  }

  @media (hover: hover) and (pointer: fine) {
    :global(html [data-lw='sidebar'].rail) .rail-item[data-active='false']:hover {
      border-color: rgba(255, 255, 255, 0.1) !important;
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.045)) !important;
      color: var(--rail-ink) !important;
      box-shadow: 0 1px 0 0 rgba(255, 255, 255, 0.1) inset !important;
    }

    :global(html [data-lw='sidebar'].rail) .rail-item[data-active='false']:hover .rail-icon {
      opacity: 1;
      transform: scale(1.08);
    }

    :global(html [data-lw='sidebar'].rail) .rail-item[data-active='true']:hover {
      filter: brightness(1.07) saturate(1.05);
    }
  }

  :global(html [data-lw='sidebar'].rail) .rail-item:active {
    transform: scale(0.94);
  }

  /* Keep every destination visible inside the capsule on shorter windows. */
  @media (max-height: 790px) {
    .rail-nav {
      padding: 9px 6px 8px;
    }

    .rail-head,
    :global(html [data-lw='sidebar'].rail:not(.expanded)) .rail-head {
      padding-bottom: 10px;
    }

    .rail-group {
      gap: 4px;
    }

    .rail-sep {
      margin: 6px auto;
    }

    :global(html [data-lw='sidebar'].rail.expanded) .rail-sep {
      margin: 6px 14px;
    }

    :global(html [data-lw='sidebar'].rail) .rail-item {
      height: 38px;
    }

    :global(html [data-lw='sidebar'].rail:not(.expanded)) .rail-item {
      width: 40px;
      height: 40px;
    }

    .rail-foot {
      margin-top: 3px;
      padding-top: 9px;
    }

    .rail-signal {
      padding: 6px 0 0;
    }

    .rail-signal span:nth-child(1),
    .rail-signal span:nth-child(5) {
      height: 5px;
    }

    .rail-signal span:nth-child(2),
    .rail-signal span:nth-child(4) {
      height: 8px;
    }

    .rail-signal span:nth-child(3) {
      height: 12px;
    }
  }

  @media (max-height: 700px) {
    .rail-signal {
      display: none;
    }
  }

  @media (max-height: 640px) {
    .rail-group {
      gap: 3px;
    }

    .rail-sep {
      margin: 5px auto;
    }

    :global(html [data-lw='sidebar'].rail.expanded) .rail-sep {
      margin: 5px 14px;
    }

    :global(html [data-lw='sidebar'].rail) .rail-item {
      height: 34px;
    }

    :global(html [data-lw='sidebar'].rail:not(.expanded)) .rail-item {
      width: 36px;
      height: 36px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .rail-item,
    .rail-icon,
    .rail-label,
    .brand-copy,
    .rail-collapse,
    .brand-mark,
    .rail-sep,
    .rail-glow {
      transition-duration: 0ms !important;
    }
  }

  :global(:root[data-reduced-motion]) .rail-item,
  :global(:root[data-reduced-motion]) .rail-icon,
  :global(:root[data-reduced-motion]) .rail-label,
  :global(:root[data-reduced-motion]) .brand-copy,
  :global(:root[data-reduced-motion]) .rail-collapse,
  :global(:root[data-reduced-motion]) .brand-mark,
  :global(:root[data-reduced-motion]) .rail-sep,
  :global(:root[data-reduced-motion]) .rail-glow {
    transition-duration: 0ms !important;
  }
</style>
