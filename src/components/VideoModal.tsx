import { useEffect } from "react";
import { X } from "lucide-react";
import VideoPlayer from "./VideoPlayer";

type Props = {
  youtubeId: string;
  title: string;
  description?: string | null;
  thumbnailUrl?: string | null;
  onClose: () => void;
};

const VideoModal = ({ youtubeId, title, description, thumbnailUrl, onClose }: Props) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        onClick={onClose}
        className="absolute top-6 right-6 z-10 p-2 rounded-full bg-background/10 hover:bg-background/20 text-background transition-colors"
        aria-label="Close video"
      >
        <X className="w-6 h-6" />
      </button>
      <div className="w-full max-w-6xl" onClick={(e) => e.stopPropagation()}>
        <VideoPlayer youtubeId={youtubeId} title={title} thumbnailUrl={thumbnailUrl} />
        <div className="mt-6 text-background">
          <h2 className="text-2xl md:text-3xl font-display tracking-tight">{title}</h2>
          {description && (
            <p className="mt-2 text-sm md:text-base text-background/70 max-w-3xl">{description}</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default VideoModal;
