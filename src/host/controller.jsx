import React, { useEffect, useRef, useState } from "react";
import { Game, hash } from "../../server/engine.js";
import { admin } from "../../shared/admin.js";
import { io } from "socket.io-client";
import { Brand } from "../common.jsx";

const socket = io({ autoConnect: false });
const stateKey = "fastelavn.host.game.v1";
export default function HostController() {
  const [key, setKey] = useState(() => {
    const fromLink = new URLSearchParams(location.hash.slice(1)).get("key");
    if (fromLink) {
      sessionStorage.setItem("fastelavn.relayKey", fromLink);
      history.replaceState(null, "", location.pathname + location.search);
      return fromLink;
    }
    return sessionStorage.getItem("fastelavn.relayKey") || "";
  });
  const [showKey, setShowKey] = useState(
    () => !sessionStorage.getItem("fastelavn.relayKey"),
  );
  const [pin, setPin] = useState("1234");
  const [message, setMessage] = useState("");
  const [connected, setConnected] = useState(false);
  const control = useRef(null);

  useEffect(
    () => () => {
      control.current?.close();
      socket.disconnect();
    },
    [],
  );

  function start(event) {
    event.preventDefault();
    if (key.length < 16 || pin.length < 4) {
      setMessage(
        "Enter the relay host key and an admin PIN of at least four characters.",
      );
      return;
    }
    if (!window.isSecureContext || !crypto.randomUUID) {
      setMessage(
        "Open this page over HTTPS, or use localhost on this computer.",
      );
      return;
    }
    try {
      control.current?.close();
      const game = new Game(stateKey);
      game.s.joinUrl = location.origin + "/join";
      game.save();
      const clients = new Map();
      const pinHash = hash(pin);
      let active = false;
      const send = (target, type, data) =>
        socket.emit("host-send", { target, event: type, data });
      function diagnostics() {
        const s = game.s,
          front = s.people[s.queue[0]];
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
          uptime: Math.round(performance.now() / 1000),
          sockets: clients.size,
          network: [],
          persistence: "Browser storage · saved",
          saved: s.saved,
          next: s.actor?.contact || s.next,
          actor: s.actor?.id,
          damage: s.damage,
          strikeDamage: Object.values(s.resolutions).reduce(
            (sum, r) => sum + r.power,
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
      function broadcast() {
        send("*", "world", game.public());
        for (const [id, client] of clients) {
          if (client.pid) {
            const mine = game.mine(client.pid);
            send(id, "me", mine);
            if (mine.removed) delete client.pid;
          }
          if (client.admin) send(id, "host", diagnostics());
        }
      }
      function register() {
        socket.emit("host-register", { key }, (result) => {
          if (!result?.ok) {
            active = false;
            setConnected(false);
            setMessage(result?.error || "Could not connect to relay.");
            if (result?.error === "Incorrect host key.") setShowKey(true);
            socket.disconnect();
            return;
          }
          sessionStorage.setItem("fastelavn.relayKey", key);
          active = true;
          setConnected(true);
          setMessage("Hosting is active. Keep this page open while playing.");
          broadcast();
        });
      }
      function handle({ client: id, event: action, data }, ack) {
        const client = clients.get(id) || {};
        clients.set(id, client);
        try {
          let result;
          switch (action) {
            case "join":
              if (
                client.pid &&
                (typeof data.entry !== "string" ||
                  game.s.people[client.pid]?.entryHash !== hash(data.entry))
              )
                throw Error("Already joined.");
              result = game.join(
                data.name,
                data.avatar,
                Date.now(),
                false,
                data.entry,
              );
              client.pid = result.id;
              break;
            case "recover":
              client.pid = game.connect(data.token);
              result = { id: client.pid };
              break;
            case "edit":
              game.edit(client.pid, data.name, data.avatar);
              break;
            case "begin":
              result = game.begin(client.pid, data.challenge, data.turn);
              break;
            case "strike":
              game.submit(client.pid, data.challenge, data.turn, data.elapsed);
              break;
            case "login":
              if (typeof data.pin !== "string" || hash(data.pin) !== pinHash)
                throw Error("Incorrect host PIN.");
              client.admin = true;
              break;
            case "admin":
              if (!client.admin) throw Error("Host access required.");
              admin(game, data);
              break;
            default:
              throw Error("Unknown action.");
          }
          try {
            game.save();
          } catch {
            active = false;
            setConnected(false);
            setMessage(
              "Browser storage failed. Reopen this page to recover the last saved state.",
            );
            socket.disconnect();
            return ack({
              ok: false,
              error: "The host could not save the game. Please wait.",
            });
          }
          ack({ ok: true, ...result });
          broadcast();
        } catch (error) {
          ack({
            ok: false,
            error:
              error instanceof TypeError ? "Invalid request." : error.message,
          });
        }
      }
      function disconnectClient(id) {
        const client = clients.get(id);
        clients.delete(id);
        if (
          client?.pid &&
          ![...clients.values()].some((other) => other.pid === client.pid)
        ) {
          game.disconnect(client.pid);
          try {
            game.save();
            broadcast();
          } catch {
            active = false;
            socket.disconnect();
            setConnected(false);
            setMessage(
              "Browser storage failed. Reopen this page to recover the last saved state.",
            );
          }
        }
      }
      function disconnected() {
        active = false;
        setConnected(false);
        try {
          if (game.s.phase === "Running") game.pause();
          const participants = new Set(
            [...clients.values()].map((client) => client.pid).filter(Boolean),
          );
          for (const id of participants) game.disconnect(id);
          game.save();
          setMessage(
            "Relay disconnected. The game is paused until the host reconnects.",
          );
        } catch {
          setMessage(
            "Browser storage failed. Reopen this page to recover the last saved state.",
          );
        }
        clients.clear();
      }
      socket.on("connect", register);
      socket.on("disconnect", disconnected);
      socket.on("host-action", handle);
      socket.on("host-client", (id) => {
        clients.set(id, {});
        send(id, "world", game.public());
      });
      socket.on("host-disconnect", disconnectClient);
      function advance() {
        if (!active) return;
        try {
          if (game.tick()) {
            game.save();
            broadcast();
          }
        } catch {
          active = false;
          setConnected(false);
          socket.disconnect();
          setMessage(
            "Browser storage failed. Reopen this page to recover the last saved state.",
          );
        }
      }
      socket.on("host-tick", advance);
      const timer = setInterval(advance, 35);
      control.current = {
        close() {
          clearInterval(timer);
          socket.removeAllListeners();
          socket.disconnect();
          game.close();
        },
      };
      socket.connect();
      setMessage("Connecting to the relay…");
    } catch (error) {
      setMessage(error.message);
    }
  }
  return (
    <div>
      <header className="top">
        <div className="top-inner">
          <Brand />
          <span className="device">Browser host</span>
        </div>
      </header>
      <main className="controller">
        <section className="host-login">
          <h1>Host the game</h1>
          <p className="muted">
            This browser runs the game and saves its progress on this computer.
            Keep this page open during the event.
          </p>
          {!connected && (
            <form onSubmit={start}>
              {showKey && (
                <label className="field">
                  Relay host key
                  <input
                    type="password"
                    value={key}
                    onChange={(e) => setKey(e.target.value)}
                    required
                  />
                </label>
              )}
              <label className="field">
                Admin PIN
                <input
                  type="password"
                  minLength={4}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  required
                />
              </label>
              <button className="btn primary">Start hosting</button>
            </form>
          )}
          {message && <p role="status">{message}</p>}
          {connected && (
            <div className="buttons">
              <a
                className="btn primary"
                href="/display"
                target="_blank"
                rel="noreferrer"
              >
                Open shared display
              </a>
              <a className="btn" href="/admin" target="_blank" rel="noreferrer">
                Open host desk
              </a>
              <a className="btn" href="/join" target="_blank" rel="noreferrer">
                Join as a player
              </a>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
