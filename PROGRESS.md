# Fastelavn progress

## Milestones and completed functionality
- Read SPEC.md in full and built the Node.js, Socket.IO, React and SQLite application.
- Implemented continuous authoritative queue, session recovery, timing challenges, persistent strike resolution, barrel destruction, both crowns, administration, simulations, avatar customization, local audio and the animated shared display.
- Renamed the application Fastelavn and documented installation, event operation, recovery and backups in README.md.
- Created an original illustrated village background with the built-in image generator at public/art/grounds.png. Prompt requested a wide, hand-painted Danish village festival with an empty central play area, bunting, houses, grass and paths, with no characters, barrel or text.

## Verification results
- 15 automated game-rule tests passed, including SQLite restart recovery and first-pass protection.
- Socket.IO rehearsals connected 40 participants, expanded to 60, restarted after a forced termination with a locked strike, and completed both crowns.
- Browser rehearsals covered the host, display and mobile controller in Chromium and WebKit. A 41-character display measured 60 FPS locally, and the rendered QR code decoded successfully. External requests were blocked during the browser rehearsal.
- Tested the development server, HTTPS serving and a verified SQLite backup.
- Simulated 30-player games averaged 9.3 minutes and 40-player games averaged 10.5 minutes in the pacing sample.

## Outstanding requirements and known issues
- A physical phone, event Wi-Fi, projector visibility and venue audio need an on-site rehearsal. The event-day checklist is in README.md.
- Final repeat passed with 60 connected participants and a 41-player browser rehearsal.

## Wide-screen display
- Preserved the playground canvas aspect ratio and centered it within the display, with dark margins where the screen has extra space.
- Verified the complete browser rehearsal and canvas proportions through 2560 × 1080 and 3840 × 2160. The 41-player display measured 60 FPS locally.

## Display focus
- Removed the large title, game guide and footer from the shared display. A compact status remains over the playground and the toolbar retains audio and fullscreen controls.
- Inspected the larger playground at 1920 × 1080 and 2560 × 1080. The complete 41-player browser rehearsal passed at 60 FPS locally.

## Avatar builder navigation
- Replaced the customization dropdown with visible category buttons showing each current selection. Players can switch between categories and retain their choices.
- Verified the mobile builder, mixed outfit and headwear selections, and the complete 41-player browser rehearsal.

## Startup output
- The console prints localhost links and the active host PIN, including when configured through ADMIN_PIN. The advertised phone join URL continues to use the configured network address.
- Verified startup output with generated and configured PINs.

## Avatar choice scrolling
- Expanded the customization grids to fit their choices, removing the nested scroll area on desktop and mobile.
- Verified headwear, outfit and accessory grids at phone width.

## Host game overview
- Added a live host-only barrel illustration using the shared display renderer, durability and remaining boards, crowns, queue and preparation details, current turn countdown and a pace-based game-end estimate.
- Verified lobby, running and paused views at desktop and mobile widths. All 15 rule tests and the 60-client restart rehearsal passed. The full 41-player browser rehearsal passed after rebuilding.

## Live durability control
- Added host-authorized adjustment of remaining barrel durability during running or paused games. The next strike remains responsible for any milestone, and existing crowns and broken parts persist.
- Verified input validation, persistence across restart, unauthorized rejection, the 60-client rehearsal and the complete 41-player browser rehearsal.

## Cloudflare tunnel and join address
- Added `npm run tunnel`, which starts an installed cloudflared Quick Tunnel and the application together, updates the QR address, and stops both processes together.
- The full join URL appears on one line beneath the QR code. The previous LAN address is restored when restarting without the tunnel, including after resetting the game.
- Verified a real Cloudflare HTTPS route and participant connection, simulated tunnel startup and restoration, QR decoding, 17 automated tests and the 41-player browser rehearsal.
- A system installation of cloudflared is required for the command. Quick Tunnels have temporary public addresses and are intended by Cloudflare for testing.

## Persistent Cat King display
- Added a persistent Cat King badge with the winner's avatar and name on the shared display. It remains through display refreshes until the host starts a new game.
- Verified the badge after the announcement, after a display refresh, and after resetting the game in the full 41-player browser rehearsal.

## Host-browser mode
- Added a public relay mode with an authoritative host browser and local browser storage. The existing SQLite mode remains the default.
- Added relay key authorization, host PIN, disconnect pausing, QR generation, reconnection, and shared gameplay rules.
- Verified a 40-client browser-host rehearsal including a host refresh, locked strike recovery, a mobile participant, QR generation, and both crowns. A public HTTPS relay with a browser host and remote participant was also verified using a temporary tunnel. A Render deployment and real event-network testing remain to be verified.

## Single-command browser host tunnel
- Added `npm run host:tunnel` to start the relay and Cloudflare together with a generated host key and printed host URL. The original `npm run tunnel` remains the SQLite mode.
- Verified the command with a real Cloudflare HTTPS host and participant, plus automated coverage of its generated key and relay startup.

## Tunnel startup output
- The browser-host tunnel prints its host URL, host key and join URL after Cloudflare registers a connection and the relay starts. Cloudflare warnings and errors remain visible.
- Ran the actual npm command with the official cloudflared binary, verified Cloudflare registered the tunnel, and joined a public game from a separate browser. Installed a local copy of cloudflared in the ignored data/bin directory for this computer.

## Simplified hosting
- Quick Tunnel host links carry the relay key automatically, so hosts no longer need to enter it. The join link stays separate.
- Set 1234 as the default admin PIN for browser hosts and new SQLite installations. Existing SQLite PIN files remain unchanged.
- Verified the default PIN and key-free host flow with the 40-client browser-host rehearsal and all 18 automated tests.

## SQLite tunnel readiness output and freeze fixes
- `npm run tunnel` now waits for both the SQLite server and Cloudflare's registered tunnel connection, then prints the local display and admin links, the active PIN, and the complete public join URL together. Cloudflare warnings and errors remain visible.
- Fixed two browser-host failure conditions found during freeze investigation: background-tab timer throttling could stall the host-owned game clock, and large snapshots from full queues could exceed the relay's Socket.IO packet limit. The relay now sends a lightweight clock signal to the host and allows larger host snapshots while preserving a small per-player action limit.
- Verified the real SQLite `npm run tunnel` path through a Cloudflare Quick Tunnel; the public join, timing submission and barrel strike succeeded. Automated tunnel checks passed (18/18). SQLite load rehearsal passed with 40 initial and 60 peak participants, 40 strikes, both crowns, a restart recovery, and a 2 ms p95 strike-lock acknowledgement. The 41-player browser rehearsal passed with QR decoding, 60 FPS display, and no page or console errors. The browser-host recovery rehearsal passed with a deliberately throttled host timer and a 60-player queue restored after refresh.
- Known operational note: switching from browser-host mode to SQLite starts a separate game and does not migrate browser localStorage state. Stop the currently running `host:tunnel` before starting `npm run tunnel`, since both use port 3000.

## Fixed admin PIN
- Hardcoded the administrator PIN to `1234` in both SQLite and browser-host modes. Existing `admin-pin.txt` files and the `ADMIN_PIN` environment variable are ignored. The browser-host form displays the fixed PIN as read-only.
- Updated the tunnel test to verify `1234` works even when a legacy PIN file and `ADMIN_PIN` override are present. Build, all 18 automated tests, and the 60-player throttled browser-host recovery rehearsal passed.

## Persistent Cat Queen badge and background display recovery
- Added a Cat Queen corner badge that stays visible alongside Cat King after the announcement and display refresh. Both winner badges clear when a new game begins.
- The display canvas redraws immediately when its tab becomes visible again, so it catches up after browser background throttling. Server-side gameplay continues independently of display focus in SQLite mode.
- Browser rehearsal verifies the Queen badge across reload and reset. The 41-player browser rehearsal passed at 60 FPS with no page or console errors. All 18 automated tests and the 60-player browser-host recovery rehearsal passed; rehearsal setup now uses the fixed PIN `1234`.

## Full player names and phone input zoom
- Removed name truncation from the shared-screen queue. Long names wrap onto additional lines with smaller sizing in dense queues, while the current player's full name is also shown in the live status.
- Set the phone display-name input to 16 px on mobile so iOS Safari does not zoom the page when the field is tapped. Pinch zoom remains available.
- Browser rehearsal uses the long name “Mira Fastelavn,” checks the mobile input's computed size, and passed at 41 players and 60 FPS with no page or console errors.

## Active turn strike countdown
- Added a prominent, tenth-second countdown to the player's phone while their turn is active. It uses the authoritative turn contact deadline, changes to an urgent style near zero, and appears above the timing bar and strike button.
- Browser rehearsal waits for the real player's turn, verifies the countdown decreases, then submits the strike. Build and the 41-player browser rehearsal passed with no browser errors.

## Random initial costumes
- New players now receive a randomized avatar when the costume booth opens. Existing players still load their saved avatar when editing; Reset and Randomize retain their existing behavior.
- Browser rehearsal seeds its random source and verifies the initially selected option for every customization category. The costume booth screenshot was inspected, and the complete 41-player browser rehearsal passed at 60 FPS with no page or console errors.

## Display-only audio controls
- Restricted the audio toggle to the shared display. Player phones and the host desk no longer show the audio control.
- Browser rehearsal confirms the player controller has no Enable audio button and the shared display retains its audio control; build and full 41-player rehearsal passed without browser errors.

## Longer player names and festival themes

- Raised the display name limit to 32 Unicode code points for joining, editing, and host renaming. Queue tags and player headings fit names on a single line by reducing the font size.
- Added the saved Festival theme setting with `default` and `open-finance`. The selection updates connected screens and carries over to the next game. Open Finance uses a navy and mint palette with a chart panel on the grounds.
- The production build and all 20 automated tests passed. The 41-player browser rehearsal verified live theme switching, display refresh, and single-line fitting on the phone at 60 FPS on the shared display. Inspected shared display and phone screenshots of the Open Finance theme with a 32-character player name.

## Game tab theme control and strike window

- Moved Festival theme to the Game tab beside End game. Selecting a theme applies it immediately.
- The active turn starts as soon as the player is called to the barrel. An unprepared player gets three seconds by default to submit a hit, with a phone countdown visible before opening the timing meter. Prepared strikes retain the short animation, and missed turns fall back to a weak hit at the deadline.
- The build, 20 automated tests, 41-player browser rehearsal, and 60-player browser-host rehearsal passed. Inspected the phone screenshot with the active countdown and instructions.

## Open Finance Mastercard theme

- Added `open-finance-mastercard` to the Game tab’s Festival theme selector. It uses Mastercard’s red, orange, and gold with charcoal headers, warm player panels, and a matching chart on the festival grounds.
- The production build and all 20 automated tests passed. The 41-player browser rehearsal passed at 60 FPS and verified live switching and display refresh. Inspected shared display and phone screenshots.

- Removed the chart and title box from the Mastercard variant's shared display. Built the app and inspected a screenshot showing the unobstructed grounds with the Mastercard palette applied.

## Remember player names after clearing the lobby

- The player browser remembers the last confirmed display name. After the host clears all players, the costume booth prefills that name and retains it on refresh so the player can rejoin quickly.
- The build and 41-player browser rehearsal passed. The rehearsal confirmed the queue empties, the player's name survives refresh, and the player can rejoin with the prefilled name.


## Shorter default strike window

- Reduced the default time for an unprepared player to strike at the barrel from six seconds to three seconds. The phone countdown and instructions read the configured duration.

## Faster strike handoff

- Shortened the visible hit pose from 0.48 seconds to 0.34 seconds, made the barrel recoil settle faster, and tightened the camera shake.
- After a hit resolves, the newly called player now walks to the barrel immediately while the previous player heads back to the queue. They are staged at the barrel before their turn timer begins.
- The new player is enlarged and highlighted while waiting at the barrel so the handoff is clear.
- Verification: production build and all 20 automated tests passed. The 41-player browser rehearsal passed at 60 FPS with no page or console errors. Inspected the shared-display impact screenshot.

## Full reset from the host desk

- Added a confirmed **Reset everything** action in the Game tab. It starts an empty lobby, removes all participants and game results, and restores settings to defaults while keeping the current join address usable.
- Kept **Clear all players** behavior unchanged, so hosts can choose to retain current settings.
- Updated the host screen copy to explain the reset choices and that the join address is preserved.
- Verification: production build and all 21 automated tests passed. The 41-player browser rehearsal exercised the new button, verified the roster cleared and theme returned to the default, and passed at 60 FPS with no browser errors. Inspected the host Game tab screenshot.

## Open Finance Mastercard as the default theme

- New installs and full resets now use Open Finance Mastercard by default. Renamed the former default look to **Classic** in the selector.
- Existing SQLite and browser-host saves migrate their old `default` theme selection to Open Finance Mastercard.
- Verification: production build and all 22 automated tests passed. The 41-player browser rehearsal verified the default selection, Classic/Open Finance/Mastercard switching and full reset, and passed at 60 FPS with no browser errors. Inspected the Mastercard display screenshot.

## Mobile player viewport scrolling

- Use the small/dynamic viewport height on phones and disable vertical rubber-band overscroll on the player route. Player pages remain scrollable when content exceeds the viewport, such as the full costume choices.
- Browser verification: 390 × 844 phone checks confirm the queue pass, live countdown, and results fit without page scrolling, while the longer costume chooser remains scrollable. Full 41-player rehearsals passed in Chromium and WebKit at 60 FPS with no browser errors.

## Automatic strike meter and stable controls

- Start the challenge indicator automatically when its timing panel opens. The phone button now only locks in the strike.
- Keep a fixed countdown slot and meter/button geometry so the turn timer appearing and changing digits does not shift the strike controls.
- Browser rehearsals in Chromium and WebKit verify the marker moves automatically, the old **Start timing** control is gone, countdown updates leave the meter and strike button in identical positions, and strike submission still works. Both 41-player rehearsals passed at 60 FPS with no browser errors. Inspected both mobile timing screenshots.
