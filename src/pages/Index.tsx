import { useState, useCallback, useEffect, useRef } from "react";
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

const SECTION_TO_PATH: Record<string, string> = {
  about: "/about",
  projects: "/projects",
  awards: "/awards",
  contact: "/contact",
};

const PATH_TO_SECTION: Record<string, string> = {
  "/about": "about",
  "/projects": "projects",
  "/awards": "awards",
  "/contact": "contact",
};

const SECTION_IDS = Object.keys(SECTION_TO_PATH);
const TRACKED_PATHS = new Set(["/", ...Object.values(SECTION_TO_PATH)]);
const NAV_OFFSET = 64;

const Index = () => {
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const [livePath, setLivePath] = useState<string>(
    typeof window !== "undefined" ? window.location.pathname : location.pathname
  );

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

  // Scroll to section based on URL path (native smooth scroll)
  useEffect(() => {
    if (loading) return;
    const id = PATH_TO_SECTION[location.pathname];
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    requestAnimationFrame(() => {
      window.scrollTo({ top: el.offsetTop - NAV_OFFSET, behavior: "smooth" });
    });
  }, [location.pathname, loading]);

  // Update URL automatically as user scrolls between sections
  useEffect(() => {
    if (loading) return;

    let ticking = false;
    const updateUrl = () => {
      ticking = false;
      const probe = window.innerHeight * 0.4;

      let activeId: string | null = null;
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probe && rect.bottom > probe) {
          activeId = id;
          break;
        }
      }

      if (activeId) {
        const newPath = SECTION_TO_PATH[activeId];
        const current = window.location.pathname;
        if (current !== newPath && TRACKED_PATHS.has(current)) {
          window.history.replaceState(null, "", newPath);
          window.dispatchEvent(new Event("locationchange"));
        }
      }
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateUrl);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    updateUrl();
    return () => window.removeEventListener("scroll", onScroll);
  }, [loading]);


  // Update URL automatically as user scrolls between sections
  useEffect(() => {
    if (loading) return;

    let ticking = false;
    const updateUrl = () => {
      ticking = false;
      const probe = window.innerHeight * 0.4;

      let activeId: string | null = null;
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probe && rect.bottom > probe) {
          activeId = id;
          break;
        }
      }

      if (activeId) {
        const newPath = SECTION_TO_PATH[activeId];
        const current = window.location.pathname;
        if (current !== newPath && TRACKED_PATHS.has(current)) {
          window.history.replaceState(null, "", newPath);
          window.dispatchEvent(new Event("locationchange"));
        }
      }
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateUrl);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    updateUrl();
    return () => window.removeEventListener("scroll", onScroll);
  }, [loading]);

  return (
    <>
      <AnimatePresence>
        {loading && <LoadingScreen onComplete={handleLoadingComplete} />}
      </AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: loading ? 0 : 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="bg-background"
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
