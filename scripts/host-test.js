import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { PNG } from "pngjs";
import jsQR from "jsqr";
import { io } from "socket.io-client";
import assert from "node:assert/strict";
import { defaultAvatar } from "../shared/game.js";
const key = "host-key-test-123456",
  pin = "1234";
const listener = createServer();
listener.listen(0, "127.0.0.1");
await once(listener, "listening");
const port = listener.address().port;
await new Promise((resolve) => listener.close(resolve));
const url = "http://127.0.0.1:" + port;
const startRelay = () =>
  spawn(process.execPath, ["server/relay.js"], {
    env: { ...process.env, PORT: String(port), RELAY_HOST_KEY: key },
    stdio: ["ignore", "pipe", "pipe"],
  });
let relay = startRelay();
let browser,
  sockets = [];
const call = (s, event, data) =>
  new Promise((resolve, reject) =>
    s
      .timeout(5000)
      .emit(event, data, (e, r) =>
        e || !r?.ok ? reject(Error(r?.error || String(e))) : resolve(r),
      ),
  );
const wait = async (f) => {
  for (let i = 0; i < 600; i++) {
    if (f()) return;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw Error("Timed out");
};
try {
  await once(relay.stdout, "data");
  const stranger = io(url, { forceNew: true });
  sockets.push(stranger);
  await once(stranger, "connect");
  await assert.rejects(
    call(stranger, "host-register", { key: "wrong-key" }),
    /Incorrect host key/,
  );
  await assert.rejects(
    call(stranger, "join", { name: "Too early", avatar: defaultAvatar }),
    /host is offline/i,
  );
  stranger.disconnect();
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const context = await browser.newContext(),
    host = await context.newPage();
  const pageErrors = [];
  context.on("page", (page) =>
    page.on("pageerror", (error) => pageErrors.push(error.message)),
  );
  host.on("pageerror", (error) => pageErrors.push(error.message));
  // Simulate intensive background-tab throttling without waiting five minutes.
  await host.addInitScript(() => {
    const original = window.setInterval;
    window.setInterval = (callback, delay, ...args) =>
      original(callback, delay === 35 ? 60000 : delay, ...args);
  });
  await host.goto(url + "/host#key=" + key);
  assert.equal(await host.getByLabel("Relay host key").count(), 0);
  assert.equal(await host.getByLabel("Admin PIN").inputValue(), "1234");
  await host.getByRole("button", { name: "Start hosting" }).click();
  await host.getByText("Hosting is active.", { exact: false }).waitFor();
  await host.screenshot({
    path: "test-results/browser-host.png",
    fullPage: true,
  });
  const hostDesk = await context.newPage();
  await hostDesk.goto(url + "/admin");
  await hostDesk.getByLabel("Administrator PIN").fill(pin);
  await hostDesk.getByRole("button", { name: "Open host desk" }).click();
  await hostDesk.getByText("Barrel condition").waitFor();

  let world;
  const admin = io(url, { forceNew: true });
  sockets.push(admin);
  await once(admin, "connect");
  admin.on("world", (w) => (world = w));
  await call(admin, "login", { pin });
  const phoneContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const phone = await phoneContext.newPage();
  const display = await context.newPage();
  await Promise.all([
    phone.goto(url + "/join"),
    display.goto(url + "/display"),
  ]);
  await phone.getByLabel("Display name", { exact: true }).fill("Real player");
  await phone
    .getByRole("button", { name: "Join the queue", exact: true })
    .click();
  await phone.getByRole("heading", { name: "You’re in the queue!" }).waitFor();
  const participantToken = await phone.evaluate(() =>
    localStorage.getItem("bb.session"),
  );
  await display.locator(".join-pass img").waitFor();
  await display.waitForFunction(() =>
    document.querySelector(".join-pass img")?.src.startsWith("data:image/"),
  );
  const image = PNG.sync.read(await display.locator(".join-pass").screenshot());
  assert.equal(
    jsQR(new Uint8ClampedArray(image.data), image.width, image.height)?.data,
    url + "/join",
  );
  await assert.rejects(
    call(admin, "admin", { action: "url", url: "javascript:alert(1)" }),
  );

  const participants = await Promise.all(
    Array.from({ length: 59 }, async (_, i) => {
      const s = io(url, { forceNew: true });
      sockets.push(s);
      await once(s, "connect");
      let me;
      s.on("me", (v) => (me = v));
      const joined = await call(s, "join", {
        name: "🦊".repeat(18) + String(i).padStart(2, "0"),
        avatar: defaultAvatar,
      });
      return {
        s,
        joined,
        get me() {
          return me;
        },
      };
    }),
  );
  await wait(() => world?.queue.length === 60);
  assert.ok(Buffer.byteLength(JSON.stringify(world)) > 16384);
  assert.ok(!JSON.stringify(world).includes(participants[0].joined.token));
  await assert.rejects(
    call(participants[0].s, "admin", { action: "pause" }),
    /Host access/,
  );

  await call(admin, "admin", { action: "start" });
  await wait(() => participants.some((p) => p.me?.c));
  const p = participants.find((p) => p.me?.c),
    c = p.me.c;
  await call(p.s, "begin", { challenge: c.id, turn: c.turn });
  await call(p.s, "strike", { challenge: c.id, turn: c.turn, elapsed: 0 });
  await wait(() => p.me?.locked);
  // A background-throttled host must still advance a turn.
  await wait(() => world?.hits >= 1);
  // Prepare another strike so recovery verifies an unresolved lock.
  const next = participants.find(
    (player) => player.me?.c && player.me.id !== p.me.id,
  );
  if (next) {
    const challenge = next.me.c;
    await call(next.s, "begin", {
      challenge: challenge.id,
      turn: challenge.turn,
    });
    await call(next.s, "strike", {
      challenge: challenge.id,
      turn: challenge.turn,
      elapsed: 0,
    });
    await wait(() => next.me?.locked);
  }
  await host.reload();
  assert.equal(await host.getByLabel("Relay host key").count(), 0);
  await host.getByRole("button", { name: "Start hosting" }).click();
  await host.getByText("Hosting is active.", { exact: false }).waitFor();
  await wait(() => world?.phase === "Paused");
  const saved = await host.evaluate(() =>
    JSON.parse(localStorage.getItem("fastelavn.host.game.v1")),
  );
  assert.equal(saved.phase, "Paused");
  assert.equal(saved.queue.length, 60);
  if (next) assert.ok(saved.people[next.joined.id].locked);
  await phone.getByRole("heading", { name: "Game paused" }).waitFor();
  assert.equal(
    await phone.evaluate(() => localStorage.getItem("bb.session")),
    participantToken,
  );
  assert.equal(
    await phone.locator(".player-heading h1").innerText(),
    "Real player",
  );
  assert.equal(
    (await display.getByText("Game paused", { exact: true }).count()) > 0,
    true,
  );
  const relayExit = once(relay, "exit");
  relay.kill("SIGTERM");
  await relayExit;
  await host.getByText("Relay disconnected.", { exact: false }).waitFor();
  relay = startRelay();
  await once(relay.stdout, "data");
  await host
    .getByText("Hosting is active.", { exact: false })
    .waitFor({ timeout: 15000 });
  await phone.getByRole("heading", { name: "Game paused" }).waitFor();
  await wait(() => admin.connected);
  await call(admin, "login", { pin });
  await call(admin, "admin", { action: "durability", percent: 0 });
  await call(admin, "admin", { action: "rate", value: 30 });
  await call(admin, "admin", { action: "resume" });
  await wait(() => world?.phase === "Running");
  await wait(() => world?.phase === "Finished");
  assert.ok(world.queen && world.king);
  assert.ok(world.hits >= 60);
  assert.deepEqual(pageErrors, []);
  await phoneContext.close();
  console.log(
    "Host browser advanced with throttled timers and recovered a 60-player queue after refresh.",
  );
} finally {
  sockets.forEach((s) => s.disconnect());
  await browser?.close();
  const exit = once(relay, "exit");
  relay.kill();
  await exit;
}
