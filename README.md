# Fastelavn

Fastelavn is a local multiplayer festival game for an office screen and a room full of phones. Each player makes a costumed character, lines up in the village square, and prepares a swing on their phone. Dropping the barrel bottom earns **Cat Queen**. The final stave earns **Cat King**. The host can open another barrel with everyone still connected.

## Start the festival

Use **Node.js 24 LTS or later** with npm, a writable local disk, a current desktop browser, and an approved network shared with the phones. The event host should run the server and display from the same computer. Installation needs internet access. Event operation uses local files only.

```sh
npm ci
npm run build
npm start
```

| On the host | Address |
| --- | --- |
| Shared display | [Open the festival grounds](http://localhost:3000/display) |
| Host desk | [Open administration](http://localhost:3000/admin) |
| Try a controller | [Open the costume booth](http://localhost:3000/join) |

The server listens on all interfaces at port 3000. The terminal prints localhost links and the host PIN. Enter that PIN at the host desk. The administrator PIN is **1234** in both SQLite and browser-host modes.

Use **Enable audio** on the shared display, then its **Fullscreen** button. Phones start silent. In the host desk, **Settings** has independent music, effect and celebration volumes, plus a screen-shake switch.

For development, run `npm run dev` after installing dependencies. This serves Vite, Socket.IO, the QR image and the host desk on the same port. Use the production build on event day.

Choose **Host desk → Game → Festival theme** and select **Open Finance Mastercard** (the default), **Open Finance**, or **Classic**. The theme updates immediately on connected screens. The selection is saved for future games.

## Connect the phones

1. Connect the host to the event LAN. Put phones on the same approved Wi-Fi.
2. Open **Host desk → Network**. Select the host's reachable IPv4 address or type a full HTTP or HTTPS address. Choose **Update QR code**. Phones need the LAN address, such as `http://192.168.1.50:3000/join`.
3. Scan the shared display with a phone camera. A click on the pass also opens the costume booth on a computer.
4. Type a name, choose costume details or use **Randomize**, then **Join the queue**. The character enters at the village gate.
5. The host chooses **Game → Start game**. The next five players see **Start timing**. Press **STRIKE!** as the marker crosses the striped target. The phone locks the attempt. The impact on the big screen reveals its power.

The host desk identifies virtual interfaces. Automatic selection favors a physical adapter. A manually selected address survives new games and restarts. Recheck it when changing rooms or networks. If you switch from Wi-Fi to Ethernet, the host may get a different address.

### If a phone cannot connect

Open the advertised join URL directly in the phone browser. Check the address, port and network first. Allow incoming connections to Node on the trusted event network through the host's firewall. Some office guest networks isolate clients, even when both devices show the same Wi-Fi name. Ask workplace IT for an approved LAN with device-to-host communication.

An approved dedicated Wi-Fi router also works. Connect the host by cable or Wi-Fi and the phones to that router's event SSID. Enable local client-to-host communication, select the new LAN address in the host desk, and scan again. The router can operate with its WAN cable disconnected. The game requires neither a tunnel nor port forwarding.

Use local HTTP only on a trusted event network. To serve HTTPS, provide a certificate valid for the advertised hostname or address and trusted by the phones. Keep the private key local.

## Run the event

- **Game** shows a live barrel illustration, structural durability, remaining boards, title holders, queue and turn status. The host can set remaining durability from 0 to 100 percent during a running or paused game. Broken parts and awarded crowns remain in place, and the next strike determines any milestone. The turn impact countdown and game end are estimates that change with actual play. The game end estimate uses observed damage and pace after at least three strikes. It also starts, pauses, resumes, skips or manually ends play. Pausing freezes preparation time and preserves locked strikes. A manual end displays awarded titles and leaves outstanding titles unawarded.
- **Players** shows avatars, connection status, position, preparation, strikes, averages and activity. Use **Manage** to rename, skip or remove a player. Pause to move someone up or down. In the lobby, **Shuffle line** randomizes starting positions.
- **Settings** separates immediate control changes from next-game rules. Defaults include 60 places, a ten-minute target, three-second strikes, five preparation positions, three seconds to submit a hit once at the barrel, and a 60-second reconnection grace period. Increasing the queue during play preserves the existing barrel.
- A locked strike is used when its player reaches the front. Players can lock in a hit ahead of their turn. Once they reach the barrel, the phone counts down the remaining time to strike. A missed attempt becomes a weak automatic hit. A disconnected phone retains its place during the grace period. Returning after that period puts its character at the back with its saved statistics. Reopen the same URL in the same browser to recover the session.
- **Edit avatar** on the phone saves a new look without changing the turn or locked strike. **Your strike record** shows power, contribution, hit count and titles.
- **Reset barrel & keep players** opens a fresh lobby with the same people and costumes. **New game & shuffle** also mixes the line. **Clear all players** starts an empty event while retaining settings. **Reset everything** clears all players and game progress and restores settings to defaults; it keeps the current join address so the same QR code remains usable. Each reset requires confirmation. These operations are available on the host desk.

### Rehearse with 40 characters

In an empty event lobby, open **Host desk → Rehearsal → Add 40 players**. Watch them walk into the square, then start from **Game**. Repeat the add action during play to rehearse late arrivals. Simulated players use ordinary timing challenges. Each is marked **Simulated** in the roster. The rehearsal speed changes the server's choreography clock. Normal event speed is **1×**.

Choose **Mixed**, **Precise**, **Random** or **Miss** for different timing behavior. Choose **Miss** and a controlled strike value to lock a particular strength for the next eligible simulated player. In **Players → Manage**, toggle a simulated connection to rehearse grace-period behavior. For a short crown rehearsal, set next-game barrel durability to 1100, add 40 players and select 12× speed. First-pass protection gives the starting line an opportunity before the final board falls. Open a clean lobby with **Clear all players** after rehearsal.

## Persistence, backup and recovery

The server commits accepted actions to **data/festival.sqlite**. A durable resolution identifier prevents the same turn from damaging the barrel twice. The display animates the committed result. Reloading the display reconstructs the queue, damage, crowns and debris.

**Back up a running game** with `npm run backup`. This writes a consistent SQLite snapshot under **data/backups** and checks its integrity. To choose another destination, use `npm run backup -- /path/to/new-file.sqlite`. A backup includes session identities and should be kept private.

**After an unexpected shutdown**, run `npm start` with the same data directory. An interrupted game opens paused by default. Allow phones to reconnect, check the queue and barrel in the host desk, then resume. A completed game reopens at its results. Automatic resumption is available in live settings.

**To restore an older backup**, stop the server. Keep the existing data directory as a recovery copy. Create a fresh data directory, copy the verified backup into it as **festival.sqlite**, then start with `DATA_DIR` pointing to that directory. The old database's WAL and SHM files belong with the old database.

| Option | Purpose |
| --- | --- |
| `PORT` | HTTP or HTTPS port, default 3000 |
| `DATA_DIR` | Persistent local directory, default `./data` |
| `JOIN_URL` | Advertised join URL on startup |
| `TLS_CERT`, `TLS_KEY` | Paths to the certificate chain and private key for HTTPS |

Start the process from the project directory. Keep the same data directory, hostname and port throughout an event so the phones can access their stored identities.

## Verification

```sh
npm test
npm run build
npm run test:load
npm run test:browser
```

The rule tests cover queue order, eligibility, timing, duplicate actions, weak fallback, crowns, reset, private state and SQLite recovery. The load test launches an isolated server, connects 40 Socket.IO players, kills and restarts the server with an acknowledged strike pending, adds 20 late clients, and runs through both crowns. The browser test drives a phone-sized controller, display and host desk in Chrome, checks a 41-character scene, and saves screenshots and measurements in **test-results/**. Both rehearsals allocate temporary ports and databases. Install Google Chrome for this test or set `BROWSER_CHANNEL=chromium` after running `npx playwright install chromium`.

**Test offline at the venue** by disconnecting the event router's WAN uplink while preserving its LAN. Start the built application, scan the QR code, customize, enable sound, play a strike and reload both screens. The automated browser rehearsal denies off-host requests and external DNS while allowing its local server.

## Event-day checklist

- [ ] Connect the host computer to the projector or shared screen.
- [ ] Join the intended event network.
- [ ] Start the production server.
- [ ] Verify the advertised join address in the host desk.
- [ ] Scan the displayed QR with an actual phone and join.
- [ ] Put the display in fullscreen and check viewing distance.
- [ ] Enable audio on the display and set room volume.
- [ ] Open the host desk in a separate window or on a second device.
- [ ] Disable sleep and keep the host connected to power.
- [ ] Check the SQLite commit time and run a backup.
- [ ] Complete a small or simulated game, including both crowns.
- [ ] Clear rehearsal players and confirm the real lobby is empty.

## Artwork and sound

The festival landscape is an original generated illustration stored at **public/art/grounds.png**. Characters, costume layers, barrel, scenery motion, icons drawn for the game, and effects are bundled locally. The sound score and foley are original PCM assets rendered by **scripts/compose.py**. The interface uses locally packaged Barlow Condensed, DM Sans and Lucide icons with their respective package licenses.

## Optional Cloudflare Quick Tunnel

A Quick Tunnel gives phones an HTTPS address over the internet. Install Cloudflare's `cloudflared` once. On macOS, use `brew install cloudflared`. Installers for other systems are available from [Cloudflare](https://developers.cloudflare.com/tunnel/downloads/).

Build the app, stop any Fastelavn server already using the port, then run:

```sh
npm run build
npm run tunnel
```

The command starts Cloudflare and Fastelavn together. When both are ready, the terminal prints the public join address, local display and host desk links, and the admin PIN. The shared screen shows the join address beneath the QR code. Open the display and host desk through the localhost links printed in the terminal. Press Ctrl+C to stop both processes. When you next run `npm start`, the earlier LAN join address is restored. `PORT` still controls the local port, and `CLOUDFLARED_PATH` can point to an installed binary.

The tunnel requires internet access. Anyone with its public address can reach the game and host login. Cloudflare says Quick Tunnels are intended for testing and development. Their random URL changes when restarted, and participants would need to rejoin using the new address. For an event that requires a stable public address, set up a named Cloudflare Tunnel and configure its public hostname as the join URL in **Host desk → Network**. [Cloudflare Quick Tunnel documentation](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/)

## Browser host with a relay

Browser-host mode lets a computer run the authoritative game in a browser tab. The public Node.js relay forwards participant messages and serves the app. It has no game database. The host browser stores the game in its local storage, including queue, identities, prepared strikes, barrel and settings.

### Start the browser host with a Cloudflare Quick Tunnel

After installing and building the app and installing `cloudflared`, stop any server using port 3000 and run:

```sh
npm run host:tunnel
```

Wait for **Fastelavn is ready**, then open the printed **Host page** on the host computer, and select **Start hosting**. The default admin PIN is **1234**. Keep the host page and terminal open. The QR code displays the public join address. Press Ctrl+C to stop the relay and tunnel. You may set `RELAY_HOST_KEY` to use your own key.

### Run the relay locally

```sh
npm run build
RELAY_HOST_KEY='choose-a-long-random-secret' npm run relay
```

Open `http://localhost:3000/host` on the host computer. Enter the same relay host key. The admin PIN is **1234**. After hosting starts, use the links to open the display, host desk, or join as a player. Enter the PIN in the host desk. The host page must remain open and connected for the game to run.

### Host the relay publicly

Any service that runs a long-lived Node.js 24 process with Socket.IO and WebSocket support can run the relay. For example, on a Render Web Service connected to this repository, select Node 24, use `npm ci && npm run build` as the build command and `npm run relay` as the start command. Set a strong, unique `RELAY_HOST_KEY` environment variable of at least 16 characters. Render supplies `PORT`. Open the resulting **HTTPS** address with `/host` on the host computer. The display QR uses that same public address.

The relay sends a lightweight timing signal so the host can advance gameplay when its browser tab is in the background. The relay can restart without storing the game. When its connection drops, the host pauses the game and tries to reconnect. The host desk can resume after the host and players reconnect. For a Quick Tunnel, the host key is included in the printed host link and remembered in the host tab for refreshes. Keep the host link private and share the join link with players. Use the same browser, computer and public origin to recover the saved game. A different public hostname has separate browser storage.

Browser storage is controlled by the browser. Clearing site data, using private browsing, or losing the host computer can remove the saved game. Keep the host computer awake, keep its host page open, and allow the browser to retain site data. Test your browser's background-tab behavior and the event network before playing. This mode needs a continuous connection between host and relay, and it cannot run offline.

Use HTTPS for the public relay. The relay forwards game actions and session tokens and can read them in transit. Protect the relay key and admin PIN. Only one host browser can control a relay at a time. The relay does not provide end-to-end encryption between players and the host.

To return to the original local SQLite mode, run `npm start` as described above. The browser-host state and the local SQLite game are separate.

Run `npm run test:host` for the browser-host rehearsal with 40 Socket.IO clients, a mobile browser, a display, a locked-strike recovery and both crown milestones.
