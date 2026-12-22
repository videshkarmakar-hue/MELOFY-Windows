<script lang="ts">
  import { onMount } from 'svelte';
  import { check } from '@tauri-apps/plugin-updater';
  import { relaunch } from '@tauri-apps/plugin-process';
  import { isTauriRuntime } from '$src/lib/ipc';

  let { mandatoryUpdate = $bindable(false) }: { mandatoryUpdate?: boolean } = $props();

  type UpdateState =
    | 'checking'
    | 'idle'
    | 'downloading'
    | 'installing'
    | 'unavailable'
    | 'error';

  let phase = $state<UpdateState>('checking');
  let version = $state('');
  let notes = $state('');
  let progress = $state(0);
  let errorMessage = $state('');
  let running = $state(false);
  let totalBytes = 0;
  let downloadedBytes = 0;

  const MISSING_INSTALLER_MESSAGE =
    'A new release was detected, but its direct Windows installer is not available. Please try again when the release includes the required signed installer.';

  const RELEASE_API =
    'https://api.github.com/repos/videshkarmakar-hue/MELOFY-Windows/releases/latest';

  async function verifyWindowsReleaseAssets() {
    const response = await fetch(RELEASE_API, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
    });

    if (!response.ok) {
      throw new Error('Unable to retrieve latest release metadata');
    }

    const release = await response.json();

    if (release.draft || release.prerelease) {
      throw new Error('Latest release is not a stable release');
    }

    const assets: string[] = release.assets.map((asset: { name: string }) =>
      asset.name.toLowerCase()
    );

    const hasExe = assets.some(
      (name) => name.endsWith('.exe') && !name.endsWith('.exe.sig')
    );

    const hasSignature = assets.some((name) => name.endsWith('.exe.sig'));

    const hasUpdaterMetadata = assets.includes('latest.json');

    if (!hasExe || !hasSignature || !hasUpdaterMetadata) {
      throw new Error('WINDOWS_INSTALLER_UNAVAILABLE');
    }
  }

  async function checkForUpdates() {
    if (running || !isTauriRuntime()) return;

    running = true;
    phase = 'checking';
    errorMessage = '';

    try {
      await verifyWindowsReleaseAssets();

      const update = await check();

      if (!update) {
        phase = 'idle';
        return;
      }

      version = update.version;
      mandatoryUpdate = true;
      notes = update.body ?? '';

      // An update has been found. Do not allow normal app use
      // until the required update has been installed.
      phase = 'downloading';
      progress = 0;

      await update.downloadAndInstall((event) => {
        if (event.event === 'Started') {
          progress = 0;
          totalBytes = event.data.contentLength ?? 0;
          downloadedBytes = 0;
        }

        if (event.event === 'Progress') {
          downloadedBytes += event.data.chunkLength;
          if (totalBytes > 0) {
            progress = Math.min(
              100,
              Math.round((downloadedBytes / totalBytes) * 100)
            );
          }
        }

        if (event.event === 'Finished') {
          progress = 100;
          phase = 'installing';
        }
      });

      phase = 'installing';

      await relaunch();
    } catch (error) {
      const message = String(error);

      // Never open GitHub or an external release page.
      if (message.includes('WINDOWS_INSTALLER_UNAVAILABLE')) {
        phase = 'unavailable';
        errorMessage = MISSING_INSTALLER_MESSAGE;
      } else {
        phase = 'error';
        errorMessage = 'Unable to check or install the update. Please retry.';
        console.error('MELOFY updater:', error);
      }
    } finally {
      running = false;
    }
  }

  // Hide the app UI while an update is downloading or installing.
  $effect(() => {
    mandatoryUpdate = phase === 'downloading' || phase === 'installing';
  });

  onMount(() => {
    checkForUpdates();

    // Recheck periodically while the application remains open.
    const interval = window.setInterval(() => {
      if (phase === 'idle' || phase === 'error') {
        checkForUpdates();
      }
    }, 30 * 60 * 1000);

    return () => window.clearInterval(interval);
  });
</script>

{#if mandatoryUpdate}
  <div class="update-overlay">
    <div class="update-card">
      <div class="update-icon">↻</div>

      <h1>MELOFY Update Required</h1>

      <p>
        A new version of MELOFY is available.
        Updating is required before continuing.
      </p>

      <div class="version">
        New Version: <strong>{version}</strong>
      </div>

      {#if notes}
        <p class="notes">{notes}</p>
      {/if}

      {#if phase === 'downloading'}
        <p>Downloading update securely...</p>

        <div class="progress-track">
          <div class="progress-bar" style={`width: ${progress}%`}></div>
        </div>

        <p>{progress}% downloaded</p>
      {:else}
        <p>Installing update. Please wait...</p>
      {/if}

      <p class="mandatory">
        Please do not close MELOFY during this process.
      </p>
    </div>
  </div>
{:else if phase === 'unavailable'}
  <div class="update-notice">
    <h3>Direct Update Unavailable</h3>
    <p>{errorMessage}</p>
    <button onclick={checkForUpdates} disabled={running}>
      Retry Update
    </button>
  </div>
{:else if phase === 'error'}
  <div class="update-notice">
    <h3>Update Check Failed</h3>
    <p>{errorMessage}</p>
    <button onclick={checkForUpdates} disabled={running}>
      Retry
    </button>
  </div>
{/if}

<style>
  .update-overlay {
    position: fixed;
    inset: 0;
    z-index: 999999;
    display: grid;
    place-items: center;
    background: #08090d;
    color: white;
  }

  .update-card {
    width: min(440px, 90vw);
    padding: 36px;
    text-align: center;
    border: 1px solid #292b35;
    border-radius: 20px;
    background: #12141b;
  }

  .update-icon {
    font-size: 52px;
    margin-bottom: 20px;
  }

  .update-card h1 {
    font-size: 25px;
  }

  .update-card p {
    color: #a5a8b4;
    line-height: 1.6;
  }

  .version {
    margin: 20px 0;
    padding: 12px;
    background: #20232d;
    border-radius: 10px;
  }

  .notes {
    max-height: 120px;
    overflow: auto;
  }

  .progress-track {
    height: 8px;
    background: #292d38;
    border-radius: 20px;
    overflow: hidden;
  }

  .progress-bar {
    height: 100%;
    background: #8b7cff;
    transition: width 200ms ease;
  }

  .mandatory {
    font-size: 12px;
  }

  .update-notice {
    padding: 20px;
    border-radius: 12px;
    background: #171922;
    color: white;
  }

  .update-notice button {
    padding: 10px 18px;
    border: 0;
    border-radius: 8px;
    cursor: pointer;
  }
</style>
