import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useIsMobile } from "@/hooks/use-mobile";
import { useNavLinks } from "@/hooks/useNavLinks";
import { useNavbarSettings, type NavbarStyle, type NavbarLayout } from "@/hooks/useSiteSettings";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const { data: links = [] } = useNavLinks();
  const { data: settings } = useNavbarSettings();
  const style: NavbarStyle = settings?.style ?? "transparent";
  const transparentOpacity = Math.max(0, Math.min(1, settings?.transparent_opacity ?? 0));
  const layout: NavbarLayout = settings?.layout ?? "horizontal";
  const menuMode = settings?.menu_mode ?? "hamburger";
  const side = settings?.vertical_side ?? "left";
  const width = settings?.vertical_width ?? 220;
  const showBorder = settings?.show_border !== false;

  // Vertical rail is desktop-only; on mobile it falls back to the top bar.
  const isVertical = layout === "vertical" && !isMobile;

  // Desktop: collapse the dropdown on scroll
  useEffect(() => {
    if (isMobile || isVertical) return;
    const handleScroll = () => {
      if ((window.scrollY || document.documentElement.scrollTop) > 80) {
        setIsOpen(false);
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isMobile, isVertical, location.pathname]);

  // Reserve page space for the vertical rail.
  useEffect(() => {
    const body = document.body;
    if (isVertical) {
      body.style.paddingLeft = side === "left" ? `${width}px` : "";
      body.style.paddingRight = side === "right" ? `${width}px` : "";
    } else {
      body.style.paddingLeft = "";
      body.style.paddingRight = "";
    }
    return () => {
      body.style.paddingLeft = "";
      body.style.paddingRight = "";
    };
  }, [isVertical, side, width]);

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

  const dynamicIsTransparent = style === "dynamic" && homeInView && !isVertical;
  const isTransparentState = style === "transparent" || dynamicIsTransparent;
  const isCustom = style === "custom";
  const isDarkStyle = style === "solid-dark" || style === "solid-black";

  const navClass = (() => {
    if (isCustom) return "";
    switch (style) {
      case "solid-dark":
        return `bg-neutral-900 text-white ${showBorder ? "border-neutral-800" : "border-transparent"}`;
      case "solid-black":
        return `bg-black text-white ${showBorder ? "border-neutral-900" : "border-transparent"}`;
      case "dynamic":
        return dynamicIsTransparent
          ? "text-foreground border-transparent"
          : `bg-background/90 backdrop-blur-md text-foreground ${showBorder ? "border-border" : "border-transparent"}`;
      case "transparent":
      default:
        return "text-foreground border-transparent";
    }
  })();

  const panelClass = isCustom
    ? ""
    : isDarkStyle
      ? "bg-neutral-900 border-b border-neutral-800 text-white"
      : "bg-background border-b border-border text-foreground";

  const effectiveOpacity = dynamicIsTransparent ? 0 : transparentOpacity;
  const surfaceStyle: React.CSSProperties = isCustom
    ? {
        backgroundColor: settings?.bg_color,
        color: settings?.text_color,
        opacity: undefined,
      }
    : isTransparentState
      ? { backgroundColor: `hsl(var(--background) / ${effectiveOpacity})` }
      : {};

  const activeStyle: React.CSSProperties = isCustom
    ? { backgroundColor: settings?.active_bg_color, color: settings?.active_text_color }
    : {};

  const linkBase =
    "text-xs tracking-widest uppercase px-5 py-3 min-h-11 flex items-center transition-all duration-300 ease-in-out";
  const activeCls = isCustom ? "" : isDarkStyle ? "bg-white text-neutral-900" : "bg-foreground text-background";
  const idleCls = isCustom
    ? "opacity-70 hover:opacity-100"
    : isDarkStyle
      ? "text-neutral-300 hover:text-white hover:bg-neutral-800"
      : "text-muted-foreground hover:text-foreground hover:bg-muted";

  const brand = (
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
  );

  const renderLink = (link: { id: string; href: string; label: string }, extra = "") => {
    const active = activePath === link.href;
    return (
      <li key={link.id} className={extra}>
        <button
          onClick={() => handleClick(link.href)}
          style={active ? activeStyle : undefined}
          className={`${linkBase} ${active ? activeCls : idleCls} ${extra ? "w-full" : ""}`}
        >
          {link.label}
        </button>
      </li>
    );
  };

  // ---------------- Vertical rail ----------------
  if (isVertical) {
    return (
      <nav
        className={`fixed top-0 bottom-0 z-50 flex flex-col transition-colors duration-300 border-r ${
          side === "left" ? "left-0" : "right-0 border-r-0 border-l"
        } ${navClass}`}
        style={{ width, ...surfaceStyle }}
      >
        <div className="px-5 py-6">{brand}</div>
        <ul className="flex flex-col gap-1 px-2 overflow-y-auto flex-1">
          {visibleLinks.map((l) => renderLink(l, "w-full"))}
        </ul>
      </nav>
    );
  }

  // ---------------- Horizontal bar ----------------
  const showInline = menuMode === "inline" && !isMobile;
  const compact = (settings?.dropdown_style ?? "compact") === "compact";

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 border-b ${navClass}`}
      style={surfaceStyle}
    >
      <div className="container mx-auto px-6 lg:px-12 flex items-center justify-between h-16">
        {brand}

        {showInline ? (
          <ul className="flex items-center gap-1">{visibleLinks.map((l) => renderLink(l))}</ul>
        ) : (
          <button
            onClick={() => setIsOpen(!isOpen)}
            aria-label="Toggle menu"
            aria-expanded={isOpen}
            className="inline-flex items-center justify-center h-11 w-11 -mr-2 rounded-md hover:bg-foreground/5 active:bg-foreground/10 transition-colors"
          >
            {isOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        )}
      </div>

      <AnimatePresence>
        {isOpen && !showInline && (
          compact ? (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className={`absolute right-4 lg:right-12 top-[calc(100%-0.25rem)] min-w-[180px] shadow-lg ${panelClass} border`}
              style={isCustom ? { backgroundColor: settings?.bg_color, color: settings?.text_color } : undefined}
            >
              <ul className="flex flex-col py-2">
                {visibleLinks.map((l) => renderLink(l, "w-full"))}
              </ul>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className={`overflow-hidden ${panelClass}`}
              style={isCustom ? { backgroundColor: settings?.bg_color, color: settings?.text_color } : undefined}
            >
              <ul className="flex flex-col items-center py-6 gap-2">
                {visibleLinks.map((l) => renderLink(l))}
              </ul>
            </motion.div>
          )
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;
