import React, { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  VolumeX,
  Maximize,
  Minimize,
  Users,
  Ticket,
  Crown,
} from "lucide-react";
import { drawAvatar, sprite } from "./avatar.js";
import { toggleAudio, sound, volume } from "./audio.js";
import { startScene } from "./scene.js";
export function FitName({ as: Element = "span", children, className = "" }) {
  const box = useRef(null);
  const text = useRef(null);
  useEffect(() => {
    const outer = box.current;
    const inner = text.current;
    function fit() {
      inner.style.fontSize = "";
      const available = outer.clientWidth;
      const natural = inner.getBoundingClientRect().width;
      if (available && natural > available) {
        const size = parseFloat(getComputedStyle(inner).fontSize);
        inner.style.fontSize = `${Math.floor((size * available * 10) / natural) / 10}px`;
      }
    }
    const observer = new ResizeObserver(fit);
    observer.observe(outer);
    fit();
    let mounted = true;
    document.fonts.ready.then(() => {
      if (mounted) fit();
    });
    return () => {
      mounted = false;
      observer.disconnect();
    };
  }, [children]);
  return (
    <Element ref={box} className={`fit-name ${className}`}>
      <span ref={text}>{children}</span>
    </Element>
  );
}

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
          {mode === "Shared display" && (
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
  const [qr, setQr] = useState("");
  useEffect(() => {
    let cancelled = false;
    if (world?.joinUrl)
      import("qrcode")
        .then(({ default: QRCode }) =>
          QRCode.toDataURL(world.joinUrl, {
            width: 360,
            margin: 4,
            errorCorrectionLevel: "M",
          }),
        )
        .then((url) => {
          if (!cancelled) setQr(url);
        });
    return () => {
      cancelled = true;
    };
  }, [world?.joinUrl]);
  return (
    <a
      className={"join-pass " + (small ? "small" : "")}
      href={world?.joinUrl || "/join"}
      target="_blank"
      rel="noreferrer"
      aria-label="Scan to join or open the costume booth"
    >
      <span className="ticket-top">
        <Ticket size={14} /> PLAYER PASS
      </span>
      <img src={qr || undefined} alt="QR code to join the queue" />
      <strong>Scan to join</strong>
      <span
        className="join-url"
        style={{
          "--url-length": (world?.joinUrl || "Loading address…").length,
        }}
      >
        {world?.joinUrl || "Loading address…"}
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
            <FitName as="strong">
              {id ? w.people[id].name : "Unawarded"}
            </FitName>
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
        <section className="arena">
          <div className="world">
            <canvas
              ref={canvas}
              aria-label="Animated Fastelavn festival grounds with a hanging barrel, costumed characters and queue"
            />
            <div className="display-status" role="status">
              <i className={online ? "led" : "led down"} />
              <span>
                {!online
                  ? "Connecting…"
                  : phase === "Lobby"
                    ? "Lobby open"
                    : phase === "Running"
                      ? "Game live"
                      : phase === "Paused"
                        ? "Game paused"
                        : "Festival finished"}
              </span>
              <span className="display-status-divider" />
              <Users size={15} /> <b>{n}</b> {n === 1 ? "player" : "players"}
              {phase === "Running" && actor && (
                <FitName className="display-current">
                  {" "}
                  · {actor.name} is up
                </FitName>
              )}
            </div>
            <Qr world={w} small={qrSmall} />
            {phase === "Paused" && (
              <div className="scene-msg">
                <span className="eyebrow">INTERMISSION</span>
                <strong>Game paused</strong>
              </div>
            )}
            {(w?.queen || w?.king) && (
              <div className="crown-honours">
                {w?.queen && w.people[w.queen] && (
                  <div
                    className="king-honour queen-honour"
                    aria-label="Cat Queen"
                  >
                    <Avatar a={w.people[w.queen].avatar} size={66} crown />
                    <div>
                      <span>
                        <Crown size={13} /> CAT QUEEN
                      </span>
                      <FitName as="strong">{w.people[w.queen].name}</FitName>
                    </div>
                  </div>
                )}
                {w?.king && w.people[w.king] && (
                  <div className="king-honour" aria-label="Cat King">
                    <Avatar a={w.people[w.king].avatar} size={66} crown />
                    <div>
                      <span>
                        <Crown size={13} /> CAT KING
                      </span>
                      <FitName as="strong">{w.people[w.king].name}</FitName>
                    </div>
                  </div>
                )}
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
        </section>
      </main>
    </div>
  );
}
