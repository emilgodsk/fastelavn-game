import React, { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  VolumeX,
  Maximize,
  Minimize,
  Radio,
  Flag,
  Users,
  Ticket,
  Crown,
  MapPin,
  Joystick,
  ArrowUpRight,
} from "lucide-react";
import { drawAvatar, sprite } from "./avatar.js";
import { toggleAudio, sound, volume } from "./audio.js";
import { startScene } from "./scene.js";
export function Avatar({ a, size = 90, className = "", crown = false }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!a) return;
    let raf;
    const c = ref.current,
      ctx = c.getContext("2d");
    const k = 1.6;
    c.width = size * k;
    c.height = size * 1.1 * k;
    const animate =
      size > 55 && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    function loop(t) {
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, size, size * 1.1);
      drawAvatar(ctx, a, size / 2, size * 1.04, size, t / 1000, { crown });
      if (animate || !sprite(a).width) raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [JSON.stringify(a), size, crown]);
  return (
    <canvas
      className={"avatar " + className}
      ref={ref}
      style={{ width: size, height: size * 1.1 }}
      aria-label="Costumed avatar"
    />
  );
}
export function Brand() {
  return (
    <div className="brand">
      <img src="/mark.svg" alt="" />
      <span>Fastelavn</span>
    </div>
  );
}
export function Header({ mode, online }) {
  const [audio, setAudio] = useState(false),
    [full, setFull] = useState(false);
  useEffect(() => {
    const f = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", f);
    return () => document.removeEventListener("fullscreenchange", f);
  }, []);
  return (
    <header className="top">
      <div className="top-inner">
        <Brand />
        <i className="sep" />
        <span className="device">
          <span className="nav-dot" />
          {mode}
        </span>
        <div className="tools">
          <span
            className={"connection" + (online ? "" : " offline")}
            role="status"
          >
            <i className={online ? "led" : "led down"} />
            {online ? "Connected" : "Connecting…"}
          </span>
          <i className="sep" />
          {mode !== "Host desk" && (
            <button
              className={"icon " + (audio ? "selected" : "")}
              title={audio ? "Mute audio" : "Enable audio"}
              aria-label={audio ? "Mute audio" : "Enable audio"}
              onClick={async () => {
                try {
                  setAudio(await toggleAudio(mode === "Shared display"));
                } catch {
                  setAudio(false);
                }
              }}
            >
              {audio ? <AudioLines /> : <VolumeX />}
            </button>
          )}
          {mode === "Shared display" && (
            <button
              className="icon"
              title="Fullscreen"
              aria-label="Fullscreen"
              onClick={() => {
                if (document.fullscreenElement) document.exitFullscreen();
                else
                  document.documentElement
                    .requestFullscreen?.()
                    .catch(() => {});
              }}
            >
              {full ? <Minimize /> : <Maximize />}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
export function Tag({ children, tone = "" }) {
  return <span className={"tag " + tone}>{children}</span>;
}
export function Qr({ world, small = false }) {
  return (
    <a
      className={"join-pass " + (small ? "small" : "")}
      href="/join"
      target="_blank"
      rel="noreferrer"
      aria-label="Scan to join or open the costume booth"
    >
      <span className="ticket-top">
        <Ticket size={14} /> PLAYER PASS
      </span>
      <img
        src={"/qr.png?v=" + encodeURIComponent(world?.joinUrl || "")}
        alt="QR code to join the queue"
      />
      <strong>Scan to join</strong>
      <span className="ticket-foot">
        Use your phone <ArrowUpRight size={12} />
      </span>
    </a>
  );
}
export function Podium({ w }) {
  const seconds = Math.floor(w.elapsed / 1000);
  return (
    <div className="podium">
      <div className="eyebrow">
        <Crown size={16} />{" "}
        {w.manual ? "GAME ENDED BY HOST" : "FESTIVAL ROYALTY"}
      </div>
      <h2>{w.manual ? "That’s a wrap!" : "The crowns are yours!"}</h2>
      <div className="winners">
        {[
          ["Cat Queen", w.queen],
          ["Cat King", w.king],
        ].map(([title, id]) => (
          <div key={title} className="winner">
            <div className="winner-stage">
              {id ? (
                <Avatar a={w.people[id].avatar} size={98} crown />
              ) : (
                <Crown size={38} />
              )}
            </div>
            <span className="winner-title">{title}</span>
            <strong>{id ? w.people[id].name : "Unawarded"}</strong>
          </div>
        ))}
      </div>
      {w.queen && w.queen === w.king && (
        <p className="double-crown">
          Both crowns for {w.people[w.queen].name}!
        </p>
      )}
      <div className="final-totals">
        <b>{w.total} players</b>
        <i /> <b>{w.hits} strikes</b>
        <i />{" "}
        <b>
          {Math.floor(seconds / 60)}m {seconds % 60}s
        </b>
      </div>
      <p>
        Strongest hit {w.best}% · {w.perfect} perfect hits
      </p>
    </div>
  );
}
function GuideArt({ type }) {
  return (
    <svg viewBox="0 0 64 60" aria-hidden="true" className={"guide-art " + type}>
      <g
        stroke="#293b38"
        strokeWidth="2.3"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {type === "phone" ? (
          <g transform="rotate(-12 32 30)">
            <rect x="17" y="5" width="30" height="48" rx="5" fill="#6baaa0" />
            <rect x="20" y="7" width="24" height="39" rx="2" fill="#f3ebce" />
            <path
              d="M25 14h6v6h-6zM34 14h6v6h-6zM25 25h6v6h-6z"
              fill="#344b44"
            />
            <path d="M35 25h4v4h-3v4M29 36h5M30 49h4" />
            <path d="M9 12l-4-3M51 34l5 2" stroke="#dd9c3d" />
          </g>
        ) : type === "bat" ? (
          <g transform="rotate(35 32 30)">
            <path
              d="M25 11Q25 5 31 5Q39 5 39 12L35 36L35 49Q38 50 36 53H27Q25 50 29 49L29 37Z"
              fill="#dca35e"
            />
            <path d="M29 36h6M29 40h6M29 44h6M30 11l1 14" stroke="#916039" />
            <path
              d="M14 20q-6 7-5 15M47 22q3 6 1 11"
              fill="none"
              stroke="#7ea49c"
            />
          </g>
        ) : (
          <>
            <path
              d="M7 17l13 9 11-18 12 17 13-11-6 33Q31 52 13 46z"
              fill="#edb642"
            />
            <path d="M13 40q20 6 38 0v7q-20 6-37 0z" fill="#e69a3c" />
            <path d="M29 28l4-6 4 6-4 6z" fill="#67afa3" />
            <circle cx="7" cy="16" r="3" fill="#ed8a79" />
            <circle cx="31" cy="8" r="3" fill="#ed8a79" />
            <circle cx="56" cy="14" r="3" fill="#ed8a79" />
          </>
        )}
      </g>
    </svg>
  );
}
export function Guide() {
  return (
    <section className="guide">
      <div className="guide-head">
        <span className="eyebrow">
          <Joystick size={16} /> GAME GUIDE
        </span>
        <h2>How to play</h2>
      </div>
      {[
        [
          "phone",
          "01",
          "Join the queue",
          "Scan the code and create your character.",
        ],
        ["bat", "02", "Time your swing", "Stop the marker in the green zone."],
        [
          "crown",
          "03",
          "Claim the crown",
          "Drop the bottom for Queen. Last board for King.",
        ],
      ].map(([type, n, title, desc]) => (
        <div className="guide-step" key={n}>
          <GuideArt type={type} />
          <div>
            <span className="step-num">STEP {n}</span>
            <h3>{title}</h3>
            <p>{desc}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
export function Display({ world: w, online }) {
  const canvas = useRef(null),
    world = useRef(w),
    last = useRef(null);
  world.current = w;
  useEffect(() => startScene(canvas.current, world, sound), []);
  useEffect(() => {
    if (!w) return;
    volume(w.audio);
    if (last.current && w.queue.length > last.current.queue.length)
      sound("join");
    if (w.king && !last.current?.king && last.current?.id === w.id)
      sound("final");
    last.current = w;
  }, [w]);
  const phase = w?.phase || "Lobby",
    n = w?.queue.length || 0,
    actor = w?.people[w.actor?.id || w.queue[0]],
    qrSmall = phase !== "Lobby";
  return (
    <div className="display-page">
      <Header mode="Shared display" online={online} />
      <main className="grounds">
        <div className="mast">
          <div>
            <div className="eyebrow">
              <Flag size={14} fill="currentColor" /> FASTELAVN FESTIVAL
            </div>
            <h1>
              Festival grounds<span className="title-dot">.</span>
            </h1>
          </div>
          <div className="mast-info">
            <Tag tone="mint">
              <i className="led" />
              {phase === "Lobby"
                ? "Lobby open"
                : phase === "Running"
                  ? "Game live"
                  : phase === "Paused"
                    ? "Game paused"
                    : "Festival finished"}
            </Tag>
            <span className="player-count">
              <Users size={17} />
              <b>{n}</b> {n === 1 ? "player" : "players"}
            </span>
          </div>
        </div>
        <section className="arena">
          <div className="world">
            <canvas
              ref={canvas}
              aria-label="Animated Fastelavn festival grounds with a hanging barrel, costumed characters and queue"
            />
            <div className="location">
              <span className="marker">
                <MapPin size={14} />
              </span>{" "}
              Fastelavn Square
            </div>
            <Qr world={w} small={qrSmall} />
            {phase === "Paused" && (
              <div className="scene-msg">
                <span className="eyebrow">INTERMISSION</span>
                <strong>Game paused</strong>
              </div>
            )}
            {phase === "Finished" && <Podium w={w} />}
            {w?.event?.title === "Cat Queen" &&
              phase === "Running" &&
              Date.now() + w.clock - w.event.at < 3500 && (
                <div className="queen-banner">
                  <Crown />
                  <Avatar size={55} a={w.people[w.queen].avatar} />
                  <strong>{w.people[w.queen].name} is Cat Queen!</strong>
                </div>
              )}
          </div>
          <div className="ticker">
            <span className="ticker-label">
              <Radio size={17} /> FESTIVAL FEED
            </span>
            <span className="ticker-text">
              {!online
                ? "Connecting to the host…"
                : phase === "Lobby"
                  ? n
                    ? "The queue is forming. Waiting for the host to start."
                    : "The gates are open. Scan to join the queue!"
                  : phase === "Paused"
                    ? "The festival is paused. Your place is saved."
                    : phase === "Finished"
                      ? "The festival has finished."
                      : actor
                        ? actor.name + " is up at the barrel."
                        : "Waiting for the next festival player."}
            </span>
            <span className="ticker-end">
              <i /> {phase === "Lobby" ? "ON STANDBY" : phase.toUpperCase()}
            </span>
          </div>
        </section>
        <Guide />
      </main>
    </div>
  );
}
