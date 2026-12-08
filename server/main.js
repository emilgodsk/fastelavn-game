import express from "express";
import { Server } from "socket.io";
import { createServer } from "node:http";
import * as https from "node:https";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";
import { randomInt, timingSafeEqual } from "node:crypto";
import QRCode from "qrcode";
import { Game, hash } from "./engine.js";
const root = resolve(dirname(fileURLToPath(import.meta.url)), ".."),
  dir = resolve(process.env.DATA_DIR || resolve(root, "data")),
  port = Number(process.env.PORT || 3000);
mkdirSync(dir, { recursive: true, mode: 0o700 });
const pinFile = resolve(dir, "admin-pin.txt");
if (!process.env.ADMIN_PIN && !existsSync(pinFile))
  writeFileSync(pinFile, String(randomInt(100000, 1000000)), { mode: 0o600 });
const pin = process.env.ADMIN_PIN || readFileSync(pinFile, "utf8").trim();
const g = new Game(resolve(dir, "festival.sqlite"));
const tls = process.env.TLS_CERT && process.env.TLS_KEY,
  proto = tls ? "https" : "http";
const addresses = Object.entries(os.networkInterfaces()).flatMap(([name, a]) =>
  (a || [])
    .filter((i) => i.family === "IPv4" && !i.internal)
    .map((i) => ({
      name,
      address: i.address,
      virtual: /docker|utun|vpn|tun|tap|veth|bridge|vbox|vmnet|tailscale/i.test(
        name,
      ),
    })),
);
const physical = addresses.filter(
  (i) => !i.virtual && !i.address.startsWith("169.254."),
);
const lan =
    (
      physical.find((i) =>
        /^(en\d+|eth\d+|wlan\d+|wi-fi|ethernet)$/i.test(i.name),
      ) || physical[0]
    )?.address || "localhost",
  base = proto + "://" + lan + ":" + port;
// A temporary tunnel address must not replace the host's saved LAN choice.
if (g.s.beforeTunnel) {
  g.s.joinUrl = g.s.beforeTunnel.url;
  g.s.manualAddress = g.s.beforeTunnel.manual;
  delete g.s.beforeTunnel;
  g.save();
}
if (process.env.JOIN_URL || !g.s.manualAddress) {
  g.s.joinUrl = process.env.JOIN_URL || base + "/join";
  g.save();
}
if (process.env.FASTELAVN_TUNNEL_URL) {
  const tunnel = new URL(process.env.FASTELAVN_TUNNEL_URL);
  if (
    tunnel.protocol !== "https:" ||
    !/^[a-z0-9-]+\.trycloudflare\.com$/.test(tunnel.hostname)
  ) {
    throw Error("Invalid Cloudflare Quick Tunnel URL.");
  }
  g.s.beforeTunnel = { url: g.s.joinUrl, manual: !!g.s.manualAddress };
  g.s.joinUrl = tunnel.origin + "/join";
  g.save();
}
const app = express();
app.disable("x-powered-by");
const server = tls
  ? https.createServer(
      {
        cert: readFileSync(process.env.TLS_CERT),
        key: readFileSync(process.env.TLS_KEY),
      },
      app,
    )
  : createServer(app);
const io = new Server(server, {
  maxHttpBufferSize: 16384,
  allowRequest: (req, done) => {
    let ok = true;
    try {
      if (req.headers.origin)
        ok = new URL(req.headers.origin).host === req.headers.host;
    } catch {
      ok = false;
    }
    done(null, ok);
  },
});
let qrCache = {};
app.get("/qr.png", async (req, res) => {
  const url = g.s.joinUrl;
  if (qrCache.url !== url)
    qrCache = {
      url,
      buf: await QRCode.toBuffer(url, {
        width: 360,
        margin: 4,
        errorCorrectionLevel: "M",
      }),
    };
  res.set("Cache-Control", "no-store").type("png").send(qrCache.buf);
});
if (process.argv.includes("--dev")) {
  const { createServer: makeVite } = await import("vite");
  const vite = await makeVite({
    root,
    server: { middlewareMode: true, hmr: { server } },
    appType: "spa",
  });
  app.use(vite.middlewares);
} else {
  if (!existsSync(resolve(root, "dist/index.html"))) {
    console.error("Build the browser client with npm run build first.");
    process.exit(1);
  }
  app.use(express.static(resolve(root, "dist")));
  app.get(["/", "/display", "/admin", "/join", "/play"], (req, res) =>
    res.sendFile(resolve(root, "dist/index.html")),
  );
}
function diagnostics() {
  const s = g.s;
  const front = s.people[s.queue[0]];
  const contactEstimate = front
    ? s.actor?.contact ||
      Math.max(
        s.next,
        front.locked
          ? 0
          : (front.c?.issued || 0) + (s.rules.grace * 1000) / s.simRate,
      ) +
        1100 / s.simRate
    : null;
  return {
    phase: s.phase,
    contactEstimate,
    firstPassRemaining: s.first.length,
    settings: s.settings,
    rules: s.rules,
    uptime: Math.round(process.uptime()),
    sockets: io.engine.clientsCount,
    network: addresses,
    persistence: "SQLite · saved",
    saved: s.saved,
    next: s.actor?.contact || s.next,
    actor: s.actor?.id,
    damage: s.damage,
    strikeDamage: Object.values(s.resolutions).reduce(
      (sum, resolution) => sum + resolution.power,
      0,
    ),
    max: s.max,
    boards: s.boards,
    simRate: s.simRate,
    simStyle: s.simStyle,
    people: Object.values(s.people)
      .filter((p) => !p.removed)
      .map((p) => ({
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        online: p.online,
        bot: p.bot,
        prepared: !!p.locked,
        activity: p.activity,
        stats: p.stats,
        pos: s.queue.indexOf(p.id) + 1,
      })),
  };
}
let queued = false;
function broadcast() {
  if (queued) return;
  queued = true;
  setImmediate(() => {
    queued = false;
    const snapshot = g.public();
    io.emit("world", snapshot);
    for (const socket of io.sockets.sockets.values()) {
      if (socket.data.pid) {
        const mine = g.mine(socket.data.pid);
        socket.emit("me", mine);
        if (mine.removed) delete socket.data.pid;
      }
      if (socket.data.admin) socket.emit("host", diagnostics());
    }
  });
}
const buckets = new Map();
function limit(key, max, interval) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || b.until < now) {
    b = { n: 0, until: now + interval };
    buckets.set(key, b);
  }
  if (++b.n > max) throw Error("Please wait a moment before trying again.");
}
const must = (v, m) => {
  if (!v) throw Error(m);
};
function admin(a) {
  const s = g.s;
  switch (a.action) {
    case "start":
      return g.start();
    case "pause":
      return g.pause();
    case "resume":
      return g.resume();
    case "shuffle":
      return g.shuffle();
    case "skip":
      return g.skip(a.id || s.queue[0]);
    case "reorder":
      return g.reorder(a.id, a.offset);
    case "end":
      must(a.confirm === true, "Confirm ending the game.");
      return g.end();
    case "reset":
      must(a.confirm === true, "Confirm the new lobby.");
      return g.reset(a.keep !== false, a.shuffle === true);
    case "remove":
      must(a.confirm === true, "Confirm removal.");
      return g.remove(a.id);
    case "inactive":
      must(a.confirm === true, "Confirm removal.");
      for (const id of [...s.queue])
        if (!s.people[id].online) g.remove(id, false);
      return;
    case "rename": {
      const p = g.player(a.id);
      must(
        typeof a.name === "string" &&
          a.name.trim().length > 0 &&
          [...a.name.trim()].length <= 22 &&
          !/[\x00-\x1f]/.test(a.name),
        "Choose a name of 1–22 characters.",
      );
      p.name = a.name.trim();
      return;
    }
    case "settings":
      return g.settings(a.values);
    case "durability":
      return g.setDurability(a.percent);
    case "url": {
      const u = new URL(a.url);
      must(
        ["http:", "https:"].includes(u.protocol) &&
          !u.username &&
          !u.password &&
          u.href.length <= 400,
        "Enter a local HTTP or HTTPS address.",
      );
      u.pathname = "/join";
      u.search = "";
      u.hash = "";
      s.joinUrl = u.href;
      s.manualAddress = true;
      delete s.beforeTunnel;
      return;
    }
    case "demo":
      return g.demo(a.count);
    case "rate":
      must([1, 4, 12, 30].includes(a.value), "Choose a rehearsal speed.");
      s.simRate = a.value;
      return;
    case "style":
      must(
        ["Mixed", "Precise", "Miss", "Random"].includes(a.value),
        "Choose a timing profile.",
      );
      s.simStyle = a.value;
      return;
    case "botDrop": {
      const p = g.player(a.id);
      must(p.bot, "Choose a simulated player.");
      if (p.online) g.disconnect(p.id);
      else {
        must(
          s.queue.includes(p.id) || s.queue.length < s.settings.capacity,
          "The queue is full.",
        );
        p.online = true;
        p.off = 0;
        if (!s.queue.includes(p.id)) s.queue.push(p.id);
        g.prepare(Date.now());
      }
      return;
    }
    case "force": {
      const p = g.player(a.id);
      must(
        s.phase === "Running" &&
          p.bot &&
          p.c &&
          !p.locked &&
          Number.isInteger(a.power) &&
          a.power >= 1 &&
          a.power <= 100,
        "Choose an eligible simulated player with an unlocked strike.",
      );
      p.locked = { challenge: p.c.id, power: a.power };
      return;
    }
    default:
      throw Error("Unknown host action.");
  }
}
io.on("connection", (sock) => {
  sock.emit("world", g.public());
  let count = 0,
    since = Date.now();
  function on(event, fn, privateUpdate = false) {
    sock.on(event, (data, ack) => {
      if (typeof ack !== "function") return;
      try {
        if (Date.now() - since > 1000) {
          count = 0;
          since = Date.now();
        }
        must(++count <= 35, "Too many actions.");
        must(
          data && typeof data === "object" && !Array.isArray(data),
          "Invalid message.",
        );
        const result = fn(data);
        try {
          g.save();
        } catch {
          console.error(
            "SQLite commit failed. Check free disk space and directory permissions before restarting.",
          );
          process.exit(1);
        }
        ack({ ok: true, ...result });
        if (privateUpdate) {
          for (const client of io.sockets.sockets.values()) {
            if (client.data.pid === sock.data.pid)
              client.emit("me", g.mine(sock.data.pid));
            if (client.data.admin) client.emit("host", diagnostics());
          }
        } else broadcast();
      } catch (e) {
        ack({
          ok: false,
          error: e instanceof TypeError ? "Invalid request." : e.message,
        });
      }
    });
  }
  on("join", (a) => {
    must(
      !sock.data.pid ||
        (typeof a.entry === "string" &&
          g.s.people[sock.data.pid]?.entryHash === hash(a.entry)),
      "Already joined.",
    );
    limit("join" + sock.handshake.address, 160, 60000);
    const x = g.join(a.name, a.avatar, Date.now(), false, a.entry);
    sock.data.pid = x.id;
    return x;
  });
  on("recover", (a) => {
    sock.data.pid = g.connect(a.token);
    return { id: sock.data.pid };
  });
  on("edit", (a) => g.edit(sock.data.pid, a.name, a.avatar));
  on("begin", (a) => g.begin(sock.data.pid, a.challenge, a.turn), true);
  on(
    "strike",
    (a) => g.submit(sock.data.pid, a.challenge, a.turn, a.elapsed),
    true,
  );
  on("login", (a) => {
    limit("pin" + sock.handshake.address, 18, 60000);
    must(
      typeof a.pin === "string" &&
        timingSafeEqual(Buffer.from(hash(a.pin)), Buffer.from(hash(pin))),
      "Incorrect host PIN.",
    );
    sock.data.admin = true;
  });
  on("admin", (a) => {
    must(sock.data.admin, "Host access required.");
    admin(a);
  });
  sock.on("disconnect", () => {
    const id = sock.data.pid;
    if (
      id &&
      ![...io.sockets.sockets.values()].some((x) => x.data.pid === id)
    ) {
      g.disconnect(id);
      g.save();
    }
    broadcast();
  });
});
const timer = setInterval(() => {
  if (g.tick()) {
    g.save();
    broadcast();
  }
}, 35);
setInterval(() => {
  for (const [k, v] of buckets) if (v.until < Date.now()) buckets.delete(k);
  for (const sock of io.sockets.sockets.values())
    if (sock.data.admin) sock.emit("host", diagnostics());
}, 4000).unref();
server.listen(port, "0.0.0.0", () => {
  const local = proto + "://localhost:" + port;
  console.log(
    "Fastelavn · " +
      local +
      "/display" +
      "\nHost desk · " +
      local +
      "/admin" +
      "\nJoin · " +
      local +
      "/join" +
      "\nHost PIN · " +
      pin,
  );
});
function stop() {
  clearInterval(timer);
  g.save();
  process.exit(0);
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
