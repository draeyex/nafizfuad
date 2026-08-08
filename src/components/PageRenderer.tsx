import { useEffect } from "react";
import { usePage } from "@/hooks/usePages";
import { SECTION_REGISTRY } from "@/lib/pageSections";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StackedSection from "@/components/StackedSection";
import NotFound from "@/pages/NotFound";
import { useScrollSettings } from "@/hooks/useScrollSettings";
import { useIsMobile } from "@/hooks/use-mobile";

type Props = {
  slug: string;
  /** When true, omit Navbar/Footer (the host page provides them). */
  bare?: boolean;
};

const PageRenderer = ({ slug, bare = false }: Props) => {
  const { data, isLoading, error } = usePage(slug);
  const { data: scroll } = useScrollSettings();
  const isMobile = useIsMobile();
  const fx = scroll?.sectionFx ?? "off";
  const stackFx = fx !== "off" && (!isMobile || scroll?.sectionFxMobile === true);
  const dim = stackFx && fx === "stack-dim";


  useEffect(() => {
    if (data?.page) {
      document.title = `Nafiz Fuad | ${data.page.title}`;
      if (data.page.seo_description) {
        let meta = document.querySelector('meta[name="description"]');
        if (!meta) {
          meta = document.createElement("meta");
          meta.setAttribute("name", "description");
          document.head.appendChild(meta);
        }
        meta.setAttribute("content", data.page.seo_description);
      }
    }
  }, [data?.page]);

  if (isLoading) {
    return bare ? null : (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-32 px-6">
          <div className="h-12 w-48 bg-muted animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !data?.page) {
    return <NotFound />;
  }

  const sections = (data.sections || []).filter((s) => s.visible);

  const content = sections.map((s) => {
    const def = SECTION_REGISTRY[s.section_type];
    if (!def) return null;
    const Comp = def.component;
    const anchorId = def.homeAnchorId;

    if (stackFx) {
      return (
        <StackedSection key={s.id} id={anchorId} anchor={anchorId} dim={dim}>
          <Comp data={s.data || {}} />
        </StackedSection>
      );
    }

    if (anchorId) {
      return (
        <section key={s.id} id={anchorId} data-section-anchor={anchorId}>
          <Comp data={s.data || {}} />
        </section>
      );
    }
    return <Comp key={s.id} data={s.data || {}} />;
  });

  if (bare) return <>{content}</>;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="pt-16">{content}</main>
      <Footer />
    </div>
  );
};

export default PageRenderer;
