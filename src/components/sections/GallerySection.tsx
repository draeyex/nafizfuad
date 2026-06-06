import { motion } from "framer-motion";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary";

type Item = { image_url: string; alt?: string };
type Data = {
  heading?: string;
  items?: Item[];
  columns?: 2 | 3 | 4;
};

const GallerySection = ({ data }: { data: Data }) => {
  const items = data.items || [];
  const cols = data.columns || 3;
  const colsClass =
    cols === 4 ? "md:grid-cols-3 lg:grid-cols-4" : cols === 2 ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3";

  if (items.length === 0) return null;

  return (
    <section className="py-20 lg:py-28">
      <div className="container mx-auto px-6 lg:px-12">
        {data.heading && (
          <h2 className="text-3xl md:text-5xl font-display font-light mb-12">{data.heading}</h2>
        )}
        <div className={`grid grid-cols-1 ${colsClass} gap-4`}>
          {items.map((it, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.05 }}
              className="aspect-square overflow-hidden bg-muted/30"
            >
              <img
                src={optimizeCloudinaryUrl(it.image_url, 800)}
                alt={it.alt || ""}
                className="w-full h-full object-cover"
                loading="lazy"
                decoding="async"
              />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default GallerySection;
