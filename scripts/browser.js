import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import jsQR from "jsqr";
import { PNG } from "pngjs";
import { wardrobe } from "../shared/game.js";
import { mkdirSync, writeFileSync } from "node:fs";
import { rehearsal, ask, client, until, wait } from "./rehearsal.js";
const env = await rehearsal(),
  useWebKit = process.env.MOBILE_ENGINE === "webkit",
  dir = useWebKit ? "test-results/webkit" : "test-results",
  errors = [],
  external = [],
  consoleErrors = [];
mkdirSync(dir, { recursive: true });
const playerName = "Mira Alexandra Fastelavn Hansen!";
assert.equal([...playerName].length, 32);
let browser, controllerBrowser, operator;
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
    headless: true,
    args: [
      "--disable-background-networking",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
      "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1",
    ],
  });
  controllerBrowser = useWebKit ? await webkit.launch() : browser;
  const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      serviceWorkers: "block",
    }),
    mobile = await controllerBrowser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
    });
  for (const context of [ctx, mobile]) {
    await context.route("**/*", (r) => {
      if (new URL(r.request().url()).origin !== env.url) {
        external.push(r.request().url());
        return r.abort();
      }
      return r.continue();
    });
    context.on("page", (p) => {
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("console", (m) => {
        if (m.type() === "error") consoleErrors.push(m.text());
      });
    });
  }
  const display = await ctx.newPage(),
    host = await ctx.newPage(),
    phone = await mobile.newPage();
  await phone.addInitScript(() => {
    Math.random = () => 0.9;
  });
  const snap = (p, name) =>
    p.screenshot({ path: dir + "/" + name + ".png", fullPage: true });
  const phonePageHeight = () =>
    phone.evaluate(() => ({
      page: document.documentElement.scrollHeight,
      viewport: window.innerHeight,
      overscroll: getComputedStyle(document.documentElement).overscrollBehaviorY,
    }));
  const assertPhoneFits = async (stage) => {
    const { page, viewport, overscroll } = await phonePageHeight();
    assert.ok(
      page <= viewport + 1,
      `${stage} should fit the phone viewport (${page}px page / ${viewport}px viewport)`,
    );
    assert.equal(overscroll, "none");
  };
  await Promise.all([
    display.goto(env.url + "/display"),
    host.goto(env.url + "/admin"),
    phone.goto(env.url + "/join"),
  ]);
  await display.getByText("Connected", { exact: true }).waitFor();
  assert.equal(
    await phone.getByRole("button", { name: "Enable audio" }).count(),
    0,
  );
  await display.getByText("Fastelavn", { exact: true }).waitFor();
  assert.match(await display.title(), /^Fastelavn/);
  await display.getByRole("button", { name: "Enable audio" }).click();
  await display.getByRole("button", { name: "Mute audio" }).waitFor();
  await display.evaluate(() => document.fonts.ready);
  await wait(300);
  const address = display.locator(".join-url");
  await address.waitFor();
  assert.equal(await address.textContent(), env.url + "/join");
  assert.equal(
    await address.evaluate((e) => getComputedStyle(e).whiteSpace),
    "nowrap",
  );
  assert.equal(
    await address.evaluate((e) => e.scrollWidth <= e.clientWidth),
    true,
  );
  await snap(display, "01-lobby");
  const pass = PNG.sync.read(await display.locator(".join-pass").screenshot());
  assert.equal(
    jsQR(new Uint8ClampedArray(pass.data), pass.width, pass.height)?.data,
    env.url + "/join",
  );
  await snap(phone, "02-costume-booth");
  const boothHeight = await phonePageHeight();
  assert.ok(
    boothHeight.page > boothHeight.viewport,
    "The costume booth should remain vertically scrollable when its choices exceed the viewport.",
  );
  await host.getByLabel("Administrator PIN").fill(env.pin);
  await host.getByRole("button", { name: "Open host desk" }).click();
  await host.getByRole("heading", { name: "Game controls" }).waitFor();
  await phone.getByLabel("Display name", { exact: true }).fill(playerName);
  assert.equal(
    await phone
      .getByLabel("Display name", { exact: true })
      .evaluate((e) => getComputedStyle(e).fontSize),
    "16px",
  );
  const initialSelections = phone.locator(".category-grid .category small");
  for (const [index, [category, options]] of Object.entries(
    wardrobe,
  ).entries()) {
    assert.equal(
      await initialSelections.nth(index).textContent(),
      options[Math.floor(0.9 * options.length)],
      `The initial ${category} selection should be randomized.`,
    );
  }
  await phone.locator(".category-grid .category").nth(5).click();
  await phone.getByRole("button", { name: "Astronaut", exact: true }).click();
  await phone.locator(".category-grid .category").nth(4).click();
  await phone.getByRole("button", { name: "Wizard", exact: true }).click();
  await phone
    .getByRole("button", { name: "Outfit Astronaut", exact: true })
    .waitFor();
  await phone
    .getByRole("button", { name: "Join the queue", exact: true })
    .click();
  await phone.getByRole("heading", { name: "You’re in the queue!" }).waitFor();
  await assertPhoneFits("Queue pass");
  await phone.waitForFunction(() => {
    const heading = document.querySelector(".player-heading .fit-name");
    const text = heading?.firstElementChild;
    return (
      text &&
      getComputedStyle(text).whiteSpace === "nowrap" &&
      text.getBoundingClientRect().width <= heading.clientWidth + 1 &&
      parseFloat(getComputedStyle(text).fontSize) <
        parseFloat(getComputedStyle(heading).fontSize)
    );
  });
  operator = await client(env.url);
  let world, desk;
  operator.on("world", (s) => (world = s));
  operator.on("host", (s) => (desk = s));
  await ask(operator, "login", { pin: env.pin });
  await host.getByRole("button", { name: "Rehearsal", exact: true }).click();
  await host.getByRole("button", { name: "Add 40 players" }).click();
  await until(() => world?.queue.length === 41);
  await host.getByRole("button", { name: "Settings", exact: true }).click();
  await host
    .getByLabel("Barrel durability (0 = automatic)", { exact: true })
    .fill("1100");
  await host.getByRole("button", { name: "Save settings" }).click();
  await display.setViewportSize({ width: 1920, height: 1080 });
  await host.getByRole("button", { name: "Game", exact: true }).click();
  const theme = host.getByLabel("Festival theme", { exact: true });
  assert.equal(await theme.inputValue(), "open-finance-mastercard");
  for (const value of ["classic", "open-finance", "open-finance-mastercard"]) {
    await theme.selectOption(value);
    const selector = `html[data-theme="${value}"]`;
    await Promise.all(
      [display, phone, host].map((page) =>
        page.locator(selector).waitFor({ state: "attached" }),
      ),
    );
    await display.reload();
    await display.locator(selector).waitFor({ state: "attached" });
    await snap(display, `03-${value}-display`);
    await snap(phone, `03-${value}-phone`);
  }
  await theme.selectOption("open-finance-mastercard");
  await display
    .locator('html[data-theme="open-finance-mastercard"]')
    .waitFor({ state: "attached" });
  await wait(5000);
  await snap(display, "03-costumed-queue");
  await display.bringToFront();
  const fps = await display.evaluate(
    () =>
      new Promise((res) => {
        let samples = [];
        function frame(ts) {
          samples.push(ts);
          if (samples.length === 90) res(89000 / (ts - samples[0]));
          else requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      }),
  );
  await host.getByRole("button", { name: "Game", exact: true }).click();
  await host.getByText("Barrel condition", { exact: true }).waitFor();
  assert.equal(
    await host
      .getByRole("progressbar", { name: "Barrel durability remaining" })
      .getAttribute("aria-valuenow"),
    "100",
  );
  await snap(host, "04-host-desk");
  await host.getByRole("button", { name: "Start game", exact: true }).click();
  await phone.getByText(/within 3 seconds of reaching the barrel/).waitFor();
  await until(() => world?.actor?.id === world?.queue?.[0], 10000);
  const turnTimer = phone.getByRole("timer", {
    name: "Your turn countdown",
  });
  await turnTimer.waitFor();
  await assertPhoneFits("Strike countdown");
  const firstCountdown = Number(
    await turnTimer.getAttribute("data-remaining-ms"),
  );
  assert.ok(firstCountdown > 2000 && firstCountdown <= 3000);
  const strikeButton = phone.getByRole("button", {
    name: "STRIKE!",
    exact: true,
  });
  assert.equal(
    await phone.getByRole("button", { name: "Start timing" }).count(),
    0,
  );
  const timingLayout = () =>
    phone.evaluate(() =>
      [
        document.querySelector(".timing .meter"),
        document.querySelector(".timing .btn.primary"),
      ].map((element) => element.getBoundingClientRect().top),
    );
  const layoutBefore = await timingLayout();
  const markerBefore = await phone.locator(".timing .meter i").evaluate((e) =>
    parseFloat(e.style.left),
  );
  await wait(450);
  const secondCountdown = Number(
    await turnTimer.getAttribute("data-remaining-ms"),
  );
  assert.ok(secondCountdown < firstCountdown);
  const markerAfter = await phone.locator(".timing .meter i").evaluate((e) =>
    parseFloat(e.style.left),
  );
  assert.notEqual(
    markerAfter,
    markerBefore,
    "The strike marker starts automatically.",
  );
  const layoutAfter = await timingLayout();
  assert.deepEqual(
    layoutAfter,
    layoutBefore,
    "Countdown updates must not move the meter or strike button.",
  );
  await snap(phone, "05-timing");
  await strikeButton.click();
  await phone.getByRole("heading", { name: "Strike locked!" }).waitFor();
  await host.getByRole("button", { name: "Pause game" }).click();
  await phone.getByRole("heading", { name: "Game paused" }).waitFor();
  await host.getByText("Countdown paused").waitFor();
  await host.getByLabel("Set durability (%)").fill("50");
  await host.getByRole("button", { name: "Update", exact: true }).click();
  await host
    .getByRole("progressbar", { name: "Barrel durability remaining" })
    .waitFor();
  await until(() => desk.damage === desk.max * 0.5);
  await host.waitForFunction(
    () =>
      document
        .querySelector('[aria-label="Barrel durability remaining"]')
        ?.getAttribute("aria-valuenow") === "50",
  );
  await phone.reload();
  await phone.getByRole("heading", { name: "Game paused" }).waitFor();
  await phone.getByRole("button", { name: "Edit avatar" }).click();
  await phone.getByRole("button", { name: "Pirate", exact: true }).click();
  await phone.getByRole("button", { name: "Save character" }).click();
  await until(() =>
    desk.people.some(
      (p) => p.name === playerName && p.prepared && p.avatar.hat === 1,
    ),
  );
  const other = await mobile.newPage();
  await other.goto(env.url + "/join");
  await other.getByRole("heading", { name: playerName, exact: true }).waitFor();
  await other.close();
  assert.equal(world.queue.length, 41);
  await host.getByRole("button", { name: "Resume game", exact: true }).click();
  await until(() => world.hits >= 1);
  await snap(display, "06-impact");
  await display.reload();
  await display.getByText("Game live", { exact: true }).waitFor();
  await ask(operator, "admin", { action: "rate", value: 12 });
  await until(() => world.hits >= 3, 30000);
  await host.getByText("Based on play so far").waitFor();
  await until(() => world.queen, 30000);
  const queenName = world.people[world.queen].name;
  const queenBadge = display.getByLabel("Cat Queen", { exact: true });
  await queenBadge.getByText(queenName, { exact: true }).waitFor();
  await until(() => world.phase === "Finished", 42000);
  await display
    .getByRole("heading", { name: "The crowns are yours!" })
    .waitFor();
  const kingName = world.people[world.king].name;
  const kingBadge = display.getByLabel("Cat King", { exact: true });
  await kingBadge.getByText(kingName, { exact: true }).waitFor();
  await wait(4000);
  await kingBadge.getByText(kingName, { exact: true }).waitFor();
  await display.reload();
  await display
    .getByLabel("Cat King", { exact: true })
    .getByText(kingName, { exact: true })
    .waitFor();
  await display
    .getByLabel("Cat Queen", { exact: true })
    .getByText(queenName, { exact: true })
    .waitFor();
  await snap(display, "07-crowns");
  await snap(phone, "08-results");
  await assertPhoneFits("Festival results");
  assert.ok(world.king);
  await host.getByRole("button", { name: "Network", exact: true }).click();
  await snap(host, "09-network");
  const stats = {
    mobileEngine: useWebKit ? "WebKit" : "Chromium",
    qrDecodedFromScreen: true,
    peakPlayers: 41,
    strikes: world.hits,
    sharedDisplayFps: Math.round(fps * 10) / 10,
    externalRequests: external,
    pageErrors: errors,
    consoleErrors,
  };
  for (const [width, height] of [
    [1920, 1080],
    [2560, 1440],
    [3840, 2160],
    [2560, 1080],
  ]) {
    await display.setViewportSize({ width, height });
    await wait(160);
    assert.equal(
      await display.evaluate(() => document.documentElement.scrollHeight),
      height,
    );
    assert.ok(
      await display
        .locator(".world > canvas[aria-label]")
        .evaluate((e) => Math.abs(e.width / e.height - 1400 / 650) < 0.005),
    );
  }
  await ask(operator, "admin", { action: "reset", keep: true, confirm: true });
  await phone.getByRole("heading", { name: "You’re in the queue!" }).waitFor();
  await until(() => world.phase === "Lobby");
  assert.equal(world.queue.length, 41);
  assert.equal(
    await display.getByLabel("Cat King", { exact: true }).count(),
    0,
  );
  assert.equal(
    await display.getByLabel("Cat Queen", { exact: true }).count(),
    0,
  );
  await ask(operator, "admin", { action: "reset", keep: false, confirm: true });
  await phone
    .getByRole("heading", { name: "Create your character." })
    .waitFor();
  await until(() => world.queue.length === 0);
  const nameInput = phone.getByLabel("Display name", { exact: true });
  assert.equal(await nameInput.inputValue(), playerName);
  await phone.reload();
  assert.equal(await nameInput.inputValue(), playerName);
  await phone
    .getByRole("button", { name: "Join the queue", exact: true })
    .click();
  await phone.getByRole("heading", { name: "You’re in the queue!" }).waitFor();
  await until(() => world.queue.length === 1);
  assert.equal(world.people[world.queue[0]].name, playerName);
  await host.getByRole("button", { name: "Game", exact: true }).click();
  await host
    .getByLabel("Festival theme", { exact: true })
    .selectOption("open-finance");
  await display.locator('html[data-theme="open-finance"]').waitFor();
  await snap(host, "10-host-full-reset");
  host.once("dialog", (dialog) => dialog.accept());
  await host.getByRole("button", { name: "Reset everything", exact: true }).click();
  await phone.getByRole("heading", { name: "Create your character." }).waitFor();
  await until(() => world.queue.length === 0);
  await host
    .getByLabel("Festival theme", { exact: true })
    .waitFor({ state: "visible" });
  assert.equal(
    await host.getByLabel("Festival theme", { exact: true }).inputValue(),
    "open-finance-mastercard",
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  assert.deepEqual(consoleErrors, []);
  writeFileSync(dir + "/browser-summary.json", JSON.stringify(stats, null, 2));
  console.log(JSON.stringify(stats, null, 2));
} finally {
  operator?.disconnect();
  if (controllerBrowser && controllerBrowser !== browser)
    await controllerBrowser.close();
  await browser?.close();
  await env.close();
}
