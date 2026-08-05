import { supabase } from "@/integrations/supabase/client";

export type YoutubeMeta = {
  videoId: string;
  title: string | null;
  description: string | null;
  author: string | null;
  thumbnail: string | null;
};

/**
 * Fetch title / description / best-available HD thumbnail for a YouTube video.
 * Runs through an edge function because YouTube blocks direct browser scraping.
 */
export async function fetchYoutubeMeta(videoId: string): Promise<YoutubeMeta | null> {
  try {
    const { data, error } = await supabase.functions.invoke("youtube-meta", {
      body: { videoId },
    });
    if (error) return null;
    return data as YoutubeMeta;
  } catch {
    return null;
  }
}

// Extract YouTube video ID from any common URL format

export function extractYoutubeId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  // Already an ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/v\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const m = trimmed.match(p);
    if (m) return m[1];
  }
  return null;
}

export function youtubeThumbnail(id: string, quality: "hq" | "max" = "hq"): string {
  const q = quality === "max" ? "maxresdefault" : "hqdefault";
  return `https://i.ytimg.com/vi/${id}/${q}.jpg`;
}

// Privacy-enhanced embed URL with branding minimized
export function youtubeEmbedUrl(id: string): string {
  const params = new URLSearchParams({
    autoplay: "1",
    rel: "0",
    modestbranding: "1",
    showinfo: "0",
    controls: "1",
    iv_load_policy: "3", // hide annotations
    fs: "1",
    playsinline: "1",
    color: "white",
  });
  return `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`;
}

/**
 * Ordered list of YouTube thumbnail URLs, highest quality first.
 * `maxresdefault` only exists for HD uploads, so we fall back gracefully.
 */
export function youtubeThumbnailChain(id: string): string[] {
  return [
    `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
    `https://i.ytimg.com/vi/${id}/sddefault.jpg`,
    `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
  ];
}

/**
 * <img onError> handler that walks down the quality chain until one loads.
 * Works whether the image started as a custom thumbnail URL or a YouTube one.
 */
export function handleThumbFallback(
  e: React.SyntheticEvent<HTMLImageElement>,
  id: string,
) {
  const img = e.currentTarget;
  const chain = youtubeThumbnailChain(id);
  const idx = chain.indexOf(img.src);
  const next = chain[idx + 1] ?? (idx === -1 ? chain[0] : undefined);
  if (next && img.src !== next) img.src = next;
}
