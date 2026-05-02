import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ChevronDown } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import nafizAboutFallback from "@/assets/nafiz-about.jpg";

type AboutBlock = {
  id: string;
  position: number;
  kind: "paragraph" | "heading" | "button" | "spacer";
  content: string;
  link: string;
  font_family: string;
  font_size: string;
  font_weight: string;
  text_color: string;
  text_align: string;
  italic: boolean;
  underline: boolean;
  uppercase: boolean;
  letter_spacing: string;
  line_height: string;
  margin_bottom: string;
};

type AboutCfg = {
  image_url: string;
  image_alt: string;
  image_grayscale: boolean;
};

const fontFamilyClass = (f: string) =>
  f === "display" ? "font-display" : f === "serif" ? "font-serif" : f === "mono" ? "font-mono" : "font-sans";

export const blockClasses = (b: AboutBlock) =>
  [
    fontFamilyClass(b.font_family),
    b.font_size,
    b.font_weight,
    b.text_color,
    b.text_align,
    b.letter_spacing,
    b.line_height,
    b.margin_bottom,
    b.italic ? "italic" : "",
    b.underline ? "underline" : "",
    b.uppercase ? "uppercase" : "",
  ].filter(Boolean).join(" ");

const AboutSection = () => {
  const navigate = useNavigate();
  const [cfg, setCfg] = useState<AboutCfg | null>(null);
  const [blocks, setBlocks] = useState<AboutBlock[]>([]);

  useEffect(() => {
    (async () => {
      const [cfgRes, blockRes] = await Promise.all([
        supabase.from("about_section").select("image_url,image_alt,image_grayscale").maybeSingle(),
        supabase.from("about_blocks").select("*").order("position", { ascending: true }),
      ]);
      if (cfgRes.data) setCfg(cfgRes.data as AboutCfg);
      if (blockRes.data) setBlocks(blockRes.data as AboutBlock[]);
    })();
  }, []);

  const imgSrc = cfg?.image_url || nafizAboutFallback;
  const imgAlt = cfg?.image_alt || "Portrait of MD. Nafiz Fuad, architect based in Dhaka, Bangladesh";
  const grayscale = cfg?.image_grayscale ?? true;

  const textBlocks = blocks.filter((b) => b.kind !== "button");
  const buttonBlocks = blocks.filter((b) => b.kind === "button");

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
            <div className="aspect-[3/4] w-full max-w-[280px] overflow-hidden">
              <img
                src={imgSrc}
                alt={imgAlt}
                className={`w-full h-full object-cover ${grayscale ? "grayscale" : ""}`}
              />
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
            {textBlocks.map((b) => {
              if (b.kind === "spacer") {
                return <div key={b.id} className={b.margin_bottom} />;
              }
              if (b.kind === "heading") {
                return (
                  <h2 key={b.id} className={blockClasses(b)}>
                    {b.content}
                  </h2>
                );
              }
              return (
                <p key={b.id} className={blockClasses(b)}>
                  {b.content}
                </p>
              );
            })}

            {buttonBlocks.length > 0 && (
              <div className="flex items-center gap-4 flex-wrap">
                {buttonBlocks.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => {
                      if (!b.link) return;
                      if (/^https?:\/\//i.test(b.link)) window.open(b.link, "_blank", "noopener");
                      else navigate(b.link);
                    }}
                    className={`px-6 py-2.5 border border-border hover:bg-accent hover:text-accent-foreground transition-colors duration-300 flex items-center gap-2 active:scale-[0.97] ${blockClasses({ ...b, margin_bottom: "" })}`}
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
