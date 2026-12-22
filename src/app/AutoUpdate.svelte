<script lang="ts">
  import { onMount } from 'svelte';
  import { appUpdate } from '$src/state/appUpdate.svelte';

  let dismissedVersion = $state('');

  let release = $derived(appUpdate.release);
  let visible = $derived(
    appUpdate.hasUpdate &&
      release !== null &&
      (appUpdate.isInstalling ||
        appUpdate.installPhase === 'error' ||
        dismissedVersion !== release.version)
  );

  function later() {
    if (release) dismissedVersion = release.version;
  }

  onMount(() => {
    // Quiet background check against the GitHub release feed. Network errors are
    // ignored on purpose: no banner unless there is a genuinely newer release.
    void appUpdate.check();
  });
</script>

{#if visible && release}
  <div class="update-toast" role="status" aria-live="polite">
    <div class="update-toast-body">
      {#if appUpdate.installPhase === 'downloading'}
        <strong>Downloading MELOFY {release.version}…</strong>
        <span>Please wait while the update downloads.</span>
      {:else if appUpdate.installPhase === 'installing'}
        <strong>Installing MELOFY {release.version}…</strong>
        <span>MELOFY will restart automatically.</span>
      {:else if appUpdate.installPhase === 'error'}
        <strong>Update failed</strong>
        <span>{appUpdate.installError || 'Please try again.'}</span>
      {:else}
        <strong>MELOFY {release.version} is available</strong>
        <span>You are on version {appUpdate.version}.</span>
      {/if}
    </div>

    {#if !appUpdate.isInstalling}
      <div class="update-toast-actions">
        {#if release.asset}
          <button
            type="button"
            class="update-toast-btn primary"
            onclick={() => void appUpdate.installAvailable()}
          >
            {appUpdate.installPhase === 'error' ? 'Retry update' : 'Install update'}
          </button>
        {:else}
          <span class="update-toast-note">No installer is available for this release yet.</span>
        {/if}
        <button type="button" class="update-toast-btn ghost" onclick={later}>
          Later
        </button>
      </div>
    {/if}
  </div>
{/if}

<style>
  .update-toast {
    position: fixed;
    right: 16px;
    bottom: 16px;
    z-index: 999999;
    display: flex;
    flex-direction: column;
    gap: 12px;
    width: min(360px, calc(100vw - 32px));
    box-sizing: border-box;
    padding: 14px 16px;
    border: 1px solid var(--lw-outline);
    border-radius: 14px;
    background: var(--lw-surface-raised);
    color: var(--lw-text-primary);
    box-shadow: var(--lw-shadow-modal);
  }

  .update-toast-body {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .update-toast-body strong {
    font-size: 13.5px;
    font-weight: 600;
    line-height: 1.35;
  }

  .update-toast-body span {
    font-size: 12px;
    line-height: 1.45;
    color: var(--lw-text-secondary);
    overflow-wrap: anywhere;
  }

  .update-toast-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .update-toast-btn {
    height: 30px;
    padding: 0 12px;
    border: 0;
    border-radius: 8px;
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
  }

  .update-toast-btn.primary {
    background: var(--lw-accent);
    color: var(--lw-on-accent);
  }

  .update-toast-btn.ghost {
    background: transparent;
    color: var(--lw-text-primary);
    border: 1px solid var(--lw-outline);
  }

  .update-toast-btn:hover {
    filter: brightness(1.08);
  }

  .update-toast-note {
    font-size: 11.5px;
    color: var(--lw-text-secondary);
  }
</style>
