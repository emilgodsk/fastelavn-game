import assert from "node:assert/strict";
import { randomAvatar } from "../shared/game.js";
import { rehearsal, client, ask, until, wait } from "./rehearsal.js";

const env = await rehearsal(),
  all = [],
  players = [],
  latencies = [],
  errors = [];
let world,
  desk,
  host,
  automatic = false,
  peak = 0;
async function connect() {
  const s = await client(env.url);
  all.push(s);
  return s;
}
async function hostConnect() {
  host = await connect();
  host.on("world", (s) => {
    world = s;
    peak = Math.max(peak, s.queue.length);
  });
  host.on("host", (s) => (desk = s));
  await ask(host, "login", { pin: env.pin });
}
async function participant(index, previous) {
  const s = await connect(),
    p = previous || { index },
    attempted = new Set();
  p.sock = s;
  s.on("me", async (me) => {
    p.me = me;
    const c = me.c;
    if (
      !automatic ||
      !c ||
      me.locked ||
      attempted.has(c.id) ||
      index % 11 === 0
    )
      return;
    attempted.add(c.id);
    try {
      await ask(s, "begin", { challenge: c.id, turn: me.turn });
      await wait(65 + (index % 7) * 9);
      const start = performance.now();
      await ask(s, "strike", {
        challenge: c.id,
        turn: me.turn,
        elapsed: 65 + (index % 7) * 9,
      });
      latencies.push(performance.now() - start);
    } catch (e) {
      if (!/window has closed|on hold/.test(e.message)) errors.push(e.message);
    }
  });
  if (previous) await ask(s, "recover", { token: p.token });
  else {
    Object.assign(
      p,
      await ask(s, "join", {
        name: "Guest " + String(index + 1).padStart(2, "0"),
        avatar: randomAvatar(),
      }),
    );
    players[index] = p;
  }
  return p;
}
try {
  await hostConnect();
  await Promise.all(Array.from({ length: 40 }, (_, i) => participant(i)));
  await until(() => world?.queue.length === 40);
  assert.equal(new Set(world.queue).size, 40);
  await assert.rejects(
    ask(players[0].sock, "admin", { action: "pause" }),
    /Host access/,
  );
  await assert.rejects(
    ask(players[0].sock, "admin", { action: "durability", percent: 0 }),
    /Host access/,
  );
  await ask(host, "admin", {
    action: "settings",
    values: { durability: 1200, grace: 6 },
  });
  await ask(host, "admin", { action: "start" });
  const pendingPlayer = players.find((p) => p.id === world.queue[1]);
  await until(() => pendingPlayer.me?.c);
  const p = pendingPlayer,
    c = p.me.c;
  await ask(p.sock, "begin", { challenge: c.id, turn: c.turn });
  await ask(p.sock, "strike", { challenge: c.id, turn: c.turn, elapsed: 0 });
  await ask(p.sock, "strike", { challenge: c.id, turn: c.turn, elapsed: 500 });
  const order = [...world.queue];
  await env.stop("SIGKILL");
  for (const s of all) s.disconnect();
  await env.start();
  world = null;
  await hostConnect();
  await Promise.all(players.map((p, i) => participant(i, p)));
  await until(() => world?.phase === "Paused" && pendingPlayer.me?.locked);
  assert.deepEqual(world.queue, order);
  assert.equal(world.hits, 0);
  const extra = await connect();
  await ask(extra, "recover", { token: p.token });
  extra.disconnect();
  await until(() => desk.people.filter((x) => x.online).length === 40);
  assert.equal(world.queue.length, 40);
  await ask(host, "admin", { action: "rate", value: 12 });
  automatic = true;
  await ask(host, "admin", { action: "resume" });
  await until(() => world.hits >= 2);
  await Promise.all(Array.from({ length: 20 }, (_, i) => participant(i + 40)));
  await until(() => world.queue.length === 60);
  await ask(host, "admin", { action: "pause" });
  const paused = world.hits;
  await wait(500);
  assert.equal(world.hits, paused);
  await ask(host, "admin", { action: "resume" });
  await until(() => world.phase === "Finished", 42000);
  assert.ok(world.king && world.queen);
  assert.equal(world.boards, 0);
  assert.ok(world.hits >= 40);
  await until(
    () => desk.people.reduce((sum, p) => sum + p.stats.count, 0) === world.hits,
  );
  assert.equal(
    desk.people.reduce((sum, p) => sum + p.stats.count, 0),
    world.hits,
  );
  assert.ok(latencies.length > 15);
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify(
      {
        initialConcurrentPlayers: 40,
        peakConcurrentPlayers: peak,
        actualSocketPeak: desk.sockets,
        completedStrikes: world.hits,
        queenAndKing: true,
        acknowledgedChallenges: latencies.length,
        p95LockAckMs: Math.round(
          latencies.sort((a, b) => a - b)[Math.floor(latencies.length * 0.95)],
        ),
        killedAndRestored: true,
        unauthorizedActionRejected: true,
        duplicateSessionRecovered: true,
      },
      null,
      2,
    ),
  );
  await ask(host, "admin", { action: "reset", keep: true, confirm: true });
  await until(() => world.phase === "Lobby");
  assert.equal(world.queue.length, 60);
  assert.equal(world.hits, 0);
  assert.equal(world.queen, null);
  assert.equal(world.king, null);
} finally {
  automatic = false;
  all.forEach((s) => s.disconnect());
  await env.close();
}
