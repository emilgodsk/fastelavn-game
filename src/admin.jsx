import React, { useEffect, useRef, useState } from "react";
import {
  KeyRound,
  Flag,
  Play,
  Pause,
  Users,
  FlaskConical,
  SlidersHorizontal,
  ArrowRight,
  Network,
  Shuffle,
} from "lucide-react";
import { Avatar, Header, Tag } from "./common.jsx";
import { action } from "./net.js";
import { drawBarrelPreview } from "./scene.js";
import { defaults, limits, liveKeys, themes } from "../shared/game.js";
const settingNames = {
  capacity: "Maximum players",
  minutes: "Target duration (minutes)",
  seconds: "Strike duration (seconds)",
  window: "Preparation positions",
  grace: "Time to strike at the barrel (seconds)",
  min: "Minimum power (%)",
  automatic: "Automatic power (%)",
  speed: "Indicator speed multiplier",
  width: "Target width (fraction)",
  critical: "Perfect hits enabled",
  late: "Allow late joining",
  editing: "Allow avatar editing",
  disconnect: "Disconnect grace (seconds)",
  durability: "Barrel durability (0 = automatic)",
  variance: "Durability variation (%)",
  music: "Music volume (%)",
  effects: "Effects volume (%)",
  celebration: "Celebration volume (%)",
  shake: "Screen shake",
  autoResume: "Automatically resume after restart",
};
function SettingsForm({ host, run }) {
  const [v, V] = useState({ ...defaults, ...host.settings });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run("settings", {
          values: Object.fromEntries(
            Object.keys(settingNames).map((key) => [key, v[key]]),
          ),
        });
      }}
    >
      {[false, true].map((l) => (
        <div key={String(l)}>
          <h3>{l ? "Live settings" : "Next game settings"}</h3>
          <div className="settings-grid">
            {Object.entries(settingNames)
              .filter(([k]) => liveKeys.includes(k) === l)
              .map(([k, n]) => (
                <label key={k} className="field">
                  {n}
                  {typeof v[k] === "boolean" ? (
                    <select
                      value={String(v[k])}
                      onChange={(e) =>
                        V({ ...v, [k]: e.target.value === "true" })
                      }
                    >
                      <option value="true">On</option>
                      <option value="false">Off</option>
                    </select>
                  ) : (
                    <input
                      type="number"
                      min={limits[k][0]}
                      max={limits[k][1]}
                      step={
                        ["speed", "width", "seconds"].includes(k) ? ".01" : "1"
                      }
                      value={v[k]}
                      onChange={(e) =>
                        V({
                          ...v,
                          [k]:
                            e.target.value === "" ? "" : Number(e.target.value),
                        })
                      }
                    />
                  )}
                </label>
              ))}
          </div>
        </div>
      ))}
      <p className="muted">
        Display language · English &nbsp; / &nbsp; Barrel durability · Hidden
        from players
      </p>
      <button className="btn primary">Save settings</button>
    </form>
  );
}
function formatDuration(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return seconds >= 60
    ? Math.floor(seconds / 60) +
        "m " +
        String(seconds % 60).padStart(2, "0") +
        "s"
    : seconds + "s";
}

function GameOverview({ world, host, run }) {
  const canvas = useRef(null);
  const [now, setNow] = useState(Date.now());
  const [durability, setDurability] = useState("");
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    drawBarrelPreview(canvas.current, world);
  }, [world.boards, world.bottom, world.cracks]);
  const { phase, queue, people, hits, queen, king } = world;
  const started = host.max > 0;
  const remaining = Math.max(0, host.max - host.damage);
  const percent = started
    ? Math.max(0, Math.min(100, (remaining / host.max) * 100))
    : 100;
  const player = people[world.actor?.id || queue[0]];
  const turnTime =
    phase === "Running" && queue.length && host.contactEstimate
      ? formatDuration(host.contactEstimate - (now + world.clock))
      : null;
  const elapsed =
    world.elapsed +
    (phase === "Running" ? Math.max(0, now + world.clock - world.now) : 0);
  const average = hits ? host.strikeDamage / hits : 0;
  const boardHits = world.bottom
    ? 9
    : Math.ceil(world.boards / 2) + (world.boards > 1 ? 1 : 0);
  const estimatedHits = average
    ? Math.max(
        Math.ceil(remaining / average),
        boardHits,
        host.firstPassRemaining,
      )
    : 0;
  const estimate =
    phase === "Running" && hits >= 3 && queue.length && average
      ? formatDuration((estimatedHits * elapsed) / hits)
      : null;
  const onlineCount = host.people.filter((p) => p.pos && p.online).length;
  const preparedCount = host.people.filter((p) => p.pos && p.prepared).length;
  return (
    <section className="game-overview" aria-label="Live game overview">
      <div className="overview-heading">
        <div>
          <span className="eyebrow">LIVE GAME OVERVIEW</span>
          <h3>Barrel condition</h3>
        </div>
      </div>
      <div className="overview-main">
        <div className="barrel-preview">
          <canvas
            ref={canvas}
            aria-label={
              "Barrel appearance, " + world.boards + " boards remaining"
            }
          />
          <span>{world.bottom ? "Bottom intact" : "Bottom broken"}</span>
        </div>
        <div className="barrel-details">
          <div className="health-heading">
            <div>
              <small>STRUCTURAL DURABILITY</small>
              <strong>{started ? Math.round(percent) + "%" : "Ready"}</strong>
            </div>
            <span>
              {started
                ? Math.round(remaining).toLocaleString() +
                  " / " +
                  Math.round(host.max).toLocaleString()
                : "Set when the game starts"}
            </span>
          </div>
          <div
            className="health-track"
            role="progressbar"
            aria-label="Barrel durability remaining"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(percent)}
          >
            <div style={{ width: percent + "%" }} />
          </div>
          {["Running", "Paused"].includes(phase) && (
            <form
              className="durability-control"
              onSubmit={(event) => {
                event.preventDefault();
                if (durability === "") return;
                run("durability", { percent: Number(durability) });
                setDurability("");
              }}
            >
              <label htmlFor="durability-percent">Set durability (%)</label>
              <input
                id="durability-percent"
                type="number"
                min="0"
                max="100"
                step="1"
                value={durability}
                onChange={(event) => setDurability(event.target.value)}
                placeholder={String(Math.round(percent))}
                required
              />
              <button className="btn" type="submit">
                Update
              </button>
              <p>
                Changes apply immediately. The next strike determines any barrel
                milestone.
              </p>
            </form>
          )}
          {started && percent === 0 && world.boards > 0 && (
            <p className="overview-note">
              The remaining boards must still fall to finish the game.
            </p>
          )}
          <div className="overview-facts">
            <div>
              <small>Boards remaining</small>
              <b>{world.boards} / 16</b>
            </div>
            <div>
              <small>Cat Queen</small>
              <b>{queen ? people[queen]?.name : "Not crowned"}</b>
            </div>
            <div>
              <small>Cat King</small>
              <b>{king ? people[king]?.name : "Not crowned"}</b>
            </div>
          </div>
        </div>
      </div>
      <div className="overview-timing">
        <div>
          <small>At the barrel</small>
          <b>{player?.name || "Waiting for players"}</b>
          <span>
            {phase === "Running"
              ? world.actor
                ? "Swing in progress"
                : "Preparing to approach"
              : phase === "Paused"
                ? "Game paused"
                : phase === "Finished"
                  ? "Game finished"
                  : "Waiting for start"}
          </span>
        </div>
        <div>
          <small>Current turn impact</small>
          <b>{turnTime ? "In about " + turnTime : "—"}</b>
          <span>
            {turnTime
              ? "Estimate · may change"
              : phase === "Paused"
                ? "Countdown paused"
                : "Available during play"}
          </span>
        </div>
        <div>
          <small>Estimated game end</small>
          <b>{estimate ? "About " + estimate : "—"}</b>
          <span>
            {estimate
              ? "Based on play so far"
              : phase === "Running"
                ? "Available after 3 strikes"
                : "Available during play"}
          </span>
        </div>
        <div>
          <small>Game time</small>
          <b>{formatDuration(elapsed)}</b>
          <span>
            {hits} strikes · {onlineCount} of {queue.length} connected
          </span>
        </div>
      </div>
      <div className="overview-extra">
        <span>
          <b>Up next</b> {people[queue[1]]?.name || "—"}
        </span>
        <span>
          <b>Prepared</b> {preparedCount} locked
        </span>
        <span>
          <b>Strongest</b> {hits ? world.best + "%" : "—"}
        </span>
        {host.firstPassRemaining > 0 && (
          <span>
            <b>First strikes remaining</b> {host.firstPassRemaining}
          </span>
        )}
      </div>
    </section>
  );
}
export function Admin({ world: w, host: h, online, error, setError }) {
  const [pin, P] = useState("1234"),
    [tab, T] = useState("Game"),
    [msg, M] = useState(""),
    [url, U] = useState(""),
    [search, S] = useState("");
  async function run(actionName, params = {}) {
    try {
      await action("admin", { action: actionName, ...params });
      M("Saved.");
      setError("");
    } catch (e) {
      setError(e.message);
      M("");
    }
  }
  function confirmRun(name, params, text) {
    if (window.confirm(text)) run(name, { ...params, confirm: true });
  }
  const tabs = [
      ["Game", Flag],
      ["Players", Users],
      ["Settings", SlidersHorizontal],
      ["Rehearsal", FlaskConical],
      ["Network", Network],
    ],
    phase = w?.phase,
    q = w?.queue || [],
    people = h?.people || [];
  return (
    <>
      <Header mode="Host desk" online={online} />
      <main className="desk">
        <div className="eyebrow">
          <KeyRound size={14} /> FESTIVAL OPERATIONS
        </div>
        <h1>
          Host desk<span className="title-dot">.</span>
        </h1>
        {error && (
          <div className="notice" role="alert">
            {error}
            <button onClick={() => setError("")}>Dismiss</button>
          </div>
        )}
        {!h ? (
          <form
            className="host-login"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await action("login", { pin });
                sessionStorage.setItem("bb.host", pin);
                P("");
                setError("");
              } catch (e) {
                setError(e.message);
              }
            }}
          >
            <h2>Host access</h2>
            <label className="field">
              Administrator PIN
              <input
                type="password"
                autoComplete="current-password"
                required
                value={pin}
                onChange={(e) => P(e.target.value)}
              />
            </label>
            <p className="muted">
              Use the PIN configured on the host computer.
            </p>
            <button className="btn primary">
              Open host desk <ArrowRight />
            </button>
          </form>
        ) : (
          <>
            <nav className="tabs">
              {tabs.map(([v, I]) => (
                <button
                  key={v}
                  className={v === tab ? "active" : ""}
                  onClick={() => {
                    T(v);
                    M("");
                  }}
                >
                  <I size={16} />
                  {v}
                </button>
              ))}
            </nav>
            <section className="desk-panel">
              {tab === "Game" ? (
                <>
                  <div className="row">
                    <h2>Game controls</h2>
                    <Tag tone="mint">{phase}</Tag>
                  </div>
                  <GameOverview world={w} host={h} run={run} />
                  <div className="buttons">
                    {phase === "Lobby" ? (
                      <>
                        <button
                          className="btn primary"
                          disabled={!q.length}
                          onClick={() => run("start")}
                        >
                          <Play />
                          Start game
                        </button>
                        <button className="btn" onClick={() => run("shuffle")}>
                          <Shuffle />
                          Shuffle line
                        </button>
                      </>
                    ) : phase === "Running" ? (
                      <button
                        className="btn primary"
                        onClick={() => run("pause")}
                      >
                        <Pause />
                        Pause game
                      </button>
                    ) : phase === "Paused" ? (
                      <button
                        className="btn primary"
                        onClick={() => run("resume")}
                      >
                        <Play />
                        Resume game
                      </button>
                    ) : null}
                    {["Running", "Paused"].includes(phase) && (
                      <>
                        <button className="btn" onClick={() => run("skip")}>
                          Skip current player
                        </button>
                        <button
                          className="btn"
                          onClick={() =>
                            confirmRun(
                              "end",
                              {},
                              "End this game and display the results?",
                            )
                          }
                        >
                          End game
                        </button>
                      </>
                    )}
                    <label className="game-theme">
                      <span>Festival theme</span>
                      <select
                        aria-label="Festival theme"
                        value={w.theme ?? defaults.theme}
                        onChange={(e) =>
                          run("settings", { values: { theme: e.target.value } })
                        }
                      >
                        {themes.map((theme) => (
                          <option key={theme} value={theme}>
                            {{
                              classic: "Classic",
                              "open-finance": "Open Finance",
                              "open-finance-mastercard":
                                "Open Finance Mastercard",
                            }[theme] ?? theme}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <h3>New lobby</h3>
                  <p>
                    Start a clean lobby. Keep players, clear the roster, or
                    restore all settings too. The join address stays the same.
                  </p>
                  <div className="buttons">
                    <button
                      className="btn"
                      onClick={() =>
                        confirmRun(
                          "reset",
                          { keep: true },
                          "Return to the lobby with a fresh barrel and the same players?",
                        )
                      }
                    >
                      Reset barrel & keep players
                    </button>
                    <button
                      className="btn"
                      onClick={() =>
                        confirmRun(
                          "reset",
                          { keep: true, shuffle: true },
                          "Start a new lobby with the same players shuffled?",
                        )
                      }
                    >
                      New game & shuffle
                    </button>
                    <button
                      className="btn danger"
                      onClick={() =>
                        confirmRun(
                          "reset",
                          { keep: false },
                          "Clear every participant and return to an empty lobby?",
                        )
                      }
                    >
                      Clear all players
                    </button>
                    <button
                      className="btn danger"
                      onClick={() =>
                        confirmRun(
                          "reset",
                          { keep: false, resetSettings: true },
                          "Reset the entire game? This removes every player, clears all game progress, and restores every setting to its default. Everyone will need to join again. Your current join address will be kept.",
                        )
                      }
                    >
                      Reset everything
                    </button>
                  </div>
                  <a className="textlink" href="/display" target="_blank">
                    Open shared display ↗
                  </a>
                </>
              ) : tab === "Players" ? (
                <>
                  <h2>Participant management</h2>
                  <div className="buttons">
                    <input
                      aria-label="Find a player"
                      placeholder="Find a player"
                      value={search}
                      onChange={(e) => S(e.target.value)}
                    />
                    <button
                      className="btn"
                      onClick={() =>
                        confirmRun(
                          "inactive",
                          {},
                          "Remove disconnected players from the active queue?",
                        )
                      }
                    >
                      Remove inactive
                    </button>
                  </div>
                  <div className="roster">
                    {[...people]
                      .sort((a, b) => (a.pos || 999) - (b.pos || 999))
                      .filter((p) =>
                        p.name.toLowerCase().includes(search.toLowerCase()),
                      )
                      .map((p) => (
                        <div className="roster-row" key={p.id}>
                          <Avatar a={p.avatar} size={40} />
                          <div>
                            <strong>
                              #{p.pos || "—"} {p.name}
                            </strong>
                            <small>
                              {p.bot ? "Simulated · " : ""}
                              {p.online ? "Online" : "Offline"} ·{" "}
                              {p.prepared ? "Locked" : "Unprepared"} ·{" "}
                              {p.stats.count} hits ·{" "}
                              {Math.round(p.stats.sum / (p.stats.count || 1))}%
                              avg · Active{" "}
                              {new Date(p.activity).toLocaleTimeString()}
                            </small>
                          </div>
                          <select
                            aria-label={"Manage " + p.name}
                            value=""
                            onChange={(e) => {
                              const v = e.target.value;
                              if (v === "rename") {
                                const name = prompt("New display name", p.name);
                                if (name) run("rename", { id: p.id, name });
                              } else if (v === "remove")
                                confirmRun(
                                  "remove",
                                  { id: p.id },
                                  "Remove " + p.name + " from this event?",
                                );
                              else if (v === "up" || v === "down")
                                run("reorder", {
                                  id: p.id,
                                  offset: v === "up" ? -1 : 1,
                                });
                              else run(v, { id: p.id });
                            }}
                          >
                            <option value="">Manage</option>
                            <option value="rename">Rename</option>
                            <option value="skip">Skip turn</option>
                            <option value="remove">Remove</option>
                            {phase === "Paused" && (
                              <>
                                <option value="up">Move up</option>
                                <option value="down">Move down</option>
                              </>
                            )}
                            {p.bot && (
                              <option value="botDrop">Toggle connection</option>
                            )}
                          </select>
                        </div>
                      ))}
                  </div>
                </>
              ) : tab === "Settings" ? (
                <>
                  <h2>Festival settings</h2>
                  <SettingsForm host={h} run={run} />
                </>
              ) : tab === "Rehearsal" ? (
                <>
                  <h2>Festival rehearsal</h2>
                  <p>
                    Add costumed simulation players to the current queue. Use an
                    empty lobby for a full rehearsal.
                  </p>
                  <div className="buttons">
                    {[1, 10, 20, 40, 60].map((n) => (
                      <button
                        key={n}
                        className={"btn " + (n === 40 ? "primary" : "")}
                        onClick={() => run("demo", { count: n })}
                      >
                        Add {n} {n === 1 ? "player" : "players"}
                      </button>
                    ))}
                  </div>
                  <div className="settings-grid">
                    <label className="field">
                      Rehearsal speed
                      <select
                        value={h.simRate}
                        onChange={(e) =>
                          run("rate", { value: Number(e.target.value) })
                        }
                      >
                        {[1, 4, 12, 30].map((v) => (
                          <option key={v} value={v}>
                            {v}× speed
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      Timing accuracy
                      <select
                        value={h.simStyle}
                        onChange={(e) =>
                          run("style", { value: e.target.value })
                        }
                      >
                        {["Mixed", "Precise", "Random", "Miss"].map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <h3>Controlled strike</h3>
                  <p>
                    Use the missed-submission profile to leave simulated
                    challenges unlocked. A small next-game durability makes both
                    crown ceremonies easy to rehearse.
                  </p>
                  <div className="buttons">
                    {[10, 55, 85, 100].map((power) => (
                      <button
                        className="btn"
                        key={power}
                        onClick={() => {
                          const p = people.find(
                            (p) =>
                              p.bot &&
                              !p.prepared &&
                              p.pos > 0 &&
                              p.pos <= h.rules.window,
                          );
                          if (p) run("force", { id: p.id, power });
                          else setError("No eligible simulated player.");
                        }}
                      >
                        {power}% power
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <h2>Network & diagnostics</h2>
                  <div className="network-grid">
                    <div>
                      <p>
                        Choose the address phones can reach on the event Wi-Fi.
                      </p>
                      <div className="buttons">
                        {h.network.map((n) => (
                          <button
                            className="btn"
                            key={n.address}
                            onClick={() =>
                              U(
                                location.protocol +
                                  "//" +
                                  n.address +
                                  (location.port ? ":" + location.port : "") +
                                  "/join",
                              )
                            }
                          >
                            {n.name} · {n.address}
                            {n.virtual ? " (virtual)" : ""}
                          </button>
                        ))}
                      </div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          run("url", { url: url || w.joinUrl });
                        }}
                      >
                        <label className="field">
                          Advertised join URL
                          <input
                            type="url"
                            value={url || w.joinUrl}
                            onChange={(e) => U(e.target.value)}
                          />
                        </label>
                        <button className="btn">Update QR code</button>
                      </form>
                    </div>
                    <img
                      className="host-qr"
                      src={"/qr.png?v=" + encodeURIComponent(w.joinUrl)}
                      alt="Join QR preview"
                    />
                  </div>
                  <div className="stat-grid">
                    {[
                      ["Phase", phase],
                      ["Queue", q.length],
                      ["Sockets", h.sockets],
                      [
                        "Connected players",
                        people.filter((p) => p.online).length,
                      ],
                      [
                        "Disconnected players",
                        people.filter((p) => !p.online).length,
                      ],
                      ["Uptime", h.uptime + " s"],
                      ["Storage", h.persistence],
                      ["Last commit", new Date(h.saved).toLocaleTimeString()],
                      ["Strike", h.actor ? "Approaching barrel" : "Waiting"],
                      [
                        "Next action",
                        phase === "Running"
                          ? new Date(h.next).toLocaleTimeString()
                          : "On hold",
                      ],
                      [
                        "Durability",
                        Math.max(0, h.max - h.damage) + " / " + h.max,
                      ],
                      ["Boards", h.boards],
                    ].map(([k, v]) => (
                      <div key={k}>
                        <small>{k}</small>
                        <b>{v}</b>
                      </div>
                    ))}
                  </div>
                </>
              )}
              {msg && (
                <span className="saved" role="status">
                  {msg}
                </span>
              )}
            </section>
          </>
        )}
      </main>
    </>
  );
}
