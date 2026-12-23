<script lang="ts">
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
</script>

<WaveHaze level="l1" enableBlur={false} dataLw="sidebar" class="rail {expanded ? 'expanded' : ''}">
  <div class="rail-capsule">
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
          <span class="rail-icon"><WaveIcon name={icon} size={18} /></span>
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
          onclick={() => router.navigate('/home')}
        >
          <span class="brand-mark">
            <img src="/melofy-logo.png" alt="" width="26" height="26" draggable="false" />
          </span>
          <span class="brand-word">MELOFY</span>
        </button>
        <button
          type="button"
          class="rail-collapse"
          aria-label={expanded ? 'Collapse navigation' : 'Expand navigation'}
          aria-expanded={expanded}
          onclick={() => windowState.toggleRail()}
        >
          <WaveIcon name={expanded ? 'chevronLeft' : 'chevronRight'} size={13} />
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
  /* Palette for the rail itself: near-black navy surface with a crimson accent.
     Fixed on purpose so the capsule reads the same under every app theme. */
  :global([data-lw="sidebar"].rail) {
    --rail-bg: #02060e;
    --rail-accent: #c50337;
    --rail-accent-lift: #e30640;
    --rail-ink: #f2f5fa;
    --rail-ink-dim: color-mix(in srgb, #dfe6f2 58%, transparent);
    --rail-line: color-mix(in srgb, #ffffff 8%, transparent);

    flex: 0 0 var(--lw-shell-rail-width);
    width: var(--lw-shell-rail-width);
    min-width: 0;
    margin-bottom: var(--lw-rail-dock-gap, 0px);
    padding: 6px;
    background: transparent;
    box-shadow: none;
    transition:
      flex-basis var(--lw-motion-normal) var(--ease-wave),
      width var(--lw-motion-normal) var(--ease-wave);
  }

  .rail-capsule {
    position: relative;
    display: flex;
    height: 100%;
    width: 100%;
    min-height: 0;
    overflow: hidden;
    border-radius: 24px;
    border: 1px solid var(--rail-line);
    background:
      linear-gradient(
        180deg,
        color-mix(in srgb, var(--rail-bg) 78%, transparent),
        color-mix(in srgb, var(--rail-bg) 90%, transparent)
      );
    -webkit-backdrop-filter: blur(26px) saturate(1.55);
    backdrop-filter: blur(26px) saturate(1.55);
    box-shadow:
      0 26px 60px -28px rgba(0, 0, 0, 0.9),
      0 1px 0 0 color-mix(in srgb, #ffffff 6%, transparent) inset;
  }

  /* One soft crimson halo at the top, behind the brand mark. */
  .rail-capsule::before {
    position: absolute;
    inset: -40% -60% auto;
    height: 220px;
    border-radius: 999px;
    background: radial-gradient(
      closest-side,
      color-mix(in srgb, var(--rail-accent) 30%, transparent),
      transparent
    );
    pointer-events: none;
    content: '';
  }

  .rail-nav {
    position: relative;
    display: flex;
    min-height: 0;
    width: 100%;
    flex-direction: column;
    padding: 8px 4px 7px;
  }

  .rail-head {
    display: flex;
    flex: none;
    align-items: center;
    gap: 6px;
    padding: 2px 2px 10px;
  }

  :global(.rail:not(.expanded)) .rail-head {
    justify-content: center;
    padding: 4px 0 10px;
  }

  .rail-brand {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 9px;
    padding: 0;
    border: none;
    background: none;
    color: var(--rail-ink);
    cursor: pointer;
  }

  .brand-mark {
    display: grid;
    width: 32px;
    height: 32px;
    flex: none;
    place-items: center;
    border-radius: 11px;
    background: color-mix(in srgb, #ffffff 7%, transparent);
    border: 1px solid color-mix(in srgb, #ffffff 10%, transparent);
    box-shadow: 0 6px 18px -8px color-mix(in srgb, var(--rail-accent) 70%, transparent);
    transition: transform 220ms var(--ease-wave);
  }

  .rail-brand:hover .brand-mark {
    transform: scale(1.05);
  }

  .brand-mark img {
    width: 26px;
    height: 26px;
    border-radius: 8px;
    object-fit: cover;
  }

  .brand-word {
    overflow: hidden;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.24em;
    white-space: nowrap;
    color: var(--rail-ink);
    opacity: 0;
    transform: translateX(-4px);
    transition:
      opacity 200ms var(--ease-wave),
      transform 240ms var(--ease-wave);
  }

  :global(.rail.expanded) .brand-word {
    opacity: 1;
    transform: none;
  }

  .rail-collapse {
    display: grid;
    width: 24px;
    height: 24px;
    flex: none;
    margin-left: auto;
    place-items: center;
    border-radius: 999px;
    border: 1px solid var(--rail-line);
    background: color-mix(in srgb, #ffffff 5%, transparent);
    color: var(--rail-ink-dim);
    cursor: pointer;
    opacity: 0;
    transform: scale(0.85);
    pointer-events: none;
    transition:
      opacity 180ms var(--ease-wave),
      transform 220ms var(--ease-wave),
      background-color 160ms ease,
      color 160ms ease;
  }

  :global(.rail.expanded) .rail-collapse {
    opacity: 1;
    transform: none;
    pointer-events: auto;
  }

  .rail-collapse:hover {
    background: color-mix(in srgb, var(--rail-accent) 26%, transparent);
    color: var(--rail-ink);
  }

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

  .rail-group {
    display: grid;
    gap: 4px;
  }

  .rail-sep {
    height: 1px;
    margin: 9px 12px;
    background: linear-gradient(90deg, transparent, var(--rail-line) 20%, var(--rail-line) 80%, transparent);
  }

  .rail-foot {
    flex: none;
    padding-top: 8px;
    border-top: 1px solid var(--rail-line);
    margin-top: 6px;
  }

  .rail-item {
    position: relative;
    display: flex;
    height: 40px;
    width: 100%;
    min-width: 0;
    align-items: center;
    gap: 11px;
    padding: 0 12px;
    border: 1px solid transparent;
    border-radius: 999px !important;
    background: transparent;
    color: var(--rail-ink-dim);
    text-align: left;
    cursor: pointer;
    transition:
      background-color 180ms ease,
      color 180ms ease,
      border-color 180ms ease,
      box-shadow 240ms ease,
      transform 180ms var(--ease-wave);
  }

  :global(.rail:not(.expanded)) .rail-item {
    width: 38px;
    height: 38px;
    justify-content: center;
    gap: 0;
    margin: 0 auto;
    padding: 0;
  }

  .rail-item:focus-visible {
    outline: 2px solid color-mix(in srgb, var(--rail-accent-lift) 70%, transparent);
    outline-offset: 1px;
  }

  .rail-icon {
    display: grid;
    width: 18px;
    flex: none;
    place-items: center;
  }

  .rail-label {
    overflow: hidden;
    font-size: 12.5px;
    font-weight: 550;
    letter-spacing: 0.01em;
    white-space: nowrap;
    text-overflow: ellipsis;
    opacity: 0;
    transform: translateX(calc(-4px * var(--lw-motion-factor)));
    transition:
      opacity 200ms var(--ease-wave),
      transform 240ms var(--ease-wave);
  }

  :global(.rail.expanded) .rail-label {
    opacity: 1;
    transform: none;
  }

  /* Active destination: a solid crimson pill, lifted off the glass.
     Prefixed with the rail scope so app themes cannot repaint it. */
  :global([data-lw='sidebar'].rail) .rail-item[data-active='true'] {
    border-color: color-mix(in srgb, #ffffff 12%, transparent) !important;
    background: linear-gradient(180deg, var(--rail-accent-lift), var(--rail-accent)) !important;
    color: #fff !important;
    box-shadow:
      0 10px 24px -10px color-mix(in srgb, var(--rail-accent) 85%, transparent),
      0 1px 0 0 color-mix(in srgb, #ffffff 22%, transparent) inset !important;
  }

  :global([data-lw='sidebar'].rail) .rail-item[data-active='true'] .rail-label {
    font-weight: 650;
  }

  @media (hover: hover) and (pointer: fine) {
    :global([data-lw='sidebar'].rail) .rail-item[data-active='false']:hover {
      border-color: var(--rail-line);
      background: color-mix(in srgb, #ffffff 5%, transparent);
      color: var(--rail-ink);
    }

    :global([data-lw='sidebar'].rail) .rail-item[data-active='true']:hover {
      filter: brightness(1.06);
    }
  }

  .rail-item:active {
    transform: scale(0.97);
  }

  @media (prefers-reduced-motion: reduce) {
    .rail-item,
    .rail-label,
    .brand-word,
    .rail-collapse,
    .brand-mark {
      transition-duration: 0ms;
    }
  }

  :global(:root[data-reduced-motion]) .rail-item,
  :global(:root[data-reduced-motion]) .rail-label,
  :global(:root[data-reduced-motion]) .brand-word,
  :global(:root[data-reduced-motion]) .rail-collapse,
  :global(:root[data-reduced-motion]) .brand-mark {
    transition-duration: 0ms;
  }
</style>
