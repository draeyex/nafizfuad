import { useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import LoadingScreen from "@/components/LoadingScreen";
import PageRenderer from "@/components/PageRenderer";
import ChatBot from "@/components/ChatBot";
import WhatsAppButton from "@/components/WhatsAppButton";
import { useScrollSpy, type SpyEntry } from "@/hooks/useScrollSpy";

const SPY_ENTRIES: SpyEntry[] = [
  { id: "home", path: "/home" },
  { id: "about", path: "/about" },
  { id: "projects", path: "/project" },
  { id: "awards", path: "/awards" },
  { id: "services", path: "/services" },
  { id: "videos", path: "/films-walkthroughs" },
  { id: "contact", path: "/contact" },
];

const Index = () => {
  const [loading, setLoading] = useState(true);
  const handleLoadingComplete = useCallback(() => setLoading(false), []);
  const entries = useMemo(() => SPY_ENTRIES, []);
  const activeId = useScrollSpy(entries);
  const onContact = activeId === "contact";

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
