import { randomUUID, randomBytes, createHash, createHmac } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import {
  defaults,
  swingDurationMs,
  themes,
  maxPlayerNameLength,
  validPlayerName,
  limits,
  liveKeys,
  validAvatar,
  indicator,
  randomAvatar,
} from "../shared/game.js";
const uid = randomUUID;
export const hash = (s) => createHash("sha256").update(s).digest("hex");
const ensure = (ok, msg) => {
  if (!ok) throw Error(msg);
};
const stats = () => ({ count: 0, sum: 0, best: 0, last: 0, perfect: 0 });
const empty = () => ({
  id: uid(),
  phase: "Lobby",
  people: {},
  queue: [],
  settings: { ...defaults },
  rules: { ...defaults },
  first: [],
  event: null,
  actor: null,
  queen: null,
  king: null,
  hits: 0,
  damage: 0,
  max: 0,
  boards: 16,
  bottom: true,
  started: 0,
  ended: 0,
  elapsed: 0,
  since: 0,
  manual: false,
  joinUrl: "",
  next: 0,
  simRate: 1,
  simStyle: "Mixed",
  resolutions: {},
  pausedAt: 0,
});
function nameOf(n) {
  ensure(
    validPlayerName(n),
    `Choose a name between 1 and ${maxPlayerNameLength} characters.`,
  );
  return n.trim();
}
export class Game {
  constructor(file = ":memory:", now = Date.now()) {
    this.db = new DatabaseSync(file);
    this.db.exec(
      "PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS game (id INTEGER PRIMARY KEY, body TEXT NOT NULL)",
    );
    this.put = this.db.prepare("INSERT OR REPLACE INTO game VALUES(1,?)");
    const row = this.db.prepare("SELECT body FROM game WHERE id=1").get();
    this.s = row ? JSON.parse(row.body) : empty();
    if (row) {
      this.s.settings = { ...defaults, ...this.s.settings };
      this.s.rules = { ...defaults, ...this.s.rules };
      // Older versions called the original palette "default". Keep the
      // Mastercard theme as today's default while preserving it as Classic.
      if (this.s.settings.theme === "default")
        this.s.settings.theme = defaults.theme;
      if (this.s.rules.theme === "default") this.s.rules.theme = defaults.theme;
      for (const p of Object.values(this.s.people))
        if (!p.bot) {
          p.online = false;
          p.off = now;
        }
      if (this.s.phase === "Running") {
        const last = this.s.saved || now;
        this.pause(last);
        if (this.s.settings.autoResume) this.resume(now);
      }
    }
    this.save(now);
  }
  save(now = Date.now()) {
    this.s.saved = now;
    this.put.run(JSON.stringify(this.s));
  }
  close() {
    this.db.close();
  }
  join(name, avatar, now = Date.now(), bot = false, entry) {
    const s = this.s;
    name = nameOf(name);
    ensure(validAvatar(avatar), "Choose a valid costume.");
    // Retried joins from the same browser recover the original acknowledgement.
    let entryHash, salt;
    if (entry !== undefined) {
      ensure(
        typeof entry === "string" && /^[a-f0-9]{64}$/.test(entry),
        "Reopen the costume booth.",
      );
      entryHash = hash(entry);
      const existing = Object.values(s.people).find(
        (p) => !p.removed && p.entryHash === entryHash,
      );
      if (existing) {
        const token = createHmac("sha256", existing.salt)
          .update(entry)
          .digest("hex");
        return { id: this.connect(token, now), token };
      }
      salt = randomBytes(32).toString("hex");
    }
    ensure(
      s.queue.length < s.settings.capacity,
      "The queue is full. Try again shortly.",
    );
    ensure(
      s.phase === "Lobby" || s.phase === "Finished" || s.settings.late,
      "Joining is closed for this game.",
    );
    ensure(Object.keys(s.people).length < 1200, "This event session is full.");
    const token = salt
        ? createHmac("sha256", salt).update(entry).digest("hex")
        : randomBytes(32).toString("hex"),
      id = uid();
    s.people[id] = {
      id,
      token: hash(token),
      entryHash,
      salt,
      name,
      avatar,
      bot,
      online: true,
      removed: false,
      off: 0,
      activity: now,
      turn: uid(),
      c: null,
      locked: null,
      stats: stats(),
      played: s.phase !== "Finished",
    };
    s.queue.push(id);
    this.prepare(now);
    return { id, token };
  }
  connect(token, now = Date.now()) {
    ensure(
      typeof token === "string" && token.length === 64,
      "Session expired. Join again.",
    );
    const h = hash(token),
      p = Object.values(this.s.people).find((x) => x.token === h);
    ensure(p && !p.removed, "Your session has ended. Join again.");
    if (!this.s.queue.includes(p.id)) {
      ensure(
        this.s.queue.length < this.s.settings.capacity,
        "The queue is full. Try again shortly.",
      );
      this.s.queue.push(p.id);
    }
    p.online = true;
    p.off = 0;
    p.activity = now;
    this.prepare(now);
    return p.id;
  }
  disconnect(id, now = Date.now()) {
    const p = this.s.people[id];
    if (p) {
      p.online = false;
      p.off = now;
      p.activity = now;
    }
  }
  edit(id, name, avatar) {
    ensure(this.s.settings.editing, "Costume editing is closed.");
    ensure(validAvatar(avatar), "Choose a valid costume.");
    const p = this.player(id);
    p.name = nameOf(name);
    p.avatar = avatar;
    p.activity = Date.now();
  }
  player(id) {
    const p = this.s.people[id];
    ensure(p && !p.removed, "Join the queue first.");
    return p;
  }
  prepare(now) {
    const s = this.s;
    if (s.phase !== "Running") return;
    s.queue.forEach((id, i) => {
      const p = s.people[id];
      if (i >= s.rules.window) {
        if (!p.locked) p.c = null;
        return;
      }
      if (!p.c && !p.locked) {
        p.c = {
          id: uid(),
          turn: p.turn,
          issued: now,
          started: null,
          speed: (0.77 + Math.random() * 0.22) * s.rules.speed,
          offset: Math.random() * 2,
          direction: Math.random() < 0.5 ? 1 : -1,
          target: 0.36 + Math.random() * 0.28,
          width: s.rules.width,
          expires:
            now +
            Math.max(
              90000,
              s.rules.window * (s.rules.seconds + s.rules.grace) * 2000,
            ),
        };
      }
    });
  }
  check(id, challenge, turn, now) {
    const p = this.player(id),
      c = p.c,
      s = this.s;
    ensure(s.phase === "Running", "The game is on hold.");
    ensure(
      s.queue.indexOf(id) >= 0 &&
        s.queue.indexOf(id) < s.rules.window &&
        c &&
        c.id === challenge &&
        p.turn === turn &&
        c.turn === turn &&
        now <= c.expires &&
        (s.actor?.id !== id || now < s.actor.contact),
      "This preparation window has closed.",
    );
    return p;
  }
  begin(id, ch, turn, now = Date.now()) {
    const p = this.check(id, ch, turn, now);
    ensure(!p.locked, "Strike already locked.");
    p.c.started ??= now;
    p.activity = now;
    return { elapsed: now - p.c.started };
  }
  submit(id, ch, turn, ms, now = Date.now()) {
    const p = this.player(id);
    const receipt = this.s.resolutions[turn];
    if (receipt?.id === id && receipt.challenge === ch && ch) return;
    if (p.locked && p.locked.challenge === ch && p.turn === turn) return;
    this.check(id, ch, turn, now);
    const c = p.c;
    ensure(
      c.started !== null &&
        Number.isFinite(ms) &&
        ms >= 0 &&
        ms <= now - c.started + 1000 &&
        ms <= c.expires - c.started,
      "Timing could not be accepted.",
    );
    const pos = indicator(c, ms),
      distance =
        Math.abs(pos - c.target) / (pos < c.target ? c.target : 1 - c.target);
    let power = Math.round(
      this.s.rules.min +
        (100 - this.s.rules.min) * Math.pow(Math.max(0, 1 - distance), 1.25),
    );
    if (!this.s.rules.critical) power = Math.min(power, 95);
    p.locked = { challenge: ch, power };
    p.activity = now;
  }
  start(now = Date.now()) {
    const s = this.s;
    ensure(
      s.phase === "Lobby" && s.queue.length,
      "Add a participant before starting.",
    );
    s.rules = { ...s.settings };
    s.phase = "Running";
    s.started = now;
    s.since = now;
    s.first = [...s.queue];
    s.queue.forEach((id) => (s.people[id].played = true));
    const expected = Math.min(
      (s.rules.minutes * 60) / s.rules.seconds,
      Math.max(18, s.queue.length * 6),
    );
    s.max =
      s.rules.durability ||
      Math.round(
        expected *
          46 *
          (1 + ((Math.random() * 2 - 1) * s.rules.variance) / 100),
      );
    s.next = now + 1800 / s.simRate;
    this.prepare(now);
  }
  pause(now = Date.now()) {
    const s = this.s;
    ensure(s.phase === "Running", "The game must be running.");
    s.elapsed += Math.max(0, now - s.since);
    s.phase = "Paused";
    s.pausedAt = now;
  }
  resume(now = Date.now()) {
    const s = this.s;
    ensure(s.phase === "Paused", "The game must be paused.");
    const delta = now - s.pausedAt;
    s.phase = "Running";
    s.since = now;
    s.next += delta;
    if (s.actor) {
      s.actor.start += delta;
      s.actor.contact += delta;
    }
    for (const p of Object.values(s.people))
      if (p.c) {
        p.c.issued += delta;
        p.c.expires += delta;
        if (p.c.started !== null) p.c.started += delta;
      }
    this.prepare(now);
  }
  end(now = Date.now(), manual = true) {
    const s = this.s;
    ensure(["Paused", "Running"].includes(s.phase), "Start the game first.");
    if (s.phase === "Running") s.elapsed += now - s.since;
    s.phase = "Finished";
    s.ended = now;
    s.manual = manual;
    s.actor = null;
    for (const p of Object.values(s.people)) {
      p.c = null;
      p.locked = null;
    }
  }
  reset(keep = true, shuffle = false, resetSettings = false) {
    const old = this.s,
      next = empty();
    if (!resetSettings) next.settings = { ...old.settings };
    next.joinUrl = old.joinUrl;
    next.manualAddress = old.manualAddress;
    next.beforeTunnel = old.beforeTunnel;
    if (keep) {
      next.people = old.people;
      next.queue = [...old.queue];
      for (const p of Object.values(next.people))
        Object.assign(p, {
          stats: stats(),
          turn: uid(),
          c: null,
          locked: null,
          played: next.queue.includes(p.id),
        });
    }
    this.s = next;
    if (shuffle) this.shuffle();
  }
  shuffle() {
    ensure(this.s.phase === "Lobby", "Shuffle before starting.");
    const q = this.s.queue;
    for (let i = q.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [q[i], q[j]] = [q[j], q[i]];
    }
  }
  remove(id, ban = true) {
    const s = this.s,
      p = this.player(id);
    s.queue = s.queue.filter((x) => x !== id);
    s.first = s.first.filter((x) => x !== id);
    p.c = null;
    p.locked = null;
    p.turn = uid();
    p.removed = ban;
    if (s.actor?.id === id) s.actor = null;
    this.prepare(Date.now());
  }
  skip(id, now = Date.now()) {
    const s = this.s;
    ensure(
      s.phase !== "Finished" && s.queue.includes(id),
      "Choose an active participant.",
    );
    s.queue = s.queue.filter((x) => x !== id);
    s.queue.push(id);
    s.first = s.first.filter((x) => x !== id);
    const p = s.people[id];
    p.turn = uid();
    p.c = null;
    p.locked = null;
    if (s.actor?.id === id) s.actor = null;
    this.prepare(now);
  }
  reorder(id, offset) {
    const s = this.s;
    ensure(
      s.phase === "Paused" && [-1, 1].includes(offset),
      "Pause before reordering.",
    );
    const i = s.queue.indexOf(id),
      j = i + offset;
    ensure(
      i >= 0 && j >= 0 && j < s.queue.length,
      "Already at the end of the line.",
    );
    [s.queue[i], s.queue[j]] = [s.queue[j], s.queue[i]];
    s.actor = null;
  }
  settings(values) {
    for (const [k, v] of Object.entries(values)) {
      ensure(Object.hasOwn(defaults, k), "Unknown setting.");
      if (k === "capacity")
        ensure(
          v >= this.s.queue.length,
          "Capacity must accommodate the current queue.",
        );
      if (k === "theme") ensure(themes.includes(v), "Choose a festival theme.");
      else if (typeof defaults[k] === "boolean")
        ensure(typeof v === "boolean", "Choose on or off.");
      else {
        const [a, b] = limits[k];
        ensure(
          Number.isFinite(v) && v >= a && v <= b,
          "Setting outside allowed range.",
        );
        if (["capacity", "window"].includes(k))
          ensure(Number.isInteger(v), "Choose a whole number.");
      }
    }
    Object.assign(this.s.settings, values);
    for (const k of liveKeys) this.s.rules[k] = this.s.settings[k];
  }
  setDurability(percent) {
    ensure(
      ["Running", "Paused"].includes(this.s.phase) && this.s.max > 0,
      "Start or resume a game before adjusting durability.",
    );
    ensure(
      Number.isFinite(percent) && percent >= 0 && percent <= 100,
      "Choose a durability from 0 to 100 percent.",
    );
    this.s.damage = this.s.max * (1 - percent / 100);
  }
  resolve(id, turn, now = Date.now()) {
    const s = this.s;
    if (s.resolutions[turn]) return false;
    ensure(
      s.phase === "Running" && s.queue[0] === id && s.people[id].turn === turn,
      "The turn has changed.",
    );
    const p = s.people[id],
      auto = !p.locked,
      power = p.locked?.power ?? s.rules.automatic;
    const before = s.boards;
    s.damage += power;
    s.hits++;
    s.first = s.first.filter((x) => x !== id);
    let title = null;
    if (s.bottom && s.damage >= s.max * 0.52) {
      s.bottom = false;
      s.queen = id;
      title = "Cat Queen";
    } else if (!s.bottom) {
      const target = Math.max(
        0,
        16 - Math.floor(((s.damage / s.max - 0.52) * 16) / 0.48),
      );
      s.boards = Math.max(s.first.length ? 1 : 0, s.boards - 2, target);
      if (before > 1) s.boards = Math.max(1, s.boards);
      if (!s.boards) {
        s.king = id;
        title = "Cat King";
      }
    }
    const st = p.stats;
    st.count++;
    st.sum += power;
    st.last = power;
    st.best = Math.max(st.best, power);
    if (power >= 96) st.perfect++;
    s.resolutions[turn] = {
      id,
      power,
      now,
      title,
      challenge: p.locked?.challenge || null,
    };
    s.event = {
      key: turn,
      id,
      name: p.name,
      power,
      auto,
      title,
      at: now,
      fallen: before - s.boards,
    };
    s.queue.push(s.queue.shift());
    p.turn = uid();
    p.c = null;
    p.locked = null;
    s.actor = null;
    if (s.king) this.end(now, false);
    else {
      s.next =
        now +
        (title
          ? 3200
          : Math.max(500, s.rules.seconds * 1000 - swingDurationMs)) /
          s.simRate;
      this.prepare(now);
    }
    return true;
  }
  turnDuration(player) {
    const { rules, simRate } = this.s;
    return (player.locked ? swingDurationMs : rules.grace * 1000) / simRate;
  }
  contactEstimate() {
    const { actor, people, queue, next } = this.s;
    const player = people[queue[0]];
    return player ? (actor?.contact ?? next + this.turnDuration(player)) : null;
  }
  tick(now = Date.now()) {
    const s = this.s;
    let changed = false;
    for (const id of [...s.queue]) {
      const p = s.people[id];
      if (!p.online && now - p.off > s.settings.disconnect * 1000) {
        this.remove(id, false);
        changed = true;
      }
    }
    if (s.phase !== "Running" || !s.queue.length) return changed;
    if (s.actor && now >= s.actor.contact)
      return this.resolve(s.actor.id, s.people[s.actor.id].turn, now);
    for (const id of s.queue.slice(0, s.rules.window)) {
      const p = s.people[id],
        c = p.c;
      if (!c || p.locked) continue;
      if (
        p.bot &&
        p.online &&
        now <= c.expires &&
        now >= c.issued + 350 / s.simRate &&
        s.simStyle !== "Miss" &&
        (s.simStyle !== "Mixed" || parseInt(c.id[0], 16) > 1)
      ) {
        this.begin(id, c.id, p.turn, Math.min(now, c.issued + 20));
        let ms = Math.random() * 1800;
        if (s.simStyle === "Precise") {
          const phase = c.direction > 0 ? c.target : 2 - c.target;
          ms =
            ((((((phase - c.offset) * c.direction) % 2) + 2) % 2) * 1000) /
            c.speed;
        }
        if (ms <= now - c.started + 900) {
          this.submit(id, c.id, p.turn, ms, now);
          changed = true;
        }
      }
    }
    const p = s.people[s.queue[0]];
    if (!s.actor && now >= s.next) {
      const contact = now + this.turnDuration(p);
      if (p.c && !p.bot) p.c.expires = Math.max(p.c.expires, contact);
      s.actor = { id: p.id, start: now, contact };
      changed = true;
    }
    return changed;
  }
  public(now = Date.now()) {
    const s = this.s,
      visible = new Set(
        [...s.queue, s.queen, s.king, s.event?.id].filter(Boolean),
      );
    return {
      id: s.id,
      phase: s.phase,
      queue: s.queue,
      people: Object.fromEntries(
        [...visible].map((id) => {
          const { name, avatar } = s.people[id];
          return [id, { id, name, avatar }];
        }),
      ),
      actor: s.actor,
      tempo: s.simRate,
      pausedAt: s.phase === "Paused" ? s.pausedAt : 0,
      event: s.event,
      bottom: s.bottom,
      boards: s.boards,
      cracks: Math.min(3, Math.floor((s.damage / (s.max || 1)) * 8)),
      queen: s.queen,
      king: s.king,
      manual: s.manual,
      capacity: s.settings.capacity,
      started: s.started,
      hits: s.hits,
      elapsed: s.elapsed + (s.phase === "Running" ? now - s.since : 0),
      total: Object.values(s.people).filter((p) => p.played).length,
      best: Math.max(0, ...Object.values(s.people).map((p) => p.stats.best)),
      perfect: Object.values(s.people).reduce((a, p) => a + p.stats.perfect, 0),
      audio: {
        music: s.settings.music,
        effects: s.settings.effects,
        celebration: s.settings.celebration,
      },
      shake: s.settings.shake,
      now,
      joinUrl: s.joinUrl,
      seconds: s.rules.seconds / s.simRate,
      strikeWindowSeconds: s.rules.grace / s.simRate,
      editing: s.settings.editing,
      theme: s.settings.theme ?? defaults.theme,
    };
  }
  mine(id) {
    const p = this.s.people[id];
    if (!p || p.removed) return { removed: true };
    return {
      id,
      name: p.name,
      avatar: p.avatar,
      stats: p.stats,
      turn: p.turn,
      c: p.locked ? null : p.c,
      locked: !!p.locked,
    };
  }
  demo(n, now = Date.now()) {
    ensure([1, 10, 20, 40, 60].includes(n), "Select a demo size.");
    const names =
      "Alma Otto Frida Viggo Freja Hugo Signe Aksel Astrid Felix Saga Oscar Ingrid Emil Liv Theo Nora Storm Solveig Finn Ella Erik Agnes Bo Maja August Ida Karl Luna Max Rosa Silas Vera Niels Lily Mads Alba Oskar Selma Thor".split(
        " ",
      );
    const base = Object.values(this.s.people).filter((p) => p.bot).length;
    for (
      let i = 0;
      i < n && this.s.queue.length < this.s.settings.capacity;
      i++
    ) {
      const j = base + i;
      this.join(
        names[j % names.length] +
          (j >= names.length ? " " + (Math.floor(j / names.length) + 1) : ""),
        randomAvatar(),
        now,
        true,
      );
    }
  }
}
