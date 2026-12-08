import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { randomBytes } from "node:crypto";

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
const tunnel = spawn(process.env.CLOUDFLARED_PATH || "cloudflared", args, {
  stdio: ["ignore", "pipe", "pipe"],
});
let server,
  stopping = false,
  started = false,
  buffer = "";
const timeout = setTimeout(
  () => stop(1, "Cloudflare did not provide a tunnel URL within 60 seconds."),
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
function inspect(chunk, stream) {
  const text = chunk.toString();
  stream.write(text);
  buffer = (buffer + text).slice(-4096);
  const match = buffer.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com\b/i);
  if (!match || started) return;
  started = true;
  clearTimeout(timeout);
  const url = match[0].toLowerCase();
  if (browserHost) {
    console.log("\nHost page · " + url + "/host");
    console.log("Host key · " + relayKey);
  }
  console.log("Public join address · " + url + "/join");
  server = spawn(
    process.execPath,
    [browserHost ? "server/relay.js" : "server/main.js"],
    {
      env: browserHost
        ? { ...process.env, RELAY_HOST_KEY: relayKey }
        : { ...process.env, FASTELAVN_TUNNEL_URL: url },
      stdio: "inherit",
    },
  );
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
