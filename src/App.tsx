import { useEffect, useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Admin from "./pages/Admin";
import Login from "./pages/Login";
import Photography from "./pages/Photography";
import PhotoDetail from "./pages/PhotoDetail";
import ProjectDetail from "./pages/ProjectDetail";
import AwardDetail from "./pages/AwardDetail";
import WhatsAppButton from "./components/WhatsAppButton";
import SmoothScroll from "./components/SmoothScroll";

const ContactWhatsApp = () => {
  const { pathname } = useLocation();
  const [currentPath, setCurrentPath] = useState(
    typeof window !== "undefined" ? window.location.pathname : pathname
  );

  useEffect(() => {
    setCurrentPath(window.location.pathname);
  }, [pathname]);

  useEffect(() => {
    const update = () => setCurrentPath(window.location.pathname);

    // Patch history methods so scroll-driven replaceState/pushState notifies us
    const origReplace = window.history.replaceState;
    const origPush = window.history.pushState;

    window.history.replaceState = function (...args) {
      const ret = origReplace.apply(this, args as any);
      window.dispatchEvent(new Event("locationchange"));
      return ret;
    };
    window.history.pushState = function (...args) {
      const ret = origPush.apply(this, args as any);
      window.dispatchEvent(new Event("locationchange"));
      return ret;
    };

    window.addEventListener("popstate", update);
    window.addEventListener("locationchange", update);

    return () => {
      window.history.replaceState = origReplace;
      window.history.pushState = origPush;
      window.removeEventListener("popstate", update);
      window.removeEventListener("locationchange", update);
    };
  }, []);

  return currentPath === "/contact" ? <WhatsAppButton /> : null;
};

const queryClient = new QueryClient();

const PageTitle = () => {
  const { pathname } = useLocation();
  const [livePath, setLivePath] = useState(pathname);

  useEffect(() => setLivePath(window.location.pathname), [pathname]);

  useEffect(() => {
    const update = () => setLivePath(window.location.pathname);
    window.addEventListener("popstate", update);
    window.addEventListener("locationchange", update);
    return () => {
      window.removeEventListener("popstate", update);
      window.removeEventListener("locationchange", update);
    };
  }, []);

  useEffect(() => {
    const map: Record<string, string> = {
      "/": "Nafiz Fuad | Home",
      "/about": "Nafiz Fuad | About",
      "/projects": "Nafiz Fuad | Projects",
      "/awards": "Nafiz Fuad | Awards",
      "/photography": "Nafiz Fuad | Photography",
      "/contact": "Nafiz Fuad | Contact",
      "/admin": "Nafiz Fuad | Admin",
      "/login": "Nafiz Fuad | Login",
    };
    document.title = map[livePath] || "Nafiz Fuad";
  }, [livePath]);
  return null;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <Analytics />
      <BrowserRouter>
        <PageTitle />
        <SmoothScroll />
        <ContactWhatsApp />
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/about" element={<Index />} />
          <Route path="/projects" element={<Index />} />
          <Route path="/projects/:slug" element={<ProjectDetail />} />
          <Route path="/awards" element={<Index />} />
          <Route path="/awards/:slug" element={<AwardDetail />} />
          <Route path="/contact" element={<Index />} />
          <Route path="/photography" element={<Photography />} />
          <Route path="/photography/:slug" element={<PhotoDetail />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
