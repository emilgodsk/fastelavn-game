import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Shuffle,
  RotateCcw,
  Ticket,
  Users,
  Flag,
  Pencil,
  Target,
  LockKeyhole,
} from "lucide-react";
import { Avatar, FitName, Header, Podium, Tag } from "./common.jsx";
import { action, browserEntry, playerNameKey } from "./net.js";
import { sound } from "./audio.js";
import {
  wardrobe,
  maxPlayerNameLength,
  defaultAvatar,
  randomAvatar,
  palette,
  skins,
  hairs,
  indicator,
  quality,
} from "../shared/game.js";
const labels = {
  skin: "Skin tone",
  hair: "Hair style",
  hairColor: "Hair color",
  face: "Expression",
  hat: "Headwear",
  outfit: "Outfit",
  accessory: "Accessory",
  shoes: "Footwear",
  color: "Outfit color",
  trim: "Accent color",
};
function Builder({ me, done, fail, online }) {
  const [a, A] = useState(() => me?.avatar || randomAvatar()),
    [name, N] = useState(
      () => me?.name ?? localStorage.getItem(playerNameKey) ?? "",
    ),
    [cat, C] = useState("hat"),
    [busy, B] = useState(false);
  const colors =
    cat === "skin"
      ? skins
      : cat === "hairColor"
        ? hairs
        : ["color", "trim"].includes(cat)
          ? palette
          : null;
  async function save(e) {
    e.preventDefault();
    if (busy) return;
    B(true);
    try {
      const payload = { name, avatar: a };
      if (!me) payload.entry = browserEntry();
      const r = await action(me ? "edit" : "join", payload);
      if (r.token) localStorage.setItem("bb.session", r.token);
      done();
    } catch (e) {
      fail(e.message);
    } finally {
      B(false);
    }
  }
  return (
    <form className="booth" onSubmit={save}>
      <div className="eyebrow">
        <Ticket size={15} /> COSTUME BOOTH
      </div>
      <h1>
        {me ? "Change your look" : "Create your character"}
        <span className="title-dot">.</span>
      </h1>
      <div className="builder-grid">
        <div className="preview-side">
          <div className="portrait-stage">
            <div className="portrait-ring" />
            <Avatar a={a} size={188} />
            <div className="portrait-label">
              <FitName>{name.trim() || "Your character"}</FitName>
            </div>
          </div>
          <div className="two">
            <button
              type="button"
              className="btn quiet"
              onClick={() => A(randomAvatar())}
            >
              <Shuffle /> Randomize
            </button>
            <button
              type="button"
              className="btn quiet"
              onClick={() => A({ ...defaultAvatar })}
            >
              <RotateCcw /> Reset
            </button>
          </div>
        </div>
        <div className="choices">
          <label className="field">
            Display name
            <input
              className="display-name-input"
              value={name}
              onChange={(e) =>
                N([...e.target.value].slice(0, maxPlayerNameLength).join(""))
              }
              placeholder="What should we call you?"
              required
              autoComplete="nickname"
            />
          </label>
          <div className="customize-heading">
            <strong>Make it yours</strong>
            <span>Pick a category, then choose a style.</span>
          </div>
          <div
            className="category-grid"
            aria-label="Avatar customization categories"
          >
            {Object.entries(labels).map(([key, label]) => (
              <button
                type="button"
                key={key}
                className={"category " + (cat === key ? "active" : "")}
                aria-pressed={cat === key}
                onClick={() => C(key)}
              >
                <span>{label}</span>
                <small>{wardrobe[key][a[key]]}</small>
              </button>
            ))}
          </div>
          <div className="choice-caption" aria-live="polite">
            <span>Choose {labels[cat].toLowerCase()}</span>
            <b>{wardrobe[cat][a[cat]]}</b>
          </div>
          <div className="item-grid" key={cat}>
            {wardrobe[cat].map((v, i) => (
              <button
                type="button"
                className={"item " + (a[cat] === i ? "chosen" : "")}
                aria-label={v}
                title={v}
                aria-pressed={a[cat] === i}
                key={v}
                onClick={() => A({ ...a, [cat]: i })}
              >
                {colors ? (
                  <i className="swatch" style={{ background: colors[i] }} />
                ) : (
                  <Avatar
                    a={{
                      ...a,
                      [cat]: i,
                      ...(cat === "hair" || cat === "face" ? { hat: 0 } : {}),
                    }}
                    size={44}
                  />
                )}
                <span>{v}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="booth-actions">
        {me && (
          <button type="button" className="btn quiet" onClick={done}>
            Cancel
          </button>
        )}
        <button className="btn primary" disabled={busy || !online}>
          {!online ? "Connecting…" : me ? "Save character" : "Join the queue"}{" "}
          <ArrowRight />
        </button>
      </div>
    </form>
  );
}
function Timing({ c, turn, w, playerId, fail, online }) {
  const [begun, B] = useState(false),
    [busy, S] = useState(false),
    [frozen, F] = useState(false),
    [clock, C] = useState(Date.now()),
    marker = useRef(null),
    origin = useRef(0),
    last = useRef(0),
    pending = useRef(null);
  useEffect(() => {
    const timer = setInterval(() => C(Date.now()), 100);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const stored = sessionStorage.getItem("fastelavn.attempt");
    if (stored) {
      const [id, value] = stored.split("|");
      if (id === c.id) {
        last.current = Number(value);
        pending.current = Number(value);
        F(true);
      }
    }
    if (c.started !== null) {
      origin.current =
        performance.now() - Math.max(0, Date.now() + w.clock - c.started);
      B(true);
    }
  }, [c.id, c.started, w.phase]);
  useEffect(() => {
    if (c.started === null && online) begin();
  }, [c.id, c.started, turn, online]);
  useEffect(() => {
    let raf;
    function draw() {
      const ms = frozen
        ? last.current
        : begun
          ? performance.now() - origin.current
          : 0;
      if (marker.current)
        marker.current.style.left = indicator(c, Math.max(0, ms)) * 100 + "%";
      raf = requestAnimationFrame(draw);
    }
    draw();
    return () => cancelAnimationFrame(raf);
  }, [c.id, begun, frozen, c.started]);
  async function begin() {
    const startedAt = performance.now();
    origin.current = startedAt;
    B(true);
    S(true);
    try {
      const r = await action("begin", { challenge: c.id, turn });
      origin.current = performance.now() - r.elapsed;
      B(true);
    } catch (e) {
      B(false);
      fail(e.message);
    } finally {
      S(false);
    }
  }
  async function lock() {
    if (busy || !online) return;
    const ms =
      pending.current ?? Math.max(0, performance.now() - origin.current);
    last.current = ms;
    pending.current = ms;
    F(true);
    S(true);
    sessionStorage.setItem("fastelavn.attempt", c.id + "|" + ms);
    try {
      await action("strike", { challenge: c.id, turn, elapsed: ms });
      sessionStorage.removeItem("fastelavn.attempt");
    } catch (e) {
      fail(e.message);
    } finally {
      S(false);
    }
  }
  const turnRemaining =
    w.actor?.id === playerId
      ? Math.max(0, w.actor.contact - Math.max(w.now, clock + w.clock))
      : null;
  return (
    <section className="timing">
      <span className="eyebrow">
        <Target size={16} /> STRIKE PREPARATION
      </span>
      <h2>Get ready!</h2>
      <p>Stop the marker inside the striped green zone.</p>
      <p className="strike-instructions">
        Lock in your hit before your turn, or within{" "}
        {Number((w.strikeWindowSeconds ?? 6).toFixed(2))} seconds of reaching
        the barrel. If time runs out, your character takes a weak swing.
      </p>
      <div
        className="turn-countdown-slot"
        aria-hidden={turnRemaining === null}
      >
        <div
          className={
            "turn-countdown" +
            (turnRemaining !== null && turnRemaining <= 1500 ? " urgent" : "")
          }
          role="timer"
          aria-label="Your turn countdown"
          data-remaining-ms={Math.ceil(turnRemaining ?? 0)}
        >
          <span>At the barrel · time to strike</span>
          <strong>
            {turnRemaining === null ? "0.0" : (turnRemaining / 1000).toFixed(1)}s
          </strong>
        </div>
      </div>
      <div
        className="meter"
        style={{
          "--left": (c.target - c.width / 2) * 100 + "%",
          "--width": c.width * 100 + "%",
        }}
      >
        <span className="optimal">◆</span>
        <i ref={marker} />
      </div>
      <button
        className="btn primary wide"
        disabled={busy || !online || turnRemaining === 0}
        onClick={lock}
      >
        {frozen ? "Send locked strike" : "STRIKE!"}{" "}
        <Target />
      </button>
    </section>
  );
}
export function Player({ world: w, me, online, error, setError }) {
  const [edit, E] = useState(false),
    [result, R] = useState(null),
    prev = useRef(""),
    lastC = useRef("");
  const ev = w?.event;
  useEffect(() => {
    if (!result) return;
    const t = setTimeout(() => R(null), 1550);
    return () => clearTimeout(t);
  }, [result]);
  useEffect(() => R(null), [w?.id]);
  useEffect(() => {
    if (!ev || !me || prev.current === ev.key) return;
    prev.current = ev.key;
    if (ev.id === me.id && Date.now() + w.clock - ev.at < 1400) {
      R(ev);
      sound("hit", ev.power);
    }
  }, [ev?.key, me?.id]);
  useEffect(() => {
    if (me?.c?.id && me.c.id !== lastC.current && w?.phase === "Running") {
      lastC.current = me.c.id;
      sound("ready");
      navigator.vibrate?.(35);
    }
  }, [me?.c?.id, w?.phase]);
  const pos = w && me ? w.queue.indexOf(me.id) + 1 : 0;
  return (
    <>
      <Header mode="Player controller" online={online} />
      <main className="controller">
        {error && (
          <div role="alert" className="notice">
            {error}
            <button onClick={() => setError("")}>Dismiss</button>
          </div>
        )}
        {!me || edit ? (
          <>
            {w?.phase === "Finished" && !me && <Podium w={w} />}
            <Builder
              key={me?.id ?? "new-player"}
              me={me}
              online={online}
              fail={setError}
              done={() => E(false)}
            />
          </>
        ) : (
          w && (
            <div className="player-card">
              <div className="eyebrow">
                <Flag size={14} /> PLAYER PASS
              </div>
              <div className="player-heading">
                <FitName as="h1">{me.name}</FitName>
                {w.editing && (
                  <button className="btn quiet" onClick={() => E(true)}>
                    <Pencil /> Edit avatar
                  </button>
                )}
              </div>
              <div className="player-id">
                <Avatar a={me.avatar} size={105} />
                <div>
                  <Tag tone="mint">
                    <Users size={14} /> Position #{pos || "—"}
                  </Tag>
                  <p>
                    {w.phase === "Running"
                      ? w.actor?.id === me.id
                        ? "At the barrel"
                        : pos === 1
                          ? "You’re next at the barrel"
                          : "About " +
                            Math.ceil(Math.max(0, pos - 1) * w.seconds) +
                            " seconds to the barrel"
                      : w.phase === "Lobby"
                        ? "Waiting for the host to start"
                        : w.phase === "Paused"
                          ? "Your place is saved"
                          : "See you at the next barrel"}
                  </p>
                </div>
              </div>
              {w.phase === "Finished" ? (
                <Podium w={w} />
              ) : w.phase === "Paused" ? (
                <section className="controller-status">
                  <h2>Game paused</h2>
                  <p>The host will resume the festival shortly.</p>
                </section>
              ) : result && w.phase === "Running" ? (
                <section className="controller-status">
                  <Flag />
                  <h2>{quality(result.power)}!</h2>
                  <p>
                    {result.power}% strike power. Your avatar is heading back.
                  </p>
                </section>
              ) : me.locked ? (
                <section className="controller-status locked">
                  <LockKeyhole />
                  <h2>Strike locked!</h2>
                  <p>
                    {pos === 1 ? "You’re up next! " : ""}Watch the big screen.
                  </p>
                </section>
              ) : me.c && w.phase === "Running" ? (
                <Timing
                  key={me.c.id}
                  c={me.c}
                  turn={me.turn}
                  w={w}
                  playerId={me.id}
                  online={online}
                  fail={setError}
                />
              ) : (
                <section className="controller-status">
                  <Ticket />
                  <h2>You’re in the queue!</h2>
                  <p>
                    {w.phase === "Lobby"
                      ? "Meet your character on the big screen."
                      : "Watch the big screen. Your timing challenge will appear here."}
                  </p>
                </section>
              )}
              {w.phase === "Running" && (
                <p className="muted">
                  At the barrel ·{" "}
                  {w.people[w.actor?.id || w.queue[0]]?.name || "Waiting"}
                </p>
              )}
              <details>
                <summary>Your strike record</summary>
                <div className="stat-grid">
                  {[
                    ["Completed", me.stats.count],
                    ["Latest", me.stats.last + "%"],
                    ["Strongest", me.stats.best + "%"],
                    [
                      "Average",
                      Math.round(me.stats.sum / (me.stats.count || 1)) + "%",
                    ],
                    ["Contribution", me.stats.sum + " pts"],
                    ["Perfect hits", me.stats.perfect],
                    [
                      "Titles",
                      [
                        w.queen === me.id ? "Cat Queen" : "",
                        w.king === me.id ? "Cat King" : "",
                      ]
                        .filter(Boolean)
                        .join(" & ") || "—",
                    ],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <small>{k}</small>
                      <b>{v}</b>
                    </div>
                  ))}
                </div>
              </details>
            </div>
          )
        )}
      </main>
    </>
  );
}
