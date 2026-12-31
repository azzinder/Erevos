// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Papers photographed and sent as one PDF (components/paper-scan.tsx): where the corners of a page
// may be, how large it is drawn, and the PDF itself, written here. Each page is its JPEG as it is,
// on an A4 or as wide, with nothing else in the file: no name, no time, no program.

/** x and y from 0 to 1 of the photo: top left, top right, bottom right, bottom left. */
export type Corners = readonly number[];

/** The whole photo. */
export const WHOLE_PAGE: Corners = [0, 0, 1, 0, 1, 1, 0, 1];

/** The most pages in one document. */
export const MOST_PAGES = 30;

// The longer side of a page as drawn: an A4 at about 200 dots an inch, enough to read and to print.
const PAGE_SIDE = 2300;

/** Whether the four corners make a paper: each turn the same way, and not too small. */
export function isPage(c: Corners): boolean {
  if (c.length !== 8 || c.some((v) => !(v >= 0 && v <= 1))) return false;
  let area = 0;
  for (let i = 0; i < 4; i++) {
    const [ax, ay, bx, by, dx, dy] = [0, 1, 2, 3, 4, 5].map((n) => c[(i * 2 + n) % 8]);
    if ((bx - ax) * (dy - by) - (by - ay) * (dx - bx) <= 0.001) return false;
    area += ax * by - bx * ay;
  }
  return area / 2 > 0.02;
}

/** The corners with number `i` moved to (x, y); as they were when that makes no paper. */
export function moveCorner(c: Corners, i: number, x: number, y: number): Corners {
  const next = [...c];
  next[i * 2] = Math.min(1, Math.max(0, x));
  next[i * 2 + 1] = Math.min(1, Math.max(0, y));
  return isPage(next) ? next : c;
}

/** The corner nearest to (x, y), as points of a photo shown `wide` by `tall`. */
export function nearestCorner(c: Corners, x: number, y: number, wide: number, tall: number): number {
  let best = 0;
  for (let i = 1; i < 4; i++) if (away(i) < away(best)) best = i;
  return best;
  function away(i: number) {
    return Math.hypot((c[i * 2] - x) * wide, (c[i * 2 + 1] - y) * tall);
  }
}

/** How large the page between the corners is drawn, of a photo `w` by `h`: as wide and tall as its longer sides, an A4 when it is near one. */
export function pageSize(c: Corners, w: number, h: number): { w: number; h: number } {
  const side = (a: number, b: number) => Math.hypot((c[a * 2] - c[b * 2]) * w, (c[a * 2 + 1] - c[b * 2 + 1]) * h);
  let wide = Math.max(1, side(0, 1), side(3, 2));
  let tall = Math.max(1, side(0, 3), side(1, 2));
  // A paper seen at an angle comes out a little short one way: near an A4, it is one.
  const a4 = Math.SQRT2;
  if (Math.abs(tall / wide / a4 - 1) < 0.12) tall = wide * a4;
  else if (Math.abs(wide / tall / a4 - 1) < 0.12) wide = tall * a4;
  const k = Math.min(1, PAGE_SIDE / Math.max(wide, tall));
  return { w: Math.max(1, Math.round(wide * k)), h: Math.max(1, Math.round(tall * k)) };
}

/** A page of the PDF: its JPEG, and its size in pixels. */
export type PdfPage = { jpeg: Uint8Array; w: number; h: number; grey?: boolean };

/** One PDF of the pages, in order. Each is as large as an A4 lets it be, in its own shape. */
export function pagesPdf(pages: readonly PdfPage[]): Uint8Array {
  const parts: Uint8Array[] = [];
  const at: number[] = [];
  let length = 0;
  const bytes = (b: Uint8Array) => {
    parts.push(b);
    length += b.length;
  };
  const text = (s: string) => bytes(Uint8Array.from(s, (c) => c.charCodeAt(0)));
  const object = (n: number, body: string, stream?: Uint8Array) => {
    at[n] = length;
    text(`${n} 0 obj\n${body}\n`);
    if (stream) {
      text('stream\n');
      bytes(stream);
      text('\nendstream\n');
    }
    text('endobj\n');
  };
  text('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
  pages.forEach((page, i) => {
    const n = 3 + i * 3;
    const k = Math.min((page.h >= page.w ? 595.28 : 841.89) / page.w, (page.h >= page.w ? 841.89 : 595.28) / page.h);
    const [w, h] = [(page.w * k).toFixed(2), (page.h * k).toFixed(2)];
    const draws = Uint8Array.from(`q ${w} 0 0 ${h} 0 0 cm /P Do Q`, (c) => c.charCodeAt(0));
    object(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Contents ${n + 1} 0 R /Resources << /XObject << /P ${n + 2} 0 R >> >> >>`);
    object(n + 1, `<< /Length ${draws.length} >>`, draws);
    object(n + 2, `<< /Type /XObject /Subtype /Image /Width ${page.w} /Height ${page.h} /ColorSpace /Device${page.grey ? 'Gray' : 'RGB'} /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>`, page.jpeg);
  });
  const table = length;
  const count = 3 + pages.length * 3;
  text(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let n = 1; n < count; n++) text(`${String(at[n]).padStart(10, '0')} 00000 n \n`);
  text(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`);
  const out = new Uint8Array(length);
  let put = 0;
  for (const part of parts) {
    out.set(part, put);
    put += part.length;
  }
  return out;
}

/** The parts of colour in a JPEG (1 grey, 3 colour), from its frame header; 3 when it does not say. */
export function jpegParts(jpeg: Uint8Array): number {
  for (let i = 2; i + 9 < jpeg.length && jpeg[i] === 0xff; i += 2 + jpeg[i + 2] * 256 + jpeg[i + 3]) {
    const mark = jpeg[i + 1];
    if (mark >= 0xc0 && mark <= 0xcf && mark !== 0xc4 && mark !== 0xc8 && mark !== 0xcc) return jpeg[i + 9];
  }
  return 3;
}
