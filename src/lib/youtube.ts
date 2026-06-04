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
