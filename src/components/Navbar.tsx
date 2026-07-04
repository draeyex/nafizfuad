import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useIsMobile } from "@/hooks/use-mobile";
import { useNavLinks } from "@/hooks/useNavLinks";
import { useNavbarSettings, type NavbarStyle } from "@/hooks/useSiteSettings";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const { data: links = [] } = useNavLinks();
  const { data: settings } = useNavbarSettings();
  const style: NavbarStyle = settings?.style ?? "transparent";
  const transparentOpacity = Math.max(0, Math.min(1, settings?.transparent_opacity ?? 0));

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

  // Track whether the Home hero is currently at the top of the viewport (dynamic mode).
  const [homeInView, setHomeInView] = useState(true);
  useEffect(() => {
    if (style !== "dynamic") return;
    const check = () => {
      const home = document.getElementById("home");
      if (!home) {
        setHomeInView(false);
        return;
      }
      const rect = home.getBoundingClientRect();
      // Home is "in view" while its bottom is still below the navbar (64px).
      setHomeInView(rect.bottom > 64);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [style, location.pathname]);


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

  // Dynamic mode is transparent only while the Home hero is in view (top of the single-page layout).
  // We use scroll position instead of react-router pathname because in-page scroll spy updates
  // the URL via history.replaceState, which doesn't re-render react-router's useLocation.
  const dynamicIsTransparent = style === "dynamic" && homeInView;
  const isTransparentState = style === "transparent" || dynamicIsTransparent;

  const navClass = (() => {
    switch (style) {
      case "solid-dark":
        return "bg-neutral-900 text-white border-b border-neutral-800";
      case "solid-black":
        return "bg-black text-white border-b border-neutral-900";
      case "dynamic":
        return dynamicIsTransparent
          ? "text-foreground border-b border-transparent"
          : "bg-background/90 backdrop-blur-md border-b border-border text-foreground";
      case "transparent":
      default:
        return "text-foreground border-b border-transparent";
    }
  })();

  const isDarkStyle = style === "solid-dark" || style === "solid-black";
  const panelClass = isDarkStyle
    ? "bg-neutral-900 border-b border-neutral-800 text-white"
    : "bg-background border-b border-border text-foreground";

  // Dynamic-hero always renders fully transparent regardless of the opacity slider,
  // which only governs the "transparent" style and non-hero fallback.
  const effectiveOpacity = dynamicIsTransparent ? 0 : transparentOpacity;
  const navStyle = isTransparentState
    ? { backgroundColor: `hsl(var(--background) / ${effectiveOpacity})` }
    : undefined;

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${navClass}`}
      style={navStyle}
    >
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
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Toggle menu"
          aria-expanded={isOpen}
          className="inline-flex items-center justify-center h-11 w-11 -mr-2 rounded-md hover:bg-foreground/5 active:bg-foreground/10 transition-colors"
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
            className={`overflow-hidden ${panelClass}`}
          >
            <ul className="flex flex-col items-center py-6 gap-2">
              {visibleLinks.map((link) => {
                const active = activePath === link.href;
                const base = "text-xs tracking-widest uppercase px-6 py-3 min-h-11 flex items-center justify-center transition-all duration-300 ease-in-out";
                const activeCls = isDarkStyle
                  ? "bg-white text-neutral-900"
                  : "bg-foreground text-background";
                const idleCls = isDarkStyle
                  ? "text-neutral-300 hover:text-white hover:bg-neutral-800"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted";
                return (
                  <li key={link.id}>
                    <button
                      onClick={() => handleClick(link.href)}
                      className={`${base} ${active ? activeCls : idleCls}`}
                    >
                      {link.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;
