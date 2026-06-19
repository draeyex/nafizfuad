import { motion } from "framer-motion";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary";

type Data = {
  image_url?: string;
  alt?: string;
  caption?: string;
  aspect?: "video" | "square" | "wide" | "tall" | "auto";
  full_width?: boolean;
};

const aspectMap: Record<string, string> = {
  video: "aspect-video",
  square: "aspect-square",
  wide: "aspect-[21/9]",
  tall: "aspect-[3/4]",
  auto: "",
};

const ImageSection = ({ data }: { data: Data }) => {
  if (!data.image_url) return null;
  const aspect = aspectMap[data.aspect || "video"];
  return (
    <section className="py-12 lg:py-16">
      <div className={data.full_width ? "w-full" : "container mx-auto px-6 lg:px-12"}>
        <motion.figure
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <div className={`${aspect} overflow-hidden bg-muted/30`}>
            <img
              src={optimizeCloudinaryUrl(data.image_url, 1600)}
              alt={data.alt || ""}
              className="w-full h-full object-cover"
              loading="lazy"
              decoding="async"
            />
          </div>
          {data.caption && (
            <figcaption className="mt-3 text-sm text-muted-foreground">{data.caption}</figcaption>
          )}
        </motion.figure>
      </div>
    </section>
  );
};

export default ImageSection;
