// The sponsors section's data and the layout of its constellations (Figma "03 · Sponsors / #sponsors").
//
// To add a sponsor: put its all-white logo in public/images/sponsors as <file>.webp and add a line
// to the right list below. Nothing is placed by hand: each list takes stars of a real constellation
// (see SHAPES and the two layouts at the bottom), and the stars no sponsor has taken are drawn plain.

/** A logo file under public/images/sponsors; `url` is the sponsor's website and `width`/`height` are the image file's size. `size` gives the sponsor a larger or smaller star and logo than the rest. */
export type Logo = { name: string; file: string; url: string; width: number; height: number; size?: "large" | "small" };

/** The gold sponsor: the north star, on its own above the constellations. */
export const NORTH_STAR: Logo = { name: "Mintlify", file: "mintlify", url: "https://www.mintlify.com", width: 439, height: 98 };

/** The paid sponsors' constellation: one star each. Bronze sponsors are `large`; the startup tier is left regular. */
export const SPONSORS: Logo[] = [
  { name: "Jane Street", file: "jane-street", url: "https://www.janestreet.com", width: 560, height: 149, size: "large" },
  { name: "Shopify", file: "shopify", url: "https://www.shopify.com", width: 440, height: 127, size: "large" },
  { name: "Scotiabank", file: "scotiabank", url: "https://www.scotiabank.com", width: 474, height: 68, size: "large" },
  { name: "Accenture", file: "accenture", url: "https://www.accenture.com", width: 457, height: 120 },
];

/** The in-kind sponsors' constellation, with smaller stars and logos. */
export const IN_KIND_SPONSORS: Logo[] = [
  { name: "Wealthsimple", file: "wealthsimple", url: "https://www.wealthsimple.com", width: 560, height: 91, size: "small" },
  { name: "Ubisoft Toronto", file: "ubisoft", url: "https://toronto.ubisoft.com", width: 300, height: 275, size: "small" },
  { name: "Saily", file: "saily", url: "https://saily.com", width: 300, height: 130, size: "small" },
  { name: "Electronic Recycling Association", file: "era", url: "https://www.era.ca", width: 231, height: 250, size: "small" },
  { name: "Adaption", file: "adaption", url: "https://adaptionlabs.ai", width: 560, height: 104, size: "small" },
];

export type Placed = Logo & { x: number; y: number; w: number; h: number };
/** `rays` marks the eight-ray stars scattered among the four-point ones. */
export type Star = { x: number; y: number; size: number; rays: boolean };
export type Line = { x1: number; y1: number; x2: number; y2: number; dashed?: boolean };
export type Point = { x: number; y: number };
export type Constellation = { width: number; height: number; logos: Placed[]; stars: Star[]; lines: Line[]; open?: Point };

// Each constellation is a real one with as many stars as it has sponsors: every sponsor is one of
// its stars, with its logo beside it. The points are the stars' true positions in the sky (right
// ascension and declination, projected flat and turned to sit well on the page), scaled so the
// longer side is 1; `lines` joins them by index, the way the figure is usually drawn.
type Shape = { name: string; width: number; height: number; points: [number, number][]; lines: [number, number][] };
const SHAPES: Shape[] = [
  // Procyon, Gomeisa
  { name: "Canis Minor", width: 1.0, height: 0.48, points: [[0.0, 0.48], [1.0, 0.0]], lines: [[0, 1]] },
  // Mothallah, Beta Trianguli, Gamma Trianguli
  { name: "Triangulum", width: 1.0, height: 0.284, points: [[0.0, 0.008], [0.92, 0.284], [1.0, 0.0]], lines: [[0, 1], [1, 2], [2, 0]] },
  // Gacrux, Mimosa, Acrux, Imai
  { name: "Crux", width: 0.695, height: 1.0, points: [[0.345, 0.0], [0.0, 0.443], [0.436, 1.0], [0.695, 0.283]], lines: [[0, 2], [1, 3]] },
  // Errai, Alfirk, Alderamin, Zeta Cephei, Iota Cephei
  { name: "Cepheus", width: 1.0, height: 0.404, points: [[0.0, 0.256], [0.474, 0.0], [0.862, 0.003], [1.0, 0.353], [0.561, 0.404]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [1, 4]] },
  // Deneb, Sadr, Aljanah, Fawaris, Eta Cygni, Albireo
  { name: "Cygnus", width: 1.0, height: 0.708, points: [[1.0, 0.237], [0.71, 0.323], [0.492, 0.0], [0.861, 0.708], [0.398, 0.501], [0.0, 0.696]], lines: [[0, 1], [1, 2], [1, 3], [1, 4], [4, 5]] },
  // Alkaid, Mizar, Alioth, Megrez, Dubhe, Merak, Phecda
  { name: "Big Dipper", width: 1.0, height: 0.313, points: [[0.0, 0.268], [0.227, 0.134], [0.396, 0.156], [0.607, 0.167], [0.971, 0.0], [1.0, 0.21], [0.708, 0.313]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  // The Big Dipper and the next star along the bear's neck: Alkaid, Mizar, Alioth, Megrez, Dubhe, Merak, Phecda, 23 Ursae Majoris
  { name: "Ursa Major", width: 1.0, height: 0.292, points: [[0.0, 0.21], [0.171, 0.13], [0.29, 0.159], [0.44, 0.181], [0.71, 0.088], [0.716, 0.238], [0.502, 0.292], [1.0, 0.0]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3], [4, 7]] },
  // Meissa, Betelgeuse, Bellatrix, Alnitak, Alnilam, Mintaka, Saiph, Rigel
  { name: "Orion", width: 0.516, height: 1.0, points: [[0.255, 0.0], [0.0, 0.128], [0.381, 0.183], [0.182, 0.605], [0.241, 0.567], [0.294, 0.522], [0.094, 1.0], [0.516, 0.925]], lines: [[0, 1], [0, 2], [1, 3], [2, 5], [3, 4], [4, 5], [3, 6], [5, 7]] },
];
// Past seven sponsors the stars are spread along a hooked chain in the manner of Scorpius; this one
// is a sketch, not a star-for-star map.
const SCORPIUS: [number, number][] = [[0, 0.02], [0.1, 0.22], [0.24, 0.09], [0.4, 0.2], [0.54, 0.38], [0.7, 0.45], [0.86, 0.4], [1, 0.25], [0.93, 0.07]];

function shapeFor(count: number): Shape {
  if (count === 1) return { name: "Polaris", width: 1, height: 1, points: [[0.5, 0.5]], lines: [] };
  const shape = SHAPES.find(({ points }) => points.length === count);
  if (shape) return shape;
  // Walk the chain and drop `count` stars along it, evenly spaced.
  const lengths = SCORPIUS.slice(1).map(([x, y], i) => Math.hypot(x - SCORPIUS[i][0], y - SCORPIUS[i][1]));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  const points: [number, number][] = [];
  for (let n = 0; n < count; n++) {
    let along = (total * n) / (count - 1);
    let i = 0;
    while (i < lengths.length - 1 && along > lengths[i]) along -= lengths[i++];
    const t = along / lengths[i];
    points.push([SCORPIUS[i][0] + (SCORPIUS[i + 1][0] - SCORPIUS[i][0]) * t, SCORPIUS[i][1] + (SCORPIUS[i + 1][1] - SCORPIUS[i][1]) * t]);
  }
  return { name: "Scorpius", width: 1, height: 0.45, points, lines: points.slice(1).map((_, i): [number, number] => [i, i + 1]) };
}

export type Box = { x: number; y: number; w: number; h: number };

type Options = {
  /** How wide the constellation is, in the design's units. */
  width: number;
  /** The most height its shape may take; the logos above and below it get their own room on top of this. */
  shapeHeight: number;
  /** The largest box a logo may fill; each logo keeps its own proportions inside it. */
  fit: { w: number; h: number };
  /** Leaves the constellation's last star open, dashed: the place for the next sponsor. */
  open?: boolean;
  /**
   * Draws a named constellation from SHAPES instead of the one that matches the count. It can have
   * more stars than there are sponsors: `seats` says which of its stars the sponsors take, in
   * order, `openSeat` which one is the open star, and the rest are drawn as plain stars.
   */
  shape?: string;
  seats?: number[];
  openSeat?: number;
  /** The room kept at each side of the shape for logos, when the usual allowance is more than it needs. */
  margin?: number;
  /** Turns the whole figure, in degrees clockwise, so it need not sit square on the page. */
  tilt?: number;
  /** Boxes the logos must keep clear of, in the constellation's own coordinates: other things in the sky. */
  avoid?: Box[];
};

const STAR_SIZES = [38, 30, 44, 32, 40, 28, 36];
// How a sponsor's `size` scales its logo and its star.
const LOGO_SCALE = { large: 1.16, regular: 1, small: 0.78 };
const STAR_SCALE = { large: 1.25, regular: 1, small: 0.78 };
// A scattered few of the stars are the eight-ray kind, drawn larger since their rays are so thin.
// A fixed pattern picks them, so the server and the browser agree.
const rays = (index: number) => (index * 7 + 3) % 5 < 2;
const RAYS_SCALE = 1.6;
const BLANK_STAR = 22; // a star no sponsor has taken
const LOGO_GAP = 12; // between a star and its logo
const CLEARANCE = 10; // how far a logo keeps from the other stars and the other logos
const LINE_CLEARANCE = 6; // and from the lines
/** Where the open star's caption sits, measured from the star. */
export const CAPTION = { x: -85, y: 22, w: 170, h: 30 };

// Where a logo can sit around its star, as a direction from the star.
const SIDES: Point[] = [
  { x: 0, y: 1 },
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 1, y: 1 },
  { x: -1, y: 1 },
  { x: 1, y: -1 },
  { x: -1, y: -1 },
];

const inside = (point: Point, box: Box, pad: number) => point.x > box.x - pad && point.x < box.x + box.w + pad && point.y > box.y - pad && point.y < box.y + box.h + pad;
const crosses = (line: Line, box: Box, pad: number) => {
  for (let step = 0; step <= 64; step++) {
    if (inside({ x: line.x1 + ((line.x2 - line.x1) * step) / 64, y: line.y1 + ((line.y2 - line.y1) * step) / 64 }, box, pad)) return true;
  }
  return false;
};
const overlap = (a: Box, b: Box, pad: number) => a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** The same figure turned by `degrees` clockwise, scaled again so its longer side is 1. */
function tilted(shape: Shape, degrees: number): Shape {
  if (!degrees) return shape;
  const angle = (degrees * Math.PI) / 180;
  const turned = shape.points.map(([x, y]) => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)]);
  const left = Math.min(...turned.map(([x]) => x));
  const top = Math.min(...turned.map(([, y]) => y));
  const width = Math.max(...turned.map(([x]) => x)) - left;
  const height = Math.max(...turned.map(([, y]) => y)) - top;
  const longer = Math.max(width, height);
  return { ...shape, width: width / longer, height: height / longer, points: turned.map(([x, y]): [number, number] => [(x - left) / longer, (y - top) / longer]) };
}

/** One try at a constellation; `misfits` counts the logos that found no clear place. */
function attempt(list: Logo[], shape: Shape, { width, shapeHeight, fit, open, seats, openSeat, margin, avoid = [] }: Options) {
  const seat = (i: number) => seats?.[i] ?? i;
  const openAt = openSeat ?? (open ? list.length : -1);
  // The shape is drawn inside a margin wide enough for a logo to sit on any side of an outer star.
  const marginX = margin ?? Math.min(fit.w * 0.9, width * 0.2);
  const marginY = fit.h + LOGO_GAP + 24;
  // The shape keeps its true proportions: it is scaled to fit the room, never stretched.
  // An open star at the right-hand end has no logo, so it only needs room for its caption.
  const openAtEnd = openAt >= 0 && shape.points[openAt][0] === shape.width;
  const marginRight = openAtEnd ? -CAPTION.x + 4 : marginX;
  const room = width - marginX - marginRight;
  const scale = Math.min(room / shape.width, shapeHeight / shape.height);
  const left = marginX + (room - shape.width * scale) / 2;
  const height = shape.height * scale + 2 * marginY;
  const points: Point[] = shape.points.map(([x, y]) => ({ x: left + x * scale, y: marginY + y * scale }));
  const stars: Star[] = list.map((logo, i) => ({
    ...points[seat(i)],
    size: STAR_SIZES[i % STAR_SIZES.length] * STAR_SCALE[logo.size ?? "regular"] * (rays(i) ? RAYS_SCALE : 1),
    rays: rays(i),
  }));
  // The open star is the shape's last star, the one no sponsor has taken yet; its lines are dashed.
  const spot = openAt >= 0 ? points[openAt] : undefined;
  // Stars no sponsor has taken are drawn plain and small.
  const taken = new Set([...list.map((_, i) => seat(i)), openAt]);
  const blanks: Star[] = points.flatMap((point, j) => (taken.has(j) ? [] : [{ ...point, size: BLANK_STAR, rays: false }]));
  const lines: Line[] = shape.lines.map(([from, to]) => ({
    x1: points[from].x,
    y1: points[from].y,
    x2: points[to].x,
    y2: points[to].y,
    dashed: from === openAt || to === openAt || undefined,
  }));
  // The logos keep clear of the open star and of the caption under it.
  const reserved: Box[] = spot ? [{ x: spot.x - 12, y: spot.y - 12, w: 24, h: 24 }, { ...CAPTION, x: spot.x + CAPTION.x, y: spot.y + CAPTION.y }] : [];

  const logos: Placed[] = [];
  let misfits = 0;
  list.forEach((logo, i) => {
    const star = stars[i];
    const grow = LOGO_SCALE[logo.size ?? "regular"];
    // A small logo is also kept lower, so a tall mark does not outweigh the wide ones around it.
    const w = Math.min(fit.w * grow, (fit.h * grow * (logo.size === "small" ? 0.8 : 1) * logo.width) / logo.height);
    const h = (w * logo.height) / logo.width;
    const reach = star.size / 2 + LOGO_GAP;
    // Which way the star's own lines leave it: the logo goes on the far side where it can.
    const pull = { x: 0, y: 0 };
    shape.lines.forEach(([from, to]) => {
      const other = from === seat(i) ? points[to] : to === seat(i) ? points[from] : null;
      if (!other) return;
      const length = distance(star, other) || 1;
      pull.x += (other.x - star.x) / length;
      pull.y += (other.y - star.y) / length;
    });
    // `far` pushes the logo further out, for a star with lines on every side of it.
    const box = (side: Point, far = 1): Box => {
      const out = reach * far;
      const tuck = 24 - reach * (far - 1);
      return {
        x: side.x === 0 ? star.x - w / 2 : side.x > 0 ? star.x + (side.y === 0 ? out : -tuck) : star.x - w - (side.y === 0 ? out : -tuck),
        y: side.y === 0 ? star.y - h / 2 : side.y > 0 ? star.y + out : star.y - out - h,
        w,
        h,
      };
    };
    const fits = (candidate: Box) =>
      candidate.x > -1 &&
      candidate.x + w < width + 1 &&
      candidate.y > -1 &&
      candidate.y + h < height + 1 &&
      !lines.some((line) => crosses(line, candidate, LINE_CLEARANCE)) &&
      ![...stars, ...blanks].some((other) => other !== star && inside(other, candidate, CLEARANCE + other.size / 2)) &&
      ![...logos, ...reserved, ...avoid].some((taken) => overlap(taken, candidate, CLEARANCE));
    // Straight above or below reads best, so those sides get a head start.
    const score = (side: Point) => -(side.x * pull.x + side.y * pull.y) / Math.hypot(side.x, side.y) + (side.x === 0 ? 0.6 : side.y === 0 ? 0 : -0.2);
    const sides = [...SIDES].sort((a, b) => score(b) - score(a));
    // Close to the star first; only then further out.
    const places = [1, 1.7, 2.4].flatMap((far) => sides.map((candidate) => box(candidate, far)));
    const place = places.find(fits);
    if (!place) misfits++;
    logos.push({ ...logo, ...(place ?? places[0]) });
  });

  const sky: Constellation = { width, height, logos, stars: [...stars, ...blanks], lines, open: spot };
  return { sky, misfits };
}

export function layoutConstellation(list: Logo[], options: Options): Constellation {
  // With an open star the constellation is one star bigger than the list.
  const shape = tilted(SHAPES.find(({ name }) => name === options.shape) ?? shapeFor(list.length + (options.open ? 1 : 0)), options.tilt ?? 0);
  // If the logos crowd each other, draw them smaller until they don't.
  // The long chain needs more height than the compact shapes.
  const crowd = shape.name === "Scorpius" ? 1.6 : 1;
  let best: { sky: Constellation; misfits: number } | undefined;
  for (const scale of [1, 0.88, 0.76, 0.64, 0.52]) {
    const tried = attempt(list, shape, { ...options, fit: { w: options.fit.w * scale, h: options.fit.h * scale }, shapeHeight: options.shapeHeight * crowd });
    if (!tried.misfits) return tried.sky;
    if (!best || tried.misfits < best.misfits) best = tried;
  }
  return best!.sky;
}

/** Moves a constellation to its place in the whole sky. */
function at(sky: Constellation, dx: number, dy: number): Constellation {
  return {
    ...sky,
    logos: sky.logos.map((logo) => ({ ...logo, x: logo.x + dx, y: logo.y + dy })),
    stars: sky.stars.map((star) => ({ ...star, x: star.x + dx, y: star.y + dy })),
    lines: sky.lines.map((line) => ({ ...line, x1: line.x1 + dx, y1: line.y1 + dy, x2: line.x2 + dx, y2: line.y2 + dy })),
    open: sky.open && { x: sky.open.x + dx, y: sky.open.y + dy },
  };
}

// The whole sky, in the design's 1248-wide units. The north star sits at the top; the two
// constellations are tilted and set at different heights around it so the sky does not read as a
// grid: the Big Dipper sweeps down from the left, and Orion stands tall on the right, up beside the
// north star.
const WIDTH = 1248;
const NORTH = { star: { x: WIDTH / 2, y: 48, size: 96 }, logoWidth: 340, logoTop: 118 };
// The paid sponsors are the Big Dipper: Alkaid, Alioth, Dubhe and Phecda, with Merak left open.
const MAIN = { x: 0, y: 100, width: 860, shapeHeight: 400, fit: { w: 160, h: 58 }, shape: "Big Dipper", seats: [0, 2, 4, 6], openSeat: 5, margin: 96, tilt: 38 };
// The in-kind sponsors are Orion: his shoulders, his feet and his head. The belt is left plain.
const IN_KIND = { x: 740, y: 60, width: 508, shapeHeight: 450, fit: { w: 170, h: 72 }, shape: "Orion", seats: [1, 2, 6, 7, 0], margin: 130, tilt: -14 };

export function layoutSponsors() {
  const northHeight = (NORTH.logoWidth * NORTH_STAR.height) / NORTH_STAR.width;
  const north: Placed = { ...NORTH_STAR, x: (WIDTH - NORTH.logoWidth) / 2, y: NORTH.logoTop, w: NORTH.logoWidth, h: northHeight };
  // Each constellation keeps its logos clear of the north star and of what is already in the sky.
  const taken: Box[] = [north, { x: NORTH.star.x - NORTH.star.size / 2, y: NORTH.star.y - NORTH.star.size / 2, w: NORTH.star.size, h: NORTH.star.size }];
  const skies = [
    { list: SPONSORS, place: MAIN },
    { list: IN_KIND_SPONSORS, place: IN_KIND },
  ].map(({ list, place }) => {
    const avoid = taken.map((box) => ({ ...box, x: box.x - place.x, y: box.y - place.y }));
    const sky = at(layoutConstellation(list, { ...place, avoid }), place.x, place.y);
    taken.push(...sky.logos, ...sky.stars.map((star) => ({ x: star.x - star.size / 2, y: star.y - star.size / 2, w: star.size, h: star.size })));
    return sky;
  });
  return {
    width: WIDTH,
    height: Math.max(...skies.map((sky, i) => [MAIN, IN_KIND][i].y + sky.height)),
    north: { star: NORTH.star, logo: north },
    logos: skies.flatMap((sky) => sky.logos),
    stars: skies.flatMap((sky) => sky.stars),
    lines: skies.flatMap((sky) => sky.lines),
    open: skies[0].open!,
  };
}
