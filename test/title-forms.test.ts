import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { ChannelSnapshot } from "../src/types.ts";
import { titleForms, titleTraits } from "../src/signals/title-forms.ts";
import { splitMainPart, isEnglishTitle, ACRONYMS } from "../src/signals/title-text.ts";

describe("title-text utilities", () => {
  it("splits main part on separators", () => {
    assert.equal(splitMainPart("How to Fix a Radio: Step by Step"), "How to Fix a Radio");
    assert.equal(splitMainPart("Building a Crystal Set - From Scratch"), "Building a Crystal Set");
    assert.equal(splitMainPart("Repair Guide | Tools You Need"), "Repair Guide");
    assert.equal(splitMainPart("Why It Broke (And How to Fix)"), "Why It Broke");
    assert.equal(splitMainPart("No Separator Here"), "No Separator Here");
  });

  it("recognizes common acronyms", () => {
    assert.ok(ACRONYMS.has("TV"));
    assert.ok(ACRONYMS.has("USA"));
    assert.ok(ACRONYMS.has("DIY"));
    assert.ok(ACRONYMS.has("LED"));
    assert.ok(!ACRONYMS.has("THE"));
  });

  it("checks if titles are English", () => {
    assert.ok(isEnglishTitle("How to fix a broken radio receiver"));
    assert.ok(isEnglishTitle("Why the signal is weak and what to do"));
    assert.ok(!isEnglishTitle("Comment réparer un récepteur radio"));
    assert.ok(!isEnglishTitle("これはテストです"));
  });
});

describe("titleForms", () => {
  it("case 1: varied titles report no frame and no clear pattern", () => {
    const variedTitles = [
      "The History of the Radio",
      "How to Understand the Circuits",
      "Tips for the Vintage Equipment",
      "Methods We Use to Test",
      "A Guide for Signal Problems",
      "Safety in the Workshop",
      "The Tools We Need for Measuring",
      "Design of the Circuit Board",
      "What You Need for the Power",
      "Theory Behind the Antenna",
      "Using the Oscilloscope Tool",
      "How to Find the Right Components",
      "Techniques for the Wiring Work",
      "Methods for the Grounding Setup",
      "The Principles of the Filter",
      "A Guide to the Amplifier",
      "Approaches We Take for Problems",
      "Advice on Selecting the Tools",
      "Best Ways to Do the Maintenance",
      "Strategies for the Project Plans",
      "Tips on Managing the Resources",
      "Procedures for the Quality Checks",
      "Standards We Use in the Documents",
      "Information on Where to Get Parts",
      "Methods for Cost Estimation Work",
      "A Guide for the Timeline Plans",
      "How to Organize the Workspace",
      "Ideas for Making It More Efficient",
      "Mistakes That You Should Avoid",
      "An Overview of the Learning Tools",
    ];
    const snapshot: ChannelSnapshot = {
      channel: { id: "varied", title: "Varied Channel", url: "https://youtube.example/@varied" },
      source: "test",
      videos: variedTitles.map((title, i) => ({
        id: `vid${i}`,
        title,
        durationSeconds: 600,
      })),
    };
    const result = titleForms(snapshot);
    assert.ok(!result.notMeasured, `notMeasured should be undefined, got: ${result.notMeasured}`);
    assert.equal(result.frames.length, 0, "No frames should be found");
    assert.equal(result.measured, true);
  });

  it("case 2: stopword-only frame is not reported", () => {
    const snapshot: ChannelSnapshot = {
      channel: { id: "stopwords", title: "Stopwords Channel", url: "https://youtube.example/@stopwords" },
      source: "test",
      videos: Array.from({ length: 10 }, (_, i) => ({
        id: `vid${i}`,
        title: `Why do we ${["sleep", "eat", "work", "play", "run", "think", "talk", "walk", "read", "write"][i]}?`,
        durationSeconds: 600,
      })),
    };
    const result = titleForms(snapshot);
    assert.equal(result.frames.length, 0, "Stopword-only frame should not be reported");
  });

  it("case 3: real frame is detected", () => {
    const titles = [
      "Fixing a dead power bank",
      "Making a test lead pair",
      "Building a crystal radio",
      "Repairing a blown fuse holder",
      "Testing a voltage regulator",
      "Fixing a noisy potentiometer",
      "Building a signal generator",
      "Repairing a broken switch",
      "Making a probe tool",
      "Testing a diode bridge",
      "Fixing a cracked circuit board",
      "Building a power supply",
      "Repairing a faulty connector",
      "Making a cable tester",
    ];
    const snapshot: ChannelSnapshot = {
      channel: { id: "real-frame", title: "Real Frame Channel", url: "https://youtube.example/@real-frame" },
      source: "test",
      videos: titles.map((title, i) => ({
        id: `vid${i}`,
        title,
        durationSeconds: 600,
      })),
    };
    const result = titleForms(snapshot);
    assert.ok(result.frames.length > 0, "Should find at least one frame");
    const mainFrame = result.frames.find((f) => f.titles.length === 14);
    assert.ok(mainFrame, "Should find a frame with 14 titles");
    assert.ok(mainFrame.pattern.includes("[-ing word]") && mainFrame.pattern.includes("[…]"));
  });

  it("case 4: topic words change but frame stays", () => {
    const snapshot: ChannelSnapshot = {
      channel: { id: "topic-words", title: "Topic Words Channel", url: "https://youtube.example/@topic-words" },
      source: "test",
      videos: [
        { id: "vid1", title: "The 1970s radio nobody fixed", durationSeconds: 600 },
        { id: "vid2", title: "The 1985 amp nobody fixed", durationSeconds: 600 },
        { id: "vid3", title: "The 1992 receiver nobody fixed", durationSeconds: 600 },
        { id: "vid4", title: "The 2000s player nobody fixed", durationSeconds: 600 },
        { id: "vid5", title: "Understanding voltage regulators", durationSeconds: 600 },
        { id: "vid6", title: "Circuit board design basics", durationSeconds: 600 },
        { id: "vid7", title: "Power supply fundamentals", durationSeconds: 600 },
      ],
    };
    const result = titleForms(snapshot);
    assert.ok(result.frames.length > 0);
    const frame = result.frames.find((f) => f.titles.length === 4);
    assert.ok(frame, "Should find a frame with 4 titles");
    assert.ok(frame!.pattern.includes("[number]") && frame!.pattern.includes("nobody") && frame!.pattern.includes("fixed"), `Pattern should include [number], nobody and fixed, got: ${frame!.pattern}`);
  });

  it("case 5: channel word used everywhere is masked", () => {
    const channelWord = "sparklab";
    const snapshot: ChannelSnapshot = {
      channel: { id: "channel-word", title: "SparkLab Channel", url: "https://youtube.example/@channel-word" },
      source: "test",
      videos: Array.from({ length: 10 }, (_, i) => ({
        id: `vid${i}`,
        title: `SparkLab Repair ${i + 1}`,
        durationSeconds: 600,
      })),
    };
    const result = titleForms(snapshot);
    assert.ok(!result.frames.some((f) => f.pattern.toLowerCase().includes(channelWord)), "Channel word should not appear in frame patterns");
  });

  it("case 6: two frames, no double counting", () => {
    const snapshot: ChannelSnapshot = {
      channel: { id: "two-frames", title: "Two Frames Channel", url: "https://youtube.example/@two-frames" },
      source: "test",
      videos: [
        { id: "vid1", title: "Fixing a Radio", durationSeconds: 600 },
        { id: "vid2", title: "Fixing a TV", durationSeconds: 600 },
        { id: "vid3", title: "Fixing a Amp", durationSeconds: 600 },
        { id: "vid4", title: "Building a Generator", durationSeconds: 600 },
        { id: "vid5", title: "Building a Supply", durationSeconds: 600 },
        { id: "vid6", title: "Building a Tester", durationSeconds: 600 },
        { id: "vid7", title: "Other Random Content", durationSeconds: 600 },
      ],
    };
    const result = titleForms(snapshot);
    const totalCounted = result.frames.reduce((sum, f) => sum + f.titles.length, 0);
    assert.ok(totalCounted <= snapshot.videos.length, "Total titles in frames should not exceed video count");
  });

  it("case 7: non-English titles still compute frames", () => {
    const snapshot: ChannelSnapshot = {
      channel: { id: "non-english", title: "Non-English Channel", url: "https://youtube.example/@non-english" },
      source: "test",
      videos: [
        { id: "vid1", title: "Réparer ancien radio", durationSeconds: 600 },
        { id: "vid2", title: "Réparer ancien télévision", durationSeconds: 600 },
        { id: "vid3", title: "Réparer ancien amplificateur", durationSeconds: 600 },
        { id: "vid4", title: "Guide moderne circuits", durationSeconds: 600 },
        { id: "vid5", title: "Manuel technique composants", durationSeconds: 600 },
        { id: "vid6", title: "Introduction débutants équipement", durationSeconds: 600 },
      ],
    };
    const result = titleForms(snapshot);
    assert.ok(result.notMeasured, "Should have notMeasured message");
    assert.ok(result.notMeasured!.includes("not in English") || result.notMeasured!.includes("English"));
    assert.ok(result.frames.length > 0, "Frames should still be computed for non-English titles");
    const frame = result.frames.find((f) => f.titles.length === 3);
    assert.ok(frame, "Should find a frame with 3 titles (the 'réparer ancien ...' pattern)");
  });

  it("case 8: determinism - same input gives same output", () => {
    const snapshot: ChannelSnapshot = {
      channel: { id: "determinism", title: "Determinism Channel", url: "https://youtube.example/@determinism" },
      source: "test",
      videos: [
        { id: "vid1", title: "Fixing a Radio", durationSeconds: 600 },
        { id: "vid2", title: "Fixing a TV", durationSeconds: 600 },
        { id: "vid3", title: "Fixing an Amp", durationSeconds: 600 },
        { id: "vid4", title: "Building a Generator", durationSeconds: 600 },
      ],
    };
    const result1 = titleForms(snapshot);
    const result2 = titleForms(snapshot);
    assert.deepEqual(result1.frames, result2.frames, "Results should be identical");
    assert.deepEqual(result1.traits, result2.traits, "Traits should be identical");
  });
});

describe("title traits", () => {
  it("detects words-short (6 or fewer)", () => {
    const snapshot: ChannelSnapshot = {
      channel: { id: "short", title: "Short Titles", url: "https://youtube.example/@short" },
      source: "test",
      videos: [
        { id: "vid1", title: "Fix It Now", durationSeconds: 600 },
        { id: "vid2", title: "Build A Radio", durationSeconds: 600 },
      ],
    };
    const result = titleForms(snapshot);
    const trait = result.traits.find((t) => t.id === "words-short");
    assert.ok(trait);
    assert.equal(trait.seen, 2);
  });

  it("detects words-long (11 or more)", () => {
    const snapshot: ChannelSnapshot = {
      channel: { id: "long", title: "Long Titles", url: "https://youtube.example/@long" },
      source: "test",
      videos: [
        { id: "vid1", title: "How to Fix a Broken Radio Receiver That Has Been Sitting for Years", durationSeconds: 600 },
        { id: "vid2", title: "The Complete Guide to Repairing Old Television Sets From the Nineteen Seventies", durationSeconds: 600 },
      ],
    };
    const result = titleForms(snapshot);
    const trait = result.traits.find((t) => t.id === "words-long");
    assert.ok(trait);
    assert.equal(trait.seen, 2);
  });

  it("detects number", () => {
    const snapshot: ChannelSnapshot = {
      channel: { id: "number", title: "Number Titles", url: "https://youtube.example/@number" },
      source: "test",
      videos: [
        { id: "vid1", title: "Top 5 Radio Repairs", durationSeconds: 600 },
        { id: "vid2", title: "The 1970s Receiver", durationSeconds: 600 },
        { id: "vid3", title: "Save $500 on Repairs", durationSeconds: 600 },
      ],
    };
    const result = titleForms(snapshot);
    const trait = result.traits.find((t) => t.id === "number");
    assert.ok(trait);
    assert.equal(trait.seen, 3);
  });

  it("detects question", () => {
    const snapshot: ChannelSnapshot = {
      channel: { id: "question", title: "Question Titles", url: "https://youtube.example/@question" },
      source: "test",
      videos: [
        { id: "vid1", title: "How to Fix a Radio?", durationSeconds: 600 },
        { id: "vid2", title: "Why Does My Amp Buzz", durationSeconds: 600 },
        { id: "vid3", title: "What Causes Static?", durationSeconds: 600 },
      ],
    };
    const result = titleForms(snapshot);
    const trait = result.traits.find((t) => t.id === "question");
    assert.ok(trait);
    assert.ok(trait.seen >= 2);
  });

  it("detects you/your", () => {
    const snapshot: ChannelSnapshot = {
      channel: { id: "you", title: "You Titles", url: "https://youtube.example/@you" },
      source: "test",
      videos: [
        { id: "vid1", title: "Fix Your Radio", durationSeconds: 600 },
        { id: "vid2", title: "What You Need to Know", durationSeconds: 600 },
        { id: "vid3", title: "You're Making This Mistake", durationSeconds: 600 },
      ],
    };
    const result = titleForms(snapshot);
    const trait = result.traits.find((t) => t.id === "you");
    assert.ok(trait);
    assert.equal(trait.seen, 3);
  });

  it("detects caps-word (non-acronym)", () => {
    const snapshot: ChannelSnapshot = {
      channel: { id: "caps", title: "Caps Titles", url: "https://youtube.example/@caps" },
      source: "test",
      videos: [
        { id: "vid1", title: "This is BROKEN and needs fixing", durationSeconds: 600 },
        { id: "vid2", title: "NEVER do this repair", durationSeconds: 600 },
        { id: "vid3", title: "USA TV repairs", durationSeconds: 600 },
      ],
    };
    const result = titleForms(snapshot);
    const trait = result.traits.find((t) => t.id === "caps-word");
    assert.ok(trait);
    assert.equal(trait.seen, 2);
  });

  it("detects brackets", () => {
    const snapshot: ChannelSnapshot = {
      channel: { id: "brackets", title: "Brackets Titles", url: "https://youtube.example/@brackets" },
      source: "test",
      videos: [
        { id: "vid1", title: "Radio Repair (Part 1)", durationSeconds: 600 },
        { id: "vid2", title: "TV Fix [Complete Guide]", durationSeconds: 600 },
      ],
    };
    const result = titleForms(snapshot);
    const trait = result.traits.find((t) => t.id === "brackets");
    assert.ok(trait);
    assert.equal(trait.seen, 2);
  });

  it("detects colon-or-dash", () => {
    const snapshot: ChannelSnapshot = {
      channel: { id: "colon", title: "Colon Titles", url: "https://youtube.example/@colon" },
      source: "test",
      videos: [
        { id: "vid1", title: "Radio Repair: The Basics", durationSeconds: 600 },
        { id: "vid2", title: "TV Fix - Complete Guide", durationSeconds: 600 },
        { id: "vid3", title: "Amp Guide | Full Tutorial", durationSeconds: 600 },
      ],
    };
    const result = titleForms(snapshot);
    const trait = result.traits.find((t) => t.id === "colon-or-dash");
    assert.ok(trait);
    assert.equal(trait.seen, 3);
  });
});

describe("titleTraits", () => {
  it("returns Trait array with correct structure", () => {
    const snapshot: ChannelSnapshot = {
      channel: { id: "traits", title: "Traits Channel", url: "https://youtube.example/@traits" },
      source: "test",
      videos: [
        { id: "vid1", title: "Fixing a Radio", durationSeconds: 600 },
        { id: "vid2", title: "Fixing a TV", durationSeconds: 600 },
        { id: "vid3", title: "Fixing an Amp", durationSeconds: 600 },
      ],
    };
    const result = titleForms(snapshot);
    const traits = titleTraits(result);

    assert.ok(Array.isArray(traits));
    assert.ok(traits.length > 0);

    for (const trait of traits) {
      assert.ok(trait.id);
      assert.ok(trait.label);
      assert.ok(trait.phrase);
      assert.equal(typeof trait.has, "function");
      
      const testVideo = snapshot.videos[0]!;
      const hasResult = trait.has(testVideo);
      assert.ok(typeof hasResult === "boolean" || hasResult === undefined);
    }
  });

  it("frame traits check correctly", () => {
    const snapshot: ChannelSnapshot = {
      channel: { id: "frame-traits", title: "Frame Traits Channel", url: "https://youtube.example/@frame-traits" },
      source: "test",
      videos: [
        { id: "vid1", title: "Fixing a Radio", durationSeconds: 600 },
        { id: "vid2", title: "Fixing a TV", durationSeconds: 600 },
        { id: "vid3", title: "Fixing an Amp", durationSeconds: 600 },
        { id: "vid4", title: "Building a Generator", durationSeconds: 600 },
      ],
    };
    const result = titleForms(snapshot);
    const traits = titleTraits(result);
    
    const frameTrait = traits.find((t) => t.id.startsWith("frame:"));
    assert.ok(frameTrait, "Should have at least one frame trait");

    const videosWithFrame = snapshot.videos.filter((v) => frameTrait!.has(v) === true);
    assert.ok(videosWithFrame.length >= 3, "Frame trait should match at least 3 videos");
  });
});
