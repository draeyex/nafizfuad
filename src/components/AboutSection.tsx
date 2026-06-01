import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ChevronDown, Facebook, Instagram } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary";
import nafizAbout from "@/assets/nafiz-about.jpg";

type AboutBlock = {
  id: string;
  kind: string; // heading | paragraph | button
  content: string;
  link: string;
  font_family: string;
  font_size: string;
  font_weight: string;
  text_color: string;
  margin_bottom: string;
  line_height: string;
  letter_spacing: string;
  text_align: string;
  uppercase: boolean;
  underline: boolean;
  italic: boolean;
  position: number;
};

type AboutMeta = {
  image_url: string;
  image_alt: string;
  image_grayscale: boolean;
};

const AboutSection = () => {
  const navigate = useNavigate();
  const [blocks, setBlocks] = useState<AboutBlock[]>([]);
  const [meta, setMeta] = useState<AboutMeta>({
    image_url: "",
    image_alt: "Portrait of MD. Nafiz Fuad",
    image_grayscale: true,
  });

  useEffect(() => {
    (async () => {
      const [{ data: blocksData }, { data: metaData }] = await Promise.all([
        supabase.from("about_blocks").select("*").order("position", { ascending: true }),
        supabase.from("about_section").select("*").limit(1).maybeSingle(),
      ]);
      if (blocksData) setBlocks(blocksData as AboutBlock[]);
      if (metaData) setMeta(metaData as AboutMeta);
    })();
  }, []);

  const buildClass = (b: AboutBlock) =>
    [
      `font-${b.font_family}`,
      b.font_size,
      b.font_weight,
      b.text_color,
      b.margin_bottom,
      b.line_height,
      b.letter_spacing,
      b.text_align,
      b.uppercase ? "uppercase" : "",
      b.underline ? "underline" : "",
      b.italic ? "italic" : "",
    ]
      .filter(Boolean)
      .join(" ");

  const headingsAndParas = blocks.filter((b) => b.kind !== "button");
  const buttons = blocks.filter((b) => b.kind === "button");

  const imgSrc = meta.image_url && meta.image_url.trim() !== "" ? meta.image_url : nafizAbout;

  return (
    <section id="about" className="py-16 lg:py-24 flex flex-col items-center justify-center">
      <div className="container mx-auto px-6 lg:px-12">
        <div className="max-w-5xl mx-auto grid lg:grid-cols-[1fr_1.4fr] border border-border overflow-hidden">
          {/* Left — Photo panel */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="bg-card flex items-center justify-center p-8 lg:p-10"
          >
            <div className="flex flex-col items-center w-full max-w-[280px]">
              <div className="aspect-[3/4] w-full overflow-hidden">
                <img
                  src={optimizeCloudinaryUrl(imgSrc, 600)}
                  alt={meta.image_alt}
                  className={`w-full h-full object-cover ${meta.image_grayscale ? "grayscale" : ""}`}
                />
              </div>
              <div className="mt-4 flex items-center gap-3 self-start">
                <a
                  href="https://www.instagram.com/chintak_nafiz/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="w-9 h-9 flex items-center justify-center border border-border text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                </a>
                <a
                  href="https://www.facebook.com/rjnafiz.fuad"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="w-9 h-9 flex items-center justify-center border border-border text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  <Facebook className="w-4 h-4" />
                </a>
              </div>
            </div>
          </motion.div>

          {/* Right — Text panel */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="border-t lg:border-t-0 lg:border-l border-border p-8 lg:p-10 flex flex-col justify-center"
          >
            {headingsAndParas.map((b) =>
              b.kind === "heading" ? (
                <h2 key={b.id} className={buildClass(b)}>
                  {b.content}
                </h2>
              ) : (
                <p key={b.id} className={buildClass(b)}>
                  {b.content}
                </p>
              )
            )}

            {buttons.length > 0 && (
              <div className="flex items-center gap-4 flex-wrap">
                {buttons.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => {
                      if (!b.link) return;
                      if (b.link.startsWith("http")) window.open(b.link, "_blank");
                      else navigate(b.link);
                    }}
                    className="px-6 py-2.5 border border-border text-foreground text-sm tracking-wide hover:bg-accent hover:text-accent-foreground transition-colors duration-300 flex items-center gap-2 active:scale-[0.97]"
                  >
                    {b.content} <ArrowRight className="w-4 h-4" />
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="mt-12"
      >
        <motion.div
          animate={{ y: [0, 6, 0] }}
          transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
        >
          <ChevronDown className="w-8 h-8 text-muted-foreground/40" />
        </motion.div>
      </motion.div>
    </section>
  );
};

export default AboutSection;
