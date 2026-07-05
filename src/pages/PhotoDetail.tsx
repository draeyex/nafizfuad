import { useParams, useNavigate } from "react-router-dom";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary";
import { motion } from "framer-motion";
import { ArrowLeft, Play } from "lucide-react";
import { getPhotoBySlug } from "@/data/photos";
import { usePhoto } from "@/hooks/useContentQueries";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Lightbox from "@/components/Lightbox";
import VideoModal from "@/components/VideoModal";
import { useMemo, useState, useEffect } from "react";

type GalleryItem = { src: string; caption?: string; youtube_id?: string };

const PhotoDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [videoItem, setVideoItem] = useState<GalleryItem | null>(null);
  const { data, isLoading } = usePhoto(slug);

  const photo = useMemo(() => {
    const hc = slug ? getPhotoBySlug(slug) : undefined;
    if (data) {
      const gallery = ((data as any).gallery as GalleryItem[] | undefined) || [];
      return {
        title: data.title, slug: data.slug, location: data.location,
        year: data.year, camera: data.camera,
        image: data.image_url || hc?.image || "",
        gallery,
        description: data.description,
      };
    }
    return hc ? { ...hc, gallery: [] as GalleryItem[] } : null;
  }, [data, slug]);

  useEffect(() => {
    if (photo) document.title = `Nafiz Fuad | ${photo.title}`;
    return () => { document.title = "Nafiz Fuad"; };
  }, [photo]);

  if (isLoading) return <div className="min-h-screen bg-background flex items-center justify-center"><p className="text-muted-foreground">Loading...</p></div>;

  if (!photo) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-display mb-4">Photo not found</h1>
          <button onClick={() => navigate("/photography")} className="text-accent hover:underline">Back to Photography</button>
        </div>
      </div>
    );
  }

  const imageGallery = (photo.gallery as GalleryItem[]).filter((g) => !g.youtube_id);
  const allImages: GalleryItem[] = [
    ...(photo.image ? [{ src: photo.image, caption: photo.title }] : []),
    ...imageGallery,
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-16">
        <div className="max-w-5xl mx-auto px-6 py-12 lg:py-20">
          <motion.button initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}
            onClick={() => navigate("/photography")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-10">
            <ArrowLeft size={16} /> Back to Photography
          </motion.button>

          {photo.image && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
              className="mb-12 overflow-hidden bg-muted cursor-pointer" onClick={() => setLightboxIndex(0)}>
              <img src={optimizeCloudinaryUrl(photo.image, 1600)} alt={`${photo.title} — photographed in ${photo.location}, ${photo.year} with ${photo.camera}`} className="w-full h-auto object-cover" />
            </motion.div>
          )}

          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}
            className="font-display text-3xl md:text-4xl font-light leading-tight mb-4">{photo.title}</motion.h1>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15 }} className="mb-10 space-y-1 text-sm">
            <p className="text-muted-foreground">{photo.location} · {photo.year}</p>
            <p className="text-muted-foreground text-xs">{photo.camera}</p>
          </motion.div>

          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}
            className="text-muted-foreground leading-relaxed text-base max-w-3xl mb-12">{photo.description}</motion.p>

          {photo.gallery.length > 0 && (
            <div className="grid grid-cols-2 gap-4">
              {(photo.gallery as GalleryItem[]).map((img, j) => (
                <motion.figure key={j} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.6, delay: j * 0.06 }} className="cursor-pointer"
                  onClick={() => img.youtube_id ? setVideoItem(img) : setLightboxIndex((photo.image ? 1 : 0) + imageGallery.indexOf(img))}>
                  <div className="relative overflow-hidden bg-muted">
                    <img src={optimizeCloudinaryUrl(img.src, 1600)} alt={img.caption || `${photo.title} — image ${j + 1}`} className="w-full h-auto object-cover" loading="lazy" />
                    {img.youtube_id && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                        <span className="flex items-center justify-center w-14 h-14 rounded-full bg-background/95 shadow-xl">
                          <Play className="w-5 h-5 text-foreground fill-foreground ml-0.5" />
                        </span>
                      </div>
                    )}
                  </div>
                  {img.caption && <figcaption className="mt-2 text-xs text-muted-foreground">{img.caption}</figcaption>}
                </motion.figure>
              ))}
            </div>
          )}
        </div>
        <Footer />
      </div>

      {lightboxIndex !== null && allImages.length > 0 && (
        <Lightbox images={allImages} currentIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)} onNavigate={setLightboxIndex} />
      )}
      {videoItem?.youtube_id && (
        <VideoModal youtubeId={videoItem.youtube_id} title={videoItem.caption || photo.title} onClose={() => setVideoItem(null)} />
      )}
    </div>
  );
};

export default PhotoDetail;
