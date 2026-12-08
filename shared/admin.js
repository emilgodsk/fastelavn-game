import { maxPlayerNameLength, validPlayerName } from "./game.js";

const must = (value, message) => {
  if (!value) throw Error(message);
};
export function admin(g, a) {
  const s = g.s;
  switch (a.action) {
    case "start":
      return g.start();
    case "pause":
      return g.pause();
    case "resume":
      return g.resume();
    case "shuffle":
      return g.shuffle();
    case "skip":
      return g.skip(a.id || s.queue[0]);
    case "reorder":
      return g.reorder(a.id, a.offset);
    case "end":
      must(a.confirm === true, "Confirm ending the game.");
      return g.end();
    case "reset":
      must(a.confirm === true, "Confirm the new lobby.");
      if (a.resetSettings === true) {
        must(a.keep === false, "Resetting settings must clear all players.");
        return g.reset(false, false, true);
      }
      return g.reset(a.keep !== false, a.shuffle === true);
    case "remove":
      must(a.confirm === true, "Confirm removal.");
      return g.remove(a.id);
    case "inactive":
      must(a.confirm === true, "Confirm removal.");
      for (const id of [...s.queue])
        if (!s.people[id].online) g.remove(id, false);
      return;
    case "rename": {
      const p = g.player(a.id);
      must(
        validPlayerName(a.name),
        `Choose a name of 1–${maxPlayerNameLength} characters.`,
      );
      p.name = a.name.trim();
      return;
    }
    case "settings":
      return g.settings(a.values);
    case "durability":
      return g.setDurability(a.percent);
    case "url": {
      const u = new URL(a.url);
      must(
        ["http:", "https:"].includes(u.protocol) &&
          !u.username &&
          !u.password &&
          u.href.length <= 400,
        "Enter a local HTTP or HTTPS address.",
      );
      u.pathname = "/join";
      u.search = "";
      u.hash = "";
      s.joinUrl = u.href;
      s.manualAddress = true;
      delete s.beforeTunnel;
      return;
    }
    case "demo":
      return g.demo(a.count);
    case "rate":
      must([1, 4, 12, 30].includes(a.value), "Choose a rehearsal speed.");
      s.simRate = a.value;
      return;
    case "style":
      must(
        ["Mixed", "Precise", "Miss", "Random"].includes(a.value),
        "Choose a timing profile.",
      );
      s.simStyle = a.value;
      return;
    case "botDrop": {
      const p = g.player(a.id);
      must(p.bot, "Choose a simulated player.");
      if (p.online) g.disconnect(p.id);
      else {
        must(
          s.queue.includes(p.id) || s.queue.length < s.settings.capacity,
          "The queue is full.",
        );
        p.online = true;
        p.off = 0;
        if (!s.queue.includes(p.id)) s.queue.push(p.id);
        g.prepare(Date.now());
      }
      return;
    }
    case "force": {
      const p = g.player(a.id);
      must(
        s.phase === "Running" &&
          p.bot &&
          p.c &&
          !p.locked &&
          Number.isInteger(a.power) &&
          a.power >= 1 &&
          a.power <= 100,
        "Choose an eligible simulated player with an unlocked strike.",
      );
      p.locked = { challenge: p.c.id, power: a.power };
      return;
    }
    default:
      throw Error("Unknown host action.");
  }
}
