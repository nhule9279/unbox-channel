import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, statSync, utimesSync, existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import type { Pixels } from "../src/ingest/image.ts";
import { measureThumbnail } from "../src/signals/thumbnail-measure.ts";
import { thumbnailCacheGet, thumbnailCachePut, pruneThumbnailCache } from "../src/ingest/thumbnail-cache.ts";
import { THUMBNAILS } from "../src/config.ts";

/** Create a solid color image */
function solidColor(width: number, height: number, r: number, g: number, b: number): Pixels {
  const data = new Uint8Array(width * height * 3);
  for (let i = 0; i < width * height; i++) {
    data[i * 3] = r;
    data[i * 3 + 1] = g;
    data[i * 3 + 2] = b;
  }
  return { data, width, height, channels: 3 };
}

/** Create white block letters on black background */
function blockLetters(width: number, height: number): Pixels {
  const data = new Uint8Array(width * height * 3);
  // Black background
  data.fill(0);
  
  // Create a checkerboard-like text pattern with many edges in both directions
  // This pattern has 2×2 pixel cells alternating black and white
  // which creates many edges within each 8×8 block
  const startY = 30;
  const endY = 150;
  const startX = 20;
  const endX = width - 20;
  const cellSize = 2;
  
  for (let y = startY; y < endY; y++) {
    for (let x = startX; x < endX; x++) {
      // Checkerboard pattern: alternate cells based on position
      const cellY = Math.floor((y - startY) / cellSize);
      const cellX = Math.floor((x - startX) / cellSize);
      const isWhite = (cellX + cellY) % 2 === 0;
      
      if (isWhite) {
        const i = (y * width + x) * 3;
        data[i] = data[i + 1] = data[i + 2] = 255;
      }
    }
  }
  
  return { data, width, height, channels: 3 };
}

/** Create a two-color split image (left red, right blue) */
function twoColorSplit(width: number, height: number): Pixels {
  const data = new Uint8Array(width * height * 3);
  const midX = Math.floor(width / 2);
  
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 3;
      if (x < midX) {
        // Red
        data[i] = 255;
        data[i + 1] = 0;
        data[i + 2] = 0;
      } else {
        // Blue
        data[i] = 0;
        data[i + 1] = 0;
        data[i + 2] = 255;
      }
    }
  }
  
  return { data, width, height, channels: 3 };
}

/**
 * Edges in both directions and a luma range of at least 100, but not two clusters.
 * A checkerboard of luma 100 and 160 (adjacent steps of 60) fills every 8×8 block,
 * and one luma-0 pixel in the block stretches max − min to 160. The two sides of
 * the mean stay about 63 apart, so a max − min check would call this text.
 */
function edgesWithoutTwoClusters(width: number, height: number): Pixels {
  const data = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const luma = x % 8 === 0 && y % 8 === 0 ? 0 : (x + y) % 2 === 0 ? 100 : 160;
      const i = (y * width + x) * 3;
      data[i] = data[i + 1] = data[i + 2] = luma;
    }
  }
  return { data, width, height, channels: 3 };
}

/** Create a dark image */
function darkImage(width: number, height: number): Pixels {
  return solidColor(width, height, 20, 20, 20);
}

/** Create an image with one large shape (a big circle in the center) */
function largeShape(width: number, height: number): Pixels {
  const data = new Uint8Array(width * height * 3);
  // Gray background
  data.fill(128);
  
  // Draw a large red circle in center
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) * 0.4;
  
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x - centerX;
      const dy = y - centerY;
      if (dx * dx + dy * dy < radius * radius) {
        const i = (y * width + x) * 3;
        data[i] = 220;
        data[i + 1] = 20;
        data[i + 2] = 20;
      }
    }
  }
  
  return { data, width, height, channels: 3 };
}

describe("measureThumbnail", () => {
  it("measures brightness correctly on solid colors", () => {
    const white = measureThumbnail(solidColor(100, 100, 255, 255, 255));
    assert.ok(white.brightness > 0.95, "white should have high brightness");
    
    const black = measureThumbnail(solidColor(100, 100, 0, 0, 0));
    assert.ok(black.brightness < 0.05, "black should have low brightness");
    
    const gray = measureThumbnail(solidColor(100, 100, 128, 128, 128));
    assert.ok(gray.brightness > 0.4 && gray.brightness < 0.6, "gray should be mid brightness");
  });
  
  it("measures contrast correctly", () => {
    const solid = measureThumbnail(solidColor(100, 100, 128, 128, 128));
    assert.ok(solid.contrast < 0.1, "solid color should have low contrast");
    
    const letters = measureThumbnail(blockLetters(100, 100));
    assert.ok(letters.contrast > 0.3, "black and white should have high contrast");
  });
  
  it("measures hues correctly", () => {
    const red = measureThumbnail(solidColor(100, 100, 220, 50, 50));
    assert.ok(red.hues.length > 0, "should detect hues");
    assert.ok(red.hues[0].name.includes("red") || red.hues[0].name === "0°–30°", "should detect red hue");
    assert.ok(red.hues[0].share > 0.9, "red should dominate");
    
    const split = measureThumbnail(twoColorSplit(100, 100));
    assert.ok(split.hues.length >= 2, "should detect two dominant hues");
  });
  
  it("detects dark and light grey for low saturation pixels", () => {
    const dark = measureThumbnail(darkImage(100, 100));
    assert.ok(dark.hues.some(h => h.name === "dark"), "should detect dark");
    
    const lightGray = measureThumbnail(solidColor(100, 100, 200, 200, 200));
    assert.ok(lightGray.hues.some(h => h.name === "light grey"), "should detect light grey");
  });
  
  it("measures textShare above the large-text threshold on block letters", () => {
    const letters = measureThumbnail(blockLetters(320, 180));
    assert.ok(
      letters.textShare > THUMBNAILS.textLarge,
      `block letters should clear the large-text threshold (${THUMBNAILS.textLarge}), got ${letters.textShare}`,
    );
  });

  it("stays quiet on a flat colour and on a two-colour split", () => {
    const solid = measureThumbnail(solidColor(320, 180, 128, 128, 128));
    assert.equal(solid.textShare, 0, "flat colour has no text");

    const split = measureThumbnail(twoColorSplit(320, 180));
    assert.equal(split.textShare, 0, "one colour boundary is not large text");
  });

  it("stays quiet when the luma range is wide but the block is not two clusters", () => {
    const noisy = measureThumbnail(edgesWithoutTwoClusters(320, 180));
    assert.equal(noisy.textShare, 0, "a wide range from one dark pixel is not two clusters");
  });
  
  it("measures largestShare for dominant shapes", () => {
    const shape = measureThumbnail(largeShape(100, 100));
    assert.ok(shape.largestShare > 0.3, "large circle should have significant largest share");
    
    const split = measureThumbnail(twoColorSplit(100, 100));
    assert.ok(split.largestShare > 0.4, "half-image shape should have high largest share");
  });
  
  it("produces deterministic results", () => {
    const img = twoColorSplit(320, 180);
    const result1 = measureThumbnail(img);
    const result2 = measureThumbnail(img);
    
    assert.equal(result1.brightness, result2.brightness);
    assert.equal(result1.contrast, result2.contrast);
    assert.equal(result1.textShare, result2.textShare);
    assert.equal(result1.largestShare, result2.largestShare);
    assert.deepEqual(result1.hues, result2.hues);
  });
  
  it("handles RGBA pixels (4 channels)", () => {
    const data = new Uint8Array(100 * 100 * 4);
    for (let i = 0; i < 100 * 100; i++) {
      data[i * 4] = 255;
      data[i * 4 + 1] = 0;
      data[i * 4 + 2] = 0;
      data[i * 4 + 3] = 255; // alpha
    }
    const img: Pixels = { data, width: 100, height: 100, channels: 4 };
    const result = measureThumbnail(img);
    
    assert.ok(result.brightness > 0.2, "should handle RGBA");
    assert.ok(result.hues.length > 0, "should detect hues in RGBA");
  });
});

describe("thumbnail cache", () => {
  it("stores and retrieves thumbnail bytes", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "unbox-test-"));
    process.env.UNBOX_CACHE_DIR = tempDir;
    
    const testBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]); // JPEG magic
    const id = "test-video-123";
    
    thumbnailCachePut(id, testBytes);
    const retrieved = thumbnailCacheGet(id);
    
    assert.ok(retrieved, "should retrieve cached bytes");
    assert.deepEqual(retrieved, testBytes, "bytes should match");
    
    delete process.env.UNBOX_CACHE_DIR;
  });
  
  it("returns undefined for non-existent cache entry", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "unbox-test-"));
    process.env.UNBOX_CACHE_DIR = tempDir;
    
    const result = thumbnailCacheGet("nonexistent-id");
    assert.equal(result, undefined);
    
    delete process.env.UNBOX_CACHE_DIR;
  });
  
  it("prunes files older than cacheDays and keeps newer ones", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "unbox-test-"));
    const thumbnailsDir = join(tempDir, "thumbnails");
    mkdirSync(thumbnailsDir, { recursive: true });
    
    process.env.UNBOX_CACHE_DIR = tempDir;
    
    // Create test files
    const oldFile = join(thumbnailsDir, "old.jpg");
    const newFile = join(thumbnailsDir, "new.jpg");
    
    const testBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
    writeFileSync(oldFile, testBytes);
    writeFileSync(newFile, testBytes);
    
    // Set old file's mtime to 8 days ago (older than cacheDays = 7)
    const now = Date.now();
    const eightDaysAgo = now - (THUMBNAILS.cacheDays + 1) * 24 * 60 * 60 * 1000;
    
    // Set old file's mtime
    utimesSync(oldFile, new Date(eightDaysAgo), new Date(eightDaysAgo));
    
    // Set new file's mtime to 2 days ago (newer than cacheDays)
    const twoDaysAgo = now - 2 * 24 * 60 * 60 * 1000;
    utimesSync(newFile, new Date(twoDaysAgo), new Date(twoDaysAgo));
    
    // Prune with current time
    pruneThumbnailCache(now);
    
    // Check results
    assert.ok(!existsSync(oldFile), "old file should be deleted");
    assert.ok(existsSync(newFile), "new file should be kept");
    
    delete process.env.UNBOX_CACHE_DIR;
  });
});
