/**
 * Title text utilities for title-forms signal.
 * Spec: design/specs/2026-12-07-title-forms.md
 */

import { TITLE_FRAMES } from "../config.ts";
import { STOPWORDS } from "../text.ts";

/**
 * Common acronyms that should not be treated as CAPS words in titles.
 * A short fixed list as specified.
 */
export const ACRONYMS = new Set([
  "TV",
  "USA",
  "DIY",
  "LED",
  "LCD",
  "PC",
  "CPU",
  "GPU",
  "RAM",
  "USB",
  "HDMI",
  "DVD",
  "CD",
  "FM",
  "AM",
  "AC",
  "DC",
  "RF",
  "UK",
  "EU",
  "AI",
  "VR",
  "AR",
  "GPS",
  "LAN",
  "WAN",
  "HTML",
  "CSS",
  "API",
  "NASA",
  "FBI",
  "CIA",
  "UN",
  "NATO",
]);

/**
 * Separators that mark the end of the main part of a title.
 * Spec: colon, " - ", " – ", " — ", " | ", and opening bracket.
 */
const SEPARATORS = [
  ":",
  " - ",
  " – ",
  " — ",
  " | ",
  " (",
  " [",
];

/**
 * Extract the main part of a title: text before the first separator.
 * Returns the original title if no separator is found.
 */
export function splitMainPart(title: string): string {
  for (const sep of SEPARATORS) {
    const idx = title.indexOf(sep);
    if (idx !== -1) {
      return title.substring(0, idx).trim();
    }
  }
  return title;
}

/**
 * Check if a title appears to be in English based on stopword frequency.
 * A title is considered English when at least TITLE_FRAMES.englishStopwordShare of its words are stopwords.
 * Spec: "share of words in the stopword list below 15%" means not English.
 */
export function isEnglishTitle(title: string): boolean {
  const words = title.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}''-]*/gu) ?? [];
  if (words.length === 0) return false;
  
  const stopwordCount = words.filter((w) => STOPWORDS.has(w)).length;
  const stopwordShare = stopwordCount / words.length;
  
  return stopwordShare >= TITLE_FRAMES.englishStopwordShare;
}

/**
 * Check if multiple titles are predominantly English.
 * Returns true if at least TITLE_FRAMES.englishTitleShare of the titles pass the English check.
 */
export function areEnglishTitles(titles: string[]): boolean {
  if (titles.length === 0) return true;
  const englishCount = titles.filter((t) => isEnglishTitle(t)).length;
  return englishCount >= titles.length * TITLE_FRAMES.englishTitleShare;
}
