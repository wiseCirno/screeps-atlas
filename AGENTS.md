# Screeps PowerToys

Screeps PowerToys is a Tauri 2, React and Vite desktop companion for Windows x64. This repository contains the desktop client. The Screeps game bot lives separately.

## Getting oriented

- Read the request and check `git status -sb` before editing. Keep unrelated work intact. The [user guide](docs/guide.md) and [中文指南](docs/guide.zh-CN.md) explain data, permissions and settings.
- Use Node 24, Rust stable with the MSVC toolchain, WebView2 and the [build prerequisites](docs/development.md). Run `npm ci` to install locked dependencies. Use `npm run web` with sample data for UI work or `npm run dev` for native features.
- Start at `ui/app.jsx` for the shell, `ui/navigation.js` for navigation, `ui/preferences.jsx` for settings and `ui/components/` for views. The app uses Radix controls, CSS variables and eight locale columns in `ui/i18n.js`.
- Check `ui/app.js`, `ui/data.js`, `ui/snapshots.js` and `ui/archive.js` for data and cache lifetimes. Keep account and shard boundaries intact. The legacy `atlas.` keys, IndexedDB names, Tauri identifier, Windows credential target and WiX upgrade code preserve installed profiles.
- Native commands live in `src-tauri/src/main.rs`. See `desktop.rs` for notifications and the tray, `updates.rs` for releases and `docs.rs` for the upstream API manual.

- The MCP tool catalog in `ui/mcp-tools.json` feeds the UI and native dispatcher in `src-tauri/src/mcp/`. Test against synthetic snapshots in an isolated `--data` directory. The stdio process reads scoped snapshots without credentials. Connected tools use a local named pipe and the desktop gateway. Preserve per-action confirmation, timeouts and revocation.

## Working safely

- Use synthetic profiles, sample trades and mock messages in tests and screenshots. Never commit tokens, private data or logs. Keep tokens in the native gateway and credentials vault. Use the existing endpoint and external-link allowlists.
- Sending a message requires an explicit user action. Keep drafts in memory. Do not mount upstream HTML or load remote images from chat.
- Use the shared controls. Prefer background feedback to focus borders. Preserve keyboard navigation, high contrast and reduced motion. Check narrow windows, light and dark themes and translated text.

## Verification

Run `npm test`, `npm run web:build` and `cargo test --release --locked --manifest-path src-tauri/Cargo.toml` for changes across the stack. Exercise the affected views with sample data. Report skipped checks. For a requested release, follow [the release guide](docs/development.md#publishing-windows-builds) and verify the published checksums.
