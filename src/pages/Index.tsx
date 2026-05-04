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

  // Scroll to section based on URL path (uses Lenis if available, else native)
  useEffect(() => {
    if (loading) return;
    const pathToId: Record<string, string> = {
      "/about": "about",
      "/projects": "projects",
      "/awards": "awards",
      "/contact": "contact",
    };
    const id = pathToId[location.pathname];
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    const lenis = (window as any).__lenis;
    setTimeout(() => {
      if (lenis?.scrollTo) {
        lenis.scrollTo(el, { offset: -64 });
      } else {
        window.scrollTo({ top: el.offsetTop - 64, behavior: "smooth" });
      }
    }, 100);
  }, [location.pathname, loading]);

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
    const tracked = new Set(["/", "/about", "/projects", "/awards", "/contact"]);

    let ticking = false;
    const updateUrl = () => {
      ticking = false;
      const probe = window.innerHeight * 0.4;

      let activeId: string | null = null;
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probe && rect.bottom > probe) {
          activeId = id;
          break;
        }
      }

      if (activeId) {
        const newPath = sectionToPath[activeId];
        const current = window.location.pathname;
        if (current !== newPath && tracked.has(current)) {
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
