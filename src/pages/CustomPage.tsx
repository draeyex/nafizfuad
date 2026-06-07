import { useParams, useLocation } from "react-router-dom";
import PageRenderer from "@/components/PageRenderer";

const CustomPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const { pathname } = useLocation();
  // Fallback: derive slug from URL (used when this component is mounted on a static route like /about).
  const resolved = slug || pathname.replace(/^\/+/, "").split("/")[0] || "";
  return <PageRenderer slug={resolved} />;
};

export default CustomPage;
