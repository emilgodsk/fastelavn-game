import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import { Game } from "../server/engine.js";
import { admin } from "../shared/admin.js";
import {
  defaultAvatar,
  randomAvatar,
  indicator,
  defaults,
} from "../shared/game.js";

const zero = 1700000000000;
function game(t) {
  const g = new Game(":memory:", zero);
  t.after(() => g.close());
  return g;
}
function join(g, name = "Alma") {
  return g.join(name, { ...defaultAvatar }, zero);
}
function hit(g, now = zero + 10000) {
  const id = g.s.queue[0];
  return g.resolve(id, g.s.people[id].turn, now);
}
function lock(g, id, elapsed = 80, now = zero + 2000) {
  const { c, turn } = g.mine(id);
  g.begin(id, c.id, turn, now);
  g.submit(id, c.id, turn, elapsed, now + elapsed);
  return c;
}
test("Continuous FIFO, late join, skip and removal preserve relative order", (t) => {
  const g = game(t),
    a = join(g),
    b = join(g),
    c = join(g);
  g.start(zero);
  const max = g.s.max;
  const d = join(g);
  assert.equal(g.s.max, max);
  assert.deepEqual(g.s.queue, [a.id, b.id, c.id, d.id]);
  hit(g);
  assert.deepEqual(g.s.queue, [b.id, c.id, d.id, a.id]);
  g.skip(c.id);
  assert.deepEqual(g.s.queue, [b.id, d.id, a.id, c.id]);
  g.remove(d.id);
  assert.deepEqual(g.s.queue, [b.id, a.id, c.id]);
  assert.throws(() => g.connect(d.token));
  assert.throws(() => g.resolve(c.id, g.s.people[c.id].turn));
});
test("Recovery within and after grace and multiple connections share an identity", (t) => {
  const g = game(t),
    a = join(g),
    b = join(g);
  g.disconnect(a.id, zero);
  g.tick(zero + 55000);
  assert.equal(g.connect(a.token, zero + 56000), a.id);
  g.connect(a.token, zero + 56001);
  assert.deepEqual(g.s.queue, [a.id, b.id]);
  g.disconnect(a.id, zero + 57000);
  g.tick(zero + 118000);
  assert.deepEqual(g.s.queue, [b.id]);
  g.connect(a.token, zero + 119000);
  assert.deepEqual(g.s.queue, [b.id, a.id]);
});
test("Eligibility, one attempt, locked result privacy, invalid timing and expiration", (t) => {
  const g = game(t);
  g.settings({ window: 2 });
  const [a, b, c] = [join(g), join(g), join(g)];
  g.start(zero);
  assert.equal(g.mine(c.id).c, null);
  assert.throws(() => g.begin(c.id, "fake", "fake", zero));
  const ca = g.mine(a.id).c;
  assert.throws(() => g.submit(a.id, ca.id, ca.turn, 0, zero));
  g.begin(a.id, ca.id, ca.turn, zero);
  for (const n of [-1, NaN, Infinity, 2000])
    assert.throws(() => g.submit(a.id, ca.id, ca.turn, n, zero));
  assert.throws(() => g.submit(a.id, ca.id, "old", 25, zero));
  assert.throws(() => g.submit(a.id, ca.id, ca.turn, 4, ca.expires + 1));
  lock(g, a.id);
  const stored = g.s.people[a.id].locked.power;
  g.submit(a.id, ca.id, ca.turn, 900, zero + 4000);
  g.connect(a.token);
  assert.equal(g.s.people[a.id].locked.power, stored);
  assert.throws(() => g.begin(a.id, ca.id, ca.turn, zero));
  assert.equal(g.mine(a.id).c, null);
  const snapshot = JSON.stringify(g.public());
  for (const k of [
    '"token"',
    '"max"',
    '"damage"',
    '"locked"',
    '"resolutions"',
    '"power"',
    '"started":null',
  ])
    assert.ok(!snapshot.includes(k));
  hit(g);
  assert.equal(g.s.event.power, stored);
  assert.ok(g.mine(c.id).c);
  assert.equal(g.s.queue[0], b.id);
});
test("An edit retains position, turn, locked strike and statistics", (t) => {
  const g = game(t),
    p = join(g);
  g.start(zero);
  lock(g, p.id);
  const turn = g.mine(p.id).turn;
  const avatar = randomAvatar();
  g.edit(p.id, "Nova", avatar);
  assert.deepEqual(g.mine(p.id).avatar, avatar);
  assert.equal(g.mine(p.id).turn, turn);
  assert.equal(g.mine(p.id).locked, true);
  assert.equal(g.s.queue[0], p.id);
  hit(g);
  assert.equal(g.mine(p.id).stats.count, 1);
});
test("An unprepared player gets three seconds at the barrel before an automatic hit", (t) => {
  const g = game(t);
  const a = join(g);
  g.start(zero);
  const atBarrel = g.s.next;
  assert.equal(g.contactEstimate(), atBarrel + 3000);
  g.tick(atBarrel - 1);
  assert.equal(g.s.actor, null);
  g.tick(atBarrel);
  const { c, turn } = g.mine(a.id);
  g.begin(a.id, c.id, turn, atBarrel);
  assert.equal(g.s.actor.id, a.id);
  assert.equal(g.s.actor.contact, atBarrel + 3000);
  g.tick(atBarrel + 2999);
  assert.equal(g.s.hits, 0);
  assert.throws(
    () => g.submit(a.id, c.id, turn, 3000, atBarrel + 3000),
    /window has closed/,
  );
  g.tick(atBarrel + 3000);
  assert.equal(g.s.event.auto, true);
  assert.equal(g.s.event.power, 10);
});

test("Milestones are independent, unique, first-pass protected and exactly once", (t) => {
  const g = game(t);
  g.settings({ durability: 5 });
  const ids = Array.from({ length: 40 }, () => join(g).id);
  g.start(zero);
  const ev = [];
  let seenFinal = false;
  for (let i = 0; i < 40; i++) {
    const id = g.s.queue[0],
      turn = g.mine(id).turn;
    assert.equal(id, ids[i]);
    const prev = g.s.boards;
    hit(g, zero + i * 3000);
    assert.ok(g.s.boards <= prev);
    if (g.s.boards === 1) seenFinal = true;
    if (g.s.event.title) ev.push(g.s.event);
    const damage = g.s.damage;
    assert.equal(g.resolve(id, turn), false);
    assert.equal(g.s.damage, damage);
    if (i < 39) assert.equal(g.s.phase, "Running");
  }
  assert.ok(seenFinal);
  assert.equal(g.s.boards, 0);
  assert.equal(g.s.phase, "Finished");
  assert.equal(g.s.hits, 40);
  assert.deepEqual(
    ev.map((e) => e.title),
    ["Cat Queen", "Cat King"],
  );
  assert.equal(g.s.queen, ids[0]);
  assert.equal(g.s.king, ids[39]);
  assert.equal(g.s.manual, false);
  assert.equal(g.public().total, 40);
});
test("Pause freezes contact and challenge deadlines, resume restores them", (t) => {
  const g = game(t),
    a = join(g),
    b = join(g);
  g.start(zero);
  lock(g, a.id);
  const c = g.mine(b.id).c,
    start = c.issued;
  g.begin(b.id, c.id, c.turn, zero + 1200);
  g.tick(zero + 3000);
  const contact = g.s.actor.contact;
  g.pause(zero + 3100);
  g.tick(zero + 90000);
  assert.equal(g.s.hits, 0);
  assert.throws(() => hit(g));
  g.resume(zero + 93100);
  assert.equal(c.issued, start + 90000);
  assert.equal(c.started, zero + 91200);
  assert.equal(g.s.actor.contact, contact + 90000);
  g.tick(contact + 90000);
  assert.equal(g.s.hits, 1);
  assert.equal(g.s.queue[0], b.id);
});
test("Manual end, retained reset, shuffled lobby and clean reset", (t) => {
  const g = game(t),
    a = join(g),
    b = join(g);
  g.start(zero);
  g.pause(zero + 5);
  g.reorder(a.id, 1);
  assert.equal(g.s.queue[0], b.id);
  g.resume(zero + 15);
  hit(g);
  g.end();
  assert.equal(g.s.manual, true);
  assert.equal(g.s.king, null);
  const id = g.s.id;
  g.reset(true, true);
  assert.notEqual(id, g.s.id);
  assert.equal(g.s.phase, "Lobby");
  assert.deepEqual(new Set(g.s.queue), new Set([a.id, b.id]));
  assert.equal(g.mine(b.id).stats.count, 0);
  assert.equal(g.connect(a.token), a.id);
  g.reset(false);
  assert.equal(g.s.queue.length, 0);
  assert.throws(() => g.connect(a.token));
});
test("Full reset clears all players and restores default settings", (t) => {
  const g = game(t),
    a = join(g),
    b = join(g);
  g.settings({ theme: "open-finance-mastercard", grace: 6, capacity: 80 });
  g.s.joinUrl = "https://event.example/join";
  g.start(zero);
  hit(g);
  assert.throws(
    () => admin(g, { action: "reset", keep: false, resetSettings: true }),
    /Confirm the new lobby/,
  );
  assert.throws(
    () =>
      admin(g, {
        action: "reset",
        confirm: true,
        keep: true,
        resetSettings: true,
      }),
    /must clear all players/,
  );
  admin(g, {
    action: "reset",
    confirm: true,
    keep: false,
    resetSettings: true,
  });
  assert.equal(g.s.phase, "Lobby");
  assert.deepEqual(g.s.queue, []);
  assert.deepEqual(g.s.people, {});
  assert.deepEqual(g.s.settings, defaults);
  assert.deepEqual(g.s.rules, defaults);
  assert.equal(g.s.hits, 0);
  assert.equal(g.s.damage, 0);
  assert.equal(g.s.king, null);
  assert.equal(g.s.queen, null);
  assert.equal(g.s.joinUrl, "https://event.example/join");
  assert.throws(() => g.connect(a.token));
  assert.throws(() => g.connect(b.token));
});
test("SQLite restart restores queue, costumes, locked turns and committed crowns", (t) => {
  const dir = mkdtempSync(path(tmpdir(), "barrel-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path(dir, "game.sqlite");
  let g = new Game(file, zero);
  const a = join(g),
    b = join(g);
  g.settings({ durability: 15 });
  g.start(zero);
  hit(g, zero + 1000);
  lock(g, b.id);
  g.tick(zero + 4300);
  const before = structuredClone(g.s);
  g.save(zero + 4350);
  g.close();
  g = new Game(file, zero + 64050);
  assert.equal(g.s.phase, "Paused");
  assert.equal(g.s.damage, before.damage);
  assert.deepEqual(g.s.queue, before.queue);
  assert.equal(g.s.queen, a.id);
  assert.deepEqual(g.mine(b.id).avatar, defaultAvatar);
  assert.deepEqual(g.s.people[b.id].locked, before.people[b.id].locked);
  assert.equal(g.resolve(a.id, before.event.key), false);
  g.connect(b.token, zero + 64050);
  g.resume(zero + 64050);
  g.tick(g.s.actor.contact);
  assert.equal(g.s.hits, 2);
  while (!g.s.king) hit(g);
  const king = g.s.king;
  g.save();
  g.close();
  g = new Game(file);
  assert.equal(g.s.king, king);
  assert.equal(g.s.phase, "Finished");
  g.close();
});
test("Validation and live versus next-game settings", (t) => {
  const g = game(t);
  assert.throws(() => join(g, " ".repeat(5)));
  assert.throws(() => join(g, "x".repeat(33)));
  assert.throws(() => g.join("A", { ...defaultAvatar, hat: -1 }));
  assert.throws(() => g.settings({ min: 0 }));
  assert.throws(() => g.settings({ mystery: 1 }));
  const a = join(g);
  g.start(zero);
  const max = g.s.max;
  g.settings({ durability: 500, automatic: 30, late: false });
  assert.throws(() => join(g));
  assert.equal(g.s.max, max);
  assert.equal(g.s.rules.automatic, 10);
  g.settings({ editing: false });
  assert.throws(() => g.edit(a.id, "A", defaultAvatar));
  assert.throws(() => g.shuffle());
  assert.throws(() => g.reorder(a.id, 1));
});
test("Challenge position reflects both directions and wraps without jumps", () => {
  for (const direction of [-1, 1]) {
    const c = { speed: 1, offset: 0.5, direction };
    assert.equal(indicator(c, 0), 0.5);
    assert.equal(indicator(c, 500), direction === 1 ? 1 : 0);
    assert.equal(indicator(c, 2000), 0.5);
  }
});
test("A disconnected prepared player strikes during grace, a removed identity cannot act", (t) => {
  const g = game(t),
    a = join(g);
  g.start(zero);
  const c = lock(g, a.id);
  g.disconnect(a.id, zero + 2400);
  g.tick(zero + 2700);
  g.tick(zero + 3800);
  assert.equal(g.s.event.auto, false);
  assert.equal(g.s.people[a.id].stats.count, 1);
  g.submit(a.id, c.id, c.turn, 0, zero + 4000);
  assert.equal(g.s.hits, 1);
  g.remove(a.id);
  assert.throws(() => g.submit(a.id, c.id, c.turn, 100));
});
test("Expired simulated challenges fall back without stopping progression", (t) => {
  const g = game(t);
  g.demo(10, zero);
  g.start(zero);
  g.tick(zero + 200000);
  g.tick(zero + 206000);
  assert.equal(g.s.hits, 1);
  assert.equal(g.s.event.auto, true);
});
test("A sole participant earns both crowns on separate strikes", (t) => {
  const g = game(t),
    a = join(g);
  g.settings({ durability: 8 });
  g.start(zero);
  hit(g);
  assert.equal(g.s.queen, a.id);
  assert.equal(g.s.king, null);
  while (!g.s.king) hit(g);
  assert.equal(g.s.king, a.id);
  assert.ok(g.s.hits >= 10);
});
test("A repeated join from another tab recovers the first committed identity", (t) => {
  const g = game(t),
    entry = "ab".repeat(32);
  g.settings({ capacity: 1 });
  const first = g.join("Mira", defaultAvatar, zero, false, entry);
  const retry = g.join("Second tab", randomAvatar(), zero + 1000, false, entry);
  assert.deepEqual(retry, first);
  assert.deepEqual(g.s.queue, [first.id]);
  assert.equal(g.mine(first.id).name, "Mira");
  const publicState = JSON.stringify(g.public());
  assert.ok(!publicState.includes(entry));
  assert.ok(!publicState.includes(first.token));
});
test("Host durability adjustments preserve milestones and survive restart", (t) => {
  const dir = mkdtempSync(path(tmpdir(), "fastelavn-adjust-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path(dir, "game.sqlite");
  let g = new Game(file, zero),
    a = join(g),
    b = join(g);
  assert.throws(() => g.setDurability(50));
  g.settings({ durability: 100 });
  g.start(zero);
  assert.throws(() => g.setDurability(-1));
  assert.throws(() => g.setDurability(101));
  assert.throws(() => g.setDurability(NaN));
  g.setDurability(0);
  assert.equal(g.s.damage, 100);
  assert.equal(g.s.queen, null);
  assert.equal(g.s.boards, 16);
  hit(g, zero + 1000);
  assert.equal(g.s.queen, a.id);
  g.pause(zero + 2000);
  g.setDurability(80);
  assert.equal(g.s.boards, 16);
  assert.equal(g.s.queen, a.id);
  g.save(zero + 2000);
  g.close();
  g = new Game(file, zero + 3000);
  assert.equal(g.s.phase, "Paused");
  assert.equal(Math.round(g.s.max - g.s.damage), 80);
  assert.equal(g.s.queen, a.id);
  g.resume(zero + 4000);
  g.setDurability(0);
  hit(g, zero + 5000);
  assert.equal(g.s.king, null);
  assert.ok(g.s.boards > 0);
  assert.equal(g.s.queue[0], a.id);
  g.close();
});

test("Player names allow 32 characters on join and edit", (t) => {
  const g = game(t);
  const name = "Å".repeat(32);
  const { id } = join(g, name);
  assert.equal(g.mine(id).name, name);
  assert.throws(() => join(g, name + "A"), /32 characters/);
  g.edit(id, "😀".repeat(32), defaultAvatar);
  assert.equal(g.mine(id).name, "😀".repeat(32));
  assert.throws(() => g.edit(id, name + "A", defaultAvatar), /32 characters/);
});

test("Festival theme is live, validated and retained on reset", (t) => {
  const g = game(t);
  assert.equal(g.public().theme, "open-finance-mastercard");
  assert.deepEqual(defaults.theme, "open-finance-mastercard");
  g.settings({ theme: "classic" });
  assert.equal(g.public().theme, "classic");
  g.settings({ theme: "open-finance" });
  assert.equal(g.public().theme, "open-finance");
  g.settings({ theme: "open-finance-mastercard" });
  assert.throws(() => g.settings({ theme: "unknown" }), /festival theme/);
  g.reset(false);
  assert.equal(g.public().theme, "open-finance-mastercard");
});

test("Older saved default theme upgrades to Open Finance Mastercard", (t) => {
  const dir = mkdtempSync(path(tmpdir(), "fastelavn-theme-migration-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path(dir, "game.sqlite");
  let g = new Game(file, zero);
  g.s.settings.theme = "default";
  g.s.rules.theme = "default";
  g.save(zero);
  g.close();
  g = new Game(file, zero);
  t.after(() => g.close());
  assert.equal(g.s.settings.theme, "open-finance-mastercard");
  assert.equal(g.s.rules.theme, "open-finance-mastercard");
});
