# Custom Windows desktop build

This fork can be packaged as a Windows desktop app. Official Orca Windows installers are produced only in `stablyai/orca` GitHub Actions. Those workflows skip every other repository, including `yx078334-pixel/orca`.

## What this Linux environment can and cannot do

The cloud agent host is Linux. It can typecheck, run unit tests, and compile the JavaScript/Electron bundles. It cannot produce a Windows `.exe` or NSIS installer here: Windows packaging needs Windows native helpers (`orca.exe`, `orca-agent-hook.exe`, the Windows terminal host) and `electron-builder --win`.

## Cleanest path on Windows 11 (`DESKTOP-38BLDR2`)

1. Install Node 24.16+, the pnpm version in `package.json`, Python 3, and Visual Studio Build Tools with the Desktop development with C++ workload.
2. Clone this fork and check out the feature branch.
3. From the repository root:

```bat
pnpm install
pnpm build:win
```

`pnpm build:win` runs the desktop build, then `electron-builder --win`. The NSIS installer is written under `dist/`. An unpacked tree is available with:

```bat
pnpm build:unpack
```

4. Quit Official Orca if it is running, then install the new setup `.exe` or run `dist/win-unpacked/Orca.exe`.
5. Open Settings → AI Accounts. The **API relays** section shows **mxxzzz**. If `~/.config/opencode/opencode.json` contains `providers["mxxzzz-Hermes"].settings.apiKey`, the row can refresh without pasting the key. You can also save a key in Orca; it is stored encrypted and is never written to logs.

Balance refresh queries `https://mxxzzz.com/api/usage/token/` and `https://mxxzzz.com/api/status`. It does not use `https://api.mxxzzz.com` for billing.

## GitHub Actions on this fork

The upstream Windows jobs (`dev-channel-win-build.yml`, release signing twins) are gated with `github.repository == 'stablyai/orca'`, so they will not run on this fork.

This branch adds `.github/workflows/build-windows-custom.yml`. It runs on `windows-latest` for pushes to `cursor/mxxzzz-balance-chat-usage-5652` and for `workflow_dispatch`. The job installs Node 24 and the repo pnpm pin, builds the Windows native helpers, then packages an unsigned NSIS installer with `electron-builder --win --publish never`. Download `orca-windows-setup-<sha>` from the Actions run. If NSIS packaging fails after the unpacked app exists, `orca-windows-unpacked-<sha>` is still uploaded.

GitHub disables Actions on new forks until the owner turns them on. If a push does not start a run, enable Actions for `yx078334-pixel/orca`, then dispatch **Custom Windows desktop build**. Unsigned installers are expected; SmartScreen may warn on first launch.
