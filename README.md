# Screeps Atlas

[简体中文](README.zh-CN.md) · [Windows builds](../../releases)

A read-only Tauri 2 desktop companion for Screeps World. Use **Try a sample empire** for a synthetic, offline tour. The UI supports English, 简体中文, Русский and 日本語. Choose a shard, appearance, installed font and scale. The first release targets Windows x64 with WebView2.

## Connect

1. Start the portable executable or run an MSI from the release page. The builds are unsigned.
2. Use **Get token on Screeps** to sign in on [the official site](https://screeps.com/a/#!/account/auth-tokens). Create a dedicated restricted token following [Screeps' token documentation](https://docs.screeps.com/auth-tokens.html). Enter only that token in Atlas.
3. Select your active shard. In Preferences, optionally add reserved room names, separated by commas. **Disconnect** clears the current session and returns to the sign-in page.

The Rust gateway sends the token only to https://screeps.com over HTTPS and rejects redirects. It keeps the token in memory until disconnect or exit. No passwords, third-party services, game code uploads, market orders or game writes are needed. The only POST reads map statistics. Preferences are local. The optional local ledger stores normalized transactions and prices in WebView storage, scoped by account and shard. It is off by default and is not encrypted by Atlas. Disable it and save to erase that ledger before sharing a machine. Disconnecting does not revoke a token or delete saved preferences. Revoke tokens on Screeps.

### Endpoint access

| Page | Read access used |
| --- | --- |
| Connection | `auth/me`, `game/shards/info` |
| Overview | `user/overview`, `game/room-objects`, `game/room-overview`, `game/room-terrain`, `game/time` |
| Conflict radar | `game/world-size`, `game/map-stats`, optionally `experimental/pvp` for replay ticks |
| Market | `user/money-history`, `game/world-size`, `game/market/stats` |
| Optional export plans | `user/memory` at the fixed path `atlas.production` |

Screeps web endpoints can change. Views refresh while visible, with five-minute overview and market intervals and a fifteen-minute conflict interval. Manual refresh has cooldowns. An endpoint-specific backoff handles rate limits. A full shard scan can take longer on larger worlds.

## Reading the views

- **Overview** uses the game's 24h view with eight three-hour buckets. The last bucket is partial, so the actual span is 21–24 hours. Time labels follow the device. Energy use covers building, repairs, spawning and upgrading. Counts are room totals, including the activity of other players where applicable. Only currently verified owned and reserved rooms count.
- **Conflict radar** sums positive PvP damage by room, excludes known NPCs, and supports player search and a multi-contributor filter. Contributor totals do not establish opposing sides or winners. Click a room for live play or its timestamp for the exact reported tick. The default browser needs a signed-in game session and the replay must be available.
- **Market** filters statement entries to the selected shard. Account-wide entries without a shard are excluded. Up to four account-wide pages are read per sync. The 30-day view fills progressively with seven extra days for costing. A partial history can distort averages. Use the opt-in ledger to resume across launches. The top three rank by net proceeds, gross sales or units sold. Select a resource to filter the full sortable statement.
- **Estimates** use seven-day purchase averages including inbound freight where available and otherwise market averages. Recipe expansion includes production energy. Standard terminal freight is estimated for the dealer only. Energy and other historical quotes may look back six days. Missing cost inputs exclude a resource from net ranking. Raw proceeds deduct freight only. Craft margins omit labor, internal transfers, power and terminal modifiers. Cash flow and craft margin overlap.

### Optional export integration

Enable export plans in Preferences only if your bot already produces a snapshot. Supply an array at `Memory.atlas.production` on each shard. The reader accepts up to 128 rows, including gzip responses. Only confirmed statement entries affect financial totals.

```json
[{"room":"E1N1","product":"battery","amount":100,"step":"Factory"}]
```

## Development

Install [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/), stable Rust, and Node.js 22.14+ with npm. The UI uses local ES modules without a bundler.

```sh
npm ci
npm test
cargo test --manifest-path src-tauri/Cargo.toml --locked
npm run dev
npm run build -- --bundles msi
```

Windows builds appear in `src-tauri/target/release` and `bundle/msi`. The ignored Rust network test requires a dedicated `SCREEPS_TEST_TOKEN` environment variable. Do not commit this variable or any account files.

This independent companion is not affiliated with Screeps. Game formulas and recipe data use the [Screeps engine](https://github.com/screeps/engine) and [game constants](https://github.com/screeps/common).
