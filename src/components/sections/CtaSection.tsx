import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";

type Data = {
  heading?: string;
  subheading?: string;
  button_label?: string;
  button_link?: string;
};

const CtaSection = ({ data }: { data: Data }) => {
  const navigate = useNavigate();
  const click = () => {
    if (!data.button_link) return;
    if (data.button_link.startsWith("http")) window.open(data.button_link, "_blank");
    else navigate(data.button_link);
  };
  return (
    <section className="py-24 lg:py-32 bg-secondary/40">
      <div className="container mx-auto px-6 lg:px-12 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          {data.heading && (
            <h2 className="text-3xl md:text-5xl font-display font-light mb-4">{data.heading}</h2>
          )}
          {data.subheading && (
            <p className="text-muted-foreground max-w-xl mx-auto mb-8">{data.subheading}</p>
          )}
          {data.button_label && (
            <button
              onClick={click}
              className="px-8 py-3 bg-primary text-primary-foreground text-sm tracking-widest uppercase hover:bg-primary/90 transition-colors inline-flex items-center gap-2"
            >
              {data.button_label} <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </motion.div>
      </div>
    </section>
  );
};

export default CtaSection;
