import { useState, useCallback, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "@/components/Navbar";
import AboutSection from "@/components/AboutSection";
import ProjectsSection from "@/components/ProjectsSection";
import AwardsSection from "@/components/AwardsSection";
import ContactSection from "@/components/ContactSection";
import Footer from "@/components/Footer";
import ChatBot from "@/components/ChatBot";
import LoadingScreen from "@/components/LoadingScreen";
import { useSectionSnap } from "@/hooks/useSectionSnap";

const SECTION_IDS = ["about", "projects", "awards", "contact", "footer"];

const Index = () => {
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const [livePath, setLivePath] = useState<string>(
    typeof window !== "undefined" ? window.location.pathname : location.pathname
  );
  const { containerRef, scrollToIndex } = useSectionSnap(SECTION_IDS, 1300);

  useEffect(() => {
    setLivePath(window.location.pathname);
    const update = () => setLivePath(window.location.pathname);
    window.addEventListener("popstate", update);
    window.addEventListener("locationchange", update);
    return () => {
      window.removeEventListener("popstate", update);
      window.removeEventListener("locationchange", update);
    };
  }, [location.pathname]);

  const handleLoadingComplete = useCallback(() => {
    setLoading(false);
  }, []);

  // Scroll to section based on URL path
  useEffect(() => {
    if (loading) return;
    const pathToSection: Record<string, number> = {
      "/about": 0,
      "/projects": 1,
      "/awards": 2,
      "/contact": 3,
    };
    const idx = pathToSection[location.pathname];
    if (idx !== undefined) {
      setTimeout(() => scrollToIndex(idx), 100);
    }
  }, [location.pathname, loading, scrollToIndex]);

  // Update URL automatically as user scrolls between sections
  useEffect(() => {
    if (loading) return;
    const sectionToPath: Record<string, string> = {
      about: "/about",
      projects: "/projects",
      awards: "/awards",
      contact: "/contact",
    };
    const sectionIds = Object.keys(sectionToPath);
    const container = containerRef.current;

    let ticking = false;
    const updateUrl = () => {
      ticking = false;
      const viewportRef = container ?? document.documentElement;
      const viewportHeight = container ? container.clientHeight : window.innerHeight;
      const probe = viewportHeight * 0.4; // detection line at 40% from top

      let activeId: string | null = null;
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const containerRect = container ? container.getBoundingClientRect() : { top: 0 };
        const top = rect.top - containerRect.top;
        const bottom = top + rect.height;
        if (top <= probe && bottom > probe) {
          activeId = id;
          break;
        }
      }

      if (activeId) {
        const newPath = sectionToPath[activeId];
        const current = window.location.pathname;
        if (current !== newPath && (current === "/" || current in {"/about":1,"/projects":1,"/awards":1,"/contact":1})) {
          window.history.replaceState(null, "", newPath);
        }
      }
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateUrl);
      }
    };

    const target: EventTarget = container ?? window;
    target.addEventListener("scroll", onScroll, { passive: true });
    updateUrl();
    return () => target.removeEventListener("scroll", onScroll);
  }, [loading, containerRef]);

  return (
    <>
      <AnimatePresence>
        {loading && <LoadingScreen onComplete={handleLoadingComplete} />}
      </AnimatePresence>
      <motion.div
        ref={containerRef}
        initial={{ opacity: 0 }}
        animate={{ opacity: loading ? 0 : 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="h-screen overflow-y-auto lg:overflow-hidden bg-background"
      >
        <Navbar />
        <div className="pt-16">
          <section id="about" className="min-h-screen">
            <AboutSection />
          </section>
          <div className="h-[10vh] bg-background" />
          <section id="projects">
            <ProjectsSection />
          </section>
          <div className="h-[10vh] bg-background" />
          <section id="awards">
            <AwardsSection />
          </section>
          <div className="h-[10vh] bg-background" />
          <section id="contact" className="min-h-screen">
            <ContactSection />
          </section>
          <section id="footer">
            <Footer />
          </section>
        </div>
        {livePath !== "/contact" && <ChatBot />}
      </motion.div>
    </>
  );
};

export default Index;
