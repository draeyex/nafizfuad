import { motion } from "framer-motion";

type Data = {
  heading?: string;
  body?: string;
  align?: "left" | "center" | "right";
  eyebrow?: string;
};

const RichTextSection = ({ data }: { data: Data }) => {
  const align = data.align || "left";
  const alignClass = align === "center" ? "text-center mx-auto" : align === "right" ? "text-right ml-auto" : "text-left";

  return (
    <section className="py-20 lg:py-28">
      <div className="container mx-auto px-6 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className={`max-w-3xl ${alignClass}`}
        >
          {data.eyebrow && (
            <p className="text-sm tracking-[0.2em] uppercase text-accent mb-4">{data.eyebrow}</p>
          )}
          {data.heading && (
            <h2 className="text-3xl md:text-5xl font-display font-light mb-6">{data.heading}</h2>
          )}
          {data.body && (
            <p className="text-base md:text-lg text-muted-foreground whitespace-pre-line leading-relaxed">
              {data.body}
            </p>
          )}
        </motion.div>
      </div>
    </section>
  );
};

export default RichTextSection;
