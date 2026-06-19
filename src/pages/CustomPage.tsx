import { useParams } from "react-router-dom";
import PageRenderer from "@/components/PageRenderer";

const CustomPage = () => {
  const { slug } = useParams<{ slug: string }>();
  return <PageRenderer slug={slug || ""} />;
};

export default CustomPage;
