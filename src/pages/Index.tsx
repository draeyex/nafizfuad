import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import LoadingScreen from "@/components/LoadingScreen";
import PageRenderer from "@/components/PageRenderer";
import ChatBot from "@/components/ChatBot";
import WhatsAppButton from "@/components/WhatsAppButton";
import { useScrollSpy, type SpyEntry } from "@/hooks/useScrollSpy";

const SPY_ENTRIES: (SpyEntry & { title: string })[] = [
  { id: "home", path: "/home", title: "Nafiz Fuad | Home" },
  { id: "about", path: "/about", title: "Nafiz Fuad | About" },
  { id: "projects", path: "/project", title: "Nafiz Fuad | Projects" },
  { id: "awards", path: "/awards", title: "Nafiz Fuad | Awards" },
  { id: "services", path: "/services", title: "Nafiz Fuad | Services" },
  { id: "videos", path: "/films-walkthroughs", title: "Nafiz Fuad | Films & Walkthroughs" },
  { id: "contact", path: "/contact", title: "Nafiz Fuad | Contact" },
];

const Index = () => {
  const [loading, setLoading] = useState(true);
  const handleLoadingComplete = useCallback(() => setLoading(false), []);
  const entries = useMemo(() => SPY_ENTRIES, []);
  const activeId = useScrollSpy(entries);
  const onContact = activeId === "contact";
  const { pathname } = useLocation();
  const lastNavPath = useRef<string | null>(null);

  // Keep tab title synced with scrolled section
  useEffect(() => {
    const entry = SPY_ENTRIES.find((e) => e.id === activeId);
    if (entry) document.title = entry.title;
  }, [activeId]);

  // Scroll to the section matching the current route (initial load + real navigations).
  useEffect(() => {
    if (loading) return;
    if (lastNavPath.current === pathname) return;
    lastNavPath.current = pathname;

    const entry = entries.find((e) => e.path === pathname);
    if (!entry) return;

    let tries = 0;
    const tick = () => {
      const el = document.getElementById(entry.id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (tries++ < 40) {
        window.setTimeout(tick, 120);
      }
    };
    tick();
  }, [pathname, loading, entries]);

  return (
    <>
      <AnimatePresence>
        {loading && <LoadingScreen onComplete={handleLoadingComplete} />}
      </AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: loading ? 0 : 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      >
        <PageRenderer slug="home" />
        {onContact ? <WhatsAppButton /> : <ChatBot />}
      </motion.div>
    </>
  );
};

export default Index;
