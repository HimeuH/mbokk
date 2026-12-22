/**
 * Poster artwork palettes. Deliberately separate from the app theme in
 * globals.css: a poster is an exported picture in the look families already
 * share on WhatsApp, not a screen of the app.
 */
export type PosterStyleId = "jardin" | "mosquee" | "or" | "royal";

type PlaqueShape = "leaf" | "cartouche" | "plank" | "scallop";

export interface PosterStyle {
  id: PosterStyleId;
  shape: PlaqueShape;
  /** Top → bottom of the background. */
  sky: [string, string];
  scenery: boolean;
  mosque: boolean;
  flowers: boolean;
  /** Dark, mid, highlight. */
  bark: [string, string, string];
  /** [edge, centre] pairs. */
  leaves: [string, string][];
  plaque: [string, string];
  frame: string[];
  text: string;
  badge: string;
  badgeText: string;
  banner: [string, string];
  bannerText: string;
  child: string;
  childText: string;
}

const GOLD = ["#8f5f14", "#f6d676", "#c48d2a", "#fff1b5", "#a06c18"];

export const POSTER_STYLES: PosterStyle[] = [
  {
    id: "jardin",
    shape: "leaf",
    sky: ["#3f9fee", "#d9f0ff"],
    scenery: true,
    mosque: false,
    flowers: false,
    bark: ["#4a2a12", "#8a5529", "#c98f52"],
    leaves: [["#1c6b14", "#58b52c"], ["#2b8a1b", "#7ccb3c"], ["#14530f", "#3c9423"]],
    plaque: ["#fffaea", "#f5dfae"],
    frame: GOLD,
    text: "#14204f",
    badge: "#14204f",
    badgeText: "#ffffff",
    banner: ["#fff8e2", "#f2d694"],
    bannerText: "#14204f",
    child: "#eef6ff",
    childText: "#14204f",
  },
  {
    id: "mosquee",
    shape: "cartouche",
    sky: ["#2f93e8", "#e4f4ff"],
    scenery: true,
    mosque: true,
    flowers: false,
    bark: ["#40230e", "#7d4b22", "#bd8148"],
    leaves: [["#17611a", "#4fae35"], ["#0f4a16", "#35902b"], ["#2a8524", "#82cc4c"]],
    plaque: ["#fffdf5", "#f3e8cc"],
    frame: GOLD,
    text: "#111111",
    badge: "#0b4a22",
    badgeText: "#ffffff",
    banner: ["#0f5c2c", "#06351a"],
    bannerText: "#ffffff",
    child: "#eef8ee",
    childText: "#0b3318",
  },
  {
    id: "or",
    shape: "plank",
    sky: ["#2f86e0", "#cfeaff"],
    scenery: true,
    mosque: false,
    flowers: true,
    bark: ["#8a5a0c", "#dda32c", "#ffe88f"],
    leaves: [["#1b5e1c", "#4ca032"], ["#114a16", "#378a2b"]],
    plaque: ["#f9dfa6", "#e0ad62"],
    frame: ["#6d430f", "#c78f3e", "#8a5a1e", "#dcae62", "#6d430f"],
    text: "#141a80",
    badge: "#c81e1e",
    badgeText: "#ffffff",
    banner: ["#fbe3ae", "#dda75a"],
    bannerText: "#141a80",
    child: "#fff6df",
    childText: "#141a80",
  },
  {
    id: "royal",
    shape: "scallop",
    sky: ["#ffffff", "#f3f1ea"],
    scenery: false,
    mosque: false,
    flowers: false,
    bark: ["#0a1f6b", "#1f49c0", "#e9bf4d"],
    leaves: [["#0b2380", "#2f63e0"], ["#a87414", "#f7d86f"], ["#071a5e", "#1c44b4"]],
    plaque: ["#12308f", "#07164f"],
    frame: GOLD,
    text: "#ffe48a",
    badge: "#e2b13c",
    badgeText: "#07164f",
    banner: ["#12308f", "#07164f"],
    bannerText: "#ffe48a",
    child: "#fbf5e0",
    childText: "#07164f",
  },
];
