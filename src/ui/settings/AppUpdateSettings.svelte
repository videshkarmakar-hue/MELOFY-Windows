<script lang="ts">
  import { onMount } from 'svelte';
  import { ipcInvoke, ipcInvokeOrThrow, isTauriRuntime } from '$src/lib/ipc';
  import { relaunch } from '@tauri-apps/plugin-process';
  import { appUpdate, formatLastChecked } from '$src/state/appUpdate.svelte';
  import { settingsStore } from '$src/state/settings.svelte';
  import Buttons from '$src/ui/components/Buttons.svelte';
  import Switch from '$src/ui/components/Switch.svelte';

  type ReleaseChannel = 'stable' | 'beta';

  const PREF_AUTO = 'lw_auto_update';
  const PREF_NOTIFY = 'lw_update_notify';
  const PREF_CHANNEL = 'lw_update_channel';
  const STALE_MS = 10 * 60 * 1000;

  const CHANNELS: ReadonlyArray<{ value: ReleaseChannel; label: string }> = [
    { value: 'stable', label: 'Stable' },
    { value: 'beta', label: 'Beta' },
  ];

  function readLocalBool(key: string, fallback: boolean): boolean {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return raw === 'true';
    } catch {
      return fallback;
    }
  }

  function readLocalChannel(): ReleaseChannel {
    try {
      const raw = localStorage.getItem(PREF_CHANNEL);
      return raw === 'beta' ? 'beta' : 'stable';
    } catch {
      return 'stable';
    }
  }

  function writeLocal(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Storage can be blocked; the choice still applies for this session.
    }
  }

  let autoUpdate = $state(readLocalBool(PREF_AUTO, true));
  let notifyReady = $state(readLocalBool(PREF_NOTIFY, true));
  let releaseChannel = $state<ReleaseChannel>(readLocalChannel());

  let version = $derived(appUpdate.version);
  let checkState = $derived(appUpdate.status);
  let latest = $derived(appUpdate.release);
  let lastCheckedAt = $derived(appUpdate.lastCheckedAt);

  function setAutoUpdate(v: boolean) {
    autoUpdate = v;
    settingsStore.saveBoolPref(PREF_AUTO, v);
    writeLocal(PREF_AUTO, String(v));
  }

  function setNotifyReady(v: boolean) {
    notifyReady = v;
    settingsStore.saveBoolPref(PREF_NOTIFY, v);
    writeLocal(PREF_NOTIFY, String(v));
  }

  function setReleaseChannel(v: ReleaseChannel) {
    releaseChannel = v;
    settingsStore.saveStringPref(PREF_CHANNEL, v);
    writeLocal(PREF_CHANNEL, v);
  }

  let actionLabel = $derived.by(() => {
    switch (checkState) {
      case 'checking':
        return 'Checking';
      case 'available':
        return latest && latest.asset ? 'Install update' : 'No direct download';
      case 'error':
        return 'Try again';
      case 'latest':
        return 'Check again';
      default:
        return 'Check for updates';
    }
  });

  let actionDisabled = $derived(checkState === 'checking');

  async function installAsset() {
    if (!latest || !latest.asset) return;
    try {
      const path = await ipcInvokeOrThrow<string>(
        'download_update_asset',
        { url: latest.asset.url, name: latest.asset.name }
      );
      if (!path) return;
      await ipcInvokeOrThrow('install_update', { path });
      await relaunch();
    } catch {
      // The installer may be missing or blocked.
    }
  }

  function runAction() {
    if (checkState === 'checking' || actionDisabled) return;
    if (checkState === 'available' && latest && latest.asset) {
      void installAsset();
      return;
    }
    void appUpdate.check(true);
  }

  let statusLine = $derived.by(() => {
    const checked = lastCheckedAt ? `Last checked ${formatLastChecked(lastCheckedAt)}` : '';
    switch (checkState) {
      case 'checking':
        return 'Current version · Checking for releases';
      case 'available':
        return latest ? `Update ${latest.version} available` : 'Current version';
      case 'latest':
        return `Current version · ${checked || 'Checked just now'}`;
      case 'error':
        return `Current version · ${checked}`.replace('Current version · ', 'Current version');
      default:
        return `Current version${checked ? ` · ${checked}` : ''}`;
    }
  });

  onMount(() => {
    void (async () => {
      if (isTauriRuntime()) {
        const [auto, notify, channel] = await Promise.all([
          ipcInvoke<boolean | null>('prefs_get', { key: PREF_AUTO }),
          ipcInvoke<boolean | null>('prefs_get', { key: PREF_NOTIFY }),
          ipcInvoke<string | null>('prefs_get', { key: PREF_CHANNEL }),
        ]);
        if (typeof auto === 'boolean') autoUpdate = auto;
        if (typeof notify === 'boolean') notifyReady = notify;
        if (channel === 'stable' || channel === 'beta') releaseChannel = channel;
      }
      await appUpdate.loadVersion();
      const stale = !appUpdate.lastCheckedAt || Date.now() - appUpdate.lastCheckedAt > STALE_MS;
      if (appUpdate.status !== 'checking' && stale) await appUpdate.check();
      // With automatic updates on, a found update installs without a tap.
      if (autoUpdate && appUpdate.status === 'available' && appUpdate.release?.asset) {
        void installAsset();
      }
    })();
  });
</script>

<div class="space-y-4">
  <div class="lw-settings-group">
    <div class="lw-settings-group-head">
      <div class="text-[15px] leading-snug font-bold text-[var(--lw-text-primary)]">
        App update
      </div>
      <div class="mt-0.5 text-[12px] leading-snug text-[var(--lw-text-secondary)]">
        Version and release state
      </div>
    </div>
    <div class="lw-settings-group-body space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="text-[14px] font-semibold text-[var(--lw-text-primary)] tabular-nums">
            MELOFY {version}
          </div>
          <div class="mt-0.5 text-[12px] text-[var(--lw-text-secondary)] tabular-nums">
            {statusLine}
          </div>
        </div>
        <Buttons variant="secondary" size="sm" disabled={actionDisabled} onclick={runAction}>
          {actionLabel}
        </Buttons>
      </div>

      {#if checkState === 'available' && latest}
        {#if latest.asset}
          <div class="text-[12px] text-[var(--lw-text-secondary)]">
            Direct download: {latest.asset.name}
          </div>
          {#if latest.highlights.length > 0}
            <div class="text-[12px] font-semibold text-[var(--lw-text-primary)]">
              What is new
            </div>
            <ul class="mt-1.5 space-y-1">
              {#each latest.highlights as line, i (i)}
                <li class="text-[12.5px] leading-[1.5] text-[var(--lw-text-secondary)]">
                  {line}
                </li>
              {/each}
            </ul>
          {/if}
        {:else}
          <div class="text-[12px] leading-relaxed text-[var(--lw-text-secondary)]">
            MELOFY {latest.version} has no direct download. A direct download is not available
            for this release.
          </div>
        {/if}
      {:else if checkState === 'error'}
        <div class="text-[12px] leading-relaxed text-[var(--lw-text-secondary)]">
          Could not reach GitHub. Check your connection and try again.
        </div>
      {/if}
    </div>
  </div>

  <div class="lw-settings-group">
    <div class="lw-settings-group-head">
      <div class="text-[15px] leading-snug font-bold text-[var(--lw-text-primary)]">
        Update preferences
      </div>
      <div class="mt-0.5 text-[12px] leading-snug text-[var(--lw-text-secondary)]">
        Defaults for update checks
      </div>
    </div>
    <div class="lw-settings-group-body space-y-4">
      <div class="flex items-center justify-between gap-3 py-1">
        <div class="min-w-0 flex-1">
          <div class="text-[13.5px] font-semibold">Automatic updates</div>
          <div class="text-[12px] text-[var(--lw-text-secondary)]">
            Check for new releases in the background.
          </div>
        </div>
        <Switch label="Automatic updates" checked={autoUpdate} onchange={setAutoUpdate} />
      </div>

      <div class="flex items-center justify-between gap-3 py-1">
        <div class="min-w-0 flex-1">
          <div class="text-[13.5px] font-semibold">Notify when ready</div>
          <div class="text-[12px] text-[var(--lw-text-secondary)]">
            Show a quiet notice when an update is ready to install.
          </div>
        </div>
        <Switch label="Notify when ready" checked={notifyReady} onchange={setNotifyReady} />
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 py-1">
        <div class="min-w-0 flex-1">
          <div class="text-[13.5px] font-semibold">Release channel</div>
          <div class="text-[12px] text-[var(--lw-text-secondary)]">
            Stable uses tested builds. Beta has new builds earlier.
          </div>
        </div>
        <div
          class="inline-flex shrink-0 items-center gap-0.5 rounded-[10px] border border-[var(--lw-outline)] bg-[var(--lw-bg)] p-0.5"
          role="group"
          aria-label="Release channel"
        >
          {#each CHANNELS as ch (ch.value)}
            {@const active = releaseChannel === ch.value}
            <button
              type="button"
              aria-pressed={active}
              onclick={() => setReleaseChannel(ch.value)}
              class="lw-press lw-btn-label h-7 cursor-pointer rounded-[7px] px-3 text-[12.5px] font-semibold transition-colors {active
                ? 'bg-[var(--lw-accent)] text-[var(--lw-on-accent)]'
                : 'bg-transparent text-[var(--lw-text-secondary)] hover:bg-[var(--lw-wash-hover)] hover:text-[var(--lw-text-primary)]'}"
            >
              {ch.label}
            </button>
          {/each}
        </div>
      </div>
    </div>
  </div>
</div>
