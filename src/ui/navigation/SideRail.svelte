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

  // The panel floats below the title bar. Most themes keep the title bar in normal flow
  // (so the rail already starts under it); a few overlay it as `position: fixed`. Measure the
  // actual overlap instead of guessing, so the brand header can never hide behind the bar.
  let capsuleEl = $state<HTMLElement | null>(null);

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
  <aside class="rail-panel" bind:this={capsuleEl} aria-label="MELOFY Side Navigation">
    <div class="ambient-glow" aria-hidden="true"></div>

    <div class="rail-main">
      <header class="rail-head">
        <button
          type="button"
          class="rail-brand"
          aria-label="MELOFY home"
          use:waveTooltip={expanded ? null : 'MELOFY'}
          onclick={() => router.navigate('/home')}
        >
          <span class="brand-mark">
            <img src="/melofy-logo.png" alt="" width="36" height="36" draggable="false" />
          </span>
          <span class="brand-word">MELOFY</span>
        </button>
        <button
          type="button"
          class="rail-collapse"
          aria-label={expanded ? 'Collapse navigation' : 'Expand navigation'}
          aria-expanded={expanded}
          use:waveTooltip={expanded ? null : 'Expand navigation'}
          onclick={() => windowState.toggleRail()}
        >
          <span class="collapse-icon"><WaveIcon name={expanded ? 'chevronLeft' : 'chevronRight'} size={15} /></span>
        </button>
      </header>

      <nav class="rail-scroll" aria-label="Primary Menu" use:waveSmoothScroll={{ axis: 'y' }}>
        <div class="rail-stack">
          <div class="rail-group">
            {#each top as item (item.id)}{@render destination(item)}{/each}
          </div>

          <div class="rail-sep" aria-hidden="true"></div>

          <ul class="rail-group">
            {#each listen as item (item.id)}<li>{@render destination(item)}</li>{/each}
          </ul>

          <div class="rail-sep" aria-hidden="true"></div>

          <ul class="rail-group">
            {#each collection as item (item.id)}<li>{@render destination(item)}</li>{/each}
            {#each offline as item (item.id)}<li>{@render destination(item)}</li>{/each}
          </ul>

          {#if uiSlots.sidebarItems.length}
            <div class="rail-sep" aria-hidden="true"></div>
            <ul class="rail-group">
              {#each uiSlots.sidebarItems as slot (slot.id)}
                <li>{@render navItem(slot.route, slot.label, (slot.icon as WaveIconName) || 'plugin', router.path === slot.route)}</li>
              {/each}
            </ul>
          {/if}
        </div>
      </nav>
    </div>

    <footer class="rail-foot">
      <div class="rail-wave" aria-hidden="true">
        <span></span><span></span><span class="wave-hot"></span><span></span><span></span>
      </div>
      <div class="rail-sep" aria-hidden="true"></div>
      <ul class="rail-group">
        {#each system as item (item.id)}<li>{@render destination(item)}</li>{/each}
      </ul>
    </footer>
  </aside>
</WaveHaze>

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
    <span class="rail-medallion"><WaveIcon name={icon} size={17} /></span>
    <span class="rail-label">{label}</span>
  </button>
{/snippet}

{#snippet destination(item: NavDestination)}
  {@render navItem(item.route, t(item.labelKey, item.fallbackLabel), item.icon, activePath === item.route || activePath.startsWith(`${item.route}/`))}
{/snippet}

<style>
  /* MELOFY side rail: frosted obsidian panel, crimson accent.
     Plugin themes style [data-lw="sidebar"] / [data-lw="sidebar-item"] with !important,
     so every override here is scoped under the rail and weighted to win. */
  :global(html [data-lw='sidebar'].rail) {
    --rail-accent: #c50337;
    --rail-panel: rgba(22, 28, 37, 0.85);
    --rail-ink: #ebf1fe;
    --rail-ink-dim: #a5abb8;
    --rail-line: rgba(46, 48, 53, 0.55);
    --rail-hover: rgba(42, 49, 59, 0.5);
    --rail-medallion: rgba(2, 6, 14, 0.6);
    --rail-spring: cubic-bezier(0.22, 1, 0.36, 1);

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
      flex-basis 260ms var(--rail-spring),
      width 260ms var(--rail-spring),
      padding-top 220ms var(--ease-wave);
  }

  .rail-panel {
    position: relative;
    display: flex;
    height: 100%;
    width: 100%;
    min-height: 0;
    flex-direction: column;
    gap: 16px;
    overflow: hidden;
    border-radius: 24px;
    border: 1px solid rgba(253, 252, 255, 0.15);
    background: var(--rail-panel);
    -webkit-backdrop-filter: blur(40px) saturate(1.5);
    backdrop-filter: blur(40px) saturate(1.5);
    box-shadow:
      0 28px 56px -14px rgba(2, 6, 14, 0.92),
      inset 0 1px 0 rgba(253, 252, 255, 0.16);
    padding: 12px;
    animation: railEnter 440ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  @keyframes railEnter {
    from {
      opacity: 0;
      transform: translate3d(-12px, 0, 0) scale(0.98);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }

  /* Soft crimson ambience spilling from the top-left corner of the panel. */
  .ambient-glow {
    position: absolute;
    top: -56px;
    left: -56px;
    width: 208px;
    height: 208px;
    border-radius: 999px;
    background: rgba(197, 3, 55, 0.25);
    filter: blur(64px);
    pointer-events: none;
  }

  /* Collapsed panel: roomier vertical rhythm, tighter sides, smaller corner glow. */
  :global(html [data-lw='sidebar'].rail:not(.expanded)) .rail-panel {
    padding: 24px 8px;
  }

  :global(html [data-lw='sidebar'].rail:not(.expanded)) .ambient-glow {
    top: -48px;
    left: -40px;
    width: 144px;
    height: 144px;
  }

  .rail-main {
    position: relative;
    z-index: 1;
    display: flex;
    min-height: 0;
    flex: 1;
    flex-direction: column;
    gap: 12px;
  }

  /* Brand header ------------------------------------------------------------- */
  .rail-head {
    position: relative;
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 4px;
  }

  /* Collapsed header: just the emblem, centred, with the expand badge overlapped
     on its lower-right corner. */
  :global(html [data-lw='sidebar'].rail:not(.expanded)) .rail-head {
    justify-content: center;
    padding: 4px 0;
  }

  :global(html [data-lw='sidebar'].rail:not(.expanded)) .brand-mark {
    width: 40px;
    height: 40px;
  }

  .rail-brand {
    display: inline-flex;
    min-width: 0;
    align-items: center;
    gap: 12px;
    padding: 0;
    border: none;
    background: none;
    color: var(--rail-ink);
    cursor: pointer;
    border-radius: 999px;
  }

  :global(html [data-lw='sidebar'].rail:not(.expanded)) .rail-brand {
    justify-content: center;
  }

  .brand-mark {
    display: grid;
    width: 36px;
    height: 36px;
    flex: none;
    place-items: center;
    overflow: hidden;
    border-radius: 999px;
    background: #02060e;
    box-shadow:
      0 10px 26px -4px rgba(197, 3, 55, 0.58),
      inset 0 1px 0 rgba(255, 255, 255, 0.24);
    transition: transform 220ms var(--rail-spring);
  }

  .rail-brand:hover .brand-mark {
    transform: scale(1.06);
  }

  .rail-brand:active .brand-mark {
    transform: scale(0.95);
  }

  .brand-mark img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    pointer-events: none;
  }

  .brand-word {
    max-width: 0;
    overflow: hidden;
    font-family: var(--lw-font-display);
    font-size: 16px;
    font-weight: 700;
    line-height: 22px;
    letter-spacing: 0.1em;
    white-space: nowrap;
    color: var(--rail-ink);
    opacity: 0;
    transition:
      max-width 240ms var(--rail-spring),
      opacity 160ms ease;
  }

  :global(html [data-lw='sidebar'].rail.expanded) .brand-word {
    max-width: 150px;
    opacity: 1;
  }

  .rail-collapse {
    display: grid;
    width: 32px;
    height: 32px;
    flex: none;
    place-items: center;
    padding: 0;
    border: none;
    border-radius: 999px;
    background: transparent;
    color: var(--rail-ink-dim);
    cursor: pointer;
    transition:
      background-color 140ms ease-out,
      color 140ms ease-out,
      transform 220ms var(--rail-spring);
  }

  .rail-collapse:hover {
    background: var(--rail-hover);
    color: var(--rail-ink);
  }

  .rail-collapse:active {
    transform: scale(0.9);
  }

  .collapse-icon {
    display: grid;
    place-items: center;
    line-height: 0;
    transition: transform 260ms var(--rail-spring);
  }

  :global(html [data-lw='sidebar'].rail.expanded) .collapse-icon {
    transform: none;
  }

  /* Collapsed: the expand control becomes a badge overlapped on the emblem's corner. */
  :global(html [data-lw='sidebar'].rail:not(.expanded)) .rail-collapse {
    position: absolute;
    right: 5px;
    bottom: -3px;
    width: 24px;
    height: 24px;
    border-color: rgba(253, 252, 255, 0.18);
    background: linear-gradient(180deg, #1d2b3d, #0b141f);
    box-shadow:
      0 0 0 2px rgba(13, 20, 29, 0.95),
      0 6px 12px -4px rgba(0, 0, 0, 0.8),
      0 1px 0 0 rgba(255, 255, 255, 0.18) inset;
  }

  :global(html [data-lw='sidebar'].rail:not(.expanded)) .rail-collapse:hover {
    background: var(--rail-accent);
    color: #fff;
  }

  .rail-brand:focus-visible,
  .rail-collapse:focus-visible {
    outline: 2px solid var(--rail-accent);
    outline-offset: 2px;
  }

  /* Destinations ------------------------------------------------------------- */
  .rail-scroll {
    min-height: 0;
    flex: 1;
    overflow-x: hidden;
    overflow-y: auto;
    scrollbar-width: none;
    -ms-overflow-style: none;
    will-change: scroll-position;
  }

  .rail-scroll::-webkit-scrollbar {
    display: none;
  }

  .rail-stack {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .rail-group {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .rail-group li {
    display: flex;
  }

  .rail-sep {
    flex: none;
    height: 1px;
    margin: 0 4px;
    background: var(--rail-line);
    transition:
      width 240ms var(--ease-wave),
      margin 240ms var(--ease-wave);
  }

  :global(html [data-lw='sidebar'].rail:not(.expanded)) .rail-sep {
    width: 32px;
    margin: 0 auto;
  }

  :global(html [data-lw='sidebar'].rail:not(.expanded)) .rail-group {
    gap: 8px;
  }

  /* Every destination is a full-width pill with a circular icon medallion;
     collapsed, the pill keeps its place and the medallion centres inside it. */
  .rail-item {
    position: relative;
    display: flex;
    width: 100%;
    min-width: 0;
    align-items: center;
    gap: 12px;
    padding: 4px 12px 4px 4px;
    border: none;
    border-radius: 999px;
    background: transparent;
    color: var(--rail-ink-dim);
    text-align: left;
    cursor: pointer;
  }

  :global(html [data-lw='sidebar'].rail) .rail-item {
    border: none !important;
    border-radius: 999px !important;
    background: transparent !important;
    box-shadow: none !important;
    transition:
      background-color 140ms ease-out,
      color 140ms ease-out,
      box-shadow 180ms ease-out,
      transform 220ms var(--rail-spring) !important;
  }

  /* Collapsed destinations are bare 40px icon circles — the medallion dissolves
     and the pill itself becomes the circle. */
  :global(html [data-lw='sidebar'].rail:not(.expanded)) .rail-item {
    width: 40px;
    height: 40px;
    justify-content: center;
    gap: 0;
    margin: 0 auto;
    padding: 0;
    flex: none;
  }

  :global(html [data-lw='sidebar'].rail:not(.expanded)) .rail-medallion {
    width: auto;
    height: auto;
    border-color: transparent;
    background: transparent;
  }

  :global(html [data-lw='sidebar'].rail:not(.expanded)) .rail-item[data-active='true'] .rail-medallion {
    border-color: transparent;
    background: transparent;
  }

  .rail-medallion {
    display: grid;
    width: 32px;
    height: 32px;
    flex: none;
    place-items: center;
    border-radius: 999px;
    border: 1px solid rgba(253, 252, 255, 0.1);
    background: var(--rail-medallion);
    color: inherit;
    line-height: 0;
    transition:
      background-color 140ms ease-out,
      border-color 140ms ease-out;
  }

  .rail-label {
    min-width: 0;
    max-width: 0;
    overflow: hidden;
    font-size: 13px;
    font-weight: 600;
    line-height: 18px;
    letter-spacing: 0.2px;
    white-space: nowrap;
    text-overflow: ellipsis;
    opacity: 0;
    transition:
      max-width 240ms var(--rail-spring),
      opacity 120ms ease;
  }

  :global(html [data-lw='sidebar'].rail.expanded) .rail-label {
    max-width: 170px;
    opacity: 1;
  }

  .rail-item:focus-visible {
    outline: 2px solid var(--rail-accent);
    outline-offset: 2px;
  }

  :global(html [data-lw='sidebar'].rail) .rail-item[data-active='true']:focus-visible {
    outline-color: #fdfcff;
  }

  /* Active destination: flat crimson pill with the signature crimson glow. */
  :global(html [data-lw='sidebar'].rail) .rail-item[data-active='true'] {
    background: var(--rail-accent) !important;
    color: #fff !important;
    box-shadow:
      0 10px 26px -4px rgba(197, 3, 55, 0.58),
      inset 0 1px 0 rgba(255, 255, 255, 0.24) !important;
  }

  :global(html [data-lw='sidebar'].rail) .rail-item[data-active='true'] .rail-medallion {
    border-color: transparent;
    background: rgba(255, 255, 255, 0.15);
  }

  @media (hover: hover) and (pointer: fine) {
    :global(html [data-lw='sidebar'].rail) .rail-item[data-active='false']:hover {
      background: var(--rail-hover) !important;
      color: var(--rail-ink) !important;
    }

    :global(html [data-lw='sidebar'].rail) .rail-item[data-active='true']:hover {
      filter: brightness(1.06);
    }
  }

  :global(html [data-lw='sidebar'].rail) .rail-item:active {
    transform: scale(0.97);
  }

  /* Footer: acoustic waveform, divider, utility destinations ------------------ */
  .rail-foot {
    position: relative;
    z-index: 1;
    display: flex;
    flex: none;
    flex-direction: column;
    gap: 12px;
  }

  .rail-wave {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    padding: 4px 0;
  }

  .rail-wave span {
    width: 2px;
    border-radius: 999px;
    background: #585f6a;
  }

  .rail-wave span:nth-child(1),
  .rail-wave span:nth-child(5) {
    height: 6px;
  }

  .rail-wave span:nth-child(2),
  .rail-wave span:nth-child(4) {
    height: 10px;
  }

  .rail-wave span:nth-child(3) {
    height: 14px;
  }

  .rail-wave .wave-hot {
    background: var(--rail-accent);
  }

  /* Shorter windows: tighten spacing so every destination stays in reach. */
  @media (max-height: 760px) {
    .rail-panel {
      gap: 10px;
      padding: 10px;
    }

    .rail-main,
    .rail-stack,
    .rail-foot {
      gap: 8px;
    }

    .rail-item {
      padding: 3px 12px 3px 3px;
    }

    :global(html [data-lw='sidebar'].rail:not(.expanded)) .rail-panel {
      padding: 14px 8px;
    }

    :global(html [data-lw='sidebar'].rail:not(.expanded)) .rail-group {
      gap: 5px;
    }

    :global(html [data-lw='sidebar'].rail:not(.expanded)) .rail-item {
      width: 36px;
      height: 36px;
      padding: 0;
    }

    :global(html [data-lw='sidebar'].rail:not(.expanded)) .brand-mark {
      width: 36px;
      height: 36px;
    }

    .rail-medallion {
      width: 30px;
      height: 30px;
    }
  }

  @media (max-height: 640px) {
    .rail-wave {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .rail-panel {
      animation: none !important;
    }

    .rail-item,
    .rail-label,
    .brand-word,
    .brand-mark,
    .rail-collapse,
    .collapse-icon,
    .rail-medallion,
    .rail-sep {
      transition-duration: 0ms !important;
    }
  }

  :global(:root[data-reduced-motion]) .rail-panel {
    animation: none !important;
  }

  :global(:root[data-reduced-motion]) .rail-item,
  :global(:root[data-reduced-motion]) .rail-label,
  :global(:root[data-reduced-motion]) .brand-word,
  :global(:root[data-reduced-motion]) .brand-mark,
  :global(:root[data-reduced-motion]) .rail-collapse,
  :global(:root[data-reduced-motion]) .collapse-icon,
  :global(:root[data-reduced-motion]) .rail-medallion,
  :global(:root[data-reduced-motion]) .rail-sep {
    transition-duration: 0ms !important;
  }
</style>
