# Building Screeps PowerToys

[Home](../README.md) · [Agent notes](../AGENTS.md)

## Development

Install [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/), stable Rust, and Node.js 22.14+ with npm. Vite bundles the React shell, local dashboard modules, fonts and Tailwind CSS. Use `npm run web` for browser-only sample data. Native sign-in requires the desktop build.

```sh
npm ci
npm test
cargo test --manifest-path src-tauri/Cargo.toml --locked
npm run dev
npm run build -- --bundles msi
```

Windows builds appear in `src-tauri/target/release` and `bundle/msi`. Only the optional `official_profile` test needs a dedicated `SCREEPS_TEST_TOKEN`. The optional `official_manual` and `public_release` checks use public endpoints. Run `tray_lifecycle` in an interactive Windows session. Run a single optional check with `cargo test --manifest-path src-tauri/Cargo.toml --locked official_manual -- --ignored`, replacing the test name as needed. Keep credentials and account data out of Git.

The ignored Windows test `sample_toast` requests one local notification with a synthetic sender. Windows controls its visibility.

## Publishing Windows builds

Run **Windows release** on `main` to test a build. It saves an Actions artifact for seven days. Manual runs default to build only.

For a public release, start on a clean, up-to-date `main` and run the following commands with repository write access.

```sh
npm version patch
git push --follow-tags origin main
```

Use `minor` or `major` instead of `patch` when appropriate. The npm version hook updates the Rust and Tauri versions in the same commit. Pushing the resulting `vX.Y.Z` tag triggers tests and a Windows x64 build. A separate job verifies the tag and checksums and publishes the portable EXE, both MSI languages and `SHA256SUMS.txt`. The workflow uses the repository token supplied by GitHub. It needs no game credentials.

If GitHub missed the tag event, run `gh workflow run release.yml --ref vX.Y.Z -f publish=true` with the actual tag. This cannot publish from a branch or overwrite an existing release.

This independent companion is not affiliated with Screeps. Game formulas and recipe data use the [Screeps engine](https://github.com/screeps/engine) and [game constants](https://github.com/screeps/common).
