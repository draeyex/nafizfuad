import { useParams, useNavigate } from "react-router-dom";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary";
import { motion } from "framer-motion";
import { ArrowLeft, Play } from "lucide-react";
import { getProjectBySlug } from "@/data/projects";
import { useProject } from "@/hooks/useContentQueries";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Lightbox from "@/components/Lightbox";
import VideoModal from "@/components/VideoModal";
import { useMemo, useState, useEffect } from "react";

type GalleryItem = { src: string; caption: string; youtube_id?: string };
type Credit = { label: string; value: string };

const MetaRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex gap-1.5">
    <span className="font-semibold text-foreground">{label}:</span>
    <span className="text-muted-foreground">{value}</span>
  </div>
);

const ProjectDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [showFullDescription, setShowFullDescription] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [videoItem, setVideoItem] = useState<GalleryItem | null>(null);
  const { data, isLoading } = useProject(slug);

  const project = useMemo(() => {
    const hc = slug ? getProjectBySlug(slug) : undefined;
    if (data) {
      return {
        title: data.title, slug: data.slug, description: data.description,
        longDescription: data.long_description || "", location: data.location,
        year: data.year, status: data.status, category: data.category,
        size: data.size, image: data.image_url || hc?.image || "",
        gallery: (data.gallery as unknown as GalleryItem[]) || hc?.gallery || [],
        credits: (data.credits as unknown as Credit[]) || hc?.credits || [],
      };
    }
    return hc || null;
  }, [data, slug]);

  useEffect(() => {
    if (project) document.title = `Nafiz Fuad | ${project.title}`;
    return () => { document.title = "Nafiz Fuad"; };
  }, [project]);

  if (isLoading) return <div className="min-h-screen bg-background flex items-center justify-center"><p className="text-muted-foreground">Loading...</p></div>;


  if (!project) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-display mb-4">Project not found</h1>
          <button onClick={() => navigate("/projects")} className="text-accent hover:underline">Back to Projects</button>
        </div>
      </div>
    );
  }

  const descriptionText = project.longDescription || project.description;
  const isLongText = descriptionText.length > 300;
  const displayText = showFullDescription ? descriptionText : descriptionText.slice(0, 300);
  const gallery = (project.gallery || []) as GalleryItem[];
  const imageGallery = gallery.filter((g) => !g.youtube_id);
  const allImages = [
    { src: project.image, caption: project.title },
    ...imageGallery.map((g) => ({ src: g.src, caption: g.caption })),
  ];
  const lightboxIndexFor = (item: GalleryItem) => 1 + imageGallery.indexOf(item);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-16">
        <div className="max-w-5xl mx-auto px-6 py-12 lg:py-20">
          <motion.button initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}
            onClick={() => navigate("/projects")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-10">
            <ArrowLeft size={16} /> Back to Projects
          </motion.button>

          {project.image && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
              className="mb-12 overflow-hidden bg-muted cursor-pointer" onClick={() => setLightboxIndex(0)}>
              <img src={optimizeCloudinaryUrl(project.image, 1600)} alt={`${project.title} — ${project.category} architecture project in ${project.location}`} className="w-full h-auto object-cover" />
            </motion.div>
          )}

          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}
            className="font-display text-3xl md:text-4xl font-light leading-tight mb-8">{project.title}</motion.h1>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15 }} className="mb-10 space-y-1.5 text-sm">
            <MetaRow label="Type" value={project.category} />
            {project.status && <MetaRow label="Status" value={project.status} />}
            <MetaRow label="Year" value={project.year} />
            {project.credits?.map((c: Credit, i: number) => <MetaRow key={i} label={c.label} value={c.value} />)}
            <MetaRow label="Location" value={project.location} />
            {project.size && <MetaRow label="Size" value={project.size} />}
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }} className="mb-16 max-w-3xl">
            <p className="text-muted-foreground leading-relaxed text-base whitespace-pre-line">
              {displayText}{!showFullDescription && isLongText && "…"}
            </p>
            {isLongText && (
              <button onClick={() => setShowFullDescription(!showFullDescription)} className="mt-2 text-sm text-accent hover:underline">
                {showFullDescription ? "Show Less" : "Show More"}
              </button>
            )}
          </motion.div>

          <div className="space-y-4">
            {gallery.map((item, i) => (
              <motion.figure key={i} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: i * 0.06 }} className="cursor-pointer"
                onClick={() => item.youtube_id ? setVideoItem(item) : setLightboxIndex(lightboxIndexFor(item))}>
                <div className="relative overflow-hidden bg-muted">
                  <img src={optimizeCloudinaryUrl(item.src, 1600)} alt={item.caption || `${project.title} gallery image ${i + 1}`} className="w-full h-auto object-cover" loading={i > 1 ? "lazy" : "eager"} />
                  {item.youtube_id && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                      <span className="flex items-center justify-center w-16 h-16 rounded-full bg-background/95 shadow-xl">
                        <Play className="w-6 h-6 text-foreground fill-foreground ml-0.5" />
                      </span>
                    </div>
                  )}
                </div>
                {item.caption && <figcaption className="mt-3 mb-8 text-sm text-muted-foreground tracking-wide">{item.caption}</figcaption>}
              </motion.figure>
            ))}
          </div>
        </div>
        <Footer />
      </div>

      {lightboxIndex !== null && (
        <Lightbox images={allImages} currentIndex={lightboxIndex} onClose={() => setLightboxIndex(null)} onNavigate={setLightboxIndex} />
      )}
      {videoItem?.youtube_id && (
        <VideoModal youtubeId={videoItem.youtube_id} title={videoItem.caption || project.title} onClose={() => setVideoItem(null)} />
      )}
    </div>
  );
};

export default ProjectDetail;
