import { getVersion } from '@tauri-apps/api/app';
import { relaunch } from '@tauri-apps/plugin-process';
import { ipcInvokeOrThrow, isTauriRuntime } from '$src/lib/ipc';

export type UpdateCheckState = 'idle' | 'checking' | 'latest' | 'available' | 'error';
export type UpdateInstallPhase = 'idle' | 'downloading' | 'installing' | 'error';

export interface InstallAsset {
  name: string;
  size: number;
  url: string;
}

export interface AvailableRelease {
  version: string;
  name: string;
  url: string;
  highlights: string[];
  size: string;
  asset: InstallAsset | null;
}

const RELEASES_API =
  'https://api.github.com/repos/videshkarmakar-hue/MELOFY-Windows/releases?per_page=10';
const LAST_CHECKED_KEY = 'melofy.update.lastChecked.v1';
export const FALLBACK_VERSION = '3.2.0';

function readLastChecked(): number | null {
  try {
    const raw = localStorage.getItem(LAST_CHECKED_KEY);
    const n = raw ? Number(raw) : NaN;
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

export function formatLastChecked(ts: number): string {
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
        .replace(/\*\*|__/g, '')
        .trim()
    )
    .filter((line) => line.length > 2 && !/^https?:\/\//i.test(line))
    .slice(0, 3);
}

function pickInstallAsset(assets: Array<RawAsset>): InstallAsset | null {
  // Only the NSIS setup .exe can be installed silently (and relaunch with /R).
  // Never pick the .sig sidecar or an .msi that would open an interactive wizard.
  const pick = assets.find(
    (a) => typeof a.name === 'string' && /\.exe$/i.test(a.name)
  );
  if (!pick || typeof pick.name !== 'string' || typeof pick.browser_download_url !== 'string') {
    return null;
  }
  return {
    name: pick.name,
    size: typeof pick.size === 'number' ? pick.size : 0,
    url: pick.browser_download_url,
  };
}

interface RawAsset {
  name?: unknown;
  size?: unknown;
  browser_download_url?: unknown;
}

interface RawRelease {
  tag_name?: unknown;
  name?: unknown;
  html_url?: unknown;
  body?: unknown;
  assets?: unknown;
}

function normalizeRelease(raw: RawRelease, currentVersion: string): AvailableRelease | null {
  const tag = String(raw.tag_name ?? '').replace(/^v/i, '').trim();
  if (!tag || compareVersions(tag, currentVersion) <= 0 || typeof raw.html_url !== 'string') {
    return null;
  }
  const assets = Array.isArray(raw.assets) ? (raw.assets as RawAsset[]) : [];
  const totalSize = assets.reduce(
    (sum, a) => sum + (typeof a.size === 'number' ? a.size : 0),
    0
  );
  return {
    version: tag,
    name:
      typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : `MELOFY ${tag}`,
    url: raw.html_url,
    highlights: extractHighlights(raw.body),
    size: totalSize > 0 ? `${(totalSize / (1024 * 1024)).toFixed(1)} MB` : '',
    asset: pickInstallAsset(assets),
  };
}

function findBestRelease(data: unknown, currentVersion: string): AvailableRelease | null {
  const list: unknown[] = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { releases?: unknown }).releases)
      ? ((data as { releases: unknown[] }).releases)
      : [];
  let best: AvailableRelease | null = null;
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue;
    const rel = normalizeRelease(raw as RawRelease, currentVersion);
    if (rel && (!best || compareVersions(rel.version, best.version) > 0)) {
      best = rel;
    }
  }
  return best;
}

class AppUpdateStore {
  version = $state(FALLBACK_VERSION);
  status = $state<UpdateCheckState>('idle');
  release = $state<AvailableRelease | null>(null);
  lastCheckedAt = $state<number | null>(readLastChecked());
  installPhase = $state<UpdateInstallPhase>('idle');
  installError = $state('');

  private inFlight: Promise<void> | null = null;
  private versionLoaded = false;

  get hasUpdate(): boolean {
    return this.status === 'available' && this.release !== null;
  }

  get isInstalling(): boolean {
    return this.installPhase === 'downloading' || this.installPhase === 'installing';
  }

  async installAvailable(): Promise<void> {
    if (this.isInstalling || !isTauriRuntime()) return;
    const asset = this.release?.asset;
    if (!asset) return;

    this.installError = '';
    try {
      this.installPhase = 'downloading';
      const path = await ipcInvokeOrThrow<string>('download_update_asset', {
        url: asset.url,
        name: asset.name,
      });
      if (!path) throw new Error('The update installer could not be downloaded.');

      this.installPhase = 'installing';
      // Runs the NSIS installer with /S /R: it stops the running app, replaces
      // the files and launches the new version. If this process is still alive
      // afterwards, restart it explicitly.
      await ipcInvokeOrThrow('install_update', { path });
      await relaunch();
    } catch (error) {
      this.installPhase = 'error';
      this.installError = error instanceof Error ? error.message : String(error);
    }
  }

  dismissInstallError() {
    this.installPhase = 'idle';
    this.installError = '';
  }

  async loadVersion(): Promise<void> {
    if (this.versionLoaded || !isTauriRuntime()) return;
    this.versionLoaded = true;
    try {
      const ver = await getVersion();
      if (typeof ver === 'string' && ver.trim()) this.version = ver.trim();
    } catch {
      // Keep the fallback version.
    }
  }

  check(force = false): Promise<void> {
    if (this.inFlight) return this.inFlight;
    if (!force && this.lastCheckedAt && Date.now() - this.lastCheckedAt < 5 * 60 * 1000) {
      return Promise.resolve();
    }
    this.inFlight = this.runCheck().finally(() => {
      this.inFlight = null;
    });
    return this.inFlight;
  }

  private markChecked() {
    this.lastCheckedAt = Date.now();
    try {
      localStorage.setItem(LAST_CHECKED_KEY, String(this.lastCheckedAt));
    } catch {
      // Storage can be blocked; the time still applies for this session.
    }
  }

  private async runCheck(): Promise<void> {
    await this.loadVersion();
    const currentVersion = this.version;
    this.status = 'checking';
    try {
      const res = await fetch(RELEASES_API, {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as unknown;
      const best = findBestRelease(data, currentVersion);
      if (best) {
        this.release = best;
        this.markChecked();
        this.status = 'available';
      } else {
        this.release = null;
        this.markChecked();
        this.status = 'latest';
      }
    } catch {
      this.status = 'error';
    }
  }
}

export const appUpdate = new AppUpdateStore();
