import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import { io } from "socket.io-client";

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function until(fn, timeout = 10000) {
  const t = Date.now();
  while (!fn()) {
    if (Date.now() - t > timeout)
      throw Error("Timed out waiting for " + fn.toString());
    await wait(25);
  }
}
export function ask(sock, event, data = {}) {
  return new Promise((ok, no) =>
    sock
      .timeout(4000)
      .emit(event, data, (err, v) =>
        err || !v?.ok ? no(Error(v?.error || String(err))) : ok(v),
      ),
  );
}
export async function client(url) {
  const socket = io(url, {
    forceNew: true,
    reconnection: false,
    transports: ["websocket"],
  });
  await once(socket, "connect");
  return socket;
}
export async function rehearsal() {
  const listener = createServer();
  listener.listen(0, "127.0.0.1");
  await once(listener, "listening");
  const port = listener.address().port;
  await new Promise((r) => listener.close(r));
  const url = "http://127.0.0.1:" + port,
    dir = mkdtempSync(join(tmpdir(), "barrel-rehearsal-")),
    pin = randomBytes(8).toString("hex");
  let proc = null;
  async function start() {
    proc = spawn(process.execPath, ["server/main.js"], {
      env: {
        ...process.env,
        PORT: String(port),
        DATA_DIR: dir,
        ADMIN_PIN: pin,
        JOIN_URL: url + "/join",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    proc.stderr.on("data", (d) => process.stderr.write(d));
    await new Promise((ok, no) => {
      const timer = setTimeout(
        () => no(Error("Server startup timed out")),
        8000,
      );
      proc.stdout.once("data", () => {
        clearTimeout(timer);
        ok();
      });
      proc.once("exit", (code) => {
        clearTimeout(timer);
        no(Error("Exited with " + code));
      });
    });
  }
  async function stop(signal = "SIGTERM") {
    if (proc && proc.exitCode === null && proc.signalCode === null) {
      const exited = once(proc, "exit");
      proc.kill(signal);
      await exited;
    }
    proc = null;
  }
  await start();
  return {
    url,
    pin,
    dir,
    start,
    stop,
    async close() {
      await stop();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
