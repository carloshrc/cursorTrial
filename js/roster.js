// Novo lutador: acrescente um objeto nesta lista.
// special.type pode ser "shuriken", "charge", "splash" ou "dive".
// Um tipo inédito também precisa de um caso em combat.js.

export const ROSTER = [
  {
    id: "kage",
    name: "Kage",
    blurb: "Leve e rápida. Shuriken veloz.",
    colors: {
      body: "#8d6a45",
      belly: "#e2c396",
      dark: "#5c412b",
      scarf: "#d64545",
      band: "#1c1c28",
      accent: "#d7dde8",
    },
    accessory: "star",
    speed: 270,
    jump: 760,
    scale: 1,
    hp: 100,
    punch: { damage: 6, reach: 50, duration: 0.22, activeStart: 0.05, activeEnd: 0.12, knockback: 170 },
    kick: { damage: 10, reach: 66, duration: 0.32, activeStart: 0.09, activeEnd: 0.18, knockback: 250 },
    special: { type: "shuriken", damage: 8, speed: 540, cooldown: 0.65, width: 16, height: 16, knockback: 180 },
  },
  {
    id: "dengo",
    name: "Dengo",
    blurb: "Lenta e forte. Investida.",
    colors: {
      body: "#6e4b32",
      belly: "#c9a36d",
      dark: "#46301f",
      scarf: "#e07a3d",
      band: "#3a2416",
      accent: "#f0d2a4",
    },
    accessory: "band",
    speed: 175,
    jump: 640,
    scale: 1.14,
    hp: 120,
    punch: { damage: 9, reach: 46, duration: 0.3, activeStart: 0.09, activeEnd: 0.18, knockback: 210 },
    kick: { damage: 14, reach: 60, duration: 0.4, activeStart: 0.13, activeEnd: 0.24, knockback: 320 },
    special: { type: "charge", damage: 16, speed: 480, duration: 0.42, cooldown: 1.05, knockback: 400 },
  },
  {
    id: "lagoa",
    name: "Lagoa",
    blurb: "Equilibrada. Jato que empurra.",
    colors: {
      body: "#7d654c",
      belly: "#f0e2c4",
      dark: "#4e3b2c",
      scarf: "#3aa0c8",
      band: "#1d4e89",
      accent: "#9ad7ef",
    },
    accessory: "drop",
    speed: 220,
    jump: 700,
    scale: 1.02,
    hp: 105,
    punch: { damage: 7, reach: 48, duration: 0.24, activeStart: 0.06, activeEnd: 0.14, knockback: 190 },
    kick: { damage: 11, reach: 62, duration: 0.34, activeStart: 0.1, activeEnd: 0.2, knockback: 270 },
    special: { type: "splash", damage: 8, speed: 300, cooldown: 0.85, width: 58, height: 30, knockback: 360 },
  },
  {
    id: "folha",
    name: "Folha",
    blurb: "Pulo alto. Mergulho diagonal.",
    colors: {
      body: "#a68458",
      belly: "#f3d7a6",
      dark: "#6d5234",
      scarf: "#7dba5a",
      band: "#2f6b3a",
      accent: "#d8f5b0",
    },
    accessory: "leaf",
    speed: 245,
    jump: 880,
    scale: 0.92,
    hp: 90,
    punch: { damage: 6, reach: 48, duration: 0.2, activeStart: 0.04, activeEnd: 0.11, knockback: 160 },
    kick: { damage: 9, reach: 64, duration: 0.3, activeStart: 0.08, activeEnd: 0.16, knockback: 230 },
    special: { type: "dive", damage: 14, hop: 340, diveVx: 360, diveVy: 820, cooldown: 0.85, knockback: 280 },
  },
];

export function findFighter(id) {
  return ROSTER.find((fighter) => fighter.id === id) ?? ROSTER[0];
}
