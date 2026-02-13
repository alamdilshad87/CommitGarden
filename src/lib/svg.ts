/**
 * The garden renderer. Everything here returns plain SVG strings, so the exact same
 * code draws the on-screen poster, the downloadable file and the image uploaded to
 * Cloudinary. No browser APIs, no randomness (the layout is seeded), no React.
 */
import { clampLightness, mix, shade } from './color';
import { HORIZON, SCENE_H, SCENE_W, type GardenLayout } from './garden';
import type { FlowerKind, TreeKind } from './species';
import { formatNumber, languageBreakdown, monthName } from './stats';
import { mulberry32 } from './rng';
import type { MonthData } from './types';

const f = (v: number) => String(Math.round(v * 10) / 10);

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const DISPLAY = "'Bricolage Grotesque Variable','Bricolage Grotesque',ui-sans-serif,system-ui,sans-serif";
const INK = '#12231a';
const INK_SOFT = '#40574a';
const PAPER = '#eef2e3';

const bez = (t: number, p0: number, p1: number, p2: number, p3: number) => {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
};

const fmtDay = (iso: string) => {
  const [, m, d] = iso.split('-').map(Number);
  return `${monthName(m, true)} ${d}`;
};

/* ── animation wrappers (no-ops for exports) ───────────────────────── */

const grow = (inner: string, delay: number, animate: boolean) =>
  animate ? `<g class="cg-grow" style="animation-delay:${Math.round(delay)}ms">${inner}</g>` : inner;

const sway = (inner: string, delay: number, animate: boolean) =>
  animate ? `<g class="cg-sway" style="animation-delay:-${f(delay)}s">${inner}</g>` : inner;

/* ── flowers ───────────────────────────────────────────────────────── */

function flower(kind: FlowerKind, h: number, color: string): string {
  const sw = Math.max(1.6, Math.min(4.2, h * 0.028));
  const r = Math.max(7, Math.min(24, 5 + h * 0.1));
  const stem = '#3d7a43';
  const stemDark = '#2f6337';

  const stemPath = (bend = h * 0.08) =>
    `<path d="M0 0 Q${f(bend)} ${f(-h * 0.5)} 0 ${f(-h)}" stroke="${stem}" stroke-width="${f(sw)}" fill="none" stroke-linecap="round"/>`;

  const leaf = (x: number, y: number, dir: number, len: number, col: string) =>
    `<path d="M${f(x)} ${f(y)} q${f(dir * len * 0.6)} ${f(-len * 0.5)} ${f(dir * len)} ${f(-len * 0.15)} q${f(-dir * len * 0.45)} ${f(len * 0.35)} ${f(-dir * len)} ${f(len * 0.15)}z" fill="${col}"/>`;

  const leaves = leaf(0, -h * 0.3, -1, r * 1.5, stemDark) + leaf(0, -h * 0.5, 1, r * 1.3, stem);

  switch (kind) {
    case 'daisy': {
      const petals = Array.from(
        { length: 10 },
        (_, i) =>
          `<ellipse cx="0" cy="${f(-r * 0.95)}" rx="${f(r * 0.34)}" ry="${f(r * 0.62)}" fill="${color}" transform="rotate(${i * 36})"/>`,
      ).join('');
      return `${stemPath()}${leaves}<g transform="translate(0 ${f(-h)})">${petals}<circle r="${f(r * 0.5)}" fill="#6b3f1d"/><circle cx="${f(-r * 0.12)}" cy="${f(-r * 0.12)}" r="${f(r * 0.2)}" fill="#a26a35" opacity=".7"/></g>`;
    }

    case 'tulip': {
      const cup = `M${f(-r * 0.8)} ${f(-r * 0.2)} C${f(-r * 0.95)} ${f(-r * 1.5)} ${f(-r * 0.35)} ${f(-r * 1.9)} 0 ${f(-r * 2.1)} C${f(r * 0.35)} ${f(-r * 1.9)} ${f(r * 0.95)} ${f(-r * 1.5)} ${f(r * 0.8)} ${f(-r * 0.2)} Q0 ${f(r * 0.45)} ${f(-r * 0.8)} ${f(-r * 0.2)}Z`;
      const mid = `M0 ${f(-r * 2.1)} C${f(-r * 0.4)} ${f(-r * 1.3)} ${f(-r * 0.4)} ${f(-r * 0.4)} 0 ${f(-r * 0.05)} C${f(r * 0.4)} ${f(-r * 0.4)} ${f(r * 0.4)} ${f(-r * 1.3)} 0 ${f(-r * 2.1)}Z`;
      return `${stemPath()}${leaves}<g transform="translate(0 ${f(-h + r * 0.2)})"><path d="${cup}" fill="${shade(color, -0.12)}"/><path d="${mid}" fill="${color}"/></g>`;
    }

    case 'bell': {
      const arch = `<path d="M0 0 C0 ${f(-h * 0.7)} ${f(r * 1.4)} ${f(-h * 1.05)} ${f(r * 2.4)} ${f(-h * 0.82)}" stroke="${stem}" stroke-width="${f(sw)}" fill="none" stroke-linecap="round"/>`;
      const bells = [0.62, 0.8, 0.97]
        .map((t, i) => {
          const x = bez(t, 0, 0, r * 1.4, r * 2.4);
          const y = bez(t, 0, -h * 0.7, -h * 1.05, -h * 0.82);
          const k = [1, 0.85, 0.68][i];
          return `<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><path d="M0 0 C${f(-r * 0.7)} ${f(r * 0.2)} ${f(-r * 0.8)} ${f(r * 0.9)} ${f(-r * 0.95)} ${f(r * 1.35)} Q0 ${f(r * 1.75)} ${f(r * 0.95)} ${f(r * 1.35)} C${f(r * 0.8)} ${f(r * 0.9)} ${f(r * 0.7)} ${f(r * 0.2)} 0 0Z" fill="${color}"/><path d="M${f(-r * 0.5)} ${f(r * 0.95)} Q0 ${f(r * 1.25)} ${f(r * 0.5)} ${f(r * 0.95)}" stroke="${shade(color, 0.3)}" stroke-width="1.2" fill="none" opacity=".7"/></g>`;
        })
        .join('');
      return `${arch}${leaves}${bells}`;
    }

    case 'fern': {
      const leaflet = mix(stem, color, 0.18);
      let out = '';
      for (const k of [-1, 0, 1]) {
        const tx = k * h * 0.38;
        const ty = -h * (k === 0 ? 1 : 0.82);
        const cx = k * h * 0.06;
        const cy = -h * 0.62;
        out += `<path d="M0 0 Q${f(cx)} ${f(cy)} ${f(tx)} ${f(ty)}" stroke="${stemDark}" stroke-width="${f(sw * 0.8)}" fill="none" stroke-linecap="round"/>`;
        const steps = 9;
        for (let i = 1; i <= steps; i++) {
          const t = i / (steps + 1);
          const u = 1 - t;
          const px = 2 * u * t * cx + t * t * tx;
          const py = 2 * u * t * cy + t * t * ty;
          const dx = 2 * u * cx + 2 * t * (tx - cx);
          const dy = 2 * u * cy + 2 * t * (ty - cy);
          const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
          const L = h * 0.2 * (1 - t * 0.72);
          for (const side of [-1, 1]) {
            out += `<ellipse cx="${f(L * 0.5)}" cy="0" rx="${f(L * 0.5)}" ry="${f(Math.max(1.2, L * 0.2))}" fill="${leaflet}" transform="translate(${f(px)} ${f(py)}) rotate(${f(ang + side * 62)})"/>`;
          }
        }
        out += `<circle cx="${f(tx)}" cy="${f(ty)}" r="${f(sw * 1.3)}" fill="${color}"/>`;
      }
      return out;
    }

    case 'cactus': {
      const w = r * 1.5;
      const body = '#4f9a5b';
      const armY = -h * 0.55;
      const armW = w * 0.5;
      const armH = h * 0.28;
      return (
        `<rect x="${f(-w / 2)}" y="${f(-h)}" width="${f(w)}" height="${f(h)}" rx="${f(w / 2)}" fill="${body}"/>` +
        `<rect x="${f(-w / 2 - w * 0.75)}" y="${f(armY)}" width="${f(armW)}" height="${f(armH)}" rx="${f(armW / 2)}" fill="${body}"/>` +
        `<rect x="${f(-w / 2 - w * 0.75)}" y="${f(armY + armH - armW)}" width="${f(w * 0.8)}" height="${f(armW)}" rx="${f(armW / 2)}" fill="${body}"/>` +
        `<rect x="${f(w / 2 + w * 0.25)}" y="${f(-h * 0.72)}" width="${f(armW)}" height="${f(armH * 0.9)}" rx="${f(armW / 2)}" fill="${body}"/>` +
        `<rect x="${f(w / 2 - w * 0.3)}" y="${f(-h * 0.72 + armH * 0.9 - armW)}" width="${f(w * 0.8)}" height="${f(armW)}" rx="${f(armW / 2)}" fill="${body}"/>` +
        `<path d="M${f(-w * 0.15)} ${f(-h * 0.9)}V${f(-h * 0.1)}M${f(w * 0.15)} ${f(-h * 0.92)}V${f(-h * 0.1)}" stroke="#6bb673" stroke-width="1.4" opacity=".7"/>` +
        `<circle cx="0" cy="${f(-h)}" r="${f(r * 0.5)}" fill="${color}" stroke="#fff" stroke-width="1.2"/>`
      );
    }

    case 'lavender': {
      const buds = Array.from({ length: 10 }, (_, i) => {
        const t = i / 9;
        const y = -h * (0.6 + t * 0.4);
        const side = i % 2 ? 1 : -1;
        const rr = r * (0.42 - t * 0.2);
        return `<ellipse cx="${f(side * rr * 0.7)}" cy="${f(y)}" rx="${f(rr * 0.7)}" ry="${f(rr * 1.1)}" fill="${shade(color, t * 0.15 - 0.05)}"/>`;
      }).join('');
      return `${stemPath(h * 0.04)}${leaves}${buds}`;
    }

    case 'lotus': {
      const petal = (rot: number, col: string, scale: number) =>
        `<path transform="rotate(${rot}) scale(${scale})" d="M0 0 C${f(-r * 0.7)} ${f(-r * 0.6)} ${f(-r * 0.5)} ${f(-r * 1.6)} 0 ${f(-r * 2)} C${f(r * 0.5)} ${f(-r * 1.6)} ${f(r * 0.7)} ${f(-r * 0.6)} 0 0Z" fill="${col}"/>`;
      return `${stemPath()}${leaves}<g transform="translate(0 ${f(-h)})">${petal(-62, shade(color, -0.18), 0.9)}${petal(62, shade(color, -0.18), 0.9)}${petal(-30, shade(color, -0.08), 1)}${petal(30, shade(color, -0.08), 1)}${petal(0, color, 1.05)}<circle cy="${f(-r * 0.3)}" r="${f(r * 0.28)}" fill="#f7d65a"/></g>`;
    }

    case 'bamboo': {
      const seg = 4;
      let nodes = '';
      for (let i = 1; i < seg; i++) {
        nodes += `<rect x="${f(-sw * 1.7)}" y="${f((-h * i) / seg - 1.5)}" width="${f(sw * 3.4)}" height="3" rx="1.5" fill="${shade(color, -0.05)}"/>`;
      }
      const L = r * 1.8;
      const leafs = [-1, 1, -1]
        .map(
          (d, i) =>
            `<path d="M0 ${f(-h * (0.92 - i * 0.14))} q${f(d * L * 0.6)} ${f(-L * 0.35)} ${f(d * L * 1.2)} ${f(-L * 0.1)} q${f(-d * L * 0.6)} ${f(L * 0.18)} ${f(-d * L * 1.2)} ${f(L * 0.1)}z" fill="#5da85f"/>`,
        )
        .join('');
      return `<path d="M0 0V${f(-h)}" stroke="#7fbf72" stroke-width="${f(sw * 2.2)}" stroke-linecap="round"/>${nodes}${leafs}`;
    }
  }
}

/* ── trees ─────────────────────────────────────────────────────────── */

/** `side` is +1 when the sun is to the right of the tree, -1 when it is to the left. */
function tree(kind: TreeKind, h: number, base: string, side = -1): string {
  const c = clampLightness(base, 0.36, 0.6);
  const dark = shade(c, -0.25);
  const light = shade(c, 0.22);
  const tw = Math.max(5, h * 0.085);
  const shadow =
    `<ellipse cx="${f(-side * h * 0.16)}" cy="3" rx="${f(h * 0.38)}" ry="${f(h * 0.05)}" fill="#000" opacity=".22"/>` +
    `<ellipse cx="0" cy="2" rx="${f(h * 0.16)}" ry="${f(h * 0.03)}" fill="#000" opacity=".18"/>`;
  /* sunlit rim on the crown, on whichever side faces the sun */
  const rim = (cy: number, r: number) =>
    `<circle cx="${f(side * h * 0.17)}" cy="${f(cy)}" r="${f(r)}" fill="${light}" opacity=".38"/>` +
    `<circle cx="${f(side * h * 0.24)}" cy="${f(cy + r * 0.4)}" r="${f(r * 0.55)}" fill="#fff" opacity=".16"/>`;
  const trunk = (col: string, top: number, w = tw) =>
    `<path d="M${f(-w / 2)} 2 L${f(-w * 0.32)} ${f(-top)} L${f(w * 0.32)} ${f(-top)} L${f(w / 2)} 2Z" fill="${col}"/>`;
  const blobs = (pts: [number, number, number][], col: string, dy = 0) =>
    pts.map(([x, y, r]) => `<circle cx="${f(x)}" cy="${f(y + dy)}" r="${f(r)}" fill="${col}"/>`).join('');

  const crown: [number, number, number][] = [
    [0, -h * 0.76, h * 0.27],
    [-h * 0.2, -h * 0.6, h * 0.2],
    [h * 0.2, -h * 0.62, h * 0.21],
    [-h * 0.07, -h * 0.93, h * 0.19],
    [h * 0.14, -h * 0.86, h * 0.17],
  ];

  switch (kind) {
    case 'oak':
      return (
        shadow +
        trunk('#6b4a33', h * 0.6) +
        blobs(crown, dark, h * 0.03) +
        blobs(crown, c) +
        rim(-h * 0.8, h * 0.13)
      );

    case 'pine': {
      const tiers = [dark, c, shade(c, 0.08)];
      const parts = tiers
        .map((col, i) => {
          const yb = -h * (0.14 + i * 0.25);
          const ya = yb - h * 0.4;
          const hw = h * (0.27 - i * 0.06);
          return `<path d="M${f(-hw)} ${f(yb)} L0 ${f(ya)} L${f(hw)} ${f(yb)}Z" fill="${col}"/>`;
        })
        .join('');
      return shadow + trunk('#5b4030', h * 0.22) + parts;
    }

    case 'willow': {
      const strands = Array.from({ length: 13 }, (_, i) => {
        const t = i / 12;
        const x = -h * 0.36 + t * h * 0.72;
        const y0 = -h * 0.8 + Math.abs(t - 0.5) * h * 0.1;
        const len = h * (0.34 - Math.abs(t - 0.5) * 0.12);
        return `<path d="M${f(x)} ${f(y0)} q${f((t - 0.5) * 10)} ${f(len * 0.5)} ${f((t - 0.5) * 6)} ${f(len)}" stroke="${i % 2 ? c : dark}" stroke-width="${f(Math.max(2, h * 0.018))}" fill="none" stroke-linecap="round"/>`;
      }).join('');
      return (
        shadow +
        `<path d="M${f(-tw / 2)} 2 Q${f(-tw * 0.2)} ${f(-h * 0.4)} ${f(-tw * 0.3)} ${f(-h * 0.78)} L${f(tw * 0.4)} ${f(-h * 0.78)} Q${f(tw * 0.3)} ${f(-h * 0.4)} ${f(tw / 2)} 2Z" fill="#6b4a33"/>` +
        strands +
        `<ellipse cx="0" cy="${f(-h * 0.82)}" rx="${f(h * 0.37)}" ry="${f(h * 0.2)}" fill="${c}"/>` +
        `<ellipse cx="${f(-h * 0.1)}" cy="${f(-h * 0.88)}" rx="${f(h * 0.2)}" ry="${f(h * 0.09)}" fill="${light}" opacity=".4"/>`
      );
    }

    case 'cherry': {
      const pink = mix(c, '#f7b3c8', 0.6);
      const pinkDark = shade(pink, -0.15);
      const dots = Array.from({ length: 16 }, (_, i) => {
        const a = i * 2.4;
        const rad = (((i * 37) % 100) / 100) * h * 0.3;
        return `<circle cx="${f(Math.cos(a) * rad)}" cy="${f(-h * 0.78 + Math.sin(a) * rad * 0.8)}" r="${f(Math.max(1.6, h * 0.014))}" fill="#fff" opacity=".75"/>`;
      }).join('');
      const fallen = Array.from(
        { length: 5 },
        (_, i) =>
          `<ellipse cx="${f((i - 2) * h * 0.12)}" cy="${f(4 + (i % 2) * 3)}" rx="3" ry="1.5" fill="#f7c6d6"/>`,
      ).join('');
      return shadow + fallen + trunk('#5e4331', h * 0.6) + blobs(crown, pinkDark, h * 0.03) + blobs(crown, pink) + rim(-h * 0.8, h * 0.13) + dots;
    }

    case 'palm': {
      const topX = h * 0.06;
      const topY = -h * 0.88;
      const fronds = [-170, -135, -105, -75, -45, -10]
        .map((a) => {
          const rad = (a * Math.PI) / 180;
          const L = h * 0.38;
          const ex = topX + L * Math.cos(rad);
          const ey = topY + L * Math.sin(rad) * 0.5 + L * 0.2;
          const cx = topX + L * 0.5 * Math.cos(rad);
          const cy = topY + L * 0.5 * Math.sin(rad) - L * 0.3;
          const d = `M${f(topX)} ${f(topY)} Q${f(cx)} ${f(cy)} ${f(ex)} ${f(ey)}`;
          return `<path d="${d}" stroke="${c}" stroke-width="${f(h * 0.05)}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${light}" stroke-width="${f(h * 0.014)}" fill="none" stroke-linecap="round" opacity=".7"/>`;
        })
        .join('');
      return (
        shadow +
        `<path d="M0 2 Q${f(h * 0.12)} ${f(-h * 0.45)} ${f(topX)} ${f(topY)}" stroke="#8a6a45" stroke-width="${f(tw)}" fill="none" stroke-linecap="round"/>` +
        fronds +
        `<circle cx="${f(topX - 4)}" cy="${f(topY + 6)}" r="${f(h * 0.025)}" fill="#5b3a22"/><circle cx="${f(topX + 5)}" cy="${f(topY + 7)}" r="${f(h * 0.025)}" fill="#5b3a22"/>`
      );
    }

    case 'birch': {
      const marks = Array.from(
        { length: 6 },
        (_, i) =>
          `<rect x="${f(-tw * 0.4 + (i % 2) * tw * 0.2)}" y="${f(-h * (0.1 + i * 0.1))}" width="${f(tw * 0.45)}" height="2" fill="#3a3a3a" opacity=".75"/>`,
      ).join('');
      const leafy: [number, number, number][] = [
        [0, -h * 0.74, h * 0.2],
        [-h * 0.14, -h * 0.6, h * 0.14],
        [h * 0.14, -h * 0.62, h * 0.15],
        [-h * 0.05, -h * 0.92, h * 0.14],
      ];
      return shadow + trunk('#efe9dc', h * 0.82, tw * 0.9) + marks + blobs(leafy, dark, h * 0.02) + blobs(leafy, light) + rim(-h * 0.78, h * 0.1);
    }
  }
}

/* ── critters ──────────────────────────────────────────────────────── */

function bee(s: number, tilt: number): string {
  return (
    `<g transform="rotate(${f(tilt)}) scale(${f(s)})">` +
    `<path d="M-34 14 Q-20 18 -12 4" stroke="#2a1d12" stroke-width="1.4" stroke-dasharray="2 4" fill="none" opacity=".4"/>` +
    `<ellipse cx="-4" cy="-8" rx="6.5" ry="4" fill="#fff" opacity=".8" transform="rotate(-28 -4 -8)"/>` +
    `<ellipse cx="4" cy="-8" rx="6.5" ry="4" fill="#fff" opacity=".8" transform="rotate(28 4 -8)"/>` +
    `<ellipse rx="10" ry="6.6" fill="#f6c21b"/>` +
    `<path d="M-3 -6.2V6.2M3 -6.4V6.4" stroke="#2a1d12" stroke-width="3"/>` +
    `<circle cx="-9.5" cy="-0.5" r="3.6" fill="#2a1d12"/>` +
    `<path d="M10 0h4" stroke="#2a1d12" stroke-width="1.6" stroke-linecap="round"/>` +
    `</g>`
  );
}

function butterfly(color: string, s: number, rotate: number, animate: boolean): string {
  const wing =
    `<path d="M0 0 C-12 -18 -28 -14 -24 0 C-22 12 -8 12 0 2Z" fill="${color}"/>` +
    `<path d="M0 2 C-8 6 -16 20 -9 22 C-3 22 0 12 0 2Z" fill="${shade(color, -0.15)}"/>` +
    `<circle cx="-14" cy="-3" r="2.6" fill="#fff" opacity=".7"/>`;
  const wings = `${wing}<g transform="scale(-1 1)">${wing}</g>`;
  return (
    `<g transform="rotate(${f(rotate)}) scale(${f(s)})">` +
    (animate ? `<g class="cg-flutter">${wings}</g>` : wings) +
    `<ellipse cy="4" rx="1.8" ry="9" fill="#2a1d12"/>` +
    `<path d="M0 -4 Q-3 -12 -7 -14 M0 -4 Q3 -12 7 -14" stroke="#2a1d12" stroke-width="1" fill="none"/>` +
    `</g>`
  );
}

/* ── scene ─────────────────────────────────────────────────────────── */

export interface SceneOptions {
  layout: GardenLayout;
  uid: string;
  animate: boolean;
  /** Draw text badges inside the scene. Off for renderers without fonts (link previews). */
  text?: boolean;
}

export function sceneInner({ layout, uid, animate, text = true }: SceneOptions): string {
  const p = layout.palette;
  const out: string[] = [];
  const { sun } = layout;
  const night = p.night;
  const lit = (x: number) => (sun.x >= x ? 1 : -1);
  const sparkColor = night ? '#d9ff7a' : p.sun;

  /* gradients */
  out.push(
    `<defs>` +
      `<linearGradient id="${uid}-sky" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0" stop-color="${p.top}"/><stop offset=".62" stop-color="${mix(p.top, p.bottom, 0.72)}"/><stop offset="1" stop-color="${p.bottom}"/>` +
      `</linearGradient>` +
      `<linearGradient id="${uid}-ground" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0" stop-color="${p.groundTop}"/><stop offset=".55" stop-color="${mix(p.groundTop, p.groundBottom, 0.6)}"/><stop offset="1" stop-color="${shade(p.groundBottom, -0.18)}"/>` +
      `</linearGradient>` +
      `<radialGradient id="${uid}-glow"><stop offset="0" stop-color="${p.sun}" stop-opacity="${night ? 0.35 : 0.95}"/><stop offset=".35" stop-color="${p.glow}" stop-opacity="${night ? 0.12 : 0.45}"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="${uid}-horizon"><stop offset="0" stop-color="${p.glow}" stop-opacity="${night ? 0.35 : 0.75}"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="${uid}-rays" cx="${f(sun.x)}" cy="${f(sun.y)}" r="820" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${p.sun}" stop-opacity=".55"/><stop offset="1" stop-color="${p.sun}" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="${uid}-mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.bottom}" stop-opacity="0"/><stop offset=".5" stop-color="${p.bottom}" stop-opacity="${night ? 0.25 : 0.55}"/><stop offset="1" stop-color="${p.bottom}" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="${uid}-aurora" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3dffb0" stop-opacity="0"/><stop offset=".3" stop-color="#3dffb0" stop-opacity=".55"/><stop offset=".7" stop-color="#8f6bff" stop-opacity=".45"/><stop offset="1" stop-color="#8f6bff" stop-opacity="0"/></linearGradient>` +
      `<radialGradient id="${uid}-spark"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".25" stop-color="${sparkColor}" stop-opacity=".8"/><stop offset="1" stop-color="${sparkColor}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="${uid}-vignette" cx=".5" cy=".46" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#05070a" stop-opacity="${night ? 0.6 : 0.42}"/></radialGradient>` +
      `</defs>`,
  );

  /* sky */
  out.push(`<rect width="${SCENE_W}" height="${SCENE_H}" fill="url(#${uid}-sky)"/>`);
  out.push(`<ellipse cx="${f(sun.x)}" cy="${HORIZON - 30}" rx="760" ry="230" fill="url(#${uid}-horizon)"/>`);

  for (const st of layout.stars) {
    const star = `<circle cx="${f(st.x)}" cy="${f(st.y)}" r="${f(st.r)}" fill="#fff" opacity="${f(st.o)}"/>`;
    out.push(animate && st.r > 1.6 ? `<g class="cg-twinkle" style="animation-delay:-${f(st.x % 5)}s">${star}</g>` : star);
  }

  if (night) {
    /* aurora: two soft ribbons across the upper sky */
    const ribbons: [number, number, number][] = [
      [120, 38, 0.9],
      [175, 30, 0.6],
    ];
    for (const [y, amp, op] of ribbons) {
      const d = `M-20 ${y} C 200 ${y - amp} 380 ${y + amp} 560 ${y - amp * 0.4} S 900 ${y + amp * 0.8} 1020 ${y - amp * 0.3} L1020 ${y + 70} C 820 ${y + 70 + amp} 600 ${y + 40 - amp} 380 ${y + 80} S 120 ${y + 50} -20 ${y + 90}Z`;
      out.push(`<path d="${d}" fill="url(#${uid}-aurora)" opacity="${op}"${animate ? ' class="cg-aurora"' : ''}/>`);
    }
  } else {
    /* god rays fanning down from the sun */
    const rays: string[] = [];
    for (let i = 0; i < 11; i++) {
      const a0 = ((18 + i * 14.5) * Math.PI) / 180;
      const w = (i % 3 === 0 ? 4.2 : 2.2) * (Math.PI / 180);
      const L = 1100;
      rays.push(
        `M${f(sun.x)} ${f(sun.y)} L${f(sun.x + Math.cos(a0 - w) * L)} ${f(sun.y + Math.sin(a0 - w) * L)} L${f(sun.x + Math.cos(a0 + w) * L)} ${f(sun.y + Math.sin(a0 + w) * L)}Z`,
      );
    }
    out.push(`<path d="${rays.join(' ')}" fill="url(#${uid}-rays)" opacity=".55"${animate ? ' class="cg-rays"' : ''}/>`);
  }

  /* sun or moon, with a wide bloom and a halo */
  out.push(`<circle cx="${f(sun.x)}" cy="${f(sun.y)}" r="${f(sun.r * 4.2)}" fill="url(#${uid}-glow)"/>`);
  out.push(`<circle cx="${f(sun.x)}" cy="${f(sun.y)}" r="${f(sun.r * 1.55)}" fill="${p.sun}" opacity="${night ? 0.08 : 0.22}"/>`);
  if (night) {
    out.push(
      /* crescent: the shadow is clipped to the moon, with a faint earthshine on the dark side */
      `<clipPath id="${uid}-moon"><circle cx="${f(sun.x)}" cy="${f(sun.y)}" r="${sun.r}"/></clipPath>` +
        `<circle cx="${f(sun.x)}" cy="${f(sun.y)}" r="${sun.r}" fill="#fbf6df"/>` +
        `<circle cx="${f(sun.x + sun.r * 0.42)}" cy="${f(sun.y - sun.r * 0.18)}" r="${f(sun.r * 0.92)}" fill="${mix(p.top, p.bottom, 0.35)}" clip-path="url(#${uid}-moon)"/>` +
        `<circle cx="${f(sun.x)}" cy="${f(sun.y)}" r="${sun.r}" fill="none" stroke="#fbf6df" stroke-opacity=".18" stroke-width="1.5"/>`,
    );
  } else {
    out.push(
      `<circle cx="${f(sun.x)}" cy="${f(sun.y)}" r="${sun.r}" fill="${p.sun}"/>` +
        `<circle cx="${f(sun.x - sun.r * 0.25)}" cy="${f(sun.y - sun.r * 0.25)}" r="${f(sun.r * 0.6)}" fill="#fff" opacity=".55"/>`,
    );
  }

  /* clouds lit from below by the sun */
  const under = mix('#ffffff', p.glow, 0.55);
  for (const c of layout.clouds) {
    out.push(
      `<g transform="translate(${f(c.x)} ${f(c.y)}) scale(${f(c.s)})">` +
        `<g fill="${under}" opacity=".9"><ellipse cx="0" cy="4" rx="64" ry="17"/><ellipse cx="-28" cy="-6" rx="32" ry="16"/><ellipse cx="14" cy="-10" rx="36" ry="19"/></g>` +
        `<g fill="#fff" opacity=".85"><ellipse cx="-4" cy="-3" rx="54" ry="12"/><ellipse cx="-30" cy="-12" rx="26" ry="12"/><ellipse cx="12" cy="-17" rx="30" ry="14"/></g>` +
        `</g>`,
    );
  }

  /* hills with mist between the layers, for depth */
  out.push(`<path d="${layout.hills.far}" fill="${mix(p.hillFar, p.bottom, 0.25)}"/>`);
  out.push(`<rect y="${HORIZON - 120}" width="${SCENE_W}" height="140" fill="url(#${uid}-mist)"/>`);
  out.push(`<path d="${layout.hills.mid}" fill="${p.hillMid}"/>`);
  out.push(`<rect y="${HORIZON - 80}" width="${SCENE_W}" height="110" fill="url(#${uid}-mist)" opacity=".8"/>`);
  out.push(`<path d="${layout.hills.near}" fill="${p.hillNear}" stroke="${p.glow}" stroke-opacity="${night ? 0.25 : 0.5}" stroke-width="2.5"/>`);

  /* ground, with sunlight spilling across it */
  out.push(`<rect y="${HORIZON}" width="${SCENE_W}" height="${SCENE_H - HORIZON}" fill="url(#${uid}-ground)"/>`);
  out.push(`<ellipse cx="${f(sun.x)}" cy="${HORIZON + 30}" rx="520" ry="120" fill="url(#${uid}-horizon)" opacity="${night ? 0.35 : 0.6}"/>`);
  out.push(`<rect y="${HORIZON - 30}" width="${SCENE_W}" height="80" fill="url(#${uid}-mist)" opacity=".7"/>`);

  for (let i = 0; i < 6; i++) {
    const y = 480 + i * 66;
    out.push(
      `<path d="M0 ${y} Q250 ${y - 14} 500 ${y} T1000 ${y}" stroke="${shade(p.groundBottom, -0.2)}" stroke-opacity=".18" stroke-width="2" fill="none"/>`,
    );
  }

  /* ambient grass, purely decorative */
  const blades = layout.grass
    .map((g) => {
      const k = g.s;
      return `<path transform="translate(${f(g.x)} ${f(g.y)})" d="M0 0 Q${f(-3 * k)} ${f(-8 * k)} ${f(-7 * k)} ${f(-12 * k)} M0 0 Q${f(k)} ${f(-11 * k)} ${f(2 * k)} ${f(-16 * k)} M0 0 Q${f(3 * k)} ${f(-7 * k)} ${f(7 * k)} ${f(-11 * k)}"/>`;
    })
    .join('');
  out.push(`<g stroke="${shade(p.groundBottom, -0.12)}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".55">${blades}</g>`);

  /* everything that stands on the ground, back to front */
  const standing: { y: number; svg: string }[] = [];

  for (const t of layout.trees) {
    const label = `${t.repo}: ${formatNumber(t.commits)} commit${t.commits === 1 ? '' : 's'}${t.language ? `, ${t.language} (${t.plant})` : ''}`;
    standing.push({
      y: t.y,
      svg: `<g transform="translate(${f(t.x)} ${f(t.y)})"><title>${esc(label)}</title>${grow(tree(t.kind, t.h, t.color, lit(t.x)), t.delay, animate)}</g>`,
    });
  }

  for (const s of layout.sprouts) {
    const k = s.s;
    standing.push({
      y: s.y,
      svg:
        `<g transform="translate(${f(s.x)} ${f(s.y)})"><title>${esc(fmtDay(s.date))}: resting</title>` +
        `<path d="M0 0 Q${f(-3 * k)} ${f(-9 * k)} ${f(-6 * k)} ${f(-13 * k)} M0 0 Q${f(k)} ${f(-12 * k)} 0 ${f(-17 * k)} M0 0 Q${f(3 * k)} ${f(-8 * k)} ${f(6 * k)} ${f(-12 * k)}" stroke="#3d7a43" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".7"/></g>`,
    });
  }

  for (const fl of layout.flowers) {
    const label = `${fmtDay(fl.date)}: ${fl.count} contribution${fl.count === 1 ? '' : 's'}${fl.language ? `, ${fl.language}` : ''}`;
    standing.push({
      y: fl.y,
      svg:
        `<g transform="translate(${f(fl.x)} ${f(fl.y)})"><title>${esc(label)}</title>` +
        `<ellipse cx="0" cy="2" rx="${f(Math.max(6, fl.h * 0.12))}" ry="2.4" fill="#000" opacity=".1"/>` +
        grow(sway(flower(fl.kind, fl.h, fl.color), fl.sway, animate), fl.delay, animate) +
        `</g>`,
    });
  }

  standing.sort((a, b) => a.y - b.y);
  for (const item of standing) out.push(item.svg);

  for (const b of layout.butterflies) {
    out.push(
      `<g transform="translate(${f(b.x)} ${f(b.y)})">${grow(butterfly(b.color, b.s, b.rotate, animate), b.delay, animate).replace('class="cg-grow"', 'class="cg-fade"')}</g>`,
    );
  }

  for (const b of layout.bees) {
    const inner = bee(b.s, b.tilt);
    out.push(
      `<g transform="translate(${f(b.x)} ${f(b.y)})">` +
        (animate ? `<g class="cg-fade" style="animation-delay:${Math.round(b.delay)}ms"><g class="cg-bob">${inner}</g></g>` : inner) +
        `</g>`,
    );
  }

  /* pollen by day, fireflies by night. Seeded from the sun so screen and export match. */
  const prand = mulberry32(Math.round(sun.x * 977 + sun.y * 131));
  const sparks: string[] = [];
  const count = night ? 34 : 22;
  for (let i = 0; i < count; i++) {
    const x = prand() * SCENE_W;
    const y = (night ? 260 : 170) + prand() * (night ? 560 : 600);
    const r = (night ? 2.2 : 1.6) + prand() * (night ? 3.4 : 3);
    const o = 0.45 + prand() * 0.5;
    const dot = `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 3.2)}" fill="url(#${uid}-spark)" opacity="${f(o)}"/>`;
    sparks.push(animate ? `<g class="cg-twinkle" style="animation-delay:-${f(prand() * 4)}s">${dot}</g>` : dot);
  }
  out.push(`<g${animate ? ' class="cg-drift"' : ''}>${sparks.join('')}</g>`);

  /* cinematic vignette */
  out.push(`<rect width="${SCENE_W}" height="${SCENE_H}" fill="url(#${uid}-vignette)" pointer-events="none"/>`);

  if (text && layout.extraBees > 0) {
    out.push(
      `<g transform="translate(28 ${SCENE_H - 30})"><rect x="0" y="-20" width="178" height="38" rx="19" fill="#fff" opacity=".88"/>` +
        `<text x="89" y="5" text-anchor="middle" font-family="${DISPLAY}" font-size="18" font-weight="600" fill="${INK}">+${layout.extraBees} more bees</text></g>`,
    );
  }

  if (layout.fallow) {
    out.push(
      `<g transform="translate(500 720)">` +
        `<rect x="-5" y="-110" width="10" height="112" fill="#7a5a3a"/>` +
        `<rect x="-130" y="-160" width="260" height="76" rx="10" fill="#b98d5a" stroke="#7a5a3a" stroke-width="4"/>` +
        `<text x="0" y="-118" text-anchor="middle" font-family="${DISPLAY}" font-size="30" font-weight="700" fill="#3a2a18">Fallow month</text>` +
        `<text x="0" y="-95" text-anchor="middle" font-family="${DISPLAY}" font-size="17" fill="#3a2a18">Nothing planted yet</text>` +
        `</g>`,
    );
  }

  return out.join('');
}

export function sceneSvg(opts: SceneOptions & { label?: string }): string {
  const label = opts.label ? ` role="img" aria-label="${esc(opts.label)}"` : ' aria-hidden="true"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SCENE_W} ${SCENE_H}"${label}>${sceneInner(opts)}</svg>`;
}

/* ── poster ────────────────────────────────────────────────────────── */

export interface PosterOptions {
  layout: GardenLayout;
  month: MonthData;
  username: string;
  uid: string;
  animate: boolean;
}

export const POSTER_W = 1080;
export const POSTER_H = 1350;

export function posterSvg({ layout, month: m, username, uid, animate }: PosterOptions): string {
  const approx = m.fixesSource === 'estimated' && m.commits > 0;
  const stats = [
    { label: 'Commits', value: formatNumber(m.commits) },
    { label: 'Pull requests', value: formatNumber(m.pullRequests) },
    { label: approx ? 'Bug fixes (est.)' : 'Bug fixes', value: `${approx ? '~' : ''}${formatNumber(m.fixes)}` },
    { label: 'Active days', value: String(m.activeDays) },
  ];

  const langs = languageBreakdown([m]).slice(0, 4);
  const label = `${monthName(m.month)} ${m.year} garden for ${username}: ${m.commits} commits, ${m.pullRequests} pull requests, ${m.fixes} bug fixes`;

  const text = (x: number, y: number, size: number, weight: number, fill: string, body: string, anchor = 'start', extra = '') =>
    `<text x="${x}" y="${y}" font-family="${DISPLAY}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" ${extra}>${esc(body)}</text>`;

  /* a dark gallery frame that lets the scene glow */
  const p = layout.palette;
  const CREAM = '#f4efe0';
  const MUTED = '#8fa597';
  const parts: string[] = [];
  parts.push(
    `<defs>` +
      `<clipPath id="${uid}-clip"><rect width="${SCENE_W}" height="${SCENE_H}" rx="28"/></clipPath>` +
      `<linearGradient id="${uid}-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1410"/><stop offset="1" stop-color="#15241b"/></linearGradient>` +
      `<radialGradient id="${uid}-ambient" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="${p.glow}" stop-opacity=".2"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="${uid}-title" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${CREAM}"/><stop offset=".55" stop-color="${mix(CREAM, p.glow, 0.55)}"/><stop offset="1" stop-color="${p.glow}"/></linearGradient>` +
      `</defs>`,
  );
  parts.push(`<rect width="${POSTER_W}" height="${POSTER_H}" fill="url(#${uid}-bg)"/>`);
  parts.push(`<rect width="${POSTER_W}" height="${POSTER_H}" fill="url(#${uid}-ambient)"/>`);

  /* header */
  parts.push(
    `<g transform="translate(60 38)"><path d="M0 22 C6 2 26 -4 38 2 C36 18 20 28 0 22Z" fill="#4caf72"/><path d="M2 22 Q16 14 30 6" stroke="#0c1410" stroke-width="1.6" fill="none"/></g>`,
  );
  parts.push(text(110, 62, 24, 700, CREAM, 'Commit Gardens'));
  parts.push(text(POSTER_W - 60, 62, 24, 600, MUTED, `@${username}`, 'end'));
  parts.push(text(56, 162, 112, 800, `url(#${uid}-title)`, monthName(m.month), 'start', 'letter-spacing="-3"'));
  parts.push(text(POSTER_W - 60, 162, 108, 300, CREAM, String(m.year), 'end', 'opacity=".32"'));

  /* scene, with a soft coloured glow spilling onto the frame */
  for (const [pad, op] of [
    [26, 0.05],
    [14, 0.07],
    [6, 0.1],
  ] as const) {
    parts.push(
      `<rect x="${40 - pad}" y="${200 - pad}" width="${SCENE_W + pad * 2}" height="${SCENE_H + pad * 2}" rx="${28 + pad}" fill="${p.glow}" opacity="${op}"/>`,
    );
  }
  parts.push(`<g transform="translate(40 200)" clip-path="url(#${uid}-clip)">${sceneInner({ layout, uid, animate })}</g>`);
  parts.push(
    `<rect x="40" y="200" width="${SCENE_W}" height="${SCENE_H}" rx="28" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="1.5"/>`,
  );

  /* numbers */
  stats.forEach((s, i) => {
    const x = 60 + i * 250;
    parts.push(text(x, 1164, 66, 800, CREAM, s.value));
    parts.push(`<rect x="${x}" y="1182" width="18" height="3" rx="1.5" fill="${p.glow}"/>`);
    parts.push(text(x + 26, 1190, 21, 500, MUTED, s.label));
  });

  /* languages */
  parts.push(`<rect x="60" y="1212" width="${POSTER_W - 120}" height="1" fill="#fff" opacity=".1"/>`);
  langs.forEach((l, i) => {
    const x = 60 + i * 250;
    parts.push(`<circle cx="${x + 9}" cy="1247" r="12" fill="${l.color}" opacity=".25"/><circle cx="${x + 9}" cy="1247" r="7" fill="${l.color}"/>`);
    parts.push(text(x + 30, 1253, 22, 600, CREAM, l.language));
    parts.push(text(x + 30, 1277, 18, 400, MUTED, l.plant.toLowerCase()));
  });

  parts.push(
    text(60, 1322, 18, 400, '#6f8577', 'Trees = repos  ·  Flowers = active days  ·  Bees = bug fixes  ·  Butterflies = pull requests'),
  );

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${POSTER_W}" height="${POSTER_H}" viewBox="0 0 ${POSTER_W} ${POSTER_H}" role="img" aria-label="${esc(label)}">` +
    parts.join('') +
    `</svg>`
  );
}

/* ── small icons for the field guide ───────────────────────────────── */

export function iconSvg(kind: 'tree' | 'flower' | 'bee' | 'butterfly'): string {
  const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" aria-hidden="true">`;
  switch (kind) {
    case 'tree':
      return `${open}<g transform="translate(60 112)">${tree('oak', 100, '#3fa535')}</g></svg>`;
    case 'flower':
      return `${open}<g transform="translate(60 112)">${flower('daisy', 78, '#f2c230')}</g></svg>`;
    case 'bee':
      return `${open}<g transform="translate(62 62)">${bee(2.6, -8)}</g></svg>`;
    case 'butterfly':
      return `${open}<g transform="translate(60 56)">${butterfly('#d4609a', 2, 0, false)}</g></svg>`;
  }
}
