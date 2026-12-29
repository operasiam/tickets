// Valentine Gala seat layout (Nath, 30 Dec 2026): Banyan I only, same map for Sat 13 + Sun 14 Feb 2027.
// Love Zone = 12 two-seat sofas in 2 curved rows (sold only as a pair), then chairs 10 rows x 20 curved toward the stage:
// Gold rows 1-4, Rose rows 1-3, Pearl rows 1-3. Rows restart at 1 in every zone. 224 places.
// Writes `const SEATS=[[zone,row,num,x,y,angle,zone],...]` into love/index.html; seat id = zone+row+'-'+num (e.g. G1-5).
// Geometry in metres (room 11.35 wide, orchestra 0-6 m), drawn at K units per metre. Run: node cf/scripts/love-layout.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const K = 30, W = 11.35, OX = 20, OY = 40; // stage front (y=6 m) lands at 40 + 6*30 = 220
const X = m => +(OX + m * K).toFixed(1), Y = m => +(OY + m * K).toFixed(1);
const out = [];
// sofas: 1.4 x 0.85 m, gap 0.25, centre aisle 1.0, window side 0.7; rows curve 1 m toward the stage over 4.6 m
{ const sw = 1.4, sd = 0.85, gap = 0.25, ca = 1.0, wa = 0.7, k = 1.0 / (4.6 * 4.6); let y = 8.0;
  for (const row of [1, 2]) {
    let n = 1;
    for (let i = 0; i < 6; i++) {
      const side = i < 3 ? 0 : 1, x = wa + (i % 3) * (sw + gap) + side * (3 * sw + 2 * gap + ca), cx = x + sw / 2, dx = cx - W / 2;
      const cy = y + sd / 2 - k * dx * dx, th = Math.atan(-2 * k * dx), deg = +(th * 180 / Math.PI).toFixed(1);
      for (const j of [0, 1]) { // the two cushions, 0.33 m either side of the sofa centre along its rotated axis
        const off = (j ? 1 : -1) * 0.33;
        out.push(['L', row, n + j, X(cx + off * Math.cos(th)), Y(cy + off * Math.sin(th)), deg, 'L']);
      }
      n += 2;
    }
    y += 2.05;
  }
}
// chairs: 0.46 m apart, 10 + 10 with a 1 m centre aisle, rows 0.95 m apart, same curve depth as the sofas
{ const sp = 0.46, left = 1.0, block = 10 * sp, aisle = 1.0, k = 1.0 / (4.6 * 4.6); let y = 8.0 + 2 * 2.05 + 0.55;
  for (const [z, rows] of [['G', 4], ['R', 3], ['P', 3]]) for (let row = 1; row <= rows; row++) {
    for (let i = 0; i < 20; i++) {
      const xi = left + (i % 10) * sp + (i < 10 ? 0 : block + aisle) + sp / 2, dx = xi - W / 2;
      out.push([z, row, i + 1, X(xi), Y(y - k * dx * dx), +(Math.atan(-2 * k * dx) * 180 / Math.PI).toFixed(1), z]);
    }
    y += 0.95;
  }
}
const f = 'love/index.html', html = readFileSync(f, 'utf8');
const next = html.replace(/const SEATS=\[\[.*?\]\];/, 'const SEATS=' + JSON.stringify(out) + ';');
if (next === html && !html.includes(JSON.stringify(out))) throw new Error('SEATS line not found');
writeFileSync(f, next);
const by = {}; out.forEach(s => by[s[6]] = (by[s[6]] || 0) + 1);
console.log(out.length, 'seats', by);
