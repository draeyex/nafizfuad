import { useEffect, useState, lazy, Suspense } from "react";
import { Analytics } from "@vercel/analytics/react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import Index from "./pages/Index";
import WhatsAppButton from "./components/WhatsAppButton";
import SmoothScroll from "./components/SmoothScroll";
import { trackPageView } from "./lib/analytics";


const NotFound = lazy(() => import("./pages/NotFound"));
const Admin = lazy(() => import("./pages/Admin"));
const Login = lazy(() => import("./pages/Login"));
const Photography = lazy(() => import("./pages/Photography"));
const PhotoDetail = lazy(() => import("./pages/PhotoDetail"));
const ProjectDetail = lazy(() => import("./pages/ProjectDetail"));
const AwardDetail = lazy(() => import("./pages/AwardDetail"));
const Videos = lazy(() => import("./pages/Videos"));
const CustomPage = lazy(() => import("./pages/CustomPage"));

const ContactWhatsApp = () => {
  const { pathname } = useLocation();
  const [currentPath, setCurrentPath] = useState(
    typeof window !== "undefined" ? window.location.pathname : pathname
  );

  useEffect(() => {
    setCurrentPath(window.location.pathname);
  }, [pathname]);

  return currentPath === "/contact" ? <WhatsAppButton /> : null;
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const HashScroll = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const id = hash.replace("#", "");
    // Retry a few times while the target section mounts.
    let tries = 0;
    const tick = () => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (tries++ < 30) {
        window.setTimeout(tick, 100);
      }
    };
    tick();
  }, [pathname, hash]);
  return null;
};

const PageTitle = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const map: Record<string, string> = {
      "/": "Nafiz Fuad | Home",
      "/home": "Nafiz Fuad | Home",
      "/videos": "Nafiz Fuad | Videos",
      "/photography": "Nafiz Fuad | Photography",
      "/admin": "Nafiz Fuad | Admin",
      "/login": "Nafiz Fuad | Login",
    };
    document.title = map[pathname] || "Nafiz Fuad";
    trackPageView(pathname);
  }, [pathname]);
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
        <HashScroll />
        <SmoothScroll />
        <ContactWhatsApp />
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<Navigate to="/home" replace />} />
            <Route path="/home" element={<Index />} />
            {/* Single-page anchors — these routes render the home page and scroll to a section */}
            <Route path="/about" element={<Navigate to="/home#about" replace />} />
            <Route path="/projects" element={<Navigate to="/home#projects" replace />} />
            <Route path="/projects/:slug" element={<ProjectDetail />} />
            <Route path="/awards" element={<Navigate to="/home#awards" replace />} />
            <Route path="/awards/:slug" element={<AwardDetail />} />
            <Route path="/services" element={<Navigate to="/home#services" replace />} />
            <Route path="/films-and-walkthroughs" element={<Navigate to="/home#videos" replace />} />
            <Route path="/contact" element={<Navigate to="/home#contact" replace />} />
            {/* Standalone pages */}
            <Route path="/photography" element={<Photography />} />
            <Route path="/photography/:slug" element={<PhotoDetail />} />
            <Route path="/videos" element={<Videos />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/login" element={<Login />} />
            <Route path="/:slug" element={<CustomPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
