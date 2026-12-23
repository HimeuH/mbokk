import type { PosterEntry, PosterPage } from "@/lib/poster/content";
import type { PosterStyle } from "@/lib/poster/styles";

/**
 * Draws a poster on a canvas, in the browser. The artwork is code and the names
 * are real text laid over it, so spelling always matches the register, and the
 * browser's own shaping joins Arabic letters (server-side image renderers such
 * as Satori don't handle right-to-left scripts).
 */

export const POSTER_WIDTH = 1080;
const MIN_HEIGHT = 1350;
const CENTER = POSTER_WIDTH / 2;
/** iOS Safari refuses canvases above ~16.7M pixels. */
const MAX_PIXELS = 14_000_000;

export interface PosterFonts {
  arabic: string;
  latin: string;
}

interface Node {
  entry: PosterEntry;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Point {
  x: number;
  y: number;
}

type Ctx = CanvasRenderingContext2D;

const ARABIC = /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff]/;
const CHILD_ROW = 46;

/** Seeded, so the same family always gets the same tree. */
function makeRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- Layout ---------------------------------------------------------------

function layoutNodes(page: PosterPage, style: PosterStyle) {
  const { entries } = page;
  const lineage = entries.length > 0 && entries[0].number === null;
  const hasChildren = entries.some((e) => e.children.length > 0);
  const n = entries.length;

  const cols = lineage ? 1 : n <= 10 && !hasChildren ? 2 : n <= 4 ? 2 : n <= 21 ? 3 : 4;
  const w = [0, 600, 430, 322, 252][cols];
  const step = [0, 0, 540, 350, 262][cols];
  const plaque = [0, 112, 122, 110, 96][cols] * (style.shape === "leaf" ? 1.12 : 1);

  // The short row goes on top, which gives the crown its shape.
  const rows: PosterEntry[][] = [];
  const first = n % cols || cols;
  for (let i = 0; i < n; i = i === 0 ? first : i + cols) {
    rows.push(entries.slice(i, i === 0 ? first : i + cols));
  }

  const rowHeights = rows.map((row) =>
    Math.max(...row.map((e) => plaque + e.children.length * CHILD_ROW)),
  );
  const content = rowHeights.reduce((a, b) => a + b, 0);
  const top = 120;
  const base = 480; // visible trunk + title plaque + ground
  let gap = lineage ? 42 : 48;
  const spare = MIN_HEIGHT - (top + content + gap * rows.length + base);
  if (spare > 0 && rows.length > 0) gap += Math.min(56, spare / rows.length);

  const nodes: Node[] = [];
  let y = top;
  rows.forEach((row, r) => {
    row.forEach((entry, c) => {
      const position = page.rtl ? row.length - 1 - c : c;
      const x = CENTER + (position - (row.length - 1) / 2) * step;
      // Lift the middle column a little so the grid doesn't look like a table.
      const lift = cols === 3 && x === CENTER && !hasChildren ? -20 : 0;
      nodes.push({ entry, x, y: y + lift, w, h: plaque });
    });
    y += rowHeights[r] + gap;
  });

  const height = Math.max(MIN_HEIGHT, y + base);
  return { nodes, height, lineage };
}

// --- Primitives -----------------------------------------------------------

function gold(ctx: Ctx, stops: string[], x: number, y: number, w: number, h: number) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}

function vertical(ctx: Ctx, [a, b]: [string, string], y0: number, y1: number) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
}

function drawLeaf(
  ctx: Ctx,
  x: number,
  y: number,
  size: number,
  angle: number,
  [edge, centre]: [string, string],
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const g = ctx.createLinearGradient(0, -size * 0.3, 0, size * 0.3);
  g.addColorStop(0, centre);
  g.addColorStop(0.5, centre);
  g.addColorStop(0.52, edge);
  g.addColorStop(1, edge);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(size * 0.25, -size * 0.42, size * 0.7, -size * 0.34, size, 0);
  ctx.bezierCurveTo(size * 0.7, size * 0.34, size * 0.25, size * 0.42, 0, 0);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(size * 0.04, 0);
  ctx.lineTo(size * 0.92, 0);
  for (let i = 1; i <= 3; i++) {
    const at = size * (0.12 + i * 0.18);
    ctx.moveTo(at, 0);
    ctx.lineTo(at + size * 0.14, -size * 0.16);
    ctx.moveTo(at, 0);
    ctx.lineTo(at + size * 0.14, size * 0.16);
  }
  ctx.stroke();
  ctx.restore();
}

function drawFlower(ctx: Ctx, x: number, y: number, r: number, petal: string) {
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 5; i++) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.6, r * 0.38, r * 0.56, 0, 0, Math.PI * 2);
    ctx.fillStyle = petal;
    ctx.fill();
    ctx.strokeStyle = "rgba(90,60,20,0.35)";
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
  ctx.fillStyle = "#f3b21b";
  ctx.fill();
  ctx.restore();
}

/** Tapered limb along a cubic curve: shadow, body, then highlight. */
function drawLimb(
  ctx: Ctx,
  [p0, p1, p2, p3]: [Point, Point, Point, Point],
  from: number,
  to: number,
  [dark, mid, light]: [string, string, string],
) {
  const samples = Array.from({ length: 33 }, (_, i) => {
    const t = i / 32;
    const u = 1 - t;
    const at = (a: number, b: number, c: number, d: number) =>
      u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d;
    const slope = (a: number, b: number, c: number, d: number) =>
      3 * u * u * (b - a) + 6 * u * t * (c - b) + 3 * t * t * (d - c);
    const dx = slope(p0.x, p1.x, p2.x, p3.x);
    const dy = slope(p0.y, p1.y, p2.y, p3.y);
    const len = Math.hypot(dx, dy) || 1;
    return {
      x: at(p0.x, p1.x, p2.x, p3.x),
      y: at(p0.y, p1.y, p2.y, p3.y),
      nx: -dy / len,
      ny: dx / len,
      half: (from + (to - from) * t) / 2,
    };
  });
  const band = (a: number, b: number, color: string, alpha = 1) => {
    ctx.beginPath();
    samples.forEach((s, i) => {
      const x = s.x + s.nx * s.half * a;
      const y = s.y + s.ny * s.half * a;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    [...samples].reverse().forEach((s) => ctx.lineTo(s.x + s.nx * s.half * b, s.y + s.ny * s.half * b));
    ctx.closePath();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.globalAlpha = 1;
  };
  band(-1, 1, dark);
  band(-0.82, 0.82, mid);
  band(-0.45, -0.1, light, 0.75);
  band(0.2, 0.3, dark, 0.45);
  band(0.5, 0.58, dark, 0.35);
}

function plaquePath(ctx: Ctx, shape: PosterStyle["shape"], x: number, y: number, w: number, h: number) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.beginPath();
  if (shape === "leaf") {
    ctx.moveTo(x, cy);
    ctx.bezierCurveTo(x + w * 0.16, y + h * 0.16, x + w * 0.3, y, cx, y);
    ctx.bezierCurveTo(x + w * 0.7, y, x + w * 0.84, y + h * 0.16, x + w, cy);
    ctx.bezierCurveTo(x + w * 0.84, y + h * 0.84, x + w * 0.7, y + h, cx, y + h);
    ctx.bezierCurveTo(x + w * 0.3, y + h, x + w * 0.16, y + h * 0.84, x, cy);
  } else if (shape === "cartouche") {
    const r = Math.min(24, h * 0.22);
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arc(x + w, y, r, Math.PI, Math.PI / 2, true);
    ctx.lineTo(x + w, y + h - r);
    ctx.arc(x + w, y + h, r, -Math.PI / 2, Math.PI, true);
    ctx.lineTo(x + r, y + h);
    ctx.arc(x, y + h, r, 0, -Math.PI / 2, true);
    ctx.lineTo(x, y + r);
    ctx.arc(x, y, r, Math.PI / 2, 0, true);
  } else if (shape === "plank") {
    ctx.roundRect(x, y, w, h, h * 0.32);
  } else {
    // Rounded rectangle whose edge ripples like the enamel plaques.
    const steps = 160;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const ripple = 1 - 0.035 * (1 + Math.cos(a * 16));
      const px = cx + (w / 2) * Math.sign(c) * Math.abs(c) ** 0.55 * ripple;
      const py = cy + (h / 2) * Math.sign(s) * Math.abs(s) ** 0.55 * ripple;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
}

function drawPlaque(
  ctx: Ctx,
  style: PosterStyle,
  shape: PosterStyle["shape"],
  fill: [string, string],
  x: number,
  y: number,
  w: number,
  h: number,
  border: number,
) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.4)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  plaquePath(ctx, shape, x, y, w, h);
  ctx.fillStyle = gold(ctx, style.frame, x, y, w, h);
  ctx.fill();
  ctx.restore();

  plaquePath(ctx, shape, x + border, y + border * 0.8, w - border * 2, h - border * 1.6);
  ctx.fillStyle = vertical(ctx, fill, y, y + h);
  ctx.fill();

  if (shape === "plank") {
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = "rgba(120,70,15,0.22)";
    ctx.lineWidth = 1.5;
    for (let i = 1; i < 6; i++) {
      const ly = y + (h * i) / 6;
      ctx.beginPath();
      ctx.moveTo(x, ly);
      ctx.bezierCurveTo(x + w * 0.3, ly - 7, x + w * 0.6, ly + 7, x + w, ly - 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// --- Text -----------------------------------------------------------------

function wrap(text: string, lines: number): string[] {
  const words = text.split(/\s+/);
  if (lines === 1 || words.length === 1) return [text];
  let best = [text];
  let shortest = Infinity;
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const longest = Math.max(pair[0].length, pair[1].length);
    if (longest < shortest) {
      shortest = longest;
      best = pair;
    }
  }
  return best;
}

/** Largest size, on one or two lines, that fits the box. */
function drawText(
  ctx: Ctx,
  text: string,
  fonts: PosterFonts,
  color: string,
  cx: number,
  cy: number,
  maxW: number,
  maxH: number,
  maxSize: number,
  weight = 700,
) {
  const arabic = ARABIC.test(text);
  const font = (size: number) =>
    `${weight} ${size}px ${arabic ? `${fonts.arabic}, ${fonts.latin}` : `${fonts.latin}, ${fonts.arabic}`}`;
  const leading = arabic ? 1.32 : 1.15;

  let chosen = { lines: [text], size: 0 };
  for (const count of [1, 2]) {
    const lines = wrap(text, count);
    ctx.font = font(100);
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width)) / 100;
    const size = Math.min(maxSize, maxW / widest, maxH / (lines.length * leading));
    // Prefer one line unless wrapping makes the name clearly bigger.
    if (size > chosen.size * 1.12) chosen = { lines, size };
  }

  ctx.font = font(chosen.size);
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.direction = arabic ? "rtl" : "ltr";
  const step = chosen.size * leading;
  chosen.lines.forEach((line, i) => {
    const offset = (i - (chosen.lines.length - 1) / 2) * step;
    ctx.fillText(line, cx, cy + offset + chosen.size * (arabic ? 0.2 : 0.34));
  });
}

// --- Scene ----------------------------------------------------------------

function drawBackground(ctx: Ctx, style: PosterStyle, height: number, horizon: number, random: () => number) {
  ctx.fillStyle = vertical(ctx, style.sky, 0, horizon);
  ctx.fillRect(0, 0, POSTER_WIDTH, height);
  if (!style.scenery) return;

  for (let i = 0; i < 9; i++) {
    const cx = random() * POSTER_WIDTH;
    const cy = 40 + random() * horizon * 0.75;
    const scale = 40 + random() * 50;
    for (let j = 0; j < 9; j++) {
      const x = cx + (random() - 0.5) * scale * 4.4;
      const y = cy + (random() - 0.5) * scale * 0.9;
      const r = scale * (0.5 + random() * 0.6);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255,255,255,0.85)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }

  // Distant bushes, then the lawn.
  for (let i = 0; i < 34; i++) {
    const x = (i / 33) * POSTER_WIDTH + (random() - 0.5) * 30;
    const r = 22 + random() * 26;
    ctx.beginPath();
    ctx.arc(x, horizon + 4, r, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? "#3f8f3a" : "#57a748";
    ctx.fill();
  }
}

/** A generic minaret and dome, not a portrait of a particular mosque. */
function drawMosque(ctx: Ctx, horizon: number) {
  const wall = vertical(ctx, ["#fffaf0", "#e2d3b4"], horizon - 330, horizon + 30);
  const line = "#b99a63";
  const block = (x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = wall;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);
  };
  const dome = (x: number, y: number, r: number) => {
    const g = ctx.createLinearGradient(x - r, 0, x + r, 0);
    g.addColorStop(0, "#0c5a35");
    g.addColorStop(0.4, "#3fae74");
    g.addColorStop(1, "#0a4a2b");
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.bezierCurveTo(x - r * 1.15, y - r * 0.9, x - r * 0.35, y - r * 1.15, x, y - r * 1.5);
    ctx.bezierCurveTo(x + r * 0.35, y - r * 1.15, x + r * 1.15, y - r * 0.9, x + r, y);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.fillStyle = "#d9a72e";
    ctx.fillRect(x - 1.5, y - r * 1.5 - 16, 3, 18);
  };
  const arches = (x: number, w: number, count: number) => {
    const each = w / count;
    ctx.fillStyle = "#8f7a55";
    for (let i = 0; i < count; i++) {
      const ax = x + each * (i + 0.5);
      ctx.beginPath();
      ctx.arc(ax, horizon - 20, each * 0.28, Math.PI, 0);
      ctx.lineTo(ax + each * 0.28, horizon + 20);
      ctx.lineTo(ax - each * 0.28, horizon + 20);
      ctx.fill();
    }
  };

  block(-10, horizon - 58, 270, 80);
  arches(-10, 270, 7);
  block(36, horizon - 260, 58, 220);
  block(26, horizon - 170, 78, 12);
  block(26, horizon - 268, 78, 12);
  block(46, horizon - 316, 38, 48);
  dome(65, horizon - 316, 21);

  block(820, horizon - 58, 270, 80);
  arches(820, 270, 7);
  block(888, horizon - 96, 144, 40);
  dome(960, horizon - 96, 70);
}

function drawGround(ctx: Ctx, style: PosterStyle, horizon: number, height: number, random: () => number) {
  if (!style.scenery) return;
  ctx.fillStyle = vertical(ctx, ["#8fcf4a", "#2f7d1f"], horizon, height);
  ctx.fillRect(0, horizon + 14, POSTER_WIDTH, height - horizon);
  ctx.lineWidth = 2;
  for (let i = 0; i < 900; i++) {
    const x = random() * POSTER_WIDTH;
    const y = horizon + 18 + random() * (height - horizon);
    ctx.strokeStyle = random() > 0.5 ? "rgba(30,95,20,0.45)" : "rgba(190,235,110,0.5)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (random() - 0.5) * 8, y - 8 - random() * 12);
    ctx.stroke();
  }
}

function drawTree(
  ctx: Ctx,
  style: PosterStyle,
  nodes: Node[],
  lineage: boolean,
  treeTop: number,
  groundY: number,
  random: () => number,
) {
  const trunkAt = (y: number) => {
    const t = Math.min(1, Math.max(0, (y - treeTop) / (groundY - treeTop)));
    return 30 + 120 * t ** 1.4;
  };

  // Roots.
  for (const [dx, width] of [[-470, 66], [470, 66], [-320, 78], [320, 78], [-150, 76], [150, 76]]) {
    drawLimb(
      ctx,
      [
        { x: CENTER + Math.sign(dx) * 26, y: groundY - 95 },
        { x: CENTER + dx * 0.25, y: groundY - 10 },
        { x: CENTER + dx * 0.55, y: groundY + 14 },
        { x: CENTER + dx, y: groundY + 40 },
      ],
      width,
      5,
      style.bark,
    );
  }

  const spots: Point[] = [];
  const branch = (target: Point) => {
    const side = Math.sign(target.x - CENTER);
    const reach = Math.abs(target.x - CENTER);
    const startY = Math.min(groundY - 190, target.y + 70 + reach * 0.35);
    drawLimb(
      ctx,
      [
        { x: CENTER + side * trunkAt(startY) * 0.2, y: startY },
        { x: CENTER + side * reach * 0.3, y: startY - 40 },
        { x: CENTER + side * reach * 0.65, y: target.y + 45 },
        target,
      ],
      Math.max(22, trunkAt(startY) * 0.42),
      9,
      style.bark,
    );
    for (let t = 0.35; t < 1; t += 0.22) {
      spots.push({
        x: CENTER + side * reach * t,
        y: startY + (target.y - startY) * t,
      });
    }
  };

  // Loose canopy behind everything.
  const canopy = (x: number, y: number, count: number, rx: number, ry: number, size: number) => {
    for (let i = 0; i < count; i++) {
      const a = random() * Math.PI * 2;
      const d = 0.55 + random() * 0.5;
      drawLeaf(
        ctx,
        x + Math.cos(a) * rx * d,
        y + Math.sin(a) * ry * d,
        size * (0.75 + random() * 0.6),
        a + (random() - 0.5) * 0.9,
        style.leaves[Math.floor(random() * style.leaves.length)],
      );
    }
  };
  const dense = style.scenery ? 1 : 0.45;
  for (const node of nodes) {
    canopy(node.x, node.y + node.h / 2, Math.round(46 * dense), node.w * 0.5, node.h * 0.72, 58);
  }

  drawLimb(
    ctx,
    [
      { x: CENTER, y: groundY + 6 },
      { x: CENTER - 14, y: groundY - (groundY - treeTop) * 0.35 },
      { x: CENTER + 14, y: groundY - (groundY - treeTop) * 0.7 },
      { x: CENTER, y: treeTop },
    ],
    168,
    28,
    style.bark,
  );

  for (const node of nodes) {
    if (Math.abs(node.x - CENTER) < 10) continue;
    const side = Math.sign(node.x - CENTER);
    branch({ x: node.x - side * node.w * 0.28, y: node.y + node.h * 0.7 });
  }
  if (lineage) {
    // One column would hide the trunk entirely: give it side branches.
    nodes.forEach((node, i) => {
      const side = i % 2 ? 1 : -1;
      const tip = { x: CENTER + side * 430, y: node.y + node.h * 0.5 };
      branch(tip);
      canopy(tip.x, tip.y, Math.round(22 * dense) + 6, 60, 50, 54);
    });
  }
  for (const spot of spots) canopy(spot.x, spot.y, 5, 30, 26, 44);

  // A fringe tucked under each plaque, pointing outward.
  for (const node of nodes) {
    const count = 14;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + random() * 0.3;
      drawLeaf(
        ctx,
        node.x + Math.cos(a) * node.w * 0.42,
        node.y + node.h / 2 + Math.sin(a) * node.h * 0.36,
        50 + random() * 18,
        a,
        style.leaves[i % style.leaves.length],
      );
    }
    if (style.flowers) {
      for (const [fx, fy] of [[-0.5, 0.1], [0.5, 0.95], [-0.42, 1]]) {
        drawFlower(ctx, node.x + node.w * fx, node.y + node.h * fy, 24, "#fffdf6");
      }
    }
  }
}

function drawNode(ctx: Ctx, style: PosterStyle, fonts: PosterFonts, node: Node) {
  const { entry, x, y, w, h } = node;

  entry.children.forEach((child, i) => {
    const cy = y + h + 3 + i * CHILD_ROW;
    ctx.beginPath();
    ctx.roundRect(x - w * 0.45, cy, w * 0.9, CHILD_ROW - 3, 10);
    ctx.fillStyle = style.child;
    ctx.fill();
    ctx.strokeStyle = style.frame[2];
    ctx.lineWidth = 2;
    ctx.stroke();
    drawText(ctx, child, fonts, style.childText, x, cy + CHILD_ROW / 2 - 1, w * 0.82, CHILD_ROW - 6, 25);
  });

  drawPlaque(ctx, style, style.shape, style.plaque, x - w / 2, y, w, h, 6);

  const inner = style.shape === "leaf" ? 0.72 : 0.86;
  if (entry.prefix) {
    drawText(ctx, entry.prefix, fonts, style.text, x, y + h * 0.24, w * 0.5, h * 0.3, 24, 600);
    drawText(ctx, entry.name, fonts, style.text, x, y + h * 0.6, w * inner, h * 0.56, 44);
    return;
  }

  const badge = entry.number === null ? 0 : 23;
  drawText(ctx, entry.name, fonts, style.text, x, y + h * (badge ? 0.57 : 0.5), w * inner, h * 0.72, 42);
  if (entry.number !== null) {
    ctx.beginPath();
    ctx.arc(x, y, badge + 4, 0, Math.PI * 2);
    ctx.fillStyle = gold(ctx, style.frame, x - badge, y - badge, badge * 2, badge * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, badge, 0, Math.PI * 2);
    ctx.fillStyle = style.badge;
    ctx.fill();
    drawText(ctx, String(entry.number), fonts, style.badgeText, x, y, badge * 1.5, badge * 1.6, 27);
  }
}

export function renderPoster(
  canvas: HTMLCanvasElement,
  page: PosterPage,
  style: PosterStyle,
  fonts: PosterFonts,
  /** Printed small at the bottom so a forwarded picture leads back to the register. */
  signature: string,
) {
  const { nodes, height, lineage } = layoutNodes(page, style);
  const scale = Math.min(2, Math.sqrt(MAX_PIXELS / (POSTER_WIDTH * height)));
  canvas.width = Math.round(POSTER_WIDTH * scale);
  canvas.height = Math.round(height * scale);

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponible");
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  const random = makeRandom(7 + nodes.length * 31);
  const bannerH = 190;
  const bannerY = height - bannerH - 74;
  const groundY = bannerY - 34; // roots spread above the title, not behind it
  const horizon = groundY - 30;

  drawBackground(ctx, style, height, horizon, random);
  if (style.mosque) drawMosque(ctx, horizon);
  drawGround(ctx, style, horizon, height, random);
  drawTree(ctx, style, nodes, lineage, 70, groundY, random);
  if (style.scenery) {
    const petals = ["#ff5fa8", "#ffffff", "#ffd23c", "#c86bff"];
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1;
      const x = CENTER + side * (350 + random() * 180);
      drawFlower(ctx, x, groundY + 30 + random() * 130, 11 + random() * 8, petals[i % petals.length]);
    }
  }
  for (const node of nodes) drawNode(ctx, style, fonts, node);

  const bannerW = 760;
  const bannerShape = style.shape === "leaf" ? "cartouche" : style.shape;
  drawPlaque(ctx, style, bannerShape, style.banner, CENTER - bannerW / 2, bannerY, bannerW, bannerH, 9);
  const withDates = page.dates !== null;
  drawText(ctx, page.title, fonts, style.bannerText, CENTER, bannerY + (withDates ? 38 : 46), bannerW * 0.8, 50, 36, 600);
  drawText(ctx, page.name, fonts, style.bannerText, CENTER, bannerY + (withDates ? 98 : 116), bannerW * 0.86, 84, withDates ? 54 : 62);
  if (page.dates) {
    drawText(ctx, page.dates, fonts, style.bannerText, CENTER, bannerY + 158, bannerW * 0.6, 34, 28, 600);
  }

  ctx.fillStyle = style.scenery ? "rgba(0,0,0,0.42)" : style.plaque[1];
  ctx.fillRect(0, height - 40, POSTER_WIDTH, 40);
  drawText(ctx, signature, fonts, "#ffffff", CENTER, height - 20, POSTER_WIDTH * 0.9, 30, 21, 500);
}
