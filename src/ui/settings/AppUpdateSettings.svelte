<script lang="ts">
  import { onMount } from 'svelte';
  import { getVersion } from '@tauri-apps/api/app';
  import { ipcInvoke, isTauriRuntime } from '$src/lib/ipc';
  import { settingsStore } from '$src/state/settings.svelte';
  import Buttons from '$src/ui/components/Buttons.svelte';
  import Switch from '$src/ui/components/Switch.svelte';
  import WaveIcon from '$src/ui/theme/WaveIcon.svelte';

  type CheckState = 'idle' | 'checking' | 'latest' | 'available' | 'error';
  type ReleaseChannel = 'stable' | 'beta';

  interface AvailableRelease {
    version: string;
    name: string;
    url: string;
    highlights: string[];
    size: string;
  }

  const RELEASES_API =
    'https://api.github.com/repos/videshkarmakar-hue/MELOFY-Windows/releases/latest';
  const PREF_AUTO = 'lw_auto_update';
  const PREF_NOTIFY = 'lw_update_notify';
  const PREF_CHANNEL = 'lw_update_channel';
  const LAST_CHECKED_KEY = 'melofy.update.lastChecked.v1';
  const FALLBACK_VERSION = '3.2.0';

  const CHANNELS: ReadonlyArray<{ value: ReleaseChannel; label: string }> = [
    { value: 'stable', label: 'Stable' },
    { value: 'beta', label: 'Beta' },
  ];

  let version = $state(FALLBACK_VERSION);
  let checkState = $state<CheckState>('idle');
  let lastCheckedAt = $state<number | null>(readLastChecked());
  let latest = $state<AvailableRelease | null>(null);
  let autoUpdate = $state(readLocalBool(PREF_AUTO, true));
  let notifyReady = $state(readLocalBool(PREF_NOTIFY, true));
  let releaseChannel = $state<ReleaseChannel>(readLocalChannel());

  function readLastChecked(): number | null {
    try {
      const raw = localStorage.getItem(LAST_CHECKED_KEY);
      const n = raw ? Number(raw) : NaN;
      return Number.isFinite(n) && n > 0 ? n : null;
    } catch {
      return null;
    }
  }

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

  function compareVersions(remote: string, current: string): number {
    const a = remote.split(/[.\-+]/).map((p) => parseInt(p, 10) || 0);
    const b = current.split(/[.\-+]/).map((p) => parseInt(p, 10) || 0);
    const len = Math.max(a.length, b.length, 3);
    for (let i = 0; i < len; i++) {
      const x = a[i] ?? 0;
      const y = b[i] ?? 0;
      if (x !== y) return x > y ? 1 : -1;
    }
    return 0;
  }

  function extractHighlights(body: unknown): string[] {
    if (typeof body !== 'string') return [];
    return body
      .split(/\r?\n/)
      .map((line) =>
        line
          .replace(/^[\s>*#\-+]+/, '')
          .replace(/\*\*|__|`/g, '')
          .trim()
      )
      .filter((line) => line.length > 2 && !/^https?:\/\//i.test(line))
      .slice(0, 3);
  }

  function extractSize(assets: unknown): string {
    if (!Array.isArray(assets) || assets.length === 0) return '';
    const items = assets as Array<{ name?: unknown; size?: unknown }>;
    const pick =
      items.find((a) => typeof a.name === 'string' && /\.(exe|msi|msix)$/i.test(a.name)) ??
      items[0];
    const size = pick?.size;
    if (typeof size !== 'number' || size <= 0) return '';
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }

  function formatChecked(ts: number): string {
    const d = new Date(ts);
    const now = new Date();
    const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const sameDay = d.toDateString() === now.toDateString();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (sameDay) return `today at ${time}`;
    if (d.toDateString() === yesterday.toDateString()) return `yesterday at ${time}`;
    return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} at ${time}`;
  }

  function markChecked() {
    lastCheckedAt = Date.now();
    writeLocal(LAST_CHECKED_KEY, String(lastCheckedAt));
  }

  async function checkForUpdates() {
    if (checkState === 'checking') return;
    checkState = 'checking';
    try {
      const res = await fetch(RELEASES_API, {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (res.status === 404) {
        // No public release is published yet, so the installed build is the latest one.
        latest = null;
        markChecked();
        checkState = 'latest';
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as Record<string, unknown>;
      const tag = String(data.tag_name ?? data.name ?? '').replace(/^v/i, '').trim();
      if (tag && compareVersions(tag, version) > 0 && typeof data.html_url === 'string') {
        latest = {
          version: tag,
          name: typeof data.name === 'string' && data.name.trim() ? data.name.trim() : `MELOFY ${tag}`,
          url: data.html_url,
          highlights: extractHighlights(data.body),
          size: extractSize(data.assets),
        };
        markChecked();
        checkState = 'available';
      } else {
        latest = null;
        markChecked();
        checkState = 'latest';
      }
    } catch {
      checkState = 'error';
    }
  }

  async function openUrl(url: string) {
    try {
      if (isTauriRuntime()) {
        const { openUrl: openExternal } = await import('@tauri-apps/plugin-opener');
        await openExternal(url);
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

  function runAction() {
    if (checkState === 'checking') return;
    if (checkState === 'available' && latest) {
      void openUrl(latest.url);
      return;
    }
    void checkForUpdates();
  }

  let badgeLabel = $derived.by(() => {
    switch (checkState) {
      case 'checking':
        return 'Checking';
      case 'available':
        return 'Update available';
      case 'latest':
        return 'Up to date';
      case 'error':
        return 'Not checked';
      default:
        return 'Installed';
    }
  });

  let statusLine = $derived.by(() => {
    const checked = lastCheckedAt ? `Last checked ${formatChecked(lastCheckedAt)}` : '';
    switch (checkState) {
      case 'checking':
        return 'Current version · Checking GitHub Releases';
      case 'available':
        return latest
          ? `Update ${latest.version} available${latest.size ? ` · ${latest.size}` : ''}`
          : 'Current version';
      case 'latest':
        return `Current version · ${checked || 'Checked just now'}`;
      case 'error':
        return `Current version${checked ? ` · ${checked}` : ''}`;
      default:
        return `Current version${checked ? ` · ${checked}` : ''}`;
    }
  });

  let actionLabel = $derived.by(() => {
    switch (checkState) {
      case 'checking':
        return 'Checking';
      case 'available':
        return 'Download update';
      case 'error':
        return 'Try again';
      case 'latest':
        return 'Check again';
      default:
        return 'Check for updates';
    }
  });

  onMount(() => {
    void (async () => {
      if (isTauriRuntime()) {
        const [ver, auto, notify, channel] = await Promise.all([
          getVersion().catch(() => FALLBACK_VERSION),
          ipcInvoke<boolean | null>('prefs_get', { key: PREF_AUTO }),
          ipcInvoke<boolean | null>('prefs_get', { key: PREF_NOTIFY }),
          ipcInvoke<string | null>('prefs_get', { key: PREF_CHANNEL }),
        ]);
        if (typeof ver === 'string' && ver.trim()) version = ver.trim();
        if (typeof auto === 'boolean') autoUpdate = auto;
        if (typeof notify === 'boolean') notifyReady = notify;
        if (channel === 'stable' || channel === 'beta') releaseChannel = channel;
      }
      void checkForUpdates();
    })();
  });
</script>

<div class="space-y-4">
  <div class="lw-settings-group">
    <div class="lw-settings-group-head">
      <div class="text-[15px] leading-snug font-bold text-[var(--lw-text-primary)]">App update</div>
      <div class="mt-0.5 text-[12px] leading-snug text-[var(--lw-text-secondary)]">
        Version and release builds
      </div>
    </div>
    <div class="lw-settings-group-body space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex min-w-0 items-center gap-3">
          <div
            class="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-[var(--lw-outline)] bg-[var(--lw-surface-overlay)] text-[var(--lw-accent-ink)]"
            aria-hidden="true"
          >
            <WaveIcon name="download" size={20} />
          </div>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-[14px] font-semibold text-[var(--lw-text-primary)] tabular-nums">
                MELOFY {version}
              </span>
              <span
                class="inline-flex h-5 items-center rounded-full px-2 text-[11px] font-semibold tabular-nums {checkState ===
                'available'
                  ? 'bg-[var(--lw-accent)] text-[var(--lw-on-accent)]'
                  : 'border border-[var(--lw-outline)] bg-[var(--lw-surface-overlay)] text-[var(--lw-text-secondary)]'}"
              >
                {badgeLabel}
              </span>
            </div>
            <div class="mt-0.5 text-[12px] text-[var(--lw-text-secondary)] tabular-nums">
              {statusLine}
            </div>
          </div>
        </div>

        <Buttons
          variant={checkState === 'available' ? 'primary' : 'secondary'}
          size="sm"
          disabled={checkState === 'checking'}
          onclick={runAction}
        >
          {actionLabel}
        </Buttons>
      </div>

      {#if checkState === 'available' && latest && latest.highlights.length > 0}
        <div class="border-t border-[var(--lw-divider)] pt-3.5">
          <div class="text-[12px] font-semibold text-[var(--lw-text-primary)]">What is new</div>
          <ul class="mt-2 space-y-1.5">
            {#each latest.highlights as line, i (i)}
              <li class="flex items-start gap-2 text-[12.5px] leading-[1.5] text-[var(--lw-text-secondary)]">
                <span
                  class="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-[var(--lw-text-tertiary)]"
                  aria-hidden="true"
                ></span>
                <span>{line}</span>
              </li>
            {/each}
          </ul>
        </div>
      {/if}

      {#if checkState === 'error'}
        <div
          class="border-t border-[var(--lw-divider)] pt-3.5 text-[12px] leading-relaxed text-[var(--lw-text-secondary)]"
        >
          Could not reach GitHub Releases. Check your connection and try again.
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
        How MELOFY looks for and reports new releases
      </div>
    </div>
    <div class="lw-settings-group-body space-y-4">
      <div class="flex items-center justify-between gap-3 py-1">
        <div class="min-w-0 flex-1">
          <div class="text-[13.5px] font-semibold">Automatic updates</div>
          <div class="text-[12px] text-[var(--lw-text-secondary)]">
            Look for new releases quietly in the background.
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
            Stable uses tested builds. Beta gets new builds earlier.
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
