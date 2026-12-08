export const wardrobe = {
  skin: [
    "Porcelain",
    "Peach",
    "Honey",
    "Amber",
    "Olive",
    "Copper",
    "Umber",
    "Espresso",
  ],
  hair: [
    "Crop",
    "Waves",
    "Bob",
    "Curls",
    "Quiff",
    "Side part",
    "Braids",
    "Bun",
    "Mohawk",
    "Spikes",
    "Pigtails",
    "Shag",
    "Afro",
    "Long",
    "Bald",
  ],
  hairColor: [
    "Espresso",
    "Chestnut",
    "Honey",
    "Amber",
    "Auburn",
    "Silver",
    "Snow",
    "Rose",
    "Plum",
    "Midnight",
    "Teal",
    "Copper",
  ],
  face: [
    "Cheerful",
    "Grinning",
    "Winking",
    "Curious",
    "Determined",
    "Sleepy",
    "Surprised",
    "Blushing",
    "Freckled",
    "Mischievous",
  ],
  hat: [
    "Bare head",
    "Pirate",
    "Viking",
    "Knight",
    "Astronaut",
    "Dinosaur",
    "Wizard",
    "Witch",
    "Cowboy",
    "Ninja",
    "Robot",
    "Royal crown",
    "Tiara",
    "Jester",
    "Hero mask",
    "Ghost",
    "Cat ears",
    "Monster",
    "Chef",
    "Detective",
    "Scientist",
    "Alien",
    "Sailor",
    "Flower crown",
    "Top hat",
    "Bear ears",
  ],
  outfit: [
    "Festival vest",
    "Pirate",
    "Viking",
    "Knight",
    "Astronaut",
    "Dinosaur",
    "Wizard",
    "Witch",
    "Cowboy",
    "Ninja",
    "Robot",
    "King",
    "Queen",
    "Clown",
    "Superhero",
    "Ghost",
    "Cat",
    "Monster",
    "Chef",
    "Detective",
    "Scientist",
    "Alien",
    "Sailor",
    "Gardener",
    "Ringmaster",
    "Harlequin",
  ],
  accessory: [
    "None",
    "Scarf",
    "Spectacles",
    "Sunglasses",
    "Eye patch",
    "Bow tie",
    "Gold chain",
    "Cape",
    "Medal",
    "Satchel",
    "Flower",
    "Moustache",
    "Bandana",
    "Monocle",
    "Camera",
    "Brooch",
    "Suspenders",
    "Neckerchief",
    "Goggles",
    "Ribbon",
    "Star pin",
  ],
  shoes: [
    "Boots",
    "Trainers",
    "Clogs",
    "Slippers",
    "Knight boots",
    "Space boots",
    "Cowboy boots",
    "High tops",
    "Jester shoes",
    "Sandals",
  ],
  color: [
    "Tomato",
    "Marigold",
    "Sunshine",
    "Meadow",
    "Lagoon",
    "Ocean",
    "Midnight",
    "Lavender",
    "Plum",
    "Rose",
    "Cream",
    "Charcoal",
  ],
  trim: [
    "Tomato",
    "Marigold",
    "Sunshine",
    "Meadow",
    "Lagoon",
    "Ocean",
    "Midnight",
    "Lavender",
    "Plum",
    "Rose",
    "Cream",
    "Charcoal",
  ],
};
export const palette = [
  "#e65443",
  "#e88b35",
  "#ffcd57",
  "#75a655",
  "#46b5ab",
  "#427eac",
  "#324968",
  "#9b83cd",
  "#89538b",
  "#e886ab",
  "#fff2cc",
  "#444356",
];
export const skins = [
  "#ffe2c6",
  "#f5c5a1",
  "#e7ad7b",
  "#d59260",
  "#bf9169",
  "#aa704f",
  "#80523b",
  "#603d32",
];
export const hairs = [
  "#42343a",
  "#73452e",
  "#d2a04b",
  "#efbd62",
  "#a44837",
  "#9a9caa",
  "#f3e8cd",
  "#ef84a0",
  "#86578b",
  "#35465b",
  "#509c97",
  "#c6653f",
];
export const defaultAvatar = {
  skin: 2,
  hair: 1,
  hairColor: 1,
  face: 0,
  hat: 2,
  outfit: 2,
  accessory: 1,
  shoes: 0,
  color: 4,
  trim: 2,
};
export const randomAvatar = () =>
  Object.fromEntries(
    Object.entries(wardrobe).map(([k, v]) => [
      k,
      Math.floor(Math.random() * v.length),
    ]),
  );
export function validAvatar(a) {
  return (
    a &&
    typeof a === "object" &&
    Object.entries(wardrobe).every(
      ([k, v]) => Number.isInteger(a[k]) && a[k] >= 0 && a[k] < v.length,
    ) &&
    Object.keys(a).length === Object.keys(wardrobe).length
  );
}
export function indicator(c, ms) {
  const phase =
    (((c.offset + (c.direction * ms * c.speed) / 1000) % 2) + 2) % 2;
  return phase > 1 ? 2 - phase : phase;
}
export const quality = (power) =>
  power >= 96
    ? "Perfect hit"
    : power >= 81
      ? "Powerful hit"
      : power >= 56
        ? "Good hit"
        : power >= 31
          ? "Decent hit"
          : "Weak hit";
export const maxPlayerNameLength = 32;
export const validPlayerName = (name) =>
  typeof name === "string" &&
  name.trim().length > 0 &&
  [...name.trim()].length <= maxPlayerNameLength &&
  !/[\x00-\x1f\x7f]/.test(name);
export const themes = ["classic", "open-finance", "open-finance-mastercard"];

export const swingDurationMs = 1100;

export const defaults = {
  theme: "open-finance-mastercard",
  capacity: 60,
  minutes: 10,
  seconds: 3,
  window: 5,
  grace: 3,
  min: 10,
  automatic: 10,
  speed: 1,
  width: 0.18,
  critical: true,
  late: true,
  editing: true,
  disconnect: 60,
  durability: 0,
  variance: 12,
  music: 35,
  effects: 75,
  celebration: 80,
  shake: true,
  autoResume: false,
};
export const limits = {
  capacity: [1, 120],
  minutes: [1, 60],
  seconds: [2.5, 8],
  window: [1, 20],
  grace: [2, 30],
  min: [1, 50],
  automatic: [1, 50],
  speed: [0.5, 2],
  width: [0.1, 0.35],
  disconnect: [5, 600],
  durability: [0, 100000],
  variance: [0, 40],
  music: [0, 100],
  effects: [0, 100],
  celebration: [0, 100],
};
export const liveKeys = [
  "theme",
  "capacity",
  "music",
  "effects",
  "celebration",
  "shake",
  "autoResume",
  "late",
  "editing",
  "disconnect",
];
