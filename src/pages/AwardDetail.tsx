import { useParams, useNavigate } from "react-router-dom";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary";
import { motion } from "framer-motion";
import { ArrowLeft, Play } from "lucide-react";
import { getAwardBySlug } from "@/data/awards";
import { useAward } from "@/hooks/useContentQueries";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Lightbox from "@/components/Lightbox";
import VideoModal from "@/components/VideoModal";
import { useMemo, useState, useEffect } from "react";

type GalleryItem = { src: string; caption: string; youtube_id?: string };

const AwardDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [videoItem, setVideoItem] = useState<GalleryItem | null>(null);
  const { data, isLoading } = useAward(slug);

  const award = useMemo(() => {
    const hc = slug ? getAwardBySlug(slug) : undefined;
    if (data) {
      return {
        title: data.title, slug: data.slug, organization: data.organization,
        year: data.year, description: data.description,
        image: data.image_url || hc?.image || "",
        gallery: (data.gallery as unknown as GalleryItem[]) || hc?.gallery || [],
      };
    }
    return hc || null;
  }, [data, slug]);

  useEffect(() => {
    if (award) document.title = `Nafiz Fuad | ${award.title}`;
    return () => { document.title = "Nafiz Fuad"; };
  }, [award]);

  if (isLoading) return <div className="min-h-screen bg-background flex items-center justify-center"><p className="text-muted-foreground">Loading...</p></div>;

  if (!award) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-display mb-4">Award not found</h1>
          <button onClick={() => navigate("/awards")} className="text-accent hover:underline">Back to Awards</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-16">
        <div className="max-w-5xl mx-auto px-6 py-12 lg:py-20">
          <motion.button initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}
            onClick={() => navigate("/awards")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-10">
            <ArrowLeft size={16} /> Back to Awards
          </motion.button>

          {award.image && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
              className="mb-12 overflow-hidden bg-muted cursor-pointer" onClick={() => setLightboxIndex(0)}>
              <img src={optimizeCloudinaryUrl(award.image, 1600)} alt={`${award.title} — ${award.organization} award, ${award.year}`} className="w-full h-auto object-cover" />
            </motion.div>
          )}

          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}
            className="font-display text-3xl md:text-4xl font-light leading-tight mb-4">{award.title}</motion.h1>

          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15 }}
            className="text-sm text-muted-foreground mb-2">{award.organization} · {award.year}</motion.p>

          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}
            className="text-muted-foreground leading-relaxed text-base mb-16 max-w-3xl">{award.description}</motion.p>

          {(() => {
            const gallery = award.gallery as GalleryItem[];
            const imageGallery = gallery.filter((g) => !g.youtube_id);
            return (
              <>
                <div className="grid grid-cols-2 gap-4">
                  {gallery.map((img, j) => (
                    <motion.figure key={j} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.6, delay: j * 0.06 }} className="cursor-pointer"
                      onClick={() => img.youtube_id ? setVideoItem(img) : setLightboxIndex(imageGallery.indexOf(img))}>
                      <div className="relative overflow-hidden bg-muted">
                        <img src={optimizeCloudinaryUrl(img.src, 1600)} alt={`${award.title} — ${img.caption}`} className="w-full h-auto object-cover" loading="lazy" />
                        {img.youtube_id && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                            <span className="flex items-center justify-center w-14 h-14 rounded-full bg-background/95 shadow-xl">
                              <Play className="w-5 h-5 text-foreground fill-foreground ml-0.5" />
                            </span>
                          </div>
                        )}
                      </div>
                      <figcaption className="mt-2 text-xs text-muted-foreground">{img.caption}</figcaption>
                    </motion.figure>
                  ))}
                </div>
              </>
            );
          })()}
        </div>
        <Footer />
      </div>

      {lightboxIndex !== null && (
        <Lightbox images={(award.gallery as GalleryItem[]).filter((g) => !g.youtube_id).map((g) => ({ src: g.src, caption: g.caption }))}
          currentIndex={lightboxIndex} onClose={() => setLightboxIndex(null)} onNavigate={setLightboxIndex} />
      )}
      {videoItem?.youtube_id && (
        <VideoModal youtubeId={videoItem.youtube_id} title={videoItem.caption || award.title} onClose={() => setVideoItem(null)} />
      )}
    </div>
  );
};

export default AwardDetail;
