# Build Barrel Bash — A Real-Time Multiplayer Fastelavn Party Game

## 1. Project objective

Build a complete, polished, browser-based multiplayer party game called **Barrel Bash**, inspired by the Danish Fastelavn tradition of "slå katten af tønden".

The game will be played at an office event with approximately 30–40 simultaneous participants.

One computer hosts the entire application locally and displays the game on a large shared screen connected to the computer. Participants join using their personal mobile phones by scanning a QR code displayed on the shared screen.

Participants do not need to install an application, register an account, provide an email address, or download anything.

Each participant creates a personalized costumed avatar and joins a continuous physical-looking queue of characters waiting to strike a hanging wooden barrel.

Participants use a simple timing-based minigame on their phones to determine the strength of their next strike. Their strike is prepared before their turn and subsequently performed by their avatar on the shared screen.

The barrel gradually deteriorates as participants strike it. Its bottom eventually falls out, releasing candy, and its individual wooden boards subsequently fall off until the entire barrel has been destroyed.

The participant who knocks out the bottom becomes the **Cat Queen**, and the participant who knocks down the final wooden board becomes the **Cat King**.

The game must feel like an actual animated multiplayer party game, not a conventional web application, administrative dashboard, or turn-based questionnaire.

All user-facing text, instructions, buttons, notifications, error messages, administration controls, and game announcements must be in English.

Build the complete working application. Do not stop at scaffolding, placeholder components, architecture documentation, static mockups, or partially implemented functionality.

---

## 2. Core design principles

The following principles are fundamental to the experience:

- The shared screen is the main attraction.
- Mobile phones are controllers and character customization devices.
- The game takes place in a persistent, animated environment.
- Every participant is represented by their own recognizable avatar.
- The queue must behave like a real queue of people.
- Gameplay must continue without unnecessary interruptions.
- There are no global rounds.
- There are no synchronized preparation phases.
- Participants can join an ongoing game.
- Participants can leave and reconnect.
- The game must never become blocked by an inactive participant.
- The barrel's remaining health must remain hidden from participants.
- Visual deterioration must communicate the barrel's condition.
- Gameplay must be understandable without a lengthy explanation.
- The experience should encourage participants to look at the shared screen rather than continuously stare at their phones.
- Reliability during a live office event is more important than unnecessary technical complexity.

The overall experience should draw inspiration from Jackbox Party Packs, casual multiplayer party games, and charming animated 2D games.

It should have its own original visual identity.

---

## 3. Technical requirements

Use a Node.js-based application.

Preferred technologies:

- Node.js
- TypeScript
- Express
- Socket.IO
- React
- Vite
- PixiJS for the shared-screen game environment
- SQLite for persistent state
- A QR code generation library

A lightweight physics library such as Matter.js may be used if it improves the visual experience, particularly for falling boards, candy, and debris. It is not mandatory if equivalent animations can be achieved more simply.

Choose the project structure, implementation patterns, and supporting libraries independently.

Do not introduce unnecessary infrastructure such as:

- Microservices
- Redis
- Kubernetes
- External message brokers
- External authentication providers
- Hosted databases
- Paid cloud services
- Mandatory external APIs

The application must be runnable locally using a simple command such as:

`npm start`

Provide a straightforward development command:

`npm run dev`

Provide clear instructions for installing dependencies, building the application, starting it, and connecting mobile devices.

The application should serve all frontend applications, static assets, and real-time connections through the same HTTP server and port.

Use port 3000 by default, with the ability to override it.

Bind the server to `0.0.0.0` so other devices on the local network can connect.

The game must not require internet access once dependencies have been installed and the application has been built.

All fonts, graphics, audio, scripts, and other runtime assets must be served locally. Do not rely on external CDNs.

Support at least 60 connected participants, with 30–40 participants being the primary design target.

---

## 4. Application interfaces

The application must expose three main interfaces.

### 4.1 Shared display

Route: `/display`

The shared display presents the entire game world, queue, barrel, participant avatars, strike animations, announcements, and winner celebrations.

It is intended to run fullscreen on a large monitor, television, or projector.

### 4.2 Participant interface

Route: `/join`

Participants open this interface on their mobile phones.

They can:

- Enter their display name.
- Create their avatar.
- Join the queue.
- View their current queue position.
- Prepare their next strike.
- View their previous strike results.
- Edit their avatar.
- Reconnect to their existing session.

After joining, participants may be redirected to `/play` or remain within the same application route.

### 4.3 Administration interface

Route: `/admin`

This interface provides the host with control over the game.

Administration must be separate from ordinary participant functionality and protected using a locally configured or generated administrator PIN or equivalent mechanism.

The administration interface may be opened in a separate browser window or on a second device.

The shared display must not expose administrative controls to the audience.

---

## 5. Shared-screen visual design

The shared screen is the most important part of the application.

Invest substantial effort into making it visually appealing.

The main scene should resemble a small, charming, animated 2D game world viewed from a slightly elevated perspective.

Use a colorful, cohesive, illustrated visual style with expressive characters, soft shadows, distinctive silhouettes, and smooth animation.

The environment should include:

- A large wooden Fastelavn barrel suspended from a wooden frame.
- A designated striking position next to the barrel.
- A visible path used by participants.
- A long, curved queue of costumed characters.
- A separate returning path after striking.
- Decorative festive flags and bunting.
- Ground details and subtle environmental decoration.
- A place where candy and broken barrel pieces can accumulate.
- A permanent but unobtrusive QR code for joining.

The barrel must be a visually prominent centerpiece.

Avoid rendering the experience as a series of cards, tables, panels, or conventional website sections.

The scene must look like an actual game.

### 5.1 Screen composition

Optimize primarily for:

- 1920 × 1080
- 2560 × 1440
- 3840 × 2160

Maintain a responsive aspect ratio and scale appropriately for other display resolutions.

The main scene should occupy most of the available screen.

Minimal surrounding interface elements may display:

- Game title.
- Number of participants.
- Current striking participant.
- Upcoming participants.
- QR code.
- Temporary game announcements.
- Cat Queen, once crowned.
- Connection or paused status when necessary.

Do not display a permanent barrel health bar.

Avoid large interface elements that obscure avatars or the barrel.

Names should be readable from a reasonable distance on a large shared screen.

### 5.2 Visual polish

Implement:

- Character walking animations.
- Character idle animations.
- Blinking.
- Subtle breathing or body movement.
- Character head movement.
- Anticipation before striking.
- Animated bat swings.
- Barrel swinging.
- Impact particles.
- Falling wood fragments.
- Falling candy.
- Screen shake proportional to impact strength.
- Temporary impact text.
- Confetti.
- Winner celebrations.
- Smooth transitions between game states.

Animations should be coordinated and intentional rather than random or visually overwhelming.

---

## 6. Avatar creation and customization

Every participant must be represented by a customizable, full-body digital avatar.

The avatar system is a major feature, not an optional cosmetic addition.

Participants should be able to create distinctive characters resembling people dressed up for Fastelavn.

### 6.1 Avatar builder

When joining, participants are presented with a mobile-friendly character builder.

The builder must include:

- A large live preview of the character.
- Display name input.
- Clearly organized customization categories.
- Visual selection of available items.
- Color customization.
- Randomization.
- Reset to default.
- A prominent `Join the queue` button.

The avatar should update immediately when a customization option changes.

A participant must be able to create an acceptable avatar and join within approximately 15–30 seconds, while participants who want more customization should have sufficient freedom to spend longer.

### 6.2 Customization categories

Support independently customizable categories such as:

| Category | Target number of options |
|---|---:|
| Skin tones | 8 |
| Hairstyles | 15 |
| Hair colors | 12 |
| Facial expressions | 10 |
| Headwear | 25 |
| Outfits | 25 |
| Accessories | 20 |
| Footwear | 10 |
| Outfit colors | 12 |
| Secondary colors | 12 |

These are target minimums for a rich customization experience. Prefer meaningful visual variation over near-identical options.

Include costume elements inspired by:

- Pirates
- Vikings
- Knights
- Astronauts
- Dinosaurs
- Wizards
- Witches
- Cowboys
- Ninjas
- Robots
- Kings
- Queens
- Clowns
- Superheroes
- Ghosts
- Animals
- Monsters
- Chefs
- Detectives
- Scientists
- Aliens

Create original designs rather than reproducing copyrighted fictional characters.

### 6.3 Independent customization

Do not restrict participants to selecting complete predefined costumes.

Participants must be able to mix and match different items.

For example, a participant could create a character wearing:

- A Viking helmet.
- An astronaut suit.
- Purple boots.
- Sunglasses.
- Pink hair.
- A cape.

The avatar system should use composable graphical layers or an equivalent technique.

Costume items must be designed around a consistent character rig or coordinate system so that combinations remain visually coherent.

Take care to avoid obvious graphical clipping, incorrect layer ordering, and accessories floating away from characters.

Accessories and clothing should follow character animations.

### 6.4 Avatar preview

The avatar preview should show the complete character.

Allow participants to see how their avatar looks while idle and, optionally, while walking.

The preview and shared-screen rendering must use the same avatar configuration and visual assets.

### 6.5 Editing during gameplay

Participants must be able to edit their avatar after joining.

Editing must not:

- Remove them from the queue.
- Change their queue position.
- Reset their statistics.
- Invalidate a prepared strike.
- Create another participant.

Avatar changes should appear on the shared screen immediately after saving.

---

## 7. Continuous physical queue

The queue is the central gameplay mechanism.

Do not implement global rounds, round counters, synchronized submission windows, or round-based progression.

The queue continuously circulates until the final board of the barrel has been knocked down.

### 7.1 Queue behavior

Participants join at the back of the queue.

The participant at the front:

1. Approaches the striking position.
2. Receives or picks up the bat.
3. Performs their prepared strike.
4. Reacts to the outcome.
5. Returns the bat.
6. Walks back to the end of the queue.

As this happens, all other participants move forward.

The next participant approaches the barrel automatically.

This cycle continues indefinitely until the game ends.

### 7.2 Physical representation

The queue must be visually represented using the participants' avatars.

Every active participant should have a corresponding character in the game environment.

Do not replace the physical queue with a list of names, numbered boxes, or a table.

The queue should follow a curved or serpentine path that makes efficient use of the shared screen.

For example, the path might:

- Start near the barrel.
- Curve along one side of the environment.
- Continue along the bottom of the screen.
- Turn around.
- Continue along a second lane when needed.

Design the path dynamically to accommodate different participant counts.

The environment should support approximately 40 visible characters without excessive overlapping or unreadable names.

Support additional participants up to the configured capacity through appropriate spacing, camera scaling, or expansion of the queue path.

### 7.3 Queue movement

Characters must move smoothly between positions.

When the front participant leaves their position:

- The next participant walks forward.
- Subsequent participants advance.
- The returning participant follows a separate path toward the back.
- Characters should not visibly teleport during ordinary progression.
- New participants should enter from a designated entrance.

Do not wait for every character to finish walking before beginning the next strike.

Queue movement and strike animations may overlap where appropriate to maintain a continuous flow.

Logical queue order must remain authoritative on the server.

Visual interpolation and walking animations must never determine the actual game order.

### 7.4 Name labels

Every participant should have their display name associated with their character.

Handle long names gracefully.

Names must not overlap excessively.

The current participant should receive a more prominent visual indication, such as:

- Highlighted name label.
- Spotlight.
- Subtle outline.
- Small announcement above the barrel.

### 7.5 Returning participants

After striking, the participant walks to the back of the queue.

Their next strike becomes available for preparation according to the preparation rules.

They must never receive multiple consecutive turns simply because they have already prepared another strike.

Queue order is strictly first-in, first-out unless an administrator explicitly removes or skips a participant.

---

## 8. Timing-based strike minigame

Use one primary gameplay mechanic throughout the entire game.

Do not introduce multiple unrelated minigames, motion controls, reaction puzzles, trivia, or complicated combinations of strength and accuracy.

The mechanic is a moving indicator that the participant must stop as close as possible to the green target zone.

### 8.1 Visual mechanic

Display a clearly visible timing bar divided into:

- Red outer regions.
- Yellow intermediate regions.
- A green optimal region.

An indicator moves continuously back and forth along the bar.

The participant presses a large `STRIKE!` button to stop the indicator.

The closer the indicator is to the center of the optimal green region, the stronger the resulting strike.

Use a visually satisfying and responsive presentation.

The timing bar should feel like a game mechanic rather than a standard form input.

Support portrait-oriented mobile screens.

A vertical timing bar is an acceptable default, but use whichever orientation provides the best mobile experience.

### 8.2 Interaction

The sequence is:

1. The participant becomes eligible to prepare a strike.
2. The timing interface becomes available.
3. The participant starts the challenge.
4. The indicator begins moving.
5. The participant presses `STRIKE!`.
6. The indicator stops immediately.
7. The result is submitted to the server.
8. The server validates and records the submission.
9. The participant sees that their strike has been locked.
10. The prepared strike is performed when the participant reaches the front.

Participants receive exactly one attempt per queue cycle.

They must not be able to retry a strike until they have completed their current turn and returned to the queue.

Refreshing the page must not grant an additional attempt.

### 8.3 Challenge variation

Introduce small variations between challenges to prevent the timing mechanic from becoming entirely predictable.

Possible variations:

- Indicator movement speed.
- Initial indicator position.
- Initial movement direction.
- Target zone position.
- Target zone width within reasonable limits.

Keep the mechanic accessible.

Do not progressively increase the difficulty based on global rounds because there are no global rounds.

Challenges should remain broadly comparable in difficulty across participants.

Avoid making variation so extreme that different challenges become fundamentally unfair.

### 8.4 Strike calculation

The server determines the resulting strike strength.

Use a continuous scoring function based on the normalized distance between the stopped indicator and the center of the optimal target zone.

A possible model is:

- Minimum strike power: 10%.
- Maximum strike power: 100%.
- Accuracy increases continuously toward the center of the target zone.
- Especially precise strikes may qualify as critical hits.

Avoid large discontinuities where an almost identical timing result suddenly produces substantially different damage.

The scoring should reward skill while allowing weaker strikes to contribute to the barrel's destruction.

Example result categories:

| Strike power | Result |
|---|---|
| 10–30% | Weak Hit |
| 31–55% | Decent Hit |
| 56–80% | Good Hit |
| 81–95% | Powerful Hit |
| 96–100% | Perfect Hit |

Critical hit behavior may be implemented for extremely accurate strikes, provided it does not undermine the overall balance.

### 8.5 Result visibility

After submission, the participant should see:

`Strike locked!`

Do not immediately reveal the exact resulting strike power.

Reveal the result on the shared screen when the avatar physically strikes the barrel.

This creates anticipation and encourages participants to look at the shared screen.

After the strike has been performed, the result may appear in the participant's personal statistics.

---

## 9. Preparing strikes before reaching the barrel

The game must not stop while waiting for participants to interact with their phones.

Preparation occurs ahead of the actual turn.

### 9.1 Preparation window

By default, the timing minigame becomes available when the participant reaches one of the next five eligible positions in the queue.

Make this configurable.

For example:

- A participant is currently position 16.
- They see their position and estimated waiting time.
- The queue advances.
- They reach position 5.
- Their phone displays `Get ready!`.
- They prepare and submit their strike.
- The phone displays `Strike locked!`.
- Their avatar continues advancing.
- Their strike is performed automatically at the front.

Participants can prepare their strikes independently of one another.

Multiple participants may have active timing challenges simultaneously.

### 9.2 Small queues

The preparation system must also work correctly with fewer than five participants.

If necessary, introduce a short, configurable minimum preparation opportunity for small queues.

Do not create a situation where a participant returns to the queue and immediately misses their next strike because the preparation window is too short.

### 9.3 Missing submissions

If a participant reaches the front without submitting a prepared strike, automatically perform a weak strike after any applicable minimum preparation grace period.

Suggested default automatic strike power: 10%.

Display an appropriate humorous announcement on the shared screen.

Examples:

- `A little distracted...`
- `Barely a scratch!`
- `The barrel survives another hit!`

A participant who is connected but not actively looking at their phone must not block gameplay.

Connected but inactive participants may remain in the queue and perform weak automatic strikes.

Disconnected participants are handled separately.

### 9.4 Notifications

When a participant becomes eligible to prepare their strike:

- Update their mobile interface immediately.
- Provide a subtle visual attention animation.
- Optionally vibrate the device if supported and permitted.
- Optionally play a short sound if enabled.

Do not require notification permissions or background browser execution.

The game must work even when vibration and audio are unavailable.

---

## 10. Mobile participant experience

The mobile interface must be designed specifically for one-handed phone use.

Optimize for both iOS Safari and Android Chrome.

Use:

- Large touch targets.
- Clear typography.
- Minimal navigation.
- Responsive layouts.
- Safe-area support.
- Accessible contrast.
- Smooth state transitions.

Do not require landscape orientation.

### 10.1 Joining

The joining process should be:

1. Scan the shared-screen QR code.
2. Open the website.
3. Enter a display name.
4. Customize an avatar.
5. Press `Join the queue`.

The entire process must work without account registration.

Display names must be validated and safely rendered as text.

Duplicate display names may be supported because participants are identified internally using unique identifiers rather than names.

If needed, visually distinguish participants with identical names.

### 10.2 Waiting screen

While waiting, show:

- Participant's avatar.
- Display name.
- Current queue position.
- Approximate time until the next strike.
- Current participant at the barrel.
- Personal strike statistics.
- Avatar customization access.

Example:

`You're in the queue!`

`Position #18`

`Estimated time: 54 seconds`

`Currently striking: Oliver`

Do not fill the waiting interface with unnecessary activities.

Participants should primarily watch the shared screen.

### 10.3 Preparation screen

When eligible, automatically transition to a preparation interface.

Example:

`Get ready!`

`Prepare your next strike`

`Stop the indicator in the green zone.`

Show the timing bar and the strike button prominently.

Avoid unnecessary confirmations after pressing the strike button.

### 10.4 Locked screen

After submitting the strike, show:

`Strike locked!`

`Your avatar will strike the barrel when it's your turn.`

Continue displaying the participant's current queue position.

When the participant is approaching the barrel, display:

`You're up next!`

`Watch the big screen.`

### 10.5 Completed strike

After the strike is performed, briefly show the result.

Example:

`POWERFUL HIT!`

`87% strike power`

`Your avatar is returning to the queue.`

Automatically return the mobile interface to its waiting state.

### 10.6 Personal statistics

Track and display:

- Number of completed strikes.
- Most recent strike power.
- Strongest strike.
- Average strike power.
- Total contribution to barrel destruction.
- Perfect hits.
- Awarded titles.

Keep the presentation compact.

Statistics must not become the main gameplay experience.

---

## 11. Barrel simulation and destruction

The barrel is the central shared game object.

It must visually deteriorate in a physically believable and satisfying manner.

Do not simply show a static barrel image until its health reaches zero.

### 11.1 Barrel components

Represent the barrel using individually renderable components.

The barrel should consist of approximately:

- 16 individual wooden staves or boards.
- A bottom section.
- Two metal bands.
- A hanging attachment.
- Candy inside the barrel.

The exact component count may be adjusted to achieve better visual results.

Each wooden board should be independently capable of:

- Showing cracks.
- Moving slightly out of position.
- Breaking.
- Detaching.
- Falling.
- Becoming debris on the ground.

### 11.2 Internal durability

The server maintains the authoritative damage model.

Participants must never receive the exact remaining barrel health or hidden destruction thresholds through public game-state messages.

Use an internal model that allows predictable progression through the major barrel destruction milestones while keeping the result uncertain for participants.

The exact implementation may use:

- Overall structural integrity.
- Individual component durability.
- Hidden destruction thresholds.
- A combination of these approaches.

The internal damage model must support consistent, deterministic decisions about which participant causes a milestone.

Do not rely on client-side physics to determine winners.

### 11.3 Visual deterioration

The barrel should gradually progress through visually distinguishable conditions.

Examples:

**Intact**

- All boards attached.
- Metal bands intact.
- Minimal visible damage.

**Lightly damaged**

- Small cracks.
- Minor wood particles.
- Slightly stronger swinging.

**Heavily damaged**

- Larger cracks.
- Visible gaps.
- Loose wooden components.
- Metal bands becoming unstable.

**Bottom destroyed**

- The bottom falls out.
- Candy spills onto the ground.
- The Cat Queen is crowned.
- Remaining boards continue hanging.

**Structural collapse**

- Individual boards progressively fall away.
- Metal bands loosen or detach.
- More of the barrel's interior becomes visible.

**Final board**

- Only one wooden board remains.
- The final board visibly swings or hangs from the structure.
- Anticipation builds naturally.

**Fully destroyed**

- The final board falls.
- The Cat King is crowned.
- Gameplay ends.

### 11.4 Damage animation

Every strike should cause a visible response.

Even if no new component breaks, the barrel should:

- Swing.
- Shake.
- Produce small impact particles.
- React proportionally to strike strength.

Strong strikes should feel substantially different from weak strikes.

Avoid having the barrel appear unchanged after multiple strikes.

### 11.5 Damage distribution and balance

Configure the barrel's initial durability according to the number of participants present when gameplay begins.

The default target game duration should be approximately 8–12 minutes for 30–40 active participants.

Use reasonable assumptions about:

- Average participant accuracy.
- Average strike duration.
- Expected damage per strike.
- Automatic weak strikes.
- Milestone timing.

Randomize hidden durability within a configurable range to prevent participants from knowing the exact destruction point.

Do not increase the existing barrel's health simply because new participants join.

Do not restore health during gameplay.

Allow the administrator to configure barrel durability before starting the game.

Implement a first-pass safety rule so that participants present when the game starts have an opportunity to complete at least one strike before the entire barrel can be destroyed, provided they remain eligible to play.

Participants joining late are not guaranteed a strike before the game ends.

The first-pass safety rule is not a global round and must not interrupt continuous queue progression.

---

## 12. Strike animations and presentation

Every completed strike must be a satisfying visual event.

### 12.1 Standard strike sequence

The normal sequence should last approximately 2.5–3 seconds.

Suggested sequence:

1. Current avatar moves into the striking position.
2. Avatar raises the bat.
3. Avatar performs an anticipation movement.
4. Avatar swings.
5. Bat contacts the barrel.
6. Impact effects are played.
7. Strike strength and result are revealed.
8. Any newly destroyed barrel components fall.
9. Avatar reacts.
10. Avatar begins returning to the queue.
11. Next avatar approaches.

Allow portions of this sequence to overlap with queue progression.

Do not unnecessarily extend every strike because of walking animations.

### 12.2 Weak strikes

Weak strikes should be humorous rather than frustrating.

Possible effects:

- Small barrel movement.
- Tiny impact particle.
- Quiet or comical impact sound.
- Disappointed character expression.
- Brief humorous impact text.

Examples:

`WEAK HIT`

`21% POWER`

`Was that a tap?`

### 12.3 Powerful strikes

Powerful strikes should include:

- Larger bat swing.
- Stronger impact sound.
- More wood particles.
- Stronger barrel movement.
- Brief screen shake.
- More enthusiastic avatar reactions.

### 12.4 Perfect strikes

Perfect strikes should feel special.

Possible effects:

- Brief slow motion.
- Dramatic anticipation.
- Strong impact flash.
- Larger screen shake.
- Distinct audio effect.
- Celebratory reaction from nearby avatars.

Display:

`PERFECT HIT!`

Avoid making perfect-hit animations excessively long.

### 12.5 Animation synchronization

The server must determine the result before the animation is presented.

The visual impact, component destruction, milestone announcements, and statistics reveal should occur at appropriate points in the animation timeline.

Do not visually reveal barrel damage before the bat makes contact.

---

## 13. Cat Queen and Cat King

The game has two distinct winners.

These titles are based exclusively on the strike that causes the relevant barrel destruction milestone.

They are independent of total accumulated damage or highest strike power.

Any participant may receive either title.

The same participant may receive both titles if they cause both milestones through separate qualifying strikes.

### 13.1 Cat Queen

The participant whose strike causes the bottom of the barrel to fall becomes the Cat Queen.

When this occurs:

- The bottom visibly detaches.
- Candy spills out.
- The game briefly celebrates the winner.
- Display the winner's name and avatar prominently.
- Play celebratory audio.
- Add a crown to the winner's avatar.
- Resume normal gameplay.

Example announcement:

`THE CAT QUEEN HAS BEEN CROWNED!`

`Congratulations, Emma!`

The crown should remain associated with the avatar for the remainder of the game.

The participant must continue circulating in the queue normally.

### 13.2 Cat King

The participant whose strike causes the final wooden board to fall becomes the Cat King.

When this occurs:

- The last board visibly detaches.
- The barrel's destruction is completed.
- Confetti fills the scene.
- The final winner is announced.
- Gameplay stops.
- The final celebration begins.

Example announcement:

`THE CAT KING HAS BEEN CROWNED!`

`Congratulations, Oliver!`

A single strike must not collapse the intact barrel and award both milestones simultaneously. Preserve a meaningful period of gameplay after the bottom falls.

### 13.3 Final celebration

Display an attractive winner screen or podium containing:

- Cat Queen avatar and name.
- Cat King avatar and name.
- Total number of participants.
- Total number of strikes.
- Strongest strike.
- Number of perfect hits.
- Game duration.

The two traditional titles must receive the greatest visual emphasis.

Other statistics are secondary achievements.

If the same participant wins both titles, present that outcome gracefully.

Keep the celebration visible until the administrator chooses another action.

---

## 14. Joining an ongoing game

Late joining is a core requirement.

Participants must be able to join while the game is already in progress.

The QR code must remain visible during normal gameplay.

When a new participant joins:

1. Their identity and avatar are registered.
2. They are added to the end of the logical queue.
3. Their avatar appears at the entrance.
4. Their avatar walks toward the end of the visible queue.
5. Their queue position becomes visible on their phone.
6. Existing participants maintain their relative queue order.

Do not:

- Restart gameplay.
- Reset the barrel.
- Restore barrel health.
- Interrupt the current strike.
- Rearrange existing participants.
- Introduce a new round.

If a participant joins after the Cat Queen has been crowned, they can still participate in the remainder of the game.

If a participant arrives after the barrel has been completely destroyed, show the current game results and allow them to wait for the next game.

---

## 15. Lobby and game lifecycle

Although gameplay is continuous, the application needs a lifecycle for managing individual games.

Use states equivalent to:

- Lobby
- Running
- Paused
- Finished

### 15.1 Lobby

Before starting, show:

- Game title.
- QR code.
- Join instructions.
- Number of joined participants.
- The intact barrel.
- All existing avatars.
- The forming queue.

Participants should see their avatars enter the world immediately upon joining.

The lobby should already feel alive.

Example text:

`Scan to join Barrel Bash`

`Create your character and get in line!`

The host starts the game using the administration interface.

### 15.2 Starting

When the host starts the game:

- Initialize the barrel's durability.
- Initialize gameplay statistics.
- Preserve joined participants and their avatars.
- Establish the starting queue order.
- Display a short introductory animation.
- Enable the initial preparation opportunities.
- Begin continuous gameplay.

The host may optionally shuffle the initial queue before starting.

### 15.3 Pausing

The administrator must be able to pause the game.

Pausing must prevent new strikes from being resolved.

If a strike animation is already in progress, pause at a safe boundary or handle its state consistently.

Preserve already prepared strikes.

Pause active challenge deadlines appropriately so participants are not penalized.

Show a clear paused indication on the shared screen and mobile devices.

### 15.4 Resuming

Resume from the existing game state.

Do not recreate the queue or reset damage.

### 15.5 Starting another game

After a game finishes, the administrator should be able to start another game.

Provide options to:

- Keep existing participants and avatars.
- Reset barrel damage.
- Reset game-specific statistics.
- Clear awarded titles.
- Shuffle the queue.
- Return to the lobby.

Participants should not need to scan the QR code again.

Also provide a separate administrative action to clear all participants and start a completely fresh session.

Require confirmation for destructive reset operations.

---

## 16. Administration interface

Build a practical and reliable administration interface.

The host should be able to operate it without needing to access a terminal, edit configuration files, or manipulate the database during the event.

### 16.1 Game controls

Include:

- Start game.
- Pause game.
- Resume game.
- Skip current participant.
- Reset barrel.
- Start another game.
- Return to lobby.
- End game manually.
- Clear all participants.

A manually ended game should be distinguished from a naturally completed game. Do not invent a Cat King if the final board was never destroyed.

### 16.2 Participant management

Display all participants with:

- Name.
- Avatar preview.
- Connection status.
- Queue position.
- Prepared strike status.
- Strike count.
- Average strike power.
- Last activity.

Allow administrators to:

- Remove participants.
- Rename inappropriate display names.
- Remove inactive participants.
- Skip a participant when necessary.
- Reorder the queue while the game is paused.
- Shuffle the queue before starting.

Administrative removal must immediately update the shared display and all relevant participant interfaces.

### 16.3 Configuration

Provide configurable settings for:

| Setting | Default |
|---|---:|
| Maximum participants | 60 |
| Target game duration | 10 minutes |
| Standard strike duration | 3 seconds |
| Preparation queue positions | 5 |
| Minimum strike power | 10% |
| Automatic strike power | 10% |
| Timing indicator speed | Balanced |
| Target zone width | Balanced |
| Critical hits | Enabled |
| Late joining | Enabled |
| Avatar editing | Enabled |
| Disconnect grace period | 60 seconds |
| Initial barrel durability | Automatic |
| Background music | Enabled |
| Sound effects | Enabled |
| Screen shake | Enabled |
| Public barrel health | Disabled |
| Language | English |

Allow manual adjustment of barrel durability before gameplay begins.

Settings that affect the damage model must not silently change the rules of an active game.

Clearly distinguish settings that can be changed immediately from those that take effect in the next game.

### 16.4 Host diagnostics

Display useful diagnostics:

- Server uptime.
- Connected socket count.
- Connected participant count.
- Disconnected participant count.
- Current game phase.
- Current queue length.
- Current strike state.
- Next scheduled gameplay action.
- Persistence status.
- Local network addresses.
- Current join URL.
- QR code preview.

Internal barrel durability and component state may be visible within a private administrator diagnostics section, but never on the shared display or participant interface.

---

## 17. Real-time networking

Use Socket.IO for communication between the server, mobile controllers, shared displays, and administration interfaces.

The server is authoritative.

Clients must not independently determine:

- Queue order.
- Current participant.
- Accepted strikes.
- Final damage.
- Barrel destruction.
- Milestone winners.
- Game completion.

### 17.1 Real-time updates

Synchronize:

- Participant joining and leaving.
- Avatar changes.
- Queue progression.
- Preparation eligibility.
- Strike submission acknowledgements.
- Current participant.
- Strike animation instructions.
- Barrel component changes.
- Milestone announcements.
- Game state changes.
- Connection status.

Use appropriate snapshots and incremental events.

Avoid broadcasting unnecessary state every animation frame.

Walking animations, particle effects, idle animations, timing indicators, and other visual interpolation must run locally on the relevant clients.

### 17.2 Timing challenge handling

The timing minigame must not be affected by ordinary network latency.

Do not send the moving indicator's position continuously over Socket.IO.

Instead:

1. The server creates a unique timing challenge.
2. The challenge defines indicator movement parameters.
3. The participant's device renders the movement locally.
4. Input timing is captured using a monotonic timer such as `performance.now()`.
5. The participant submits the challenge identifier and captured timing.
6. The server calculates the strike result from the challenge parameters.
7. The server validates and locks the result.

The server must verify:

- Participant identity.
- Challenge identity.
- Turn identity.
- Current game state.
- Preparation eligibility.
- Challenge expiration.
- Valid timing range.
- Whether the strike has already been submitted.

Do not accept arbitrary client-provided damage or strike power.

Use idempotent submission handling so retries caused by network problems do not create multiple strikes.

A modified browser client could still manipulate reported input timing. This is acceptable for a casual office game. Implement reasonable validation without introducing unnecessary anti-cheat infrastructure.

### 17.3 Public and private state

Maintain appropriate separation between public and private information.

Public state may contain:

- Participant names.
- Avatar configurations.
- Queue positions.
- Visual barrel component states.
- Current animation.
- Previously revealed strike results.
- Awarded titles.

Private state includes:

- Exact remaining barrel durability.
- Hidden destruction thresholds.
- Unrevealed strike results.
- Administrator credentials.
- Other participants' session tokens.

Do not include private state in general Socket.IO broadcasts.

---

## 18. Persistence and restart recovery

The game must survive browser refreshes, dropped connections, server restarts, and accidental application termination.

Use SQLite stored in a persistent local data directory.

### 18.1 Persisted state

Persist all state necessary to restore the current game, including:

- Game identifier.
- Game lifecycle state.
- Participants.
- Session identities.
- Avatar configurations.
- Queue order.
- Current participant.
- Prepared strikes.
- Resolved strikes.
- Strike statistics.
- Barrel durability.
- Barrel component states.
- Cat Queen identity.
- Cat King identity.
- Game settings.
- Important event timestamps.

Persist state changes transactionally where necessary.

A successfully acknowledged strike submission must not disappear after a restart.

### 18.2 Exactly-once gameplay effects

The transport may deliver duplicate messages.

Design strike resolution so the same logical strike cannot damage the barrel twice.

A server crash between damage calculation, persistence, and animation broadcasting must not cause:

- Duplicate damage.
- Duplicate winner announcements as new gameplay events.
- Lost statistics.
- Reordered participants.
- Multiple accepted strikes for the same turn.

Use unique identifiers and persisted resolution records.

Persist authoritative gameplay results before broadcasting their visual presentation.

### 18.3 Server restart

When the server restarts:

- Load the previous game state.
- Restore participants and avatars.
- Restore logical queue positions.
- Restore prepared strikes.
- Restore the barrel's damaged appearance.
- Restore awarded titles.
- Restore the appropriate game phase.

If the server crashed during an animation, recover from the last committed gameplay boundary.

An interrupted visual animation may be replayed or skipped to its resolved end state, but it must never apply damage again.

For safety during a live event, restore an interrupted running game into a paused state by default.

The administrator can then resume when the shared display and participants have reconnected.

Make automatic resumption configurable.

### 18.4 Display refresh

Refreshing `/display` must not restart the game.

The display receives the current snapshot and reconstructs:

- Environment.
- Avatars.
- Queue.
- Barrel damage.
- Fallen components.
- Awarded crowns.
- Current game status.

Gameplay must not depend on the display acknowledging animation completion.

If the display disconnects, the server remains the source of truth.

---

## 19. Participant identity and reconnection

Participants join without accounts.

Generate a unique participant identifier and a secure random session token.

Store the token locally in the participant's browser.

The token allows a participant to recover their existing session after:

- Browser refresh.
- Temporary network loss.
- Socket reconnection.
- Browser tab suspension.
- Server restart.

Do not identify participants using Socket.IO connection IDs or display names.

### 19.1 Temporary disconnection

When a participant disconnects:

- Mark them as disconnected.
- Retain their position during the configured grace period.
- Preserve their avatar.
- Preserve any accepted prepared strike.

If their turn arrives during this period, use their prepared strike if one exists. Otherwise, apply the normal automatic weak-strike behavior.

After the grace period expires, remove them from the active queue without deleting their saved identity or statistics.

### 19.2 Reconnection

If the participant reconnects before removal:

- Restore their existing state.
- Preserve their current queue position.

If they reconnect after removal:

- Restore their avatar and statistics.
- Place them at the back of the queue.
- Resume normal participation.

Do not create duplicate avatars or duplicate queue entries.

### 19.3 Multiple tabs

Handle a participant opening the game in multiple browser tabs.

All tabs should represent the same participant identity.

Prevent duplicate submissions and conflicting actions.

---

## 20. Local hosting and QR code

The application is intended to run on a single computer at an office event.

The host computer should be capable of running:

- Node.js server.
- SQLite database.
- Shared display in a fullscreen browser.
- Administration interface.

### 20.1 Local network access

Participants connect using a local network address such as:

`http://192.168.1.50:3000/join`

The actual address depends on the host computer's network configuration.

Automatically discover available network interfaces.

Display suitable IPv4 addresses in the administrator interface.

Allow the host to select or manually override the advertised join URL.

Do not blindly select a Docker, VPN, virtual adapter, or otherwise unreachable interface.

### 20.2 QR code

Generate the QR code locally based on the configured join URL.

Display it on the shared screen:

- Prominently in the lobby.
- In a smaller persistent position during gameplay.
- On the final results screen when appropriate.

Include readable supporting text:

`Scan to join`

Ensure the QR code has adequate contrast, resolution, and quiet-zone spacing for scanning from a distance.

Do not place animated content over the QR code.

### 20.3 Network requirements

Document that participant devices must be able to reach the host computer over the network.

Office guest networks may use client isolation or firewall rules that prevent this.

The application must support an approved separate local Wi-Fi network or router as an alternative.

Do not require port forwarding, public internet exposure, or a cloud tunnel.

Any optional remote access mechanism must be disabled by default.

Do not introduce mechanisms intended to bypass corporate network security policies.

### 20.4 Offline operation

Once installed and built, the complete game must work without an internet connection.

Test the application with external internet access disabled.

No essential functionality should depend on external fonts, analytics, APIs, audio resources, or CDN assets.

---

## 21. Audio design

Audio should contribute substantially to the atmosphere.

Include original or appropriately licensed locally stored sounds for:

- Background music.
- Participant joining.
- Preparation notifications.
- Bat swings.
- Weak impacts.
- Normal impacts.
- Powerful impacts.
- Perfect impacts.
- Wood cracking.
- Falling boards.
- Falling metal bands.
- Candy spilling.
- Audience cheering.
- Winner announcements.
- Final celebration.

Support independent volume controls for:

- Background music.
- Sound effects.
- Celebrations.

The shared screen is the primary audio source.

Mobile controllers should be silent by default to avoid 40 phones playing sounds simultaneously.

Allow optional mobile sound effects.

Handle browser autoplay restrictions gracefully.

Provide a clear host-controlled action to enable audio before starting the game if browser interaction is required.

Do not repeatedly attempt autoplay in a way that produces unnecessary errors.

---

## 22. Performance requirements

The application must remain responsive with 40 active participants.

Support at least 60 simultaneous connected participants.

Optimize the shared display for smooth animation.

Target approximately 60 FPS on a reasonable modern computer.

Use appropriate techniques such as:

- Texture atlases or cached graphical assets.
- Reusable character components.
- Efficient sprite rendering.
- Limited unnecessary React re-rendering.
- Object pooling for temporary particles where appropriate.
- Bounded debris counts.
- Efficient interpolation.
- Event-driven networking.

Do not send animation frame updates through the server.

The server should primarily process participant actions, authoritative game progression, persistence, and state synchronization.

Prevent memory leaks from:

- Repeated games.
- Avatar editing.
- Participant reconnections.
- Animation listeners.
- Accumulated particles.
- Socket event registrations.
- Expired timing challenges.

The application should be able to run continuously for an entire office event.

---

## 23. Accessibility and usability

The game should be usable by participants with varying technical ability.

Include:

- Clear instructions.
- Large buttons.
- Readable text.
- High contrast.
- Keyboard-compatible administrative controls.
- Appropriate focus management.
- Reduced-motion options where practical.
- Configurable screen shake.
- Configurable audio.

Do not communicate timing quality using color alone.

Distinguish the optimal timing region through markings, shapes, labels, or other visual indicators in addition to green coloring.

Do not use rapid flashing effects.

Ensure the participant interface remains usable when the browser's text size is increased.

The participant should not need to understand game internals to participate.

---

## 24. Security and input validation

Although the application is intended for a trusted office event, implement basic security correctly.

Validate all client inputs.

Protect against:

- Invalid participant identities.
- Duplicate strike submissions.
- Unauthorized administration actions.
- Arbitrary client-provided damage.
- Malformed avatar configurations.
- Excessively long display names.
- Cross-site scripting through display names.
- Unbounded socket messages.
- Excessive join requests.
- Invalid queue modifications.

Do not render participant-provided names as HTML.

Use server-side authorization for administrator actions rather than simply hiding controls in the frontend.

Keep participant and administrator tokens out of public state and logs.

Do not collect unnecessary personal information.

Avoid external telemetry, analytics, and tracking.

Document that local HTTP traffic is appropriate only within an approved, trusted event network. Support HTTPS configuration if needed without making it mandatory for the default local game.

---

## 25. Simulation and testing tools

Include a development-only or administrator-controlled simulation mode.

Testing this game manually with 40 physical phones would be impractical.

The simulation functionality should allow the host or developer to:

- Add simulated participants.
- Generate randomized avatars.
- Populate the queue with 10, 20, 40, or 60 participants.
- Automatically submit timing challenges.
- Simulate different accuracy distributions.
- Simulate missed submissions.
- Simulate late joining.
- Simulate disconnections.
- Accelerate gameplay.
- Trigger controlled strike strengths.
- Test the Cat Queen milestone.
- Test the Cat King milestone.
- Test restarting the server.

Simulated participants should use the same gameplay rules as real participants wherever possible.

Clearly distinguish simulated participants in the administration interface.

Disable unauthorized access to simulation controls.

Provide a quick way to populate a demo game with 40 distinctive costumed avatars.

The demo should make it possible to evaluate the complete visual experience using a single computer.

---

## 26. Automated testing

Implement automated tests for the critical game rules.

At minimum, test:

### Queue behavior

- Participants join at the back.
- The front participant receives the next turn.
- A completed participant returns to the back.
- Late joining does not reorder existing participants.
- Removed participants disappear from the active queue.
- Reconnecting participants recover correctly.
- Duplicate connections do not create duplicate participants.

### Strike preparation

- Only eligible participants receive active challenges.
- A participant receives only one accepted strike per turn.
- Refreshing does not permit a second attempt.
- Duplicate submissions are idempotent.
- Invalid or expired challenges are rejected.
- Missed submissions produce an automatic weak strike.
- Prepared strikes survive server restarts.

### Barrel destruction

- Valid strikes reduce durability.
- Damage cannot be applied twice.
- Visual component transitions correspond to authoritative state.
- The Cat Queen is assigned to the correct participant.
- The Cat King is assigned to the correct participant.
- Milestones cannot be awarded multiple times.
- The first-pass safety rule is respected.
- Gameplay ends only after the final board is destroyed or the host manually ends it.

### Persistence

- Queue state survives a restart.
- Avatar configurations survive a restart.
- Damage survives a restart.
- Prepared strikes survive a restart.
- Winner identities survive a restart.
- Interrupted animations cannot duplicate gameplay effects.

### Administration

- Unauthorized clients cannot invoke admin actions.
- Pause prevents additional strike resolution.
- Resume continues the existing game.
- Reset creates the correct new state.
- Starting another game can preserve participant identities.

### Browser and integration testing

Use automated browser tests where practical.

Test the participant interface, shared display, and administration interface together.

Run a realistic integration or load test involving at least 40 simulated Socket.IO clients.

---

## 27. Documentation and delivery

Provide a complete README containing:

- Project overview.
- System requirements.
- Dependency installation.
- Development commands.
- Production build commands.
- Local startup instructions.
- How to open the shared display.
- How to open the administration interface.
- How to connect mobile phones.
- How to select the advertised network address.
- Firewall troubleshooting.
- Office Wi-Fi client isolation troubleshooting.
- How to configure an approved dedicated Wi-Fi network.
- How to test the application offline.
- How to run a simulated 40-player game.
- How to back up the SQLite database.
- How to recover from a server restart.
- How to reset the application.
- How to run automated tests.

Provide an event-day checklist covering:

1. Connect the host computer to the shared screen.
2. Connect to the intended network.
3. Start the server.
4. Verify the advertised join address.
5. Test joining from an actual mobile phone.
6. Open the shared display in fullscreen.
7. Enable audio.
8. Open the administration interface.
9. Disable computer sleep.
10. Confirm persistent storage is working.
11. Test a simulated or small multiplayer game.
12. Reset to the real event lobby.

Provide convenient commands for common operations.

Avoid requiring the host to understand implementation details to operate the game.

---

## 28. Definition of done

The project is considered complete when the following scenario works from beginning to end.

The host starts the Node.js application on a local computer and opens the shared display.

A colorful Fastelavn environment appears, containing an intact hanging barrel, festive decoration, an entrance, and a visible QR code.

Participants scan the QR code with their phones.

Each participant enters a name, customizes a distinctive costumed avatar, and joins the queue.

Their avatars appear on the shared screen and walk into position.

The host starts the game.

Participants approaching the front of the queue receive a timing-based challenge on their phones.

They stop a moving indicator in the green zone to prepare their strike.

The result is locked and remains unrevealed.

Their avatars advance through the queue.

When each avatar reaches the barrel, it performs the prepared strike automatically.

The audience sees the strike strength revealed through animation, sound, text, particles, and the barrel's reaction.

The avatar then walks back to the end of the queue.

Other characters smoothly advance.

New participants can join while this is happening.

The game continues without global rounds or synchronized preparation phases.

The barrel develops cracks and progressively loses individual components.

Eventually, one participant knocks out the bottom. Candy spills onto the ground, and that participant is crowned Cat Queen.

The game continues.

Individual wooden boards subsequently fall away.

Eventually, the final board is knocked down. The responsible participant becomes Cat King.

A polished final celebration displays both winners and their customized avatars.

Throughout this experience:

- Approximately 40 phones can remain connected.
- Inactive participants do not block the queue.
- Participants can refresh their browsers.
- Participants can edit their avatars.
- Temporary connection losses are recoverable.
- The shared display can be refreshed.
- The server can be restarted without losing the game.
- No external internet services are required.
- All visible text is English.

The host can subsequently start another game without requiring everyone to reconnect.

---

## 29. Implementation priorities and autonomy

You are responsible for making reasonable implementation decisions independently.

Do not ask for approval of ordinary technical choices.

Prioritize implementation in this order:

1. Reliable authoritative game state and continuous queue behavior.
2. Complete participant joining and session recovery.
3. Timing-based strike preparation.
4. Barrel damage and winner determination.
5. Shared-screen game environment.
6. Customizable animated avatars.
7. Walking, striking, and destruction animations.
8. Administration functionality.
9. Persistence and restart recovery.
10. Audio and visual polish.
11. Simulation tools.
12. Automated testing and operational documentation.

Persistence and recovery must be integrated into the gameplay model from the beginning, even if the complete operational tooling is implemented later.

Do not treat the visual experience as an afterthought. A technically functional application with generic rectangles, circles, emoji characters, placeholder sprites, or a dashboard-style interface does not satisfy the requirements.

Create cohesive original graphical assets or use appropriately licensed assets that are bundled with the application.

Where graphical assets are procedurally generated, ensure they have sufficient detail, personality, and visual consistency to resemble a polished casual game.

Use the simulation mode to inspect the shared-screen experience with approximately 40 avatars.

Iterate on:

- Queue spacing.
- Character readability.
- Animation timing.
- Scene composition.
- Mobile usability.
- Barrel destruction progression.
- Visual feedback.
- Overall pacing.

Run the application, verify the critical workflows, execute the automated tests, and resolve discovered issues.

Do not merely describe how the application could be implemented.

**Build Barrel Bash as a complete, working, visually polished multiplayer party game ready to be used at a real office Fastelavn event.**