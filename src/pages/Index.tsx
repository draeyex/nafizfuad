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

type ScrollController = {
  scrollTo: (
    target: HTMLElement,
    options?: {
      offset?: number;
      duration?: number;
      easing?: (t: number) => number;
      lock?: boolean;
      onComplete?: () => void;
    }
  ) => void;
};

type LenisWindow = Window & { __lenis?: ScrollController };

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
// Sections from which a single wheel/touch input snaps to the next section.
// Other sections (projects, awards, contact) use native scroll so users can
// freely browse their content without being yanked away.
const SNAP_FROM_SECTIONS = new Set(["about"]);
const NAV_OFFSET = 64;
const SNAP_DURATION = 0.78;

const sectionEase = (t: number) => 1 - Math.pow(1 - t, 3);

const getActiveSectionIndex = () => {
  const probe = NAV_OFFSET + (window.innerHeight - NAV_OFFSET) * 0.32;
  let closestIndex = 0;
  let closestDistance = Infinity;

  SECTION_IDS.forEach((id, index) => {
    const el = document.getElementById(id);
    if (!el) return;
    const distance = Math.abs(el.getBoundingClientRect().top - NAV_OFFSET - probe * 0.2);
    if (distance < closestDistance) {
      closestDistance = distance;
      closestIndex = index;
    }
  });

  return closestIndex;
};

const shouldLetScrollableChildHandle = (target: EventTarget | null, direction: number) => {
  let el = target instanceof HTMLElement ? target : null;

  while (el && el !== document.body) {
    const style = window.getComputedStyle(el);
    const canScroll = /(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 4;

    if (canScroll) {
      const atTop = el.scrollTop <= 1;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
      if ((direction < 0 && !atTop) || (direction > 0 && !atBottom)) return true;
    }

    el = el.parentElement;
  }

  return false;
};

const Index = () => {
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const isSectionScrolling = useRef(false);
  const touchStartY = useRef(0);
  const touchStartX = useRef(0);
  const touchTriggered = useRef(false);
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
    const id = PATH_TO_SECTION[location.pathname];
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    requestAnimationFrame(() => {
      const lenis = (window as LenisWindow).__lenis;
      if (lenis?.scrollTo) {
        lenis.scrollTo(el, { offset: -NAV_OFFSET, duration: SNAP_DURATION, easing: sectionEase });
      } else {
        window.scrollTo({ top: el.offsetTop - NAV_OFFSET, behavior: "smooth" });
      }
    });
  }, [location.pathname, loading]);

  // Single-input section transitions for wheel and touch gestures.
  useEffect(() => {
    if (loading) return;

    const snapToSection = (index: number) => {
      const clamped = Math.max(0, Math.min(index, SECTION_IDS.length - 1));
      const id = SECTION_IDS[clamped];
      const el = document.getElementById(id);
      if (!el) return;

      isSectionScrolling.current = true;
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        isSectionScrolling.current = false;
        touchTriggered.current = false;
      };
      // Safety: always release the lock even if onComplete never fires
      window.setTimeout(finish, SNAP_DURATION * 1000 + 200);

      const lenis = (window as LenisWindow).__lenis;
      if (lenis?.scrollTo) {
        lenis.scrollTo(el, {
          offset: -NAV_OFFSET,
          duration: SNAP_DURATION,
          easing: sectionEase,
          lock: true,
          onComplete: finish,
        });
      } else {
        window.scrollTo({ top: el.offsetTop - NAV_OFFSET, behavior: "smooth" });
      }

      const nextPath = SECTION_TO_PATH[id];
      if (window.location.pathname !== nextPath && TRACKED_PATHS.has(window.location.pathname)) {
        window.history.replaceState(null, "", nextPath);
        window.dispatchEvent(new Event("locationchange"));
      }
    };

    const handleStep = (direction: number, target: EventTarget | null) => {
      if (!TRACKED_PATHS.has(window.location.pathname)) return false;
      if (shouldLetScrollableChildHandle(target, direction)) return false;

      const currentIndex = getActiveSectionIndex();
      const currentId = SECTION_IDS[currentIndex];
      // Only snap when leaving an "intro-style" section forward.
      // Backward scroll always allowed so users can return to About from anywhere.
      if (direction > 0 && !SNAP_FROM_SECTIONS.has(currentId)) return false;

      const nextIndex = currentIndex + direction;
      if (nextIndex < 0 || nextIndex >= SECTION_IDS.length) return false;

      // Only snap backward if we're near the top of the current section.
      if (direction < 0) {
        const el = document.getElementById(currentId);
        if (el) {
          const top = el.getBoundingClientRect().top - NAV_OFFSET;
          if (top < -8) return false;
        }
      }

      snapToSection(nextIndex);
      return true;
    };

    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY) || Math.abs(event.deltaY) < 8) return;
      const direction = event.deltaY > 0 ? 1 : -1;

      if (isSectionScrolling.current) {
        event.preventDefault();
        return;
      }

      if (handleStep(direction, event.target)) event.preventDefault();
    };

    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      touchStartY.current = touch.clientY;
      touchStartX.current = touch.clientX;
      touchTriggered.current = false;
    };

    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      const deltaY = touchStartY.current - touch.clientY;
      const deltaX = touchStartX.current - touch.clientX;
      if (Math.abs(deltaX) > Math.abs(deltaY) || Math.abs(deltaY) < 36) return;

      event.preventDefault();
      if (isSectionScrolling.current || touchTriggered.current) return;

      touchTriggered.current = true;
      const direction = deltaY > 0 ? 1 : -1;
      if (!handleStep(direction, event.target)) touchTriggered.current = false;
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });

    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
    };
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
