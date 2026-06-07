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
import { useScrollJack } from "./hooks/useScrollJack";


const NotFound = lazy(() => import("./pages/NotFound"));
const Admin = lazy(() => import("./pages/Admin"));
const Login = lazy(() => import("./pages/Login"));
const Photography = lazy(() => import("./pages/Photography"));
const PhotoDetail = lazy(() => import("./pages/PhotoDetail"));
const ProjectDetail = lazy(() => import("./pages/ProjectDetail"));
const AwardDetail = lazy(() => import("./pages/AwardDetail"));
const Videos = lazy(() => import("./pages/Videos"));
const Services = lazy(() => import("./pages/Services"));
const FilmsAndWalkthroughs = lazy(() => import("./pages/FilmsAndWalkthroughs"));
const CustomPage = lazy(() => import("./pages/CustomPage"));

const SCROLL_JACK_SEQUENCE = ["/home", "/about", "/projects"];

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

const ScrollJack = () => {
  useScrollJack(SCROLL_JACK_SEQUENCE);
  return null;
};

const PageTitle = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const map: Record<string, string> = {
      "/": "Nafiz Fuad | Home",
      "/home": "Nafiz Fuad | Home",
      "/about": "Nafiz Fuad | About",
      "/projects": "Nafiz Fuad | Projects",
      "/awards": "Nafiz Fuad | Awards",
      "/services": "Nafiz Fuad | Services",
      "/videos": "Nafiz Fuad | Videos",
      "/films-and-walkthroughs": "Nafiz Fuad | Films & Walkthroughs",
      "/photography": "Nafiz Fuad | Photography",
      "/contact": "Nafiz Fuad | Contact",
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
        <ScrollJack />
        <SmoothScroll />
        <ContactWhatsApp />
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<Navigate to="/home" replace />} />
            <Route path="/home" element={<Index />} />
            <Route path="/about" element={<CustomPage />} />
            <Route path="/projects" element={<CustomPage />} />
            <Route path="/projects/:slug" element={<ProjectDetail />} />
            <Route path="/awards" element={<CustomPage />} />
            <Route path="/awards/:slug" element={<AwardDetail />} />
            <Route path="/contact" element={<CustomPage />} />
            <Route path="/services" element={<Services />} />
            <Route path="/photography" element={<Photography />} />
            <Route path="/videos" element={<Videos />} />
            <Route path="/films-and-walkthroughs" element={<FilmsAndWalkthroughs />} />
            <Route path="/photography/:slug" element={<PhotoDetail />} />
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
