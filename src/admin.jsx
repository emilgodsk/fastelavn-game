import React, { useState } from "react";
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
import { limits, liveKeys } from "../shared/game.js";
const settingNames = {
  capacity: "Maximum players",
  minutes: "Target duration (minutes)",
  seconds: "Strike duration (seconds)",
  window: "Preparation positions",
  grace: "Preparation opportunity (seconds)",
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
  const [v, V] = useState({ ...host.settings });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run("settings", { values: v });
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
export function Admin({ world: w, host: h, online, error, setError }) {
  const [pin, P] = useState(""),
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
                  <div className="stat-grid">
                    {[
                      ["In queue", q.length],
                      ["Strikes", w.hits],
                      [
                        "At the barrel",
                        w.people[w.actor?.id || q[0]]?.name || "Waiting",
                      ],
                    ].map(([k, v]) => (
                      <div key={k}>
                        <small>{k}</small>
                        <b>{v}</b>
                      </div>
                    ))}
                  </div>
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
                  </div>
                  <h3>New lobby</h3>
                  <p>
                    Reset the barrel, crowns, and scores. Players can keep their
                    costumes and stay connected.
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
