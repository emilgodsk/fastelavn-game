let generation = 0,
  ac = null,
  music = null,
  on = false,
  mix = { music: 35, effects: 75, celebration: 80 };
const samples = new Map();
async function sample(n) {
  if (!samples.has(n))
    samples.set(
      n,
      fetch("/audio/" + n + ".wav")
        .then((r) => r.arrayBuffer())
        .then((b) => ac.decodeAudioData(b)),
    );
  return samples.get(n);
}
export function volume(v) {
  mix = v;
  if (music) music.gain.gain.value = (mix.music / 100) * 0.55;
}
async function play(n, group, loop = false) {
  if (!on || !ac) return;
  try {
    const version = generation;
    const buf = await sample(n);
    if (!on || version !== generation || (loop && music)) return;
    const src = ac.createBufferSource(),
      gain = ac.createGain();
    src.buffer = buf;
    src.loop = loop;
    gain.gain.value = (mix[group] / 100) * (loop ? 0.55 : 0.72);
    src.connect(gain);
    gain.connect(ac.destination);
    src.onended = () => {
      src.disconnect();
      gain.disconnect();
    };
    src.start();
    if (loop) music = { src, gain };
  } catch {
    samples.delete(n);
  }
}
export async function toggleAudio(background) {
  if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
  await ac.resume();
  on = !on;
  generation++;
  if (!on && music) {
    music.src.stop();
    music = null;
  }
  if (on) {
    if (background) play("village", "music", true);
    else play("ready", "effects");
  }
  return on;
}
export function sound(type, power = 0) {
  if (!on) return;
  const n =
    type === "hit"
      ? power >= 96
        ? "perfect"
        : power >= 81
          ? "power"
          : power <= 30
            ? "weak"
            : "impact"
      : type;
  const group = ["celebrate", "final", "cheer"].includes(n)
    ? "celebration"
    : "effects";
  play(n, group);
  if (n === "celebrate" || n === "final") play("cheer", group);
}
