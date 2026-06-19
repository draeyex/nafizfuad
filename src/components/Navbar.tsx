import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useIsMobile } from "@/hooks/use-mobile";
import { useNavLinks } from "@/hooks/useNavLinks";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const { data: links = [] } = useNavLinks();

  // Desktop: collapse on scroll
  useEffect(() => {
    if (isMobile) return;
    const handleScroll = () => {
      if ((window.scrollY || document.documentElement.scrollTop) > 80) {
        setIsOpen(false);
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isMobile, location.pathname]);

  const visibleLinks = links.filter((l) => l.visible);
  const activePath = location.pathname;

  const handleClick = (href: string) => {
    setIsOpen(false);
    if (href.startsWith("http")) {
      window.open(href, "_blank");
    } else {
      navigate(href);
    }
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/90 backdrop-blur-md border-b border-border">
      <div className="container mx-auto px-6 lg:px-12 flex items-center justify-between h-16">
        <a
          href="/home"
          onClick={(e) => {
            e.preventDefault();
            window.location.href = "/home";
          }}
          className="font-display text-xl tracking-widest cursor-pointer group"
        >
          <span className="font-extralight transition-opacity duration-300 group-hover:opacity-60">NAFIZ</span>{" "}
          <span className="font-medium transition-opacity duration-300 group-hover:opacity-60">FUAD</span>
        </a>

        <button
          className="text-foreground"
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Toggle menu"
        >
          {isOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-background border-b border-border overflow-hidden"
          >
            <ul className="flex flex-col items-center py-6 gap-2">
              {visibleLinks.map((link) => (
                <li key={link.id}>
                  <button
                    onClick={() => handleClick(link.href)}
                    className={`text-xs tracking-widest uppercase px-6 py-2 block transition-all duration-300 ease-in-out ${
                      activePath === link.href
                        ? "bg-foreground text-background"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    }`}
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;
