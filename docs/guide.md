# Screeps PowerToys user guide

[Home](../README.md) · [简体中文](guide.zh-CN.md)

| View | What you can do |
| --- | --- |
| Overview | Check credits, CPU Unlocks, Pixels, Access Keys and monthly Expansion and Power ranks. Inspect GCL, GPL, room maps and 24-hour trends across owned and reserved rooms. |
| Market | Browse order books, charts, technical indicators and sale estimates. Trade directly or place orders. |
| Transfer | Send a resource once to a room or a player on the selected shard. |
| Financial statistics | Compare cash flow and estimated production margins, then drill into individual trades. |
| PvP and room rankings | Find recent conflicts, open replays and explore each player's territory. |
| Messages | Search for a player, preview Markdown and exchange private messages across shards. |
| API reference | Search the official API by object, property or method and copy examples. |
| MCP server | Search tools, inspect sharing status, try requests and copy stdio client settings. |

<details>
<summary>Market preview</summary>

![Market showing price history, MACD, order book and sale suggestions](market.png)

</details>

PowerToys starts in English. Choose English, 简体中文, 繁體中文, Français, 한국어, Español, Русский or 日本語 under **Settings**.

## Connect

Open **Settings** on the sign-in screen to adjust appearance, language and startup. To try sample data, turn on **General → Debug mode** and return. Debug mode starts off. Turning it off exits the demo.

1. Start the portable executable or run an MSI from the release page. The builds are unsigned.
2. Use **Get token** to sign in on [the official site](https://screeps.com/a/#!/account/auth-tokens). Create a dedicated restricted token following [Screeps' token documentation](https://docs.screeps.com/auth-tokens.html). Enter only that token in PowerToys.
3. **Remember me** is on by default. On Windows, a successful sign-in saves the token to the current user's local Windows Credential Manager. The app remembers the account ID and name with the credential and verifies the account before the first online read. Older saved credentials need one online check to upgrade. Uncheck the box on shared computers.
4. PowerToys starts on the first shard with an owned room. Choose a different shard under Settings → General → Workspace, or return to Automatic. PowerToys finds reserved rooms from the shard map automatically. Turning off **Remember me** deletes the credential and keeps this session active. **Sign out** clears both the session and the credential. Closing the window keeps a remembered login. If the server is unavailable, retry or forget the saved login.

The Rust gateway sends the token only to https://screeps.com over HTTPS and rejects redirects. Session-only tokens stay in memory until disconnect or exit. The dashboards use read access, including a POST for map statistics. Only explicit message sends and confirmed Terminal actions write to the game. PowerToys never replaces the bot or uploads a code branch. Settings are local. The automatic dashboard cache includes the displayed transactions. Separate archives for transactions and quotes are optional. Both are stored locally without additional encryption. Disable them and save before sharing a machine. Signing out does not revoke a token or delete saved preferences. Revoke tokens on Screeps.

## Desktop

In **Settings → General**, **Launch at Windows sign-in** applies to the current Windows user. **Start minimized** applies to manual launches too. Both start off. Disable automatic launch before moving a portable EXE or uninstalling.

Click your avatar in the lower left for **Personalization**, **Settings** or **Sign out**. Search Settings by category or by an option such as “font”. General contains the language, workspace, market colors and tray behavior. Messages & notifications controls alerts and the send key. Local history controls snapshot and archive retention.

Messages and API reference each use the sidebar for their own search and navigation. Use **Back to app** to return to the previous dashboard. Opening Settings with Ctrl+, from a conversation or API entry preserves your draft or reading position when you return.

Select a system, light or dark appearance. All presets use the system UI font by default. On Windows, open the font picker to scroll through installed font families, search by localized or English name and press Enter to apply. The catalog stays on the device. DM Sans is also bundled. Adjust colors and fonts per mode, scale the interface or turn off animations. Choosing another preset clears per-mode customizations. Use Ctrl+1 through Ctrl+9 for the nine sidebar views. Ctrl+, opens Settings.

With a touchscreen, drag the title bar to move a window. Drag an edge or corner to resize it. Use the window controls to minimize, maximize or restore.

**Close to system tray** is off by default. Turn it on in Settings → General to hide the window on close. Click the tray icon to restore the window or right-click and choose **Quit** to end the session.

**New message notifications** are on by default. The native process checks every 30 seconds while signed in, including in the tray. The first check sets a baseline. In **Settings → Messages & notifications**, choose whether new unread messages show the sender, a short text preview, both or neither. Both details are hidden by default. Windows may retain previews in the notification center or show them on the lock screen. **Test notification** uses a local sample. Use the MSI installer for Windows notifications.

### Search the API

Open **API reference** with Ctrl+8. Press Ctrl+K, type a name such as `Creep.moveTo`, then press Enter. The left pane lists objects and matching members. Follow cross-references in the reading pane, read highlighted examples, copy the original code, go back or open the exact section on [Screeps Docs](https://docs.screeps.com/api/). The reference keeps the original English content. It downloads from the official site on first use, including in demo mode, without a token. PowerToys caches it locally and refreshes on opening after 24 hours or when requested. Offline reads use the last successful copy. The reader excludes scripts, embedded media and off-site links. Select an object to expand or collapse it. Properties and methods are listed separately. Colors mark each level of a name such as `Game.market.getOrderById()`.

A strikethrough marks deprecated members. CPU dots follow the official reference. Gray means negligible cost, green low, amber medium and red high. Purple marks actions that cost an extra 0.2 CPU when they return OK. Entries without a rating have no dot.

The first sync displays skeletons for each dashboard. Background refreshes keep the previous snapshot visible with a thin progress animation on the cards. Turn off interface animations in Appearance or use reduced motion in your OS.

The desktop shell adapts the [tauri-ui](https://github.com/agmmnn/tauri-ui) external link guard and uses the shadcn/ui registry components, Radix primitives and tw-animate-css. See [third-party notices](../THIRD_PARTY_NOTICES.txt).

### Messages and updates

**Messages** uses one inbox across shards. Open a thread, search by partial name or enter a full player name. The page refreshes every 30 seconds while visible. Use Ctrl+Enter to send (change to Enter in Settings → Messages & notifications) and Shift+Enter for a new line. Preview Markdown before sending. Room and replay links open in your browser. Other URLs are shown as text. Remote images and embedded HTML are disabled. Long messages over 16,000 characters display as plain text.

Threads, drafts and local read indicators live only in the current session. PowerToys does not send read receipts or automatically retry failed sends. If delivery is uncertain, refresh before trying again. The demo never sends real messages.

**Settings → About** links to GitHub Releases. While the app runs it checks for a stable release every 24 hours by default. Choose 1, 6 or 12 hours, 1 or 7 days, or manual checks only. Click the version beside the logo to download an update. The check sends no Screeps token and installs nothing.

### Endpoint access

| Page | Screeps endpoints |
| --- | --- |
| Connection | `auth/me`, `game/shards/info` |
| Monthly ranks (optional) | GET `leaderboard/seasons`, `leaderboard/find` for World and Power |
| Overview | `game/world-size`, `game/map-stats`, `user/overview`, `game/room-objects`, `game/room-overview`, `game/room-terrain`, `game/time` |
| PvP rankings and room rankings | `game/world-size`, `game/map-stats`, optionally `experimental/pvp` for replay ticks |
| Market | `game/market/orders-index`, `game/market/orders`, `game/market/stats`, `game/world-size` |
| Financial statistics | `user/money-history`, `game/world-size`, `game/market/stats` |
| Transfers and trading (optional) | GET `auth/me`, `user/rooms`, `game/room-objects`, `game/time`, `user/find` for player lookup and `game/market/orders` for direct deals. Confirming uses POST `user/console`. GET `user/memory` reads the receipt. Player suggestions reuse the shard rankings. |
| Messages (optional) | GET `user/messages/index`, `user/messages/list`, `user/find`. Allow POST `user/messages/send` only for sending. |

With Remember me enabled, the app keeps the latest dashboard snapshots in local WebView storage per account and shard. This includes room data, market books and financial rows. PowerToys does not encrypt these snapshots. Changing the lifetime in Settings takes effect immediately. Visible pages refresh on expiry (one hour by default) or on demand. Failed reads leave the last snapshot available. A missing page or modified data scope requires a first fetch. The market queue can continue to fill gaps while you use other pages. Server limits still apply.

Choose Session only for snapshots, turn off Remember me or disconnect to clear the account's dashboard snapshots. Ledger and market archives have independent retention settings and both default to 30 days.

### Refresh behavior

On the first overview sync, home rooms appear in batches while the shard scan locates reservations. Totals are provisional until the scan finishes. Terrain loads when you view a room. Within one login, transfers and trading reuse room inventory for up to two minutes and the order book for up to 30 seconds. Refresh to request fresh data. Order preview and submission always use live checks. A failed read may retry once after a short delay. Sends and orders are never retried automatically.

## Transfers and trading

**Transfer** uses a single source terminal and a positive integer. Pick an item from the inventory or resource menu. Type a room name directly, or type part of a player name and select a match from this shard’s rankings to see their terminals. You can also submit a full name. Check the owner and destination in the preview. No friend list or recurring schedule is involved. Inventory excludes storage.

**Market → Trade** opens a separate view for the selected resource. Enter a quantity, drag the slider or pick a percentage. Purchases use available capacity. Sales and transfers use stock. Direct deals also account for freight and order size. **Buy** and **Sell** each target one selected order at its quoted price. **Limit buy** and **Limit sell** create listings at your chosen price (up to three decimals). Only terminal resources are supported. Account items such as pixels are excluded. [Listing fees](https://docs.screeps.com/api/#Game.market.createOrder) are 5% of the order value. Check available stock, credits and competing bot actions first. Background market reads pause while the trading desk is open. The two sides share a single order book. If the server limits requests, a recent book may remain visible with its timestamp and a warning.

**Review details** reads live data without writing. One confirmation is valid for 45 seconds. The native gateway checks the account, terminals and terms again, then sends a fixed, short-lived game command. The token's console permission allows arbitrary game commands outside this app. Grant it only if you use these features and protect the token. MCP transfers and trades require desktop tools and a separate confirmation in the app for each action. MCP clients cannot run arbitrary console commands.

A short receipt replaces the previous PowerToys receipt at `Memory._sptV1`. A second fixed command can look for a matching transaction or listing. An accepted command does not prove execution. Terminal connectivity, competing intents or a partial fill can change the outcome. If verification fails, check the game before trying again. PowerToys never resubmits automatically. Refresh cached dashboards after trading. Demo mode uses synthetic data and skips all writes.

## MCP server

Sign in with **Remember me**, select a shard and open **MCP server** (Ctrl+9). Enable sharing. The client launches the executable with `--mcp-stdio` on demand. No port, API key or Windows service is required.

**Snapshot tools** remain available after closing the app. Refresh the MCP page for the latest overview, ranking scan and documentation. Check timestamps and partial results. Switch sharing off and back on to share a different shard, then reconnect clients. Signing out or disabling sharing removes the local MCP copies.

**Desktop tools** are optional and disabled by default. While connected to the shared shard, local clients can read private messages, balances, transactions and room data. They may pass results to a model provider. Enable this only for trusted clients. The stdio process forwards validated requests to the running app over a local named pipe. It receives neither the game token nor general console access.

| Task | Tools |
| --- | --- |
| Account and room trends | `account_summary`, `list_rooms`, `get_room`, `resource_stock`, `room_history` |
| API and CPU costs | `search_api`, `get_api`, `api_cpu`, `list_api` |
| Rankings and replays | `room_rankings`, `player_rooms`, `pvp_rankings`, `player_battles` |
| Sync, activity metrics and terminals | `refresh_data`, `account_ranks`, `room_activity`, `room_map`, `search_players`, `terminals`, `transport_cost` |
| Market and finance | `market_quotes`, `order_book`, `market_chart`, `sale_picks`, `recipe`, `ledger`, `finance_summary` |
| Private messages | `inbox`, `conversation` |
| Requires approval | `transfer`, `trade`, `place_order`, `send_message` |

Use `pvp_rankings` for player totals and `player_battles` for individual room contributions. Replay links target the room’s most recent clash. `list_api` filters by CPU tier or deprecation. The `action` class denotes the additional cost on success. Market studies use daily averages or locally sampled midpoints. Desktop tools reuse application caches and rate limits.

For an immediate deal, use `order_book` to find a single order ID and its quoted price. Use `trade` with that ID, or `place_order` for a limit order. Each write displays a separate approval in the app for up to 45 seconds. Review the recipient, room, price, quantity, costs or message. A timeout or rejection before approval sends nothing. After approval, check the game if the outcome is unknown. Never retry an uncertain write automatically.

**Clients**

- Codex — Copy the generated TOML into `%USERPROFILE%\.codex\config.toml` and restart the client.
- DeepSeek Harness — Choose Plugins → Connectors → Add MCP server, select the local command and enter the path and each argument separately. The app also provides Cordis YAML.
- Other clients — Merge the generated JSON under `mcpServers`. Allow enough time for interactive approvals.

## Reading the views

The balance at the top of Overview and Financial statistics is an account snapshot in Cr across all shards. Changing the reporting period does not change it. The ranks refer to the latest season returned by the server. A dash indicates an unavailable ranking. Refresh either page to request a new balance.

- **Overview** uses the game's 24h view with eight three-hour buckets. The last bucket is partial, so the actual span is 21–24 hours. Time labels follow the device. Energy use covers building, repairs, spawning and upgrading. Counts are room totals, including the activity of other players where applicable. On shards with owned rooms, overview and both rankings share one map scan. The overview verifies each controller against your account. It shows global GPL progress, room-level Power processing, warehouse and terminal stock, and Power waiting in power spawns. Only currently owned and reserved rooms count. A warning appears when discovery fails. The totals exclude expired reservations and unreserved mining areas.
- **PvP rankings** groups damage by room or player, excluding known NPCs. Select **By player** for shard-wide totals across all rooms, including each player’s individual contribution in shared fights. Select a player to inspect their rooms. Replay times belong to the room. Contributor totals do not establish opposing sides or winners. Click a room for live play or its timestamp for the exact reported tick. The default browser needs a signed-in game session and the replay must be available.
- **Room rankings** count owned rooms with shared ranks for ties. Reservations are displayed separately. Select a player to see their territory. Energy harvested loads first. Select any of the seven 24-hour metrics to load it and sort by it, or choose **Load all metrics**. Select a column again to reverse the order. The totals include each player’s contributions in remote rooms. A dash means the full shard scan for that metric is still unavailable. The # column keeps the ownership rank. Your PvP card counts only your own damage, while the personal filter also includes battles in your rooms and reservations.
- **Market** loads the shard catalog, then fetches books and daily statistics in the background. The queue prioritizes missing entries, respects server budgets and can be paused. Visit Market once and leave PowerToys running. Changing pages is optional. On large shards, a complete pass can span multiple quota windows. Remembered snapshots let the next session resume from the last successful reads.
- **Charts** rotate automatically every eight seconds. Moving the pointer over the chart pauses rotation until you leave. The selected item stays centered as the ticker slides. A progress track surrounds the pause control. The table compares the latest 15 available daily average prices. Weekly candles group those averages by UTC week. Daily candles and the intraday line use locally sampled best bid/ask midpoints. These series have no trade volume. One sample produces a flat bar. Snapshot-only mode caches up to 180 days of daily data and 2,304 midpoint samples from the last 90 days per resource. An explicit archive follows its own lifetime. Use the paging buttons to review older chart history. Prices and indicators can be sparse until more samples arrive. Hover over either plot to read the price, click to pin a point or use the arrow keys. Escape clears the selection.
- **Sale suggestions** compare available bids against indexed material costs and estimated freight for up to 1,000 units from a home terminal. The book time shows when PowerToys read the bid. Check current orders and your reserves before selling. Estimates omit cooldowns and processing overhead. Suggestions never trigger orders automatically.
- **Settings** shows both red and green arrows for each price convention. Resource symbols are drawn locally. The sidebar and rankings render player badges from profile or map data when available.
- **Room maps** use the same coordinates for the preview and expanded view. Click a tile to inspect its contents. Structures are drawn full and units are hidden. In Room comparison, click the room name or ↗ to open Screeps. Select the rest of the row to preview that room.
- **Financial statistics** filters statement entries to the selected shard. Account-wide entries without a shard are excluded. Up to four account-wide pages are read per sync. The 30-day view fills progressively with seven extra days for costing. A partial history can distort averages. The local ledger resumes across launches unless set to Snapshot only. The selected day reflects sales less purchases. The chart and financial figures follow the market color preference. The top three rank by net proceeds, gross sales or units sold. Select a resource to filter the full sortable statement.
- **Estimates** use seven-day purchase averages including inbound freight where available and otherwise market averages. Recipe expansion includes production energy. Standard terminal freight is estimated for the dealer only. Energy and other historical quotes may look back six days. Missing cost inputs exclude a resource from net ranking. Raw proceeds deduct freight only. Craft margins omit labor, internal transfers, power and terminal modifiers. Cash flow and craft margin overlap.

### Local history

In Settings, set ledger and market retention independently for the selected account and shard. Both default to 30 days. Choose Snapshot only, 30 days, 90 days, 365 days or Forever. The previous 37-day setting migrates to 30 days. Other saved choices remain unchanged. The ledger retains transactions and prices used in cost estimates. It keeps purchase costs for up to seven additional days to price sales at the start of the period. The market archive retains daily averages, local samples and the latest order book. Forever keeps available history without an age or sample-count cutoff. It cannot recover samples that were never collected or records no longer provided by the server.

Archives remain in local WebView storage after sign-out or snapshot removal. Changes apply immediately. Shortening a lifetime trims older entries. Choosing Snapshot only removes that archive. Device storage limits and local data loss still apply.
