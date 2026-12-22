# Deployment

How MELOFY is built, released and deployed to Windows machines.

- **Product:** MELOFY Desktop (Tauri 2 + Svelte 5 + Vite, Rust backend)
- **Repository:** [videshkarmakar-hue/MELOFY-Windows](https://github.com/videshkarmakar-hue/MELOFY-Windows)
- **Platform:** Windows 10/11 x64 (WebView2 runtime)
- **Bundle ID:** `com.videshkarmakar.melofy`

## Prerequisites

| Tool | Version | Notes |
| --- | --- | --- |
| Node.js | 22 | CI uses Node 22 |
| Bun | latest | Package manager used by CI (`bun install --frozen-lockfile`) |
| Rust | stable | `x86_64-pc-windows-msvc` target in CI |
| WebView2 | bundled with Win10/11 | Runtime dependency |

npm works too (`npm install`, `npm run ...`); the lockfiles for both npm and bun are committed.

## Local development

```powershell
bun install
bun run tauri dev
```

`tauri dev` runs the Vite dev server (`beforeDevCommand: bun run dev`) and launches the app against it.

## Local production build

```powershell
bun run check          # svelte-check: type/compile check
bun run build          # Vite -> dist/
bun run tauri build    # Rust release build + bundles
```

Outputs:

- `src-tauri/target/release/melofy.exe`
- `src-tauri/target/release/bundle/nsis/MELOFY_<version>_x64-setup.exe`
- `src-tauri/target/release/bundle/msi/MELOFY_<version>_x64_en-US.msi`

The NSIS installer uses the custom template `src-tauri/windows/installer.nsi` with the migration hook
`src-tauri/windows/flutter-migration.nsh`, install mode `currentUser`, and the product icons/bitmaps in
`src-tauri/windows/` and `src-tauri/icons/`.

## Local build on this PC (no Bun / no MSVC)

This machine has no Bun and no MSVC linker, so the GNU toolchain is used from a
build copy at `C:\melofy-src` (paths with spaces break `windres`):

1. `npm.cmd run check` and `npm.cmd run build` in the workspace.
2. Robocopy the source (excluding `node_modules`, `target`, `.git`) and the fresh
   `dist/` into `C:\melofy-src`; set `crate-type = ["rlib"]` in its
   `src-tauri/Cargo.toml` (build copy only, never commit this).
3. Build with the WinLibs MinGW toolchain:

```powershell
$mingw = "$env:TEMP\winlibs\mingw64\bin"
$env:RUSTUP_TOOLCHAIN = '1.100.0-x86_64-pc-windows-gnu'
$env:Path = "C:\Windows\System32;$mingw;$env:USERPROFILE\.cargo\bin;$env:Path"
$env:RUSTFLAGS = '-C target-feature=+crt-static'
& .\node_modules\.bin\tauri.cmd build --bundles nsis --target x86_64-pc-windows-gnu --config tauri.local.conf.json
```

(`tauri.local.conf.json` swaps the `bun` beforeBuildCommand for npm.)
Install the resulting `MELOFY_<version>_x64-setup.exe` over `D:\--\MELOFY` with
`/S /D=D:\--\MELOFY`, launch via `Win32_Process.Create`, and verify in
`%APPDATA%\MELOFY\logs` that the new session reaches `tauri setup complete`
with no `crash-panic-*.log`.

## Automated release (default path)

Workflow: `.github/workflows/release.yml` ("MELOFY Automatic Windows Release").

**Trigger:** a push to `main` that touches `src/**`, `src-tauri/**`, `package.json`,
`package-lock.json`, `bun.lock`, `bun.lockb`, `vite.config.ts`, `svelte.config.js`, `tsconfig.json`
or `.github/workflows/**` (or a manual `workflow_dispatch`). Commits whose message contains
`[skip ci]` are ignored, which is how the workflow's own version-bump commit avoids recursion.

**What it does (windows-latest):**

1. Checks out the repo.
2. Increments the **patch** version in `package.json`, `src-tauri/tauri.conf.json` and
   `src-tauri/Cargo.toml` (e.g. `3.2.7` -> `3.2.8`), then `cargo update` for the app crate.
3. Commits `chore: release v<version> [skip ci]` and pushes it back to `main`.
4. `bun install --frozen-lockfile`.
5. Builds and publishes via `tauri-apps/tauri-action` with `GITHUB_TOKEN`:
   - tag `v<version>`, release name `MELOFY v<version>`, not a draft, not a prerelease
   - assets: `MELOFY_<version>_x64-setup.exe` and `MELOFY_<version>_x64_en-US.msi`

Runs are serialized by the `melofy-windows-release` concurrency group, so only one release builds at a time.
Because the workflow pushes a version bump, **always `git fetch` + merge `origin/main` before pushing** to avoid
a non-fast-forward rejection.

**Secrets:** only the automatic `GITHUB_TOKEN` (`contents: write`) is required. There is no updater signing key
configuration - `createUpdaterArtifacts` is `false` and releases contain no `.sig` files or `latest.json`.

## Deploying to a machine

Run `MELOFY_<version>_x64-setup.exe`. The wizard is per-user (no admin prompt) and lets the user pick the
install directory; the existing install location is restored from
`HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\MELOFY`.

Silent install / in-place upgrade:

```powershell
MELOFY_3.2.7_x64-setup.exe /S /D=D:\--\MELOFY
```

Useful NSIS flags: `/S` silent, `/D=<dir>` install directory (must be last, unquoted),
`/R` restart the app after install. The installer force-closes a running MELOFY via the
Restart Manager before replacing files.

### User data is preserved

The installer never deletes:

- `%APPDATA%\MELOFY\` - `melofy.db` (+ WAL/SHM), `shared_preferences.json`, `logs/`, `plugins/`
  (themes, palettes, snippets, widgets and `plugins/state.json`)
- the WebView2 profile under `%LOCALAPPDATA%\com.videshkarmakar.melofy\` - localStorage
  (`lw_plugins_registry_v1`, theme variant, widget positions, ...)

A fresh install recreates everything on first launch.

## In-app updates

The app checks the GitHub Releases API (`appUpdate` store, `src/state/appUpdate.svelte.ts`), compares
the release tag with the running version and, when the user chooses to install, downloads the release
`.exe` asset and runs it via the `install_update` command (`src-tauri/src/commands/update_install.rs`)
with `/S /R`: the running app is stopped, files are replaced, and the new version is relaunched.

Updates are user-initiated only (Update chip in the title bar, toast, or
**Settings -> App update**); nothing installs silently.

## Troubleshooting

- **App won't start after an update:** check `%APPDATA%\MELOFY\logs\crash-panic-*.log`. Reinstalling a
  known-good installer over the same directory repairs the install without touching user data.
- **Plugins misbehave:** launch with `melofy.exe --safe-mode` to disable all plugins for that session.
- **Release workflow failed:** open the Actions run; build failures are usually Rust compile errors or
  a missing Windows dependency. The version-bump commit is already on `main`, so the next push bumps again.
- **Push rejected:** the release workflow pushed a version bump. `git fetch origin && git merge origin/main`,
  then push.
