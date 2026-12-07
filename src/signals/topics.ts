import { SHORTS_MAX_SECONDS, TOPICS } from "../config.ts";
import { median } from "../stats.ts";
import { STOPWORDS, words } from "../text.ts";
import type { ChannelSnapshot } from "../types.ts";

/**
 * Topic groups by shared title keywords (PRD R1, R7, R8).
 * Spec: design/specs/2026-12-07-topic-groups.md. Pure: snapshot and ratios in, groups out.
 */

export interface TopicGroup {
  id: string;
  keywords: string[];
  videos: string[];
  medianViews: number;
  medianRatio?: number;
  withRatio: number;
  outperformers?: number;
  newest: string;
  oldest: string;
}

export interface TopicGroups {
  measured: boolean;
  groups: TopicGroup[];
  other: number;
  notMeasured?: string;
}

/** Extract keywords from title and description according to spec rules. */
function extractKeywords(
  title: string,
  description: string | undefined,
  titleKeywordsInChannel: Set<string>,
  allTitleWords: Set<string>,
  descriptionWordCounts: Map<string, number>,
  totalVideos: number,
  cfg: typeof TOPICS = TOPICS,
): Set<string> {
  const result = new Set<string>();

  // Title keywords: lowercase, no stopwords, no numbers, no short words
  const titleWords = words(title.toLowerCase()).filter((w) => {
    if (STOPWORDS.has(w)) return false;
    if (/^\d+$/.test(w)) return false;
    if (w.length <= 2) return false;
    return true;
  });

  // Handle plurals by checking against all words in the channel
  for (const w of titleWords) {
    if (w.endsWith("es") && allTitleWords.has(w.slice(0, -2))) {
      result.add(w.slice(0, -2));
    } else if (w.endsWith("s") && allTitleWords.has(w.slice(0, -1))) {
      result.add(w.slice(0, -1));
    } else {
      result.add(w);
    }
  }

  // Description keywords: first 300 chars only
  if (description) {
    const descChars = description.slice(0, cfg.descriptionChars);
    const descWords = words(descChars.toLowerCase()).filter((w) => {
      if (STOPWORDS.has(w)) return false;
      if (/^\d+$/.test(w)) return false;
      if (w.length <= 2) return false;
      return true;
    });

    for (const w of descWords) {
      // Must be a title keyword somewhere in the channel
      if (!titleKeywordsInChannel.has(w)) continue;

      // Must appear in fewer than 30% of descriptions
      const descCount = descriptionWordCounts.get(w) ?? 0;
      if (descCount / totalVideos >= cfg.descriptionMaxShare) continue;

      result.add(w);
    }
  }

  return result;
}

/** Compute Jaccard similarity between two video sets. */
function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function notMeasuredTopicGroups(reason: string): TopicGroups {
  return { measured: false, groups: [], other: 0, notMeasured: reason };
}

interface TopicGroupsOptions {
  ratios: Map<string, number>;
  cfg?: typeof TOPICS;
}

export function topicGroups(
  snapshot: ChannelSnapshot,
  opts: TopicGroupsOptions,
): TopicGroups {
  const cfg = opts.cfg ?? TOPICS;
  const { ratios } = opts;

  // Filter to long-form videos only
  const longFormVideos = snapshot.videos.filter(
    (v) => v.durationSeconds === undefined || v.durationSeconds > SHORTS_MAX_SECONDS,
  );

  // Minimum check
  if (longFormVideos.length < 10) {
    return notMeasuredTopicGroups(
      `Not measured: ${longFormVideos.length} long-form videos, 10 needed.`,
    );
  }

  // First pass: collect all title keywords across the channel
  const allTitleWords = new Set<string>();
  const descriptionWordCounts = new Map<string, number>();

  // Collect all words from all titles first
  for (const video of longFormVideos) {
    const titleWords = words(video.title.toLowerCase()).filter((w) => {
      if (STOPWORDS.has(w)) return false;
      if (/^\d+$/.test(w)) return false;
      if (w.length <= 2) return false;
      return true;
    });
    titleWords.forEach((w) => allTitleWords.add(w));
  }

  // Handle plurals by looking across the entire channel
  const titleKeywordsInChannel = new Set<string>();
  for (const w of allTitleWords) {
    if (w.endsWith("es") && allTitleWords.has(w.slice(0, -2))) {
      titleKeywordsInChannel.add(w.slice(0, -2));
    } else if (w.endsWith("s") && allTitleWords.has(w.slice(0, -1))) {
      titleKeywordsInChannel.add(w.slice(0, -1));
    } else {
      titleKeywordsInChannel.add(w);
    }
  }

  // Count description words
  for (const video of longFormVideos) {

    if (video.description) {
      const descChars = video.description.slice(0, cfg.descriptionChars);
      const descWords = words(descChars.toLowerCase()).filter((w) => {
        if (STOPWORDS.has(w)) return false;
        if (/^\d+$/.test(w)) return false;
        if (w.length <= 2) return false;
        return true;
      });
      for (const w of descWords) {
        descriptionWordCounts.set(w, (descriptionWordCounts.get(w) ?? 0) + 1);
      }
    }
  }

  // Second pass: extract keywords for each video
  const videoKeywords = new Map<string, Set<string>>();
  for (const video of longFormVideos) {
    const keywords = extractKeywords(
      video.title,
      video.description,
      titleKeywordsInChannel,
      allTitleWords,
      descriptionWordCounts,
      longFormVideos.length,
      cfg,
    );
    videoKeywords.set(video.id, keywords);
  }

  // Find candidate keywords: in at least minVideos videos, at most maxShare of channel
  const keywordCounts = new Map<string, Set<string>>();
  for (const [videoId, keywords] of videoKeywords) {
    for (const keyword of keywords) {
      if (!keywordCounts.has(keyword)) {
        keywordCounts.set(keyword, new Set());
      }
      keywordCounts.get(keyword)!.add(videoId);
    }
  }

  const candidates: Array<{ keyword: string; videos: Set<string> }> = [];
  for (const [keyword, videoIds] of keywordCounts) {
    if (
      videoIds.size >= cfg.minVideos &&
      videoIds.size / longFormVideos.length <= cfg.maxShare
    ) {
      candidates.push({ keyword, videos: videoIds });
    }
  }

  // Merge candidates with Jaccard >= mergeJaccard
  // Sort by video count desc, then alphabetically for determinism
  candidates.sort((a, b) => {
    if (b.videos.size !== a.videos.size) {
      return b.videos.size - a.videos.size;
    }
    return a.keyword.localeCompare(b.keyword);
  });

  const topics: Array<{ keywords: string[]; videos: Set<string> }> = [];
  const merged = new Set<number>();

  for (let i = 0; i < candidates.length; i++) {
    if (merged.has(i)) continue;

    const topic = {
      keywords: [candidates[i]!.keyword],
      videos: new Set(candidates[i]!.videos),
    };

    // Try to merge with later candidates
    let didMerge = true;
    while (didMerge) {
      didMerge = false;
      for (let j = i + 1; j < candidates.length; j++) {
        if (merged.has(j)) continue;

        const j_similarity = jaccard(topic.videos, candidates[j]!.videos);
        if (j_similarity >= cfg.mergeJaccard) {
          topic.keywords.push(candidates[j]!.keyword);
          for (const vid of candidates[j]!.videos) {
            topic.videos.add(vid);
          }
          merged.add(j);
          didMerge = true;
        }
      }
    }

    topics.push(topic);
  }

  // Sort topics by video count desc, then first keyword alphabetically
  topics.sort((a, b) => {
    if (b.videos.size !== a.videos.size) {
      return b.videos.size - a.videos.size;
    }
    return a.keywords[0]!.localeCompare(b.keywords[0]!);
  });

  // Assign videos to groups (each video in at most one group)
  const assignedVideos = new Set<string>();
  const groups: TopicGroup[] = [];

  for (const topic of topics) {
    const topicVideos: string[] = [];
    for (const videoId of topic.videos) {
      if (!assignedVideos.has(videoId)) {
        topicVideos.push(videoId);
        assignedVideos.add(videoId);
      }
    }

    // Drop groups with fewer than minVideos after assignment
    if (topicVideos.length < cfg.minVideos) continue;

    // Compute group statistics
    const groupVideoObjs = longFormVideos.filter((v) => topicVideos.includes(v.id));
    const views = groupVideoObjs.map((v) => v.views).filter((v): v is number => v !== undefined);
    const medianViews = median(views) ?? 0;

    const groupRatios = topicVideos.map((id) => ratios.get(id)).filter((r): r is number => r !== undefined);
    const withRatio = groupRatios.length;
    const medianRatio = withRatio >= 3 ? median(groupRatios) : undefined;
    const outperformers = groupRatios.filter((r) => r >= 3.0).length;

    // Find newest and oldest by upload order (videos are newest first in snapshot)
    const indices = topicVideos.map((id) => longFormVideos.findIndex((v) => v.id === id));
    const newest = topicVideos[indices.indexOf(Math.min(...indices))]!;
    const oldest = topicVideos[indices.indexOf(Math.max(...indices))]!;

    // Sort keywords alphabetically for display
    topic.keywords.sort();

    const groupId = `topic-${topic.keywords.join("-")}`;
    groups.push({
      id: groupId,
      keywords: topic.keywords,
      videos: topicVideos,
      medianViews,
      medianRatio,
      withRatio,
      outperformers: withRatio >= 3 ? outperformers : undefined,
      newest,
      oldest,
    });

    // Limit to maxGroups
    if (groups.length >= cfg.maxGroups) break;
  }

  const other = longFormVideos.length - assignedVideos.size;

  return {
    measured: true,
    groups,
    other,
  };
}
