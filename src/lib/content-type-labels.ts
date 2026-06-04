/**
 * Content-type-aware labels utility.
 * Returns dynamic text labels based on the article's templateType.
 * Video and podcast content get distinct labels from text-based articles.
 */

// Template types that represent video content
const VIDEO_TYPES = new Set(["video"]);

// Template types that represent audio content
const AUDIO_TYPES = new Set(["podcast"]);

export type ContentTypeLabels = {
  /** CTA button text, e.g. "Read Article" or "Watch Video" */
  ctaLabel: string;
  /** Time metric label, e.g. "Read time" or "Watch time" */
  timeLabel: string;
  /** Short time suffix for cards, e.g. "read" or "watch" */
  timeSuffix: string;
  /** Whether to show a play icon overlay on cards */
  showPlayOverlay: boolean;
  /** Icon name hint: "play" | "headphones" | "external-link" */
  iconHint: "play" | "headphones" | "external-link";
};

/**
 * Returns content-type-aware labels for a given templateType.
 *
 * @example
 * const labels = getContentTypeLabels("video");
 * // { ctaLabel: "Watch Video", timeLabel: "Watch time", timeSuffix: "watch", showPlayOverlay: true, iconHint: "play" }
 *
 * const labels = getContentTypeLabels("article");
 * // { ctaLabel: "Read Article", timeLabel: "Read time", timeSuffix: "read", showPlayOverlay: false, iconHint: "external-link" }
 */
export function getContentTypeLabels(templateType: string): ContentTypeLabels {
  if (VIDEO_TYPES.has(templateType)) {
    return {
      ctaLabel: "Watch Video",
      timeLabel: "Watch time",
      timeSuffix: "watch",
      showPlayOverlay: true,
      iconHint: "play",
    };
  }

  if (AUDIO_TYPES.has(templateType)) {
    return {
      ctaLabel: "Listen to Podcast",
      timeLabel: "Listen time",
      timeSuffix: "listen",
      showPlayOverlay: false,
      iconHint: "headphones",
    };
  }

  return {
    ctaLabel: "Read Article",
    timeLabel: "Read time",
    timeSuffix: "read",
    showPlayOverlay: false,
    iconHint: "external-link",
  };
}

/** Check if a template type represents video content */
export function isVideoContent(templateType: string): boolean {
  return VIDEO_TYPES.has(templateType);
}

/** Check if a template type represents audio content */
export function isAudioContent(templateType: string): boolean {
  return AUDIO_TYPES.has(templateType);
}
