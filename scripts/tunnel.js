import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const browserHost = process.argv.includes("--host");
const relayKey = browserHost
  ? process.env.RELAY_HOST_KEY || randomBytes(24).toString("hex")
  : null;
if (browserHost && relayKey.length < 16) {
  console.error("RELAY_HOST_KEY must be at least 16 characters.");
  process.exit(1);
}

const port = Number(process.env.PORT || 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("PORT must be a valid TCP port.");
  process.exit(1);
}
if (process.env.JOIN_URL) {
  console.error("Unset JOIN_URL when starting a Quick Tunnel.");
  process.exit(1);
}
const listener = createServer();
try {
  await new Promise((resolve, reject) => {
    listener.once("error", reject);
    listener.listen(port, "0.0.0.0", resolve);
  });
  await new Promise((resolve) => listener.close(resolve));
} catch {
  console.error(
    "Port " +
      port +
      " is already in use. Stop the existing Fastelavn server first.",
  );
  process.exit(1);
}
const secure = !browserHost && !!(process.env.TLS_CERT && process.env.TLS_KEY);
const origin = (secure ? "https" : "http") + "://localhost:" + port;
const args = ["tunnel", "--no-autoupdate", "--url", origin];
if (secure) args.push("--no-tls-verify");
const localBinary = resolve("data/bin/cloudflared");
const executable =
  process.env.CLOUDFLARED_PATH ||
  (existsSync(localBinary) ? localBinary : "cloudflared");
console.log("Starting Cloudflare tunnel…");
const tunnel = spawn(executable, args, {
  stdio: ["ignore", "pipe", "pipe"],
});
let server,
  stopping = false,
  started = false,
  buffer = "",
  tunnelReady = false,
  relayReady = false,
  published = false,
  publicUrl = "",
  sqlitePin = "",
  logRemainder = "";
const timeout = setTimeout(
  () =>
    stop(1, "Cloudflare and Fastelavn did not become ready within 60 seconds."),
  60000,
);

function stop(code, message) {
  if (stopping) return;
  stopping = true;
  clearTimeout(timeout);
  if (message) console.error(message);
  if (server && server.exitCode === null && server.signalCode === null)
    server.kill("SIGTERM");
  if (tunnel.exitCode === null && tunnel.signalCode === null)
    tunnel.kill("SIGTERM");
  process.exitCode = code;
}
function publish() {
  if (published || !tunnelReady || !relayReady || !publicUrl) return;
  published = true;
  clearTimeout(timeout);
  console.log("\nFastelavn is ready");
  if (browserHost) {
    console.log(
      "Host page · " + publicUrl + "/host#key=" + encodeURIComponent(relayKey),
    );
    console.log("Admin PIN · 1234");
  } else {
    console.log("Display · " + origin + "/display");
    console.log("Host desk · " + origin + "/admin");
    console.log("Admin PIN · " + sqlitePin);
  }
  console.log("Join page · " + publicUrl + "/join");
  console.log("Keep this terminal open. Press Ctrl+C to stop.");
}
function inspect(chunk, stream) {
  const text = chunk.toString();
  {
    logRemainder += text;
    const lines = logRemainder.split("\n");
    logRemainder = lines.pop();
    for (const line of lines) {
      if (/\b(?:WRN|ERR|FTL)\b/.test(line)) stream.write(line + "\n");
    }
  }
  buffer = (buffer + text).slice(-4096);
  if (buffer.includes("Registered tunnel connection")) {
    tunnelReady = true;
    publish();
  }
  const match = buffer.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com\b/i);
  if (!match || started) return;
  started = true;
  const url = match[0].toLowerCase();
  publicUrl = url;
  server = spawn(
    process.execPath,
    [browserHost ? "server/relay.js" : "server/main.js"],
    {
      env: browserHost
        ? { ...process.env, RELAY_HOST_KEY: relayKey }
        : { ...process.env, FASTELAVN_TUNNEL_URL: url },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  let output = "";
  server.stdout.on("data", (chunk) => {
    const text = chunk.toString();
    process.stdout.write(text);
    output = (output + text).slice(-4096);
    if (browserHost && output.includes("Open /host on the host computer")) {
      relayReady = true;
      publish();
    } else if (!browserHost) {
      const match = output.match(/Host PIN · ([^\r\n]+)\r?\n/);
      if (match) {
        sqlitePin = match[1];
        relayReady = true;
        publish();
      }
    }
  });
  server.stderr.on("data", (chunk) => process.stderr.write(chunk));
  server.on("error", (error) =>
    stop(1, "Could not start Fastelavn: " + error.message),
  );
  server.on("exit", (code, signal) =>
    stop(code || (signal ? 1 : 0), "Fastelavn stopped. Closing the tunnel."),
  );
}
tunnel.stdout.on("data", (chunk) => inspect(chunk, process.stdout));
tunnel.stderr.on("data", (chunk) => inspect(chunk, process.stderr));
tunnel.on("error", (error) =>
  stop(
    1,
    error.code === "ENOENT"
      ? "cloudflared was not found. Install it first, for example: brew install cloudflared"
      : "Could not start cloudflared: " + error.message,
  ),
);
tunnel.on("exit", (code, signal) => {
  if (!stopping)
    stop(
      code || 1,
      "Cloudflare tunnel stopped" +
        (signal ? " (" + signal + ")" : "") +
        ". Fastelavn has been stopped.",
    );
});
process.on("SIGINT", () => stop(0, "Stopping Fastelavn and the tunnel."));
process.on("SIGTERM", () => stop(0, "Stopping Fastelavn and the tunnel."));
