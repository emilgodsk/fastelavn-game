import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import { once } from "node:events";
import { io } from "socket.io-client";
import { PNG } from "pngjs";
import jsQR from "jsqr";

test("Quick Tunnel advertises its URL and restores the previous LAN URL", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "fastelavn-tunnel-"));
  const fake = join(dir, "cloudflared");
  writeFileSync(
    fake,
    '#!/bin/sh\nprintf "https://festival-test.trycloudflare.com\\nRegistered tunnel connection\\n" >&2\nexec sleep 120\n',
    { mode: 0o700 },
  );
  const listener = createServer();
  listener.listen(0, "127.0.0.1");
  await once(listener, "listening");
  const port = listener.address().port;
  await new Promise((resolve) => listener.close(resolve));
  const env = {
    ...process.env,
    DATA_DIR: dir,
    PORT: String(port),
    ADMIN_PIN: "test-host",
    CLOUDFLARED_PATH: fake,
  };
  writeFileSync(join(dir, "admin-pin.txt"), "previous-pin");
  delete env.JOIN_URL;
  let proc, socket;
  async function start(script) {
    proc = spawn(process.execPath, [script], {
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(Error("Startup timed out: " + output)),
        8000,
      );
      for (const stream of [proc.stdout, proc.stderr])
        stream.on("data", (chunk) => {
          output += chunk;
          if (
            output.includes(
              script === "scripts/tunnel.js"
                ? "Keep this terminal open."
                : "Host PIN ·",
            )
          ) {
            clearTimeout(timeout);
            resolve();
          }
        });
      proc.once("error", reject);
      proc.once("exit", (code) => {
        clearTimeout(timeout);
        reject(Error("Exited " + code + ": " + output));
      });
    });
    return output;
  }
  async function stop() {
    socket?.disconnect();
    socket = null;
    if (proc && proc.exitCode === null && proc.signalCode === null) {
      const exit = once(proc, "exit");
      proc.kill("SIGTERM");
      await exit;
    }
  }
  async function connect() {
    socket = io("http://127.0.0.1:" + port, {
      forceNew: true,
      reconnection: false,
    });
    const [state] = await new Promise((resolve, reject) => {
      socket.on("world", (s) => resolve([s]));
      socket.on("connect_error", reject);
    });
    return state;
  }
  async function request(event, data) {
    return await new Promise((resolve, reject) =>
      socket.timeout(4000).emit(event, data, (err, result) => {
        if (err || !result?.ok) reject(Error(result?.error || String(err)));
        else resolve(result);
      }),
    );
  }
  t.after(async () => {
    await stop();
    rmSync(dir, { recursive: true, force: true });
  });
  await start("server/main.js");
  await connect();
  await assert.rejects(() => request("login", { pin: "previous-pin" }));
  await assert.rejects(() => request("login", { pin: "test-host" }));
  await request("login", { pin: "1234" });
  await request("admin", {
    action: "url",
    url: "http://10.2.3.4:" + port + "/join",
  });
  await stop();
  const tunnelOutput = await start("scripts/tunnel.js");
  assert.match(
    tunnelOutput,
    /Join page · https:\/\/festival-test\.trycloudflare\.com\/join/,
  );
  assert.match(tunnelOutput, /Admin PIN · 1234/);
  const state = await connect();
  assert.equal(state.joinUrl, "https://festival-test.trycloudflare.com/join");
  const response = await fetch("http://127.0.0.1:" + port + "/qr.png");
  const qr = PNG.sync.read(Buffer.from(await response.arrayBuffer()));
  assert.equal(
    jsQR(new Uint8ClampedArray(qr.data), qr.width, qr.height)?.data,
    state.joinUrl,
  );
  await request("login", { pin: "1234" });
  await request("admin", { action: "reset", confirm: true, keep: false });
  await stop();
  await start("server/main.js");
  const restored = await connect();
  assert.equal(restored.joinUrl, "http://10.2.3.4:" + port + "/join");
});

test("Browser-host tunnel starts the relay and prints a usable host key", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "fastelavn-host-tunnel-"));
  const fake = join(dir, "cloudflared");
  writeFileSync(
    fake,
    '#!/bin/sh\nprintf "https://festival-host.trycloudflare.com\\nRegistered tunnel connection\\n" >&2\nexec sleep 120\n',
    { mode: 0o700 },
  );
  const listener = createServer();
  listener.listen(0, "127.0.0.1");
  await once(listener, "listening");
  const port = listener.address().port;
  await new Promise((resolve) => listener.close(resolve));
  const env = { ...process.env, PORT: String(port), CLOUDFLARED_PATH: fake };
  delete env.JOIN_URL;
  delete env.RELAY_HOST_KEY;
  const proc = spawn(process.execPath, ["scripts/tunnel.js", "--host"], {
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let socket,
    output = "";
  t.after(async () => {
    socket?.disconnect();
    if (proc.exitCode === null && proc.signalCode === null) {
      const done = once(proc, "exit");
      proc.kill("SIGTERM");
      await done;
    }
    rmSync(dir, { recursive: true, force: true });
  });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(Error("Startup timed out: " + output)),
      8000,
    );
    for (const stream of [proc.stdout, proc.stderr])
      stream.on("data", (chunk) => {
        output += chunk;
        if (output.includes("Keep this terminal open.")) {
          clearTimeout(timer);
          resolve();
        }
      });
    proc.once("error", reject);
    proc.once("exit", (code) => {
      clearTimeout(timer);
      reject(Error("Exited " + code + ": " + output));
    });
  });
  assert.match(
    output,
    /Host page · https:\/\/festival-host\.trycloudflare\.com\/host/,
  );
  const key = output.match(/\/host#key=([a-f0-9]{48})/)?.[1];
  assert.match(output, /Admin PIN · 1234/);
  assert.ok(key);
  socket = io("http://127.0.0.1:" + port, {
    forceNew: true,
    reconnection: false,
  });
  await once(socket, "connect");
  const result = await new Promise((resolve, reject) =>
    socket
      .timeout(4000)
      .emit("host-register", { key }, (error, value) =>
        error ? reject(error) : resolve(value),
      ),
  );
  assert.equal(result.ok, true);
  const response = await fetch("http://127.0.0.1:" + port + "/host");
  assert.equal(response.status, 200);
});
