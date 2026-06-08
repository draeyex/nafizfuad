import { useState, useEffect } from "react";
import { useVideos } from "@/hooks/useContentQueries";
import VideoCard from "@/components/VideoCard";
import VideoModal from "@/components/VideoModal";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const Videos = () => {
  const { data: videos = [], isLoading } = useVideos();
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const active = activeIdx !== null ? videos[activeIdx] : null;

  useEffect(() => {
    document.title = "Nafiz Fuad | Videos";
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="pt-32 pb-24 px-6 md:px-12">
        <div className="max-w-7xl mx-auto">
          <header className="mb-16 md:mb-24">
            <h1 className="text-6xl md:text-8xl lg:text-9xl font-display tracking-tight">
              Videos
            </h1>
            <p className="mt-6 max-w-2xl text-base md:text-lg text-muted-foreground">
              Film, motion, and walkthroughs from selected projects and events.
            </p>
          </header>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="aspect-video bg-muted animate-pulse" />
              ))}
            </div>
          ) : videos.length === 0 ? (
            <p className="text-muted-foreground">No videos yet.</p>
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
      </main>
      <Footer />

      {active && (
        <VideoModal
          youtubeId={active.youtube_id}
          title={active.title}
          description={active.description}
          thumbnailUrl={active.thumbnail_url}
          onClose={() => setActiveIdx(null)}
        />
      )}
    </div>
  );
};

export default Videos;
