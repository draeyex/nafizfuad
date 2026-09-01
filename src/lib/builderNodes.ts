/**
 * Element tree model used by the Website Builder and by the public
 * `blocks` section renderer. Kept dependency-free so the public site
 * only ships the tiny renderer, never the editor.
 */

export type Breakpoint = "base" | "tablet" | "mobile";

export type StyleMap = Record<string, string | number>;

export type ResponsiveStyle = {
  base?: StyleMap;
  tablet?: StyleMap;
  mobile?: StyleMap;
};

export type BuilderNodeType =
  | "section"
  | "container"
  | "grid"
  | "flex"
  | "card"
  | "heading"
  | "text"
  | "image"
  | "video"
  | "button"
  | "link"
  | "icon"
  | "divider"
  | "spacer"
  | "gallery"
  | "form"
  | "social"
  | "html";

export type BuilderNode = {
  id: string;
  type: BuilderNodeType;
  props: Record<string, any>;
  style: ResponsiveStyle;
  /** Extra classes / id / custom css, set from the Advanced panel */
  advanced?: { className?: string; domId?: string; css?: string };
  animation?: { name?: string; duration?: number; delay?: number };
  hidden?: { tablet?: boolean; mobile?: boolean };
  children?: BuilderNode[];
};

export const CONTAINER_TYPES: BuilderNodeType[] = [
  "section",
  "container",
  "grid",
  "flex",
  "card",
  "form",
];

export const canHaveChildren = (t: BuilderNodeType) => CONTAINER_TYPES.includes(t);

export const uid = () =>
  `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export type PaletteItem = {
  type: BuilderNodeType;
  label: string;
  group: "Layout" | "Content" | "Media" | "Advanced";
};

export const PALETTE: PaletteItem[] = [
  { type: "section", label: "Section", group: "Layout" },
  { type: "container", label: "Container", group: "Layout" },
  { type: "grid", label: "Grid", group: "Layout" },
  { type: "flex", label: "Flex row", group: "Layout" },
  { type: "card", label: "Card", group: "Layout" },
  { type: "divider", label: "Divider", group: "Layout" },
  { type: "spacer", label: "Spacer", group: "Layout" },
  { type: "heading", label: "Heading", group: "Content" },
  { type: "text", label: "Paragraph", group: "Content" },
  { type: "button", label: "Button", group: "Content" },
  { type: "link", label: "Link", group: "Content" },
  { type: "icon", label: "Icon", group: "Content" },
  { type: "social", label: "Social links", group: "Content" },
  { type: "form", label: "Form", group: "Content" },
  { type: "image", label: "Image", group: "Media" },
  { type: "video", label: "Video", group: "Media" },
  { type: "gallery", label: "Gallery", group: "Media" },
  { type: "html", label: "Custom HTML", group: "Advanced" },
];

export function defaultNode(type: BuilderNodeType): BuilderNode {
  const base: BuilderNode = { id: uid(), type, props: {}, style: { base: {} } };
  switch (type) {
    case "section":
      return { ...base, props: {}, style: { base: { padding: "80px 24px" } }, children: [] };
    case "container":
      return {
        ...base,
        style: { base: { maxWidth: "1200px", margin: "0 auto", padding: "16px" } },
        children: [],
      };
    case "grid":
      return {
        ...base,
        style: {
          base: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "24px" },
          tablet: { gridTemplateColumns: "repeat(2, 1fr)" },
          mobile: { gridTemplateColumns: "1fr" },
        },
        children: [],
      };
    case "flex":
      return {
        ...base,
        style: { base: { display: "flex", gap: "16px", alignItems: "center" } },
        children: [],
      };
    case "card":
      return {
        ...base,
        style: {
          base: {
            padding: "24px",
            borderRadius: "12px",
            border: "1px solid hsl(var(--border))",
            background: "hsl(var(--card))",
          },
        },
        children: [],
      };
    case "form":
      return {
        ...base,
        props: { fields: ["Name", "Email", "Message"], submitLabel: "Send", action: "" },
        style: { base: { display: "grid", gap: "12px", maxWidth: "480px" } },
        children: [],
      };
    case "heading":
      return {
        ...base,
        props: { text: "Heading", level: "h2" },
        style: { base: { fontSize: "40px", fontWeight: "700", lineHeight: "1.1" } },
      };
    case "text":
      return {
        ...base,
        props: { text: "Write something here." },
        style: { base: { fontSize: "16px", lineHeight: "1.7" } },
      };
    case "button":
      return {
        ...base,
        props: { text: "Click me", href: "#", newTab: false },
        style: {
          base: {
            display: "inline-block",
            padding: "12px 22px",
            borderRadius: "999px",
            background: "hsl(var(--foreground))",
            color: "hsl(var(--background))",
            fontWeight: "600",
          },
        },
      };
    case "link":
      return {
        ...base,
        props: { text: "Learn more", href: "#", newTab: false },
        style: { base: { textDecoration: "underline" } },
      };
    case "icon":
      return { ...base, props: { glyph: "★" }, style: { base: { fontSize: "28px" } } };
    case "social":
      return {
        ...base,
        props: {
          items: [
            { label: "Instagram", href: "https://instagram.com" },
            { label: "LinkedIn", href: "https://linkedin.com" },
          ],
        },
        style: { base: { display: "flex", gap: "16px" } },
      };
    case "image":
      return {
        ...base,
        props: { src: "/placeholder.svg", alt: "Image", loading: "lazy" },
        style: { base: { width: "100%", height: "auto", objectFit: "cover", borderRadius: "8px" } },
      };
    case "video":
      return { ...base, props: { url: "" }, style: { base: { width: "100%", aspectRatio: "16 / 9" } } };
    case "gallery":
      return {
        ...base,
        props: { images: [] as { src: string; alt?: string }[], columns: 3 },
        style: { base: { display: "grid", gap: "12px" } },
      };
    case "divider":
      return {
        ...base,
        style: { base: { height: "1px", background: "hsl(var(--border))", margin: "24px 0" } },
      };
    case "spacer":
      return { ...base, style: { base: { height: "48px" } } };
    case "html":
      return { ...base, props: { html: "<p>Custom HTML</p>" }, style: { base: {} } };
    default:
      return base;
  }
}

/* ------------------------- tree helpers ------------------------- */

export function findNode(nodes: BuilderNode[], id: string): BuilderNode | null {
  for (const n of nodes) {
    if (n.id === id) return n;
    if (n.children) {
      const hit = findNode(n.children, id);
      if (hit) return hit;
    }
  }
  return null;
}

export function updateNode(
  nodes: BuilderNode[],
  id: string,
  patch: (n: BuilderNode) => BuilderNode,
): BuilderNode[] {
  return nodes.map((n) => {
    if (n.id === id) return patch(n);
    if (n.children) return { ...n, children: updateNode(n.children, id, patch) };
    return n;
  });
}

export function removeNode(nodes: BuilderNode[], id: string): BuilderNode[] {
  return nodes
    .filter((n) => n.id !== id)
    .map((n) => (n.children ? { ...n, children: removeNode(n.children, id) } : n));
}

export function cloneNode(node: BuilderNode): BuilderNode {
  return {
    ...node,
    id: uid(),
    children: node.children?.map(cloneNode),
  };
}

/** Insert `node` inside `parentId` at `index`. parentId null = root. */
export function insertNode(
  nodes: BuilderNode[],
  parentId: string | null,
  index: number,
  node: BuilderNode,
): BuilderNode[] {
  if (parentId === null) {
    const next = [...nodes];
    next.splice(Math.max(0, Math.min(index, next.length)), 0, node);
    return next;
  }
  return nodes.map((n) => {
    if (n.id === parentId) {
      const children = [...(n.children || [])];
      children.splice(Math.max(0, Math.min(index, children.length)), 0, node);
      return { ...n, children };
    }
    if (n.children) return { ...n, children: insertNode(n.children, parentId, index, node) };
    return n;
  });
}

export function isDescendant(node: BuilderNode, id: string): boolean {
  if (node.id === id) return true;
  return (node.children || []).some((c) => isDescendant(c, id));
}

/* ------------------------- style compilation ------------------------- */

const camelToKebab = (k: string) => k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

function declBlock(style?: StyleMap) {
  if (!style) return "";
  return Object.entries(style)
    .filter(([, v]) => v !== "" && v !== undefined && v !== null)
    .map(([k, v]) => `${camelToKebab(k)}:${v};`)
    .join("");
}

export const nodeClass = (id: string) => `bn-${id}`;

/** Compile a whole tree to a CSS string with responsive breakpoints. */
export function compileCss(nodes: BuilderNode[]): string {
  let base = "";
  let tablet = "";
  let mobile = "";
  const walk = (list: BuilderNode[]) => {
    for (const n of list) {
      const c = `.${nodeClass(n.id)}`;
      const b = declBlock(n.style?.base);
      if (b) base += `${c}{${b}}`;
      if (n.animation?.name && n.animation.name !== "none") {
        base += `${c}{animation:bn-${n.animation.name} ${n.animation.duration ?? 600}ms ease ${
          n.animation.delay ?? 0
        }ms both;}`;
      }
      const t = declBlock(n.style?.tablet);
      if (t || n.hidden?.tablet) tablet += `${c}{${t}${n.hidden?.tablet ? "display:none!important;" : ""}}`;
      const m = declBlock(n.style?.mobile);
      if (m || n.hidden?.mobile) mobile += `${c}{${m}${n.hidden?.mobile ? "display:none!important;" : ""}}`;
      if (n.advanced?.css) base += n.advanced.css.replace(/&/g, c);
      if (n.children) walk(n.children);
    }
  };
  walk(nodes);
  return [
    KEYFRAMES,
    base,
    tablet ? `@media (max-width:1024px){${tablet}}` : "",
    mobile ? `@media (max-width:640px){${mobile}}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

const KEYFRAMES = `
@keyframes bn-fade{from{opacity:0}to{opacity:1}}
@keyframes bn-slide-up{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
@keyframes bn-slide-left{from{opacity:0;transform:translateX(24px)}to{opacity:1;transform:none}}
@keyframes bn-zoom{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}
`;

export const ANIMATIONS = [
  { value: "none", label: "None" },
  { value: "fade", label: "Fade in" },
  { value: "slide-up", label: "Slide up" },
  { value: "slide-left", label: "Slide left" },
  { value: "zoom", label: "Zoom in" },
];
