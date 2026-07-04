import { motion } from "framer-motion";
import { Home, Building2, Landmark, Leaf, Palette, MapPin } from "lucide-react";

const services = [
  { icon: Home, title: "Residential Architecture", description: "Custom homes designed for comfort, efficiency, and beauty." },
  { icon: Building2, title: "Commercial Design", description: "Office, retail, and corporate spaces that reflect brand identity." },
  { icon: Landmark, title: "Cultural & Institutional", description: "Museums, cultural centers, and places of worship." },
  { icon: Leaf, title: "Sustainable Design", description: "Environmentally responsible green building practices." },
  { icon: Palette, title: "Interior Design", description: "Curated interiors with bespoke materials and lighting." },
  { icon: MapPin, title: "Urban Planning", description: "Masterplanning for communities and mixed-use developments." },
];

const ServicesSection = () => {
  return (
    <section id="services" className="py-16 lg:py-24">
      <div className="container mx-auto px-6 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-10"
        >
          <p className="text-[11px] tracking-[0.3em] uppercase text-accent mb-3">What We Do</p>
          <h2 className="text-2xl md:text-4xl font-sans font-semibold mb-3">Services</h2>
          <p className="text-sm text-muted-foreground max-w-xl">
            Comprehensive architectural solutions tailored to bring your vision to life.
          </p>
        </motion.div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {services.map((service, i) => (
            <motion.a
              key={service.title}
              href={`https://www.google.com/search?q=${encodeURIComponent(service.title)}`}
              target="_blank"
              rel="noopener noreferrer"
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: i * 0.03 }}
              className="p-3 border border-border hover:border-accent/40 hover:bg-muted/30 transition-colors duration-300 group flex items-start gap-2 cursor-pointer"
              title={`Search "${service.title}" on Google`}
            >
              <service.icon
                size={14}
                strokeWidth={1.4}
                className="text-accent mt-0.5 shrink-0 group-hover:scale-110 transition-transform duration-300"
              />
              <div>
                <h3 className="font-display text-xs font-medium mb-0.5 leading-tight">{service.title}</h3>
                <p className="text-[11px] text-muted-foreground leading-snug line-clamp-2">{service.description}</p>
              </div>
            </motion.a>
          ))}
        </div>

      </div>
    </section>
  );
};

export default ServicesSection;
