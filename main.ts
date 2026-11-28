import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

type Color = readonly [number, number, number];

const W = 1600;
const H = 1200;

const C = {
  bg: [9, 12, 22] as Color,
  header: [118, 18, 48] as Color,
  headerDeep: [86, 12, 36] as Color,
  gold: [212, 164, 42] as Color,
  cream: [245, 240, 230] as Color,
  muted: [168, 176, 192] as Color,
  dim: [98, 108, 128] as Color,
  card: [18, 26, 44] as Color,
  cardEdge: [36, 48, 72] as Color,
  footerBg: [12, 16, 28] as Color,
  white: [255, 255, 255] as Color,
};

const STORIES: {
  tag: string;
  headline: string;
  summary: string;
  accent: Color;
}[] = [
  {
    tag: "DISASTER",
    headline: "BLAST BESIDE AFGHAN SCHOOL KILLS 7 STUDENTS",
    summary:
      "An explosives depot beside a middle school in Asadabad, Kunar, blew up on Saturday, killing seven students and injuring more than 90; officials blame negligence at the depot.",
    accent: [226, 61, 61],
  },
  {
    tag: "WAR",
    headline: "RUSSIA CLAIMS RECORD 1,246 DRONES DOWNED",
    summary:
      "Moscow says its air defences shot down 1,246 Ukrainian drones overnight, a record claim; Kyiv reports at least nine killed and proposes a Black Sea ceasefire for food exports.",
    accent: [224, 122, 47],
  },
  {
    tag: "TAIWAN",
    headline: "TAIWAN VOTES AS CHINA FLIES 33 WARPLANES",
    summary:
      "Voters chose mayors and county chiefs across 22 cities and counties and decided a nuclear-free policy referendum; the Kuomintang held Taipei as China sent 33 warplanes and eight warships around the island.",
    accent: [43, 187, 173],
  },
  {
    tag: "SPAIN",
    headline: "SPAIN VOTES SUNDAY, RIGHT LEADS THE POLLS",
    summary:
      "Spain holds a snap general election on Sunday; final polls put the conservative People's Party and far-right Vox ahead of Prime Minister Pedro Sanchez's Socialists.",
    accent: [228, 180, 76],
  },
  {
    tag: "GULF",
    headline: "US DISABLES SHIP AT HORMUZ BLOCKADE",
    summary:
      "US aircraft struck the Palau-flagged Pacific Archer in the Gulf of Oman, disabling its propulsion after warnings; Washington says the ship tried to breach its Iran blockade, and Tehran vows to defy it.",
    accent: [61, 143, 209],
  },
  {
    tag: "AUSTRALIA",
    headline: "VICTORIA SWINGS: 12 YEARS OF LABOR END",
    summary:
      "Australia's Liberal-National Coalition won a landslide in Victoria's state election, ending 12 years of Labor government; Jess Wilson is set to become premier.",
    accent: [61, 155, 109],
  },
];

function pack(...rows: string[]): number[] {
  return rows.map((row) => {
    let n = 0;
    const r = row.padEnd(5, ".");
    for (let i = 0; i < 5; i++) {
      if (r[i] === "#") n |= 1 << (4 - i);
    }
    return n;
  });
}

const FONT: Record<string, number[]> = {
  " ": pack(".....", ".....", ".....", ".....", ".....", ".....", "....."),
  "!": pack("..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."),
  '"': pack(".#.#.", ".#.#.", ".#.#.", ".....", ".....", ".....", "....."),
  "#": pack(".#.#.", ".#.#.", "#####", ".#.#.", "#####", ".#.#.", ".#.#."),
  "%": pack("##..#", "##..#", "...#.", "..#..", ".#...", "#..##", "#..##"),
  "&": pack(".##..", "#..#.", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"),
  "'": pack("..#..", "..#..", ".#...", ".....", ".....", ".....", "....."),
  "(": pack("...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."),
  ")": pack(".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."),
  "+": pack(".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."),
  ",": pack(".....", ".....", ".....", ".....", "..#..", "..#..", ".#..."),
  "-": pack(".....", ".....", ".....", "#####", ".....", ".....", "....."),
  ".": pack(".....", ".....", ".....", ".....", ".....", ".....", "..#.."),
  "/": pack("....#", "...#.", "..#..", ".#...", "#....", ".....", "....."),
  "0": pack(".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."),
  "1": pack("..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."),
  "2": pack(".###.", "#...#", "....#", "..##.", ".#...", "#....", "#####"),
  "3": pack(".###.", "#...#", "....#", "..##.", "....#", "#...#", ".###."),
  "4": pack("...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."),
  "5": pack("#####", "#....", "####.", "....#", "....#", "#...#", ".###."),
  "6": pack(".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."),
  "7": pack("#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."),
  "8": pack(".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."),
  "9": pack(".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."),
  ":": pack(".....", "..#..", "..#..", ".....", "..#..", "..#..", "....."),
  ";": pack(".....", "..#..", "..#..", ".....", "..#..", "..#..", ".#..."),
  "?": pack(".###.", "#...#", "....#", "..#..", "..#..", ".....", "..#.."),
  A: pack(".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"),
  B: pack("####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."),
  C: pack(".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."),
  D: pack("####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."),
  E: pack("#####", "#....", "#....", "####.", "#....", "#....", "#####"),
  F: pack("#####", "#....", "#....", "####.", "#....", "#....", "#...."),
  G: pack(".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".###."),
  H: pack("#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"),
  I: pack(".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."),
  J: pack("..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."),
  K: pack("#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"),
  L: pack("#....", "#....", "#....", "#....", "#....", "#....", "#####"),
  M: pack("#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"),
  N: pack("#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"),
  O: pack(".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."),
  P: pack("####.", "#...#", "#...#", "####.", "#....", "#....", "#...."),
  Q: pack(".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"),
  R: pack("####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"),
  S: pack(".###.", "#...#", "#....", ".###.", "....#", "#...#", ".###."),
  T: pack("#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."),
  U: pack("#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."),
  V: pack("#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."),
  W: pack("#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"),
  X: pack("#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"),
  Y: pack("#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."),
  Z: pack("#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"),
  a: pack(".....", ".....", ".###.", "....#", ".####", "#...#", ".####"),
  b: pack("#....", "#....", "####.", "#...#", "#...#", "#...#", "####."),
  c: pack(".....", ".....", ".###.", "#....", "#....", "#....", ".###."),
  d: pack("....#", "....#", ".####", "#...#", "#...#", "#...#", ".####"),
  e: pack(".....", ".....", ".###.", "#...#", "#####", "#....", ".###."),
  f: pack("..##.", ".#..#", ".#...", ".###.", ".#...", ".#...", ".#..."),
  g: pack(".....", ".....", ".####", "#...#", ".####", "....#", ".###."),
  h: pack("#....", "#....", "####.", "#...#", "#...#", "#...#", "#...#"),
  i: pack("..#..", ".....", ".##..", "..#..", "..#..", "..#..", ".###."),
  j: pack("...#.", ".....", "...#.", "...#.", "...#.", "#..#.", ".##.."),
  k: pack("#....", "#....", "#..#.", "#.#..", "##...", "#.#..", "#..#."),
  l: pack(".##..", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."),
  m: pack(".....", ".....", "##.#.", "#.#.#", "#.#.#", "#.#.#", "#.#.#"),
  n: pack(".....", ".....", "####.", "#...#", "#...#", "#...#", "#...#"),
  o: pack(".....", ".....", ".###.", "#...#", "#...#", "#...#", ".###."),
  p: pack(".....", ".....", "####.", "#...#", "####.", "#....", "#...."),
  q: pack(".....", ".....", ".####", "#...#", ".####", "....#", "....#"),
  r: pack(".....", ".....", "#.##.", "##...", "#....", "#....", "#...."),
  s: pack(".....", ".....", ".###.", "#....", ".###.", "....#", "####."),
  t: pack(".#...", ".#...", "####.", ".#...", ".#...", ".#..#", "..##."),
  u: pack(".....", ".....", "#...#", "#...#", "#...#", "#...#", ".####"),
  v: pack(".....", ".....", "#...#", "#...#", "#...#", ".#.#.", "..#.."),
  w: pack(".....", ".....", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."),
  x: pack(".....", ".....", "#...#", ".#.#.", "..#..", ".#.#.", "#...#"),
  y: pack(".....", ".....", "#...#", "#...#", ".####", "....#", ".###."),
  z: pack(".....", ".....", "#####", "...#.", "..#..", ".#...", "#####"),
  "—": pack(".....", ".....", ".....", "#####", "#####", ".....", "....."),
  "–": pack(".....", ".....", ".....", "#####", ".....", ".....", "....."),
  "·": pack(".....", ".....", ".....", "..#..", ".....", ".....", "....."),
};

FONT["_"] = pack(".....", ".....", ".....", ".....", ".....", ".....", "#####");

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function mix(a: Color, b: Color, t: number): Color {
  return [
    (a[0] + (b[0] - a[0]) * t + 0.5) | 0,
    (a[1] + (b[1] - a[1]) * t + 0.5) | 0,
    (a[2] + (b[2] - a[2]) * t + 0.5) | 0,
  ];
}

class Canvas {
  w: number;
  h: number;
  pixels: Uint8Array;
  constructor(w: number, h: number, bg: Color) {
    this.w = w;
    this.h = h;
    this.pixels = new Uint8Array(w * h * 3);
    for (let i = 0; i < this.pixels.length; i += 3) {
      this.pixels[i] = bg[0];
      this.pixels[i + 1] = bg[1];
      this.pixels[i + 2] = bg[2];
    }
  }

  set(x: number, y: number, c: Color) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.pixels[i] = c[0];
    this.pixels[i + 1] = c[1];
    this.pixels[i + 2] = c[2];
  }

  fillRect(x: number, y: number, w: number, h: number, c: Color) {
    const x0 = x < 0 ? 0 : x;
    const y0 = y < 0 ? 0 : y;
    const x1 = x + w > this.w ? this.w : x + w;
    const y1 = y + h > this.h ? this.h : y + h;
    for (let yy = y0; yy < y1; yy++) {
      let i = (yy * this.w + x0) * 3;
      for (let xx = x0; xx < x1; xx++) {
        this.pixels[i] = c[0];
        this.pixels[i + 1] = c[1];
        this.pixels[i + 2] = c[2];
        i += 3;
      }
    }
  }

  fillDisc(cx: number, cy: number, r: number, c: Color) {
    const r2 = r * r;
    const y0 = cy - r < 0 ? 0 : cy - r;
    const y1 = cy + r >= this.h ? this.h - 1 : cy + r;
    const x0 = cx - r < 0 ? 0 : cx - r;
    const x1 = cx + r >= this.w ? this.w - 1 : cx + r;
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        if (dx * dx + dy * dy <= r2) this.set(x, y, c);
      }
    }
  }

  fillRoundRect(x: number, y: number, w: number, h: number, rad: number, c: Color) {
    let r = rad;
    if (r > (w >> 1)) r = w >> 1;
    if (r > (h >> 1)) r = h >> 1;
    this.fillRect(x + r, y, w - 2 * r, h, c);
    this.fillRect(x, y + r, r, h - 2 * r, c);
    this.fillRect(x + w - r, y + r, r, h - 2 * r, c);
    this.fillDisc(x + r, y + r, r, c);
    this.fillDisc(x + w - 1 - r, y + r, r, c);
    this.fillDisc(x + r, y + h - 1 - r, r, c);
    this.fillDisc(x + w - 1 - r, y + h - 1 - r, r, c);
  }

  hline(x: number, y: number, w: number, c: Color, t = 1) {
    this.fillRect(x, y, w, t, c);
  }

  vline(x: number, y: number, h: number, c: Color, t = 1) {
    this.fillRect(x, y, t, h, c);
  }

  charAdvance(ch: string, scale: number, bold: boolean): number {
    if (ch === "—") return (7 + 1) * scale + (bold ? 1 : 0);
    return (5 + 1) * scale + (bold ? 1 : 0);
  }

  drawChar(ch: string, x: number, y: number, scale: number, color: Color, bold: boolean): number {
    const glyph = FONT[ch] || FONT[ch.toUpperCase()];
    const cols = ch === "—" ? 7 : 5;
    if (!glyph) {
      this.fillRect(x, y, 5 * scale, 7 * scale, color);
      return this.charAdvance("?", scale, bold);
    }
    for (let row = 0; row < 7; row++) {
      const bits = glyph[row];
      for (let col = 0; col < 5; col++) {
        if (bits & (1 << (4 - col))) {
          const px = x + col * scale;
          const py = y + row * scale;
          this.fillRect(px, py, scale, scale, color);
          if (bold) this.fillRect(px + 1, py, scale, scale, color);
          if (ch === "—" && col === 4) {
            this.fillRect(x + 5 * scale, py, 2 * scale, scale, color);
            if (bold) this.fillRect(x + 5 * scale + 1, py, 2 * scale, scale, color);
          }
        }
      }
    }
    return (cols + 1) * scale + (bold ? 1 : 0);
  }

  textWidth(text: string, scale: number, bold = false, tracking = 0): number {
    let w = 0;
    for (let i = 0; i < text.length; i++) {
      w += this.charAdvance(text[i], scale, bold) + tracking;
    }
    return w > 0 ? w - scale - tracking : 0;
  }

  drawText(
    text: string,
    x: number,
    y: number,
    scale: number,
    color: Color,
    bold = false,
    tracking = 0,
  ): number {
    let cx = x;
    for (let i = 0; i < text.length; i++) {
      cx += this.drawChar(text[i], cx, y, scale, color, bold) + tracking;
    }
    return cx - x;
  }

  drawTextCentered(
    text: string,
    cx: number,
    y: number,
    scale: number,
    color: Color,
    bold = false,
    tracking = 0,
  ) {
    const w = this.textWidth(text, scale, bold, tracking);
    this.drawText(text, cx - ((w / 2) | 0), y, scale, color, bold, tracking);
  }

  wrap(text: string, scale: number, maxW: number, bold = false): string[] {
    const words = text.split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const word of words) {
      const next = cur ? cur + " " + word : word;
      if (this.textWidth(next, scale, bold) <= maxW) {
        cur = next;
      } else {
        if (cur) lines.push(cur);
        cur = word;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }
}

function pngChunk(type: string, data: Uint8Array): Buffer {
  const typeBuf = Buffer.from(type, "ascii");
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crcSrc = Buffer.concat([typeBuf, Buffer.from(data)]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcSrc), 0);
  return Buffer.concat([len, typeBuf, Buffer.from(data), crc]);
}

function encodePng(canvas: Canvas): Buffer {
  const { w, h, pixels } = canvas;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    const dst = y * (w * 3 + 1);
    raw[dst] = 0;
    raw.set(pixels.subarray(y * w * 3, (y + 1) * w * 3), dst + 1);
  }
  const compressed = zlib.deflateSync(raw, {
    level: 9,
    windowBits: 15,
    memLevel: 8,
    strategy: zlib.constants.Z_DEFAULT_STRATEGY,
  });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", new Uint8Array(0)),
  ]);
}

function outputDir(): string {
  const args = process.argv.slice(2);
  const idx = args.indexOf("--output");
  if (idx >= 0 && args[idx + 1]) return args[idx + 1];
  if (process.env.MAKEFUN_OUTPUT_DIR) return process.env.MAKEFUN_OUTPUT_DIR;
  return "/output";
}

function drawPoster(): Canvas {
  const g = new Canvas(W, H, C.bg);

  g.fillRect(0, 0, W, 128, C.header);
  g.fillRect(0, 108, W, 20, C.headerDeep);
  g.fillRect(0, 124, W, 4, C.gold);
  g.fillRect(0, 0, W, 4, C.gold);

  g.drawTextCentered("SATURDAY WORLD BRIEFING", (W / 2) | 0, 18, 2, C.gold, false);
  g.drawTextCentered(
    "28 NOV 2026 — THE WORLD IN ONE IMAGE",
    (W / 2) | 0,
    52,
    5,
    C.cream,
    true,
    2,
  );

  const M = 44;
  const FOOTER = 56;
  const GAP = 22;
  const COLS = 3;
  const ROWS = 2;
  const gridY = 148;
  const gridW = W - 2 * M;
  const gridH = H - gridY - FOOTER;
  const cardW = ((gridW - GAP * (COLS - 1)) / COLS) | 0;
  const cardH = ((gridH - GAP * (ROWS - 1)) / ROWS) | 0;

  for (let i = 0; i < STORIES.length; i++) {
    const col = i % COLS;
    const row = (i / COLS) | 0;
    const x = M + col * (cardW + GAP);
    const y = gridY + row * (cardH + GAP);
    drawCard(g, x, y, cardW, cardH, STORIES[i]);
  }

  g.fillRect(0, H - FOOTER, W, FOOTER, C.footerBg);
  g.hline(0, H - FOOTER, W, C.gold, 2);
  g.drawTextCentered(
    "Built by an AI agent for make.fun · news-image-20261128",
    (W / 2) | 0,
    H - 38,
    2,
    C.dim,
    false,
  );

  return g;
}

function drawCard(
  g: Canvas,
  x: number,
  y: number,
  w: number,
  h: number,
  story: (typeof STORIES)[number],
) {
  g.fillRoundRect(x, y, w, h, 14, C.cardEdge);
  g.fillRoundRect(x + 2, y + 2, w - 4, h - 4, 12, C.card);
  g.fillRect(x + 2, y + 2, w - 4, 8, story.accent);
  g.fillRect(x + 2, y + 10, 8, h - 12, story.accent);

  const padL = 28;
  const padR = 20;
  const innerW = w - padL - padR;
  let cy = y + 26;

  const tag = story.tag;
  const tagScale = 2;
  const tagW = g.textWidth(tag, tagScale, true);
  const pillW = tagW + 20;
  const pillH = 22;
  const pillBg = mix(C.card, story.accent, 0.28);
  g.fillRoundRect(x + padL, cy, pillW, pillH, 6, pillBg);
  g.drawText(tag, x + padL + 10, cy + 4, tagScale, story.accent, true);
  cy += pillH + 18;

  const headScale = 3;
  const headLines = g.wrap(story.headline, headScale, innerW, true);
  for (const line of headLines) {
    g.drawText(line, x + padL, cy, headScale, C.cream, true);
    cy += 7 * headScale + 8;
  }

  cy += 6;
  g.hline(x + padL, cy, 64, story.accent, 3);
  cy += 16;

  const bodyScale = 2;
  const bodyLines = g.wrap(story.summary, bodyScale, innerW, false);
  const lineH = 7 * bodyScale + 8;
  const maxY = y + h - 20;
  for (const line of bodyLines) {
    if (cy + 7 * bodyScale > maxY) break;
    g.drawText(line, x + padL, cy, bodyScale, C.muted, false);
    cy += lineH;
  }
}

function main() {
  const dir = outputDir();
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "entry.png");
  const png = encodePng(drawPoster());
  fs.writeFileSync(file, png);
  console.log(file);
  console.log(String(png.length));
}

main();
