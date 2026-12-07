// Copied from unslop-channel@53cd10c (src/ingest/image.ts). Changes for Unbox are listed in NOTICE.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import jpeg from "jpeg-js";

/** A decoded picture: rows of pixels, `channels` bytes per pixel (3 = RGB, 4 = RGBA). */
export interface Pixels {
  data: Uint8Array;
  width: number;
  height: number;
  channels: 3 | 4;
}

type WebpDecode = (buffer: ArrayBuffer) => Promise<{ data: Uint8ClampedArray; width: number; height: number }>;
let webp: Promise<WebpDecode> | undefined;

/** The WebP decoder is WebAssembly that runs on this machine. It is loaded once, the first time a WebP picture is read. */
function webpDecoder(): Promise<WebpDecode> {
  return (webp ??= (async () => {
    const g = globalThis as { ImageData?: unknown };
    // The decoder hands back an ImageData, which Node does not have. A plain holder is enough.
    g.ImageData ??= class {
      data: Uint8ClampedArray;
      width: number;
      height: number;
      constructor(data: Uint8ClampedArray, width: number, height: number) {
        this.data = data;
        this.width = width;
        this.height = height;
      }
    };
    const require = createRequire(import.meta.url);
    const mod = (await import("@jsquash/webp/decode.js")) as { default: WebpDecode; init(module: WebAssembly.Module): Promise<void> };
    await mod.init(await WebAssembly.compile(readFileSync(require.resolve("@jsquash/webp/codec/dec/webp_dec.wasm"))));
    return mod.default;
  })());
}

const MAX_BYTES = 4 * 1024 * 1024;
const MAX_PIXELS = 8_000_000;

/** Decode a JPEG or WebP picture. Returns undefined for anything else, anything broken, or anything too large. */
export async function decodeImage(bytes: Uint8Array): Promise<Pixels | undefined> {
  if (bytes.length < 16 || bytes.length > MAX_BYTES) return undefined;
  try {
    if (bytes[0] === 0xff && bytes[1] === 0xd8) {
      const img = jpeg.decode(bytes, { useTArray: true, formatAsRGBA: false, maxResolutionInMP: 8, maxMemoryUsageInMB: 128 });
      return { data: img.data, width: img.width, height: img.height, channels: 3 };
    }
    const tag = String.fromCharCode(...bytes.subarray(0, 4), ...bytes.subarray(8, 12));
    if (tag === "RIFFWEBP") {
      const img = await (await webpDecoder())(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
      if (img.width * img.height > MAX_PIXELS) return undefined;
      return { data: new Uint8Array(img.data.buffer, img.data.byteOffset, img.data.byteLength), width: img.width, height: img.height, channels: 4 };
    }
  } catch {
    // Not a picture this can read.
  }
  return undefined;
}
