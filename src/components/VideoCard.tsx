import { Play } from "lucide-react";
import { youtubeThumbnail } from "@/lib/youtube";

type Props = {
  title: string;
  youtubeId: string;
  thumbnailUrl?: string | null;
  description?: string | null;
  onClick: () => void;
};

const VideoCard = ({ title, youtubeId, thumbnailUrl, description, onClick }: Props) => {
  const poster = thumbnailUrl || youtubeThumbnail(youtubeId, "max");
  return (
    <button
      onClick={onClick}
      className="group text-left w-full focus:outline-none"
      aria-label={`Play: ${title}`}
    >
      <div className="relative w-full aspect-video overflow-hidden bg-muted">
        <img
          src={poster}
          alt={title}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          onError={(e) => {
            (e.target as HTMLImageElement).src = youtubeThumbnail(youtubeId, "hq");
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="flex items-center justify-center w-14 h-14 rounded-full bg-background/95 backdrop-blur-sm shadow-xl transform transition-transform duration-300 group-hover:scale-110">
            <Play className="w-5 h-5 text-foreground fill-foreground ml-0.5" />
          </span>
        </div>
      </div>
      <div className="mt-4">
        <h3 className="text-lg md:text-xl font-display tracking-tight text-foreground group-hover:text-foreground/70 transition-colors">
          {title}
        </h3>
        {description && (
          <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{description}</p>
        )}
      </div>
    </button>
  );
};

export default VideoCard;
