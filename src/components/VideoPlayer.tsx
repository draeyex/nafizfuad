import { useState } from "react";
import { Play } from "lucide-react";
import { youtubeEmbedUrl, youtubeThumbnail } from "@/lib/youtube";

type Props = {
  youtubeId: string;
  title: string;
  thumbnailUrl?: string | null;
  className?: string;
};

/**
 * Lite YouTube embed:
 *  - Renders a thumbnail + custom play button until clicked (fast, no iframe weight on load)
 *  - On click, swaps in the youtube-nocookie embed with minimal branding & no related videos
 *  - The overlay click area absorbs any click that would navigate to youtube.com
 */
const VideoPlayer = ({ youtubeId, title, thumbnailUrl, className = "" }: Props) => {
  const [active, setActive] = useState(false);
  const poster = thumbnailUrl || youtubeThumbnail(youtubeId, "max");

  return (
    <div className={`relative w-full aspect-video bg-black overflow-hidden ${className}`}>
      {!active ? (
        <button
          type="button"
          onClick={() => setActive(true)}
          className="group absolute inset-0 w-full h-full focus:outline-none"
          aria-label={`Play video: ${title}`}
        >
          <img
            src={poster}
            alt={title}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            onError={(e) => {
              // Fallback to hq if maxres missing
              (e.target as HTMLImageElement).src = youtubeThumbnail(youtubeId, "hq");
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/20 group-hover:from-black/80 transition-colors" />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="flex items-center justify-center w-16 h-16 md:w-20 md:h-20 rounded-full bg-background/95 backdrop-blur-sm shadow-2xl transform transition-transform duration-300 group-hover:scale-110">
              <Play className="w-6 h-6 md:w-8 md:h-8 text-foreground fill-foreground ml-1" />
            </span>
          </div>
        </button>
      ) : (
        <>
          <iframe
            src={youtubeEmbedUrl(youtubeId)}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 w-full h-full border-0"
          />
          {/* Top-bar mask: covers the YouTube title/share strip area to hide branding.
              Pointer-events stay enabled to swallow clicks that would open youtube.com. */}
          <div
            className="absolute top-0 left-0 right-0 h-12 bg-black pointer-events-auto"
            aria-hidden="true"
            onClick={(e) => e.preventDefault()}
          />
        </>
      )}
    </div>
  );
};

export default VideoPlayer;
