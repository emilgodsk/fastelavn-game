import express from "express";
import { Server } from "socket.io";
import { createServer } from "node:http";
import { timingSafeEqual, createHash } from "node:crypto";
import { resolve } from "node:path";
import { existsSync } from "node:fs";

const port = Number(process.env.PORT || 3000);
const hostKey = process.env.RELAY_HOST_KEY;
if (!hostKey || hostKey.length < 16) {
  console.error("Set RELAY_HOST_KEY to a secret of at least 16 characters.");
  process.exit(1);
}
if (!existsSync(resolve("dist/index.html"))) {
  console.error("Build the browser client with npm run build first.");
  process.exit(1);
}
const app = express();
app.disable("x-powered-by");
app.use(express.static(resolve("dist")));
app.get(["/", "/display", "/admin", "/join", "/play", "/host"], (req, res) =>
  res.sendFile(resolve("dist/index.html")),
);
const server = createServer(app);
const io = new Server(server, {
  // Host snapshots and diagnostics can exceed 16 KiB with a full queue.
  // Player actions are still limited individually below.
  maxHttpBufferSize: 1024 * 1024,
  allowRequest(req, done) {
    try {
      done(
        null,
        !req.headers.origin ||
          new URL(req.headers.origin).host === req.headers.host,
      );
    } catch {
      done(null, false);
    }
  },
});
let host = null;
// Incoming relay messages keep the browser-owned game clock moving even
// when the host tab's JavaScript timers are throttled in the background.
setInterval(() => {
  if (host) host.volatile.emit("host-tick");
}, 100).unref();
const attempts = new Map();
function limit(address, kind, maximum) {
  const key = kind + ":" + address;
  const now = Date.now();
  let item = attempts.get(key);
  if (!item || item.until < now) {
    item = { count: 0, until: now + 60000 };
    attempts.set(key, item);
  }
  return ++item.count <= maximum;
}
setInterval(() => {
  for (const [key, item] of attempts)
    if (item.until < Date.now()) attempts.delete(key);
}, 60000).unref();
const digest = (value) => createHash("sha256").update(value).digest();
io.on("connection", (socket) => {
  let count = 0,
    since = Date.now();
  socket.on("host-register", (data, ack) => {
    if (typeof ack !== "function") return;
    if (host) return ack({ ok: false, error: "A host is already connected." });
    if (!limit(socket.handshake.address, "host", 18))
      return ack({ ok: false, error: "Too many attempts. Try again later." });
    if (
      typeof data?.key !== "string" ||
      data.key.length > 1024 ||
      !timingSafeEqual(digest(data.key), digest(hostKey))
    ) {
      return ack({ ok: false, error: "Incorrect host key." });
    }
    host = socket;
    socket.data.host = true;
    ack({ ok: true });
    socket.broadcast.emit("host-ready");
  });
  socket.on("host-send", ({ target, event, data } = {}) => {
    if (socket !== host || !["world", "me", "host"].includes(event)) return;
    if (target === "*") io.emit(event, data);
    else if (typeof target === "string") io.to(target).emit(event, data);
  });
  for (const event of [
    "join",
    "recover",
    "edit",
    "begin",
    "strike",
    "login",
    "admin",
  ]) {
    socket.on(event, (data, ack) => {
      if (typeof ack !== "function") return;
      if (Date.now() - since > 1000) {
        count = 0;
        since = Date.now();
      }
      if (++count > 35) return ack({ ok: false, error: "Too many actions." });
      if (event === "login" && !limit(socket.handshake.address, "login", 18))
        return ack({ ok: false, error: "Too many attempts. Try again later." });
      if (event === "join" && !limit(socket.handshake.address, "join", 160))
        return ack({
          ok: false,
          error: "Too many join requests. Try again later.",
        });
      if (!data || typeof data !== "object" || Array.isArray(data))
        return ack({ ok: false, error: "Invalid message." });
      if (Buffer.byteLength(JSON.stringify(data)) > 16384)
        return ack({ ok: false, error: "Message is too large." });
      if (!host)
        return ack({ ok: false, error: "The host is offline. Please wait." });
      host
        .timeout(6000)
        .emit(
          "host-action",
          { client: socket.id, event, data },
          (error, result) => {
            ack(
              error
                ? { ok: false, error: "The host did not respond. Try again." }
                : result,
            );
          },
        );
    });
  }
  socket.on("disconnect", () => {
    if (socket === host) {
      host = null;
      io.emit("host-offline");
    } else if (host) {
      host.emit("host-disconnect", socket.id);
    }
  });
  if (host && socket !== host) host.emit("host-client", socket.id);
  else if (!host) socket.emit("host-offline");
});
server.listen(port, "0.0.0.0", () => {
  console.log("Fastelavn relay · port " + port);
  console.log(
    "Open /host on the host computer using this relay's public HTTPS address.",
  );
});
