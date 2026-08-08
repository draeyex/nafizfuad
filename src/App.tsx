import { useEffect, lazy, Suspense } from "react";
import { Analytics } from "@vercel/analytics/react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import Index from "./pages/Index";
import SmoothScroll from "./components/SmoothScroll";
import CustomCursor from "./components/CustomCursor";
import ThemeProvider from "./components/ThemeProvider";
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

const PageTitle = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    const map: Record<string, string> = {
      "/": "Nafiz Fuad | Home",
      "/home": "Nafiz Fuad | Home",
      "/about": "Nafiz Fuad | About",
      "/project": "Nafiz Fuad | Portfolio",
      "/awards": "Nafiz Fuad | Recognition",
      "/services": "Nafiz Fuad | Services",
      "/films-walkthroughs": "Nafiz Fuad | Films & Walkthroughs",
      "/contact": "Nafiz Fuad | Contact",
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
      <ThemeProvider />
      <Sonner />
      <Analytics />
      <BrowserRouter>
        <PageTitle />
        <SmoothScroll />
        <CustomCursor />
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<Navigate to="/home" replace />} />
            {/* Home page renders every section; these routes all mount <Index /> which
                scrolls to the matching section based on the current pathname. */}
            <Route path="/home" element={<Index />} />
            <Route path="/about" element={<Index />} />
            <Route path="/project" element={<Index />} />
            <Route path="/awards" element={<Index />} />
            <Route path="/services" element={<Index />} />
            <Route path="/films-walkthroughs" element={<Index />} />
            <Route path="/contact" element={<Index />} />
            {/* Legacy path aliases */}
            <Route path="/projects" element={<Navigate to="/project" replace />} />
            <Route path="/films-and-walkthroughs" element={<Navigate to="/films-walkthroughs" replace />} />
            {/* Detail routes */}
            <Route path="/projects/:slug" element={<ProjectDetail />} />
            <Route path="/awards/:slug" element={<AwardDetail />} />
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
