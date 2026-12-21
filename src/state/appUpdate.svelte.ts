import { getVersion } from '@tauri-apps/api/app';
import { isTauriRuntime } from '$src/lib/ipc';

export type UpdateCheckState = 'idle' | 'checking' | 'latest' | 'available' | 'error';

export interface AvailableRelease {
  version: string;
  name: string;
  url: string;
  highlights: string[];
  size: string;
}

const RELEASES_API =
  'https://api.github.com/repos/videshkarmakar-hue/MELOFY-Windows/releases/latest';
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
    items.find((a) => typeof a.name === 'string' && /\.(exe|msi|msix)$/i.test(a.name)) ?? items[0];
  const size = pick?.size;
  if (typeof size !== 'number' || size <= 0) return '';
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

class AppUpdateStore {
  version = $state(FALLBACK_VERSION);
  status = $state<UpdateCheckState>('idle');
  release = $state<AvailableRelease | null>(null);
  lastCheckedAt = $state<number | null>(readLastChecked());

  private inFlight: Promise<void> | null = null;
  private versionLoaded = false;

  get hasUpdate(): boolean {
    return this.status === 'available' && this.release !== null;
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
      if (res.status === 404) {
        // No public release is published yet, so the installed build is the latest one.
        this.release = null;
        this.markChecked();
        this.status = 'latest';
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as Record<string, unknown>;
      const tag = String(data.tag_name ?? data.name ?? '')
        .replace(/^v/i, '')
        .trim();
      if (tag && compareVersions(tag, currentVersion) > 0 && typeof data.html_url === 'string') {
        this.release = {
          version: tag,
          name:
            typeof data.name === 'string' && data.name.trim() ? data.name.trim() : `MELOFY ${tag}`,
          url: data.html_url,
          highlights: extractHighlights(data.body),
          size: extractSize(data.assets),
        };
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
