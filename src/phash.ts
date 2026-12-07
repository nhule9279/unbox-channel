// Copied from unslop-channel@53cd10c (src/phash.ts).
/**
 * A 64-bit perceptual hash of an image, written as 16 hex characters.
 * Two pictures with the same overall layout give hashes that differ in few bits,
 * whatever the small details (a swapped word, a different face in the same spot).
 * Pure arithmetic on pixels: the same picture always gives the same hash.
 */

const SIZE = 32;
const LOW = 8;

/** Shrink to SIZE x SIZE greyscale by averaging the pixels that fall in each cell. */
function shrink(data: Uint8Array, width: number, height: number, channels: number): Float64Array {
  const out = new Float64Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++) {
    const y0 = Math.floor((y * height) / SIZE);
    const y1 = Math.max(y0 + 1, Math.floor(((y + 1) * height) / SIZE));
    for (let x = 0; x < SIZE; x++) {
      const x0 = Math.floor((x * width) / SIZE);
      const x1 = Math.max(x0 + 1, Math.floor(((x + 1) * width) / SIZE));
      let sum = 0;
      for (let yy = y0; yy < y1; yy++)
        for (let xx = x0; xx < x1; xx++) {
          const p = (yy * width + xx) * channels;
          sum += channels >= 3 ? 0.299 * data[p]! + 0.587 * data[p + 1]! + 0.114 * data[p + 2]! : data[p]!;
        }
      out[y * SIZE + x] = sum / ((y1 - y0) * (x1 - x0));
    }
  }
  return out;
}

const COS: number[][] = Array.from({ length: LOW }, (_, u) => Array.from({ length: SIZE }, (_, x) => Math.cos(((2 * x + 1) * u * Math.PI) / (2 * SIZE))));

/**
 * The classic DCT hash: keep the 8 x 8 lowest frequencies of a 32 x 32 greyscale copy,
 * and write one bit per frequency: is it above the median? The very first one (overall
 * brightness) is left out of the median so that a darker or lighter copy hashes the same.
 */
export function perceptualHash(data: Uint8Array, width: number, height: number, channels = 4): string {
  if (width < 1 || height < 1 || data.length < width * height * channels) throw new Error("Not a readable image.");
  const grey = shrink(data, width, height, channels);
  const rows = new Float64Array(SIZE * LOW);
  for (let y = 0; y < SIZE; y++)
    for (let u = 0; u < LOW; u++) {
      let s = 0;
      for (let x = 0; x < SIZE; x++) s += grey[y * SIZE + x]! * COS[u]![x]!;
      rows[y * LOW + u] = s;
    }
  const freq: number[] = [];
  for (let v = 0; v < LOW; v++)
    for (let u = 0; u < LOW; u++) {
      let s = 0;
      for (let y = 0; y < SIZE; y++) s += rows[y * LOW + u]! * COS[v]![y]!;
      // Rounded so that the last bits of floating point can never flip a hash bit.
      freq.push(Math.round(s * 1000) / 1000);
    }
  const sorted = freq.slice(1).sort((a, b) => a - b);
  const median = (sorted[31]! + sorted[30]!) / 2;
  let hex = "";
  for (let i = 0; i < 64; i += 4) {
    let nibble = 0;
    for (let k = 0; k < 4; k++) nibble = (nibble << 1) | (freq[i + k]! > median ? 1 : 0);
    hex += nibble.toString(16);
  }
  return hex;
}

const BITS = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];

export const isHash = (s: unknown): s is string => typeof s === "string" && /^[0-9a-f]{16}$/.test(s);

/** How many of the 64 bits differ. 0 is the same layout; unrelated pictures sit around 32. */
export function hashDistance(a: string, b: string): number {
  let d = 0;
  for (let i = 0; i < 16; i++) d += BITS[parseInt(a[i]!, 16) ^ parseInt(b[i]!, 16)]!;
  return d;
}
