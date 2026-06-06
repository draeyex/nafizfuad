import { useState } from "react";
import { useVideos } from "@/hooks/useContentQueries";
import VideoCard from "./VideoCard";
import VideoModal from "./VideoModal";
import { Link } from "react-router-dom";

type Props = {
  limit?: number;
  heading?: string;
  intro?: string;
  showViewAll?: boolean;
};

const VideosSection = ({ limit = 6, heading, intro, showViewAll = true }: Props) => {
  const { data: videos = [], isLoading } = useVideos(limit);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const active = activeIdx !== null ? videos[activeIdx] : null;

  if (!isLoading && videos.length === 0) return null;

  const displayHeading = heading ?? "Videos";

  return (
    <section id="videos" className="w-full min-h-screen flex flex-col justify-center py-20 px-6 md:px-12">
      <div className="max-w-7xl mx-auto w-full">
        <div className="flex items-end justify-between mb-12 md:mb-16">
          <div>
            <h2 className="text-5xl md:text-7xl lg:text-8xl font-display tracking-tight text-foreground">
              {displayHeading}
            </h2>
            {intro && <p className="mt-4 max-w-2xl text-base md:text-lg text-muted-foreground">{intro}</p>}
          </div>
          {showViewAll && (
            <Link
              to="/videos"
              className="text-sm uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors shrink-0 ml-4"
            >
              View all
            </Link>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="aspect-video bg-muted animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {videos.map((v, i) => (
              <VideoCard
                key={v.id}
                title={v.title}
                youtubeId={v.youtube_id}
                thumbnailUrl={v.thumbnail_url}
                description={v.description}
                onClick={() => setActiveIdx(i)}
              />
            ))}
          </div>
        )}
      </div>

      {active && (
        <VideoModal
          youtubeId={active.youtube_id}
          title={active.title}
          description={active.description}
          thumbnailUrl={active.thumbnail_url}
          onClose={() => setActiveIdx(null)}
        />
      )}
    </section>
  );
};

export default VideosSection;
