import React from "react";
import { compileCss, nodeClass, type BuilderNode } from "@/lib/builderNodes";
import { extractYoutubeId, youtubeEmbedUrl } from "@/lib/youtube";

export type EditorHooks = {
  selectedId?: string | null;
  hoverId?: string | null;
  onSelect?: (id: string) => void;
  onHover?: (id: string | null) => void;
  /** Called when something is dropped on a node. */
  onDropNode?: (targetId: string | null, position: "before" | "after" | "inside", e: React.DragEvent) => void;
  onDragStartNode?: (id: string, e: React.DragEvent) => void;
};

const isEmbeddable = (url: string) => /youtu\.?be|vimeo/i.test(url);

function videoSrc(url: string): string {
  const id = extractYoutubeId(url);
  if (id) return youtubeEmbedUrl(id);
  const vim = url.match(/vimeo\.com\/(\d+)/);
  if (vim) return `https://player.vimeo.com/video/${vim[1]}`;
  return url;
}

export function RenderNode({ node, editor }: { node: BuilderNode; editor?: EditorHooks }) {
  const cls = [nodeClass(node.id), node.advanced?.className].filter(Boolean).join(" ");
  const selected = editor?.selectedId === node.id;
  const editorClass = editor
    ? `${selected ? "outline outline-2 outline-[#2563eb]" : "hover:outline hover:outline-1 hover:outline-[#93c5fd]"} outline-offset-[-1px]`
    : "";

  const common: any = {
    className: `${cls} ${editorClass}`.trim(),
    id: node.advanced?.domId || undefined,
  };

  if (editor) {
    common.draggable = true;
    common.onDragStart = (e: React.DragEvent) => {
      e.stopPropagation();
      editor.onDragStartNode?.(node.id, e);
    };
    common.onDragOver = (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };
    common.onDrop = (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const rel = (e.clientY - rect.top) / Math.max(rect.height, 1);
      const pos = rel < 0.25 ? "before" : rel > 0.75 ? "after" : "inside";
      editor.onDropNode?.(node.id, pos, e);
    };
    common.onClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      editor.onSelect?.(node.id);
    };
  }

  const kids = (node.children || []).map((c) => (
    <RenderNode key={c.id} node={c} editor={editor} />
  ));

  switch (node.type) {
    case "section":
    case "container":
    case "grid":
    case "flex":
    case "card":
      return <div {...common}>{kids.length ? kids : editor ? <EmptyHint /> : null}</div>;
    case "form":
      return (
        <form {...common} onSubmit={(e) => e.preventDefault()}>
          {(node.props.fields || []).map((f: string, i: number) => (
            <input
              key={i}
              placeholder={f}
              className="w-full px-3 py-2 border border-border rounded bg-transparent"
            />
          ))}
          <button type="submit" className="px-4 py-2 rounded bg-foreground text-background">
            {node.props.submitLabel || "Send"}
          </button>
          {kids}
        </form>
      );
    case "heading": {
      const Tag = (node.props.level || "h2") as any;
      return <Tag {...common}>{node.props.text}</Tag>;
    }
    case "text":
      return <p {...common}>{node.props.text}</p>;
    case "button":
    case "link": {
      if (editor) return <span {...common}>{node.props.text}</span>;
      return (
        <a
          {...common}
          href={node.props.href || "#"}
          target={node.props.newTab ? "_blank" : undefined}
          rel={node.props.newTab ? "noreferrer" : undefined}
        >
          {node.props.text}
        </a>
      );
    }
    case "icon":
      return <span {...common}>{node.props.glyph || "★"}</span>;
    case "social":
      return (
        <div {...common}>
          {(node.props.items || []).map((it: any, i: number) =>
            editor ? (
              <span key={i}>{it.label}</span>
            ) : (
              <a key={i} href={it.href} target="_blank" rel="noreferrer">
                {it.label}
              </a>
            ),
          )}
        </div>
      );
    case "image":
      return (
        <img
          {...common}
          src={node.props.src || "/placeholder.svg"}
          alt={node.props.alt || ""}
          loading={node.props.loading || "lazy"}
          decoding="async"
        />
      );
    case "video": {
      const url = node.props.url || "";
      if (!url) return <div {...common} style={{ background: "#00000010" }} />;
      return isEmbeddable(url) ? (
        <iframe
          {...common}
          src={videoSrc(url)}
          title={node.props.title || "Video"}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
          allowFullScreen
          loading="lazy"
        />
      ) : (
        <video {...common} src={url} controls playsInline />
      );
    }
    case "gallery":
      return (
        <div
          {...common}
          style={{ gridTemplateColumns: `repeat(${node.props.columns || 3}, 1fr)` }}
        >
          {(node.props.images || []).map((im: any, i: number) => (
            <img key={i} src={im.src} alt={im.alt || ""} loading="lazy" decoding="async" />
          ))}
        </div>
      );
    case "divider":
      return <div {...common} />;
    case "spacer":
      return <div {...common} />;
    case "html":
      return <div {...common} dangerouslySetInnerHTML={{ __html: node.props.html || "" }} />;
    default:
      return null;
  }
}

const EmptyHint = () => (
  <div className="min-h-[56px] flex items-center justify-center text-[11px] text-neutral-400 border border-dashed border-neutral-300 rounded">
    Drop elements here
  </div>
);

export function NodeTree({
  nodes,
  editor,
}: {
  nodes: BuilderNode[];
  editor?: EditorHooks;
}) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: compileCss(nodes) }} />
      {nodes.map((n) => (
        <RenderNode key={n.id} node={n} editor={editor} />
      ))}
    </>
  );
}

/** Public section renderer for the `blocks` section type. */
const BlocksSection = ({ data }: { data: any }) => {
  const nodes: BuilderNode[] = Array.isArray(data?.nodes) ? data.nodes : [];
  if (!nodes.length) return null;
  return <NodeTree nodes={nodes} />;
};

export default BlocksSection;
