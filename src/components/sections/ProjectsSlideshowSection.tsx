import { useEffect, useRef, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useProjects } from "@/hooks/useContentQueries";

type Data = {
  mode?: "slideshow" | "video";
  height?: string;
  autoplay?: boolean;
  interval_ms?: number;
  transition?: "fade" | "slide";
  show_title?: boolean;
  show_arrows?: boolean;
  show_dots?: boolean;
  object_fit?: "cover" | "contain";
  overlay_opacity?: number;
  // video mode
  video_url?: string;
  video_poster?: string;
  video_autoplay?: boolean;
  video_loop?: boolean;
  video_muted?: boolean;
};

const ProjectsSlideshowSection = ({ data }: { data: Data }) => {
  const {
    mode = "slideshow",
    height = "100vh",
    autoplay = true,
    interval_ms = 5000,
    transition = "fade",
    show_title = true,
    show_arrows = true,
    show_dots = true,
    object_fit = "cover",
    overlay_opacity = 0.3,
    video_url = "",
    video_poster = "",
    video_autoplay = true,
    video_loop = true,
    video_muted = true,
  } = data || {};

  if (mode === "video" && video_url) {
    return <VideoMode {...{ video_url, video_poster, video_autoplay, video_loop, video_muted, height }} />;
  }

  return (
    <Slideshow
      height={height}
      autoplay={autoplay}
      intervalMs={interval_ms}
      transition={transition}
      showTitle={show_title}
      showArrows={show_arrows}
      showDots={show_dots}
      objectFit={object_fit}
      overlayOpacity={overlay_opacity}
    />
  );
};

function Slideshow({
  height,
  autoplay,
  intervalMs,
  transition,
  showTitle,
  showArrows,
  showDots,
  objectFit,
  overlayOpacity,
}: {
  height: string;
  autoplay: boolean;
  intervalMs: number;
  transition: "fade" | "slide";
  showTitle: boolean;
  showArrows: boolean;
  showDots: boolean;
  objectFit: "cover" | "contain";
  overlayOpacity: number;
}) {
  const { data: projects = [], isLoading } = useProjects();
  const slides = projects.filter((p) => p.image_url);

  // SLIDE mode → embla
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [emblaIndex, setEmblaIndex] = useState(0);

  // FADE mode → manual index
  const [fadeIndex, setFadeIndex] = useState(0);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setEmblaIndex(emblaApi.selectedScrollSnap());
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi]);

  const total = slides.length;

  useEffect(() => {
    if (!autoplay || total <= 1) return;
    const t = window.setInterval(() => {
      if (transition === "slide") {
        emblaApi?.scrollNext();
      } else {
        setFadeIndex((i) => (i + 1) % total);
      }
    }, Math.max(1500, intervalMs));
    return () => window.clearInterval(t);
  }, [autoplay, intervalMs, total, transition, emblaApi]);

  const active = transition === "slide" ? slides[emblaIndex] : slides[fadeIndex];
  const goTo = (i: number) => {
    if (transition === "slide") emblaApi?.scrollTo(i);
    else setFadeIndex(i);
  };
  const prev = () =>
    transition === "slide"
      ? emblaApi?.scrollPrev()
      : setFadeIndex((i) => (i - 1 + total) % total);
  const next = () =>
    transition === "slide"
      ? emblaApi?.scrollNext()
      : setFadeIndex((i) => (i + 1) % total);

  if (isLoading) {
    return <div style={{ height }} className="w-full bg-muted animate-pulse" />;
  }
  if (slides.length === 0) {
    return (
      <div style={{ height }} className="w-full flex items-center justify-center bg-muted text-muted-foreground">
        No projects yet.
      </div>
    );
  }

  return (
    <section className="relative w-full overflow-hidden bg-black" style={{ height }}>
      {transition === "slide" ? (
        <div className="absolute inset-0" ref={emblaRef}>
          <div className="flex h-full">
            {slides.map((p) => (
              <div key={p.id} className="relative h-full flex-[0_0_100%]">
                <img
                  src={p.image_url!}
                  alt={p.title}
                  className={`w-full h-full ${objectFit === "cover" ? "object-cover" : "object-contain"}`}
                  loading="lazy"
                />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <AnimatePresence mode="sync">
          {active && (
            <motion.img
              key={active.id}
              src={active.image_url!}
              alt={active.title}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.1, ease: "easeInOut" }}
              className={`absolute inset-0 w-full h-full ${objectFit === "cover" ? "object-cover" : "object-contain"}`}
            />
          )}
        </AnimatePresence>
      )}

      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: `rgba(0,0,0,${overlay_opacity_clamp(overlayOpacity)})` }}
      />

      {showTitle && active && (
        <div className="absolute inset-x-0 bottom-0 z-10 px-5 pb-20 pt-8 sm:p-8 lg:p-16 text-white pointer-events-none">
          <motion.div
            key={(active as any).id + "-title"}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="pointer-events-auto max-w-[calc(100%-4.5rem)] sm:max-w-none"
          >
            <p className="text-[10px] sm:text-[11px] tracking-[0.3em] sm:tracking-[0.4em] uppercase opacity-70 mb-2 sm:mb-3">
              {active.category} {active.year ? `· ${active.year}` : ""}
            </p>
            <Link
              to={`/projects/${active.slug}`}
              className="block text-2xl sm:text-4xl md:text-6xl lg:text-7xl font-extralight tracking-tight hover:opacity-80 transition-opacity break-words"
            >
              {active.title}
            </Link>
            {active.location && (
              <p className="mt-2 sm:mt-3 text-xs sm:text-sm opacity-70">{active.location}</p>
            )}
          </motion.div>
        </div>
      )}

      {showArrows && total > 1 && (
        <>
          <button
            onClick={prev}
            aria-label="Previous"
            className="absolute left-4 top-1/2 -translate-y-1/2 z-10 p-3 text-white/70 hover:text-white hover:bg-white/10 rounded-full transition"
          >
            <ChevronLeft size={28} />
          </button>
          <button
            onClick={next}
            aria-label="Next"
            className="absolute right-4 top-1/2 -translate-y-1/2 z-10 p-3 text-white/70 hover:text-white hover:bg-white/10 rounded-full transition"
          >
            <ChevronRight size={28} />
          </button>
        </>
      )}

      {showDots && total > 1 && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex gap-2">
          {slides.map((_, i) => {
            const isActive = (transition === "slide" ? emblaIndex : fadeIndex) === i;
            return (
              <button
                key={i}
                onClick={() => goTo(i)}
                aria-label={`Go to slide ${i + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  isActive ? "w-8 bg-white" : "w-1.5 bg-white/40 hover:bg-white/70"
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}

function overlay_opacity_clamp(n: number) {
  if (typeof n !== "number" || isNaN(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function VideoMode({
  video_url,
  video_poster,
  video_autoplay,
  video_loop,
  video_muted,
  height,
}: {
  video_url: string;
  video_poster: string;
  video_autoplay: boolean;
  video_loop: boolean;
  video_muted: boolean;
  height: string;
}) {
  const isYouTube = /youtube\.com|youtu\.be/.test(video_url);
  const isVimeo = /vimeo\.com/.test(video_url);

  if (isYouTube) {
    const id = extractYouTubeId(video_url);
    const params = new URLSearchParams({
      autoplay: video_autoplay ? "1" : "0",
      loop: video_loop ? "1" : "0",
      mute: video_muted ? "1" : "0",
      controls: "0",
      playsinline: "1",
      modestbranding: "1",
      rel: "0",
      ...(video_loop && id ? { playlist: id } : {}),
    });
    return (
      <section className="relative w-full overflow-hidden bg-black" style={{ height }}>
        <iframe
          src={`https://www.youtube.com/embed/${id}?${params.toString()}`}
          title="Background video"
          allow="autoplay; encrypted-media; picture-in-picture"
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ border: 0 }}
        />
      </section>
    );
  }
  if (isVimeo) {
    const id = video_url.match(/vimeo\.com\/(\d+)/)?.[1] || "";
    const params = new URLSearchParams({
      autoplay: video_autoplay ? "1" : "0",
      loop: video_loop ? "1" : "0",
      muted: video_muted ? "1" : "0",
      background: "1",
    });
    return (
      <section className="relative w-full overflow-hidden bg-black" style={{ height }}>
        <iframe
          src={`https://player.vimeo.com/video/${id}?${params.toString()}`}
          title="Background video"
          allow="autoplay; fullscreen; picture-in-picture"
          className="absolute inset-0 w-full h-full"
          style={{ border: 0 }}
        />
      </section>
    );
  }
  return (
    <section className="relative w-full overflow-hidden bg-black" style={{ height }}>
      <video
        src={video_url}
        poster={video_poster || undefined}
        autoPlay={video_autoplay}
        loop={video_loop}
        muted={video_muted}
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
      />
    </section>
  );
}

function extractYouTubeId(url: string): string {
  const m =
    url.match(/[?&]v=([^&]+)/) ||
    url.match(/youtu\.be\/([^?&]+)/) ||
    url.match(/embed\/([^?&]+)/);
  return m ? m[1] : "";
}

export default ProjectsSlideshowSection;
