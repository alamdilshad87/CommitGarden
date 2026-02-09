/**
 * The garden renderer. Everything here returns plain SVG strings, so the exact same
 * code draws the on-screen poster, the downloadable file and the image uploaded to
 * Cloudinary. No browser APIs, no randomness (the layout is seeded), no React.
 */
import { clampLightness, mix, shade } from './color';
import { HORIZON, SCENE_H, SCENE_W, type GardenLayout } from './garden';
import type { FlowerKind, TreeKind } from './species';
import { formatNumber, languageBreakdown, monthName } from './stats';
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

function tree(kind: TreeKind, h: number, base: string): string {
  const c = clampLightness(base, 0.36, 0.6);
  const dark = shade(c, -0.25);
  const light = shade(c, 0.22);
  const tw = Math.max(5, h * 0.085);
  const shadow = `<ellipse cx="0" cy="3" rx="${f(h * 0.3)}" ry="${f(h * 0.045)}" fill="#000" opacity=".14"/>`;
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
        `<circle cx="${f(-h * 0.1)}" cy="${f(-h * 0.88)}" r="${f(h * 0.1)}" fill="${light}" opacity=".45"/>`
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
      return shadow + fallen + trunk('#5e4331', h * 0.6) + blobs(crown, pinkDark, h * 0.03) + blobs(crown, pink) + dots;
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
      return shadow + trunk('#efe9dc', h * 0.82, tw * 0.9) + marks + blobs(leafy, dark, h * 0.02) + blobs(leafy, light);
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
}

export function sceneInner({ layout, uid, animate }: SceneOptions): string {
  const p = layout.palette;
  const out: string[] = [];

  out.push(
    `<defs>` +
      `<linearGradient id="${uid}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.top}"/><stop offset="1" stop-color="${p.bottom}"/></linearGradient>` +
      `<linearGradient id="${uid}-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.groundTop}"/><stop offset="1" stop-color="${p.groundBottom}"/></linearGradient>` +
      `<radialGradient id="${uid}-glow"><stop offset="0" stop-color="${p.sun}" stop-opacity="${p.night ? 0.3 : 0.85}"/><stop offset="1" stop-color="${p.sun}" stop-opacity="0"/></radialGradient>` +
      `</defs>`,
  );

  out.push(`<rect width="${SCENE_W}" height="${SCENE_H}" fill="url(#${uid}-sky)"/>`);

  for (const s of layout.stars) {
    out.push(`<circle cx="${f(s.x)}" cy="${f(s.y)}" r="${f(s.r)}" fill="#fff" opacity="${f(s.o)}"/>`);
  }

  const { sun } = layout;
  out.push(`<circle cx="${f(sun.x)}" cy="${f(sun.y)}" r="${f(sun.r * 3.2)}" fill="url(#${uid}-glow)"/>`);
  if (p.night) {
    out.push(
      `<circle cx="${f(sun.x)}" cy="${f(sun.y)}" r="${sun.r}" fill="#f4f1de"/>` +
        `<circle cx="${f(sun.x - 12)}" cy="${f(sun.y - 8)}" r="7" fill="#d9d4bb" opacity=".6"/>` +
        `<circle cx="${f(sun.x + 10)}" cy="${f(sun.y + 10)}" r="5" fill="#d9d4bb" opacity=".6"/>`,
    );
  } else {
    out.push(`<circle cx="${f(sun.x)}" cy="${f(sun.y)}" r="${sun.r}" fill="${p.sun}"/>`);
  }

  for (const c of layout.clouds) {
    out.push(
      `<g opacity=".88" transform="translate(${f(c.x)} ${f(c.y)}) scale(${f(c.s)})" fill="#fff">` +
        `<ellipse cx="0" cy="0" rx="62" ry="17"/><ellipse cx="-28" cy="-10" rx="32" ry="16"/><ellipse cx="14" cy="-14" rx="36" ry="19"/>` +
        `</g>`,
    );
  }

  out.push(`<path d="${layout.hills.far}" fill="${p.hillFar}"/>`);
  out.push(`<path d="${layout.hills.mid}" fill="${p.hillMid}"/>`);
  out.push(`<path d="${layout.hills.near}" fill="${p.hillNear}"/>`);
  out.push(`<rect y="${HORIZON}" width="${SCENE_W}" height="${SCENE_H - HORIZON}" fill="url(#${uid}-ground)"/>`);

  for (let i = 0; i < 6; i++) {
    const y = 480 + i * 66;
    out.push(
      `<path d="M0 ${y} Q250 ${y - 14} 500 ${y} T1000 ${y}" stroke="${p.groundBottom}" stroke-opacity=".25" stroke-width="2" fill="none"/>`,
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
      svg: `<g transform="translate(${f(t.x)} ${f(t.y)})"><title>${esc(label)}</title>${grow(tree(t.kind, t.h, t.color), t.delay, animate)}</g>`,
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

  if (layout.extraBees > 0) {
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

  const parts: string[] = [];
  parts.push(`<defs><clipPath id="${uid}-clip"><rect width="${SCENE_W}" height="${SCENE_H}" rx="28"/></clipPath></defs>`);
  parts.push(`<rect width="${POSTER_W}" height="${POSTER_H}" fill="${PAPER}"/>`);

  /* header */
  parts.push(
    `<g transform="translate(60 38)"><path d="M0 22 C6 2 26 -4 38 2 C36 18 20 28 0 22Z" fill="#2f6b45"/><path d="M2 22 Q16 14 30 6" stroke="${PAPER}" stroke-width="1.6" fill="none"/></g>`,
  );
  parts.push(text(110, 62, 24, 700, INK, 'Commit Gardens'));
  parts.push(text(POSTER_W - 60, 62, 24, 600, INK_SOFT, `@${username}`, 'end'));
  parts.push(text(56, 160, 108, 800, INK, monthName(m.month), 'start', 'letter-spacing="-3"'));
  parts.push(text(POSTER_W - 60, 160, 108, 300, INK_SOFT, String(m.year), 'end', 'opacity=".55"'));

  /* scene */
  parts.push(`<g transform="translate(40 200)" clip-path="url(#${uid}-clip)">${sceneInner({ layout, uid, animate })}</g>`);
  parts.push(
    `<rect x="40" y="200" width="${SCENE_W}" height="${SCENE_H}" rx="28" fill="none" stroke="${INK}" stroke-opacity=".2" stroke-width="2"/>`,
  );

  /* numbers */
  stats.forEach((s, i) => {
    const x = 60 + i * 250;
    parts.push(text(x, 1162, 66, 800, INK, s.value));
    parts.push(text(x, 1196, 22, 500, INK_SOFT, s.label));
  });

  /* languages */
  langs.forEach((l, i) => {
    const x = 60 + i * 250;
    parts.push(`<circle cx="${x + 9}" cy="1243" r="9" fill="${l.color}"/>`);
    parts.push(text(x + 28, 1250, 22, 600, INK, l.language));
    parts.push(text(x + 28, 1274, 18, 400, INK_SOFT, l.plant.toLowerCase()));
  });

  parts.push(
    text(60, 1322, 19, 400, INK_SOFT, 'Trees are repositories. Flowers are active days. Bees are bug fixes. Butterflies are pull requests.'),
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
