import React, { useMemo, useState } from "react";
import { usePages } from "@/hooks/usePages";
import { useBuilder, usePageVersions, type DraftSection } from "@/hooks/useBuilder";
import { SECTION_REGISTRY, SECTION_TYPES } from "@/lib/pageSections";
import { NodeTree } from "@/components/sections/BlocksSection";
import {
  PALETTE, defaultNode, findNode, updateNode, removeNode, cloneNode, insertNode,
  isDescendant, canHaveChildren, ANIMATIONS,
  type BuilderNode, type Breakpoint,
} from "@/lib/builderNodes";
import {
  Monitor, Tablet, Smartphone, Undo2, Redo2, Save, UploadCloud, Trash2, Copy,
  Eye, EyeOff, ChevronUp, ChevronDown, Plus, History,
} from "lucide-react";

const DEVICES: { key: Breakpoint; label: string; width: number; icon: React.ReactNode }[] = [
  { key: "base", label: "Desktop", width: 1280, icon: <Monitor size={15} /> },
  { key: "tablet", label: "Tablet", width: 900, icon: <Tablet size={15} /> },
  { key: "mobile", label: "Mobile", width: 420, icon: <Smartphone size={15} /> },
];

const uidSection = () => `new-${Math.random().toString(36).slice(2, 10)}`;

const field = "builder-field w-full px-2.5 py-2 text-xs rounded focus:outline-none";
const lbl = "builder-label block text-[10px] uppercase mb-1";

const AdminWebsiteBuilder = () => {
  const { data: pages = [] } = usePages();
  const [pageId, setPageId] = useState<string | undefined>();
  const activePageId = pageId ?? pages[0]?.id;
  const page = pages.find((p) => p.id === activePageId);

  const builder = useBuilder(activePageId);
  const { versions, refresh: refreshVersions, restore } = usePageVersions(activePageId);

  const [device, setDevice] = useState<Breakpoint>("base");
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [showVersions, setShowVersions] = useState(false);

  const sections = builder.sections;
  const selectedSection = sections.find((s) => s.id === selectedSectionId) || null;
  const blockNodes: BuilderNode[] = useMemo(
    () => (selectedSection?.section_type === "blocks" && Array.isArray(selectedSection.data?.nodes)
      ? selectedSection.data.nodes
      : []),
    [selectedSection],
  );
  const selectedNode = selectedNodeId ? findNode(blockNodes, selectedNodeId) : null;

  /* ---------------- section ops ---------------- */

  const patchSection = (id: string, patch: Partial<DraftSection>) =>
    builder.setSections((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  const setNodes = (nodes: BuilderNode[]) => {
    if (!selectedSection) return;
    patchSection(selectedSection.id, { data: { ...(selectedSection.data || {}), nodes } });
  };

  const addSection = (type: string) => {
    const def = SECTION_REGISTRY[type];
    const s: DraftSection = {
      id: uidSection(),
      page_id: activePageId ?? "",
      live_section_id: null,
      section_type: type,
      position: sections.length,
      visible: true,
      data: JSON.parse(JSON.stringify(def?.defaultData ?? {})),
    };
    builder.setSections((prev) => [...prev, s]);
    setSelectedSectionId(s.id);
    setSelectedNodeId(null);
  };

  const moveSection = (id: string, dir: -1 | 1) =>
    builder.setSections((prev) => {
      const i = prev.findIndex((s) => s.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next.map((s, k) => ({ ...s, position: k }));
    });

  const deleteSection = (id: string) => {
    builder.setSections((prev) => prev.filter((s) => s.id !== id));
    if (selectedSectionId === id) { setSelectedSectionId(null); setSelectedNodeId(null); }
  };

  /* ---------------- node ops ---------------- */

  const addNode = (type: any) => {
    if (!selectedSection || selectedSection.section_type !== "blocks") return;
    const node = defaultNode(type);
    const parent = selectedNode && canHaveChildren(selectedNode.type) ? selectedNode.id : null;
    const index = parent
      ? (findNode(blockNodes, parent)?.children?.length ?? 0)
      : blockNodes.length;
    setNodes(insertNode(blockNodes, parent, index, node));
    setSelectedNodeId(node.id);
  };

  const patchNode = (id: string, patch: (n: BuilderNode) => BuilderNode) =>
    setNodes(updateNode(blockNodes, id, patch));

  const setProp = (key: string, value: any) =>
    selectedNode && patchNode(selectedNode.id, (n) => ({ ...n, props: { ...n.props, [key]: value } }));

  const setStyle = (key: string, value: string) =>
    selectedNode && patchNode(selectedNode.id, (n) => ({
      ...n,
      style: { ...n.style, [device]: { ...(n.style?.[device] || {}), [key]: value } },
    }));

  const styleVal = (key: string) => String(selectedNode?.style?.[device]?.[key] ?? "");

  const duplicateNode = () => {
    if (!selectedNode) return;
    const copy = cloneNode(selectedNode);
    setNodes([...blockNodes, copy]);
    setSelectedNodeId(copy.id);
  };

  const deleteNode = () => {
    if (!selectedNode) return;
    setNodes(removeNode(blockNodes, selectedNode.id));
    setSelectedNodeId(null);
  };

  const onDropNode = (targetId: string | null, position: "before" | "after" | "inside", e: React.DragEvent) => {
    const paletteType = e.dataTransfer.getData("builder/palette");
    const movingId = e.dataTransfer.getData("builder/node");
    let tree = blockNodes;
    let node: BuilderNode | null = null;

    if (paletteType) node = defaultNode(paletteType as any);
    else if (movingId) {
      const found = findNode(tree, movingId);
      if (!found) return;
      if (targetId && isDescendant(found, targetId)) return;
      node = found;
      tree = removeNode(tree, movingId);
    }
    if (!node) return;

    if (!targetId) {
      setNodes([...tree, node]);
    } else if (position === "inside" && canHaveChildren(findNode(tree, targetId)?.type as any)) {
      const droppedNode = node;
      tree = updateNode(tree, targetId, (n) => ({ ...n, children: [...(n.children || []), droppedNode] }));
      setNodes(tree);
    } else {
      const insertRelative = (list: BuilderNode[]): BuilderNode[] => {
        const i = list.findIndex((n) => n.id === targetId);
        if (i >= 0) {
          const next = [...list];
          next.splice(position === "before" ? i : i + 1, 0, node);
          return next;
        }
        return list.map((n) => (n.children ? { ...n, children: insertRelative(n.children) } : n));
      };
      setNodes(insertRelative(tree));
    }
    setSelectedNodeId(node.id);
  };

  const activeDevice = DEVICES.find((d) => d.key === device) ?? DEVICES[0];
  const deviceWidth = activeDevice.width;

  /* ---------------- render ---------------- */

  if (!pages.length) return <p className="text-sm text-muted-foreground">No pages yet. Create one in the Pages tab.</p>;

  return (
    <div className="builder-workspace">
      {/* Toolbar */}
      <div className="builder-toolbar flex flex-wrap items-center gap-2 px-3 py-2">
        <div className="builder-brand mr-1 flex items-center gap-2">
          <span className="builder-brand-mark" aria-hidden="true" />
          <span className="text-xs font-semibold">Studio</span>
        </div>
        <select
          value={activePageId}
          onChange={(e) => { setPageId(e.target.value); setSelectedSectionId(null); setSelectedNodeId(null); }}
          className={`${field} builder-page-select w-auto min-w-[190px]`}
        >
          {pages.map((p) => (
            <option key={p.id} value={p.id}>{p.title} — /{p.slug}</option>
          ))}
        </select>

        <div className="builder-device-switch flex items-center overflow-hidden">
          {DEVICES.map((d) => (
            <button
              key={d.key}
              onClick={() => setDevice(d.key)}
              title={d.label}
              aria-label={`${d.label} preview`}
              className={`builder-icon-button px-2.5 py-1.5 ${device === d.key ? "is-active" : ""}`}
            >
              {d.icon}
            </button>
          ))}
        </div>

        <button onClick={builder.undo} disabled={!builder.canUndo} title="Undo" aria-label="Undo"
          className="builder-icon-button p-2 disabled:opacity-40"><Undo2 size={15} /></button>
        <button onClick={builder.redo} disabled={!builder.canRedo} title="Redo" aria-label="Redo"
          className="builder-icon-button p-2 disabled:opacity-40"><Redo2 size={15} /></button>

        <div className="ml-auto flex items-center gap-2">
          <span className={`builder-save-state text-[11px] ${builder.dirty ? "is-dirty" : ""}`}>
            {builder.saving ? "Saving…" : builder.dirty ? "Unsaved changes" : builder.lastSavedAt ? `Saved ${builder.lastSavedAt.toLocaleTimeString()}` : "Draft"}
          </span>
          <button onClick={() => setShowVersions((v) => !v)}
            className={`builder-secondary-button flex items-center gap-1.5 px-3 py-1.5 text-xs ${showVersions ? "is-active" : ""}`}>
            <History size={14} /> Versions
          </button>
          <button onClick={() => builder.save()}
            className="builder-secondary-button flex items-center gap-1.5 px-3 py-1.5 text-xs">
            <Save size={14} /> Save draft
          </button>
          <button
            onClick={async () => { await builder.publish(`Published ${new Date().toLocaleString()}`); refreshVersions(); }}
            className="builder-primary-button flex items-center gap-1.5 px-3 py-1.5 text-xs">
            <UploadCloud size={14} /> Publish
          </button>
        </div>
      </div>

      {showVersions && (
        <div className="builder-versions p-3 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Version history</p>
            <button onClick={builder.discard} className="text-[11px] text-muted-foreground hover:text-foreground underline">
              Discard draft & reload live
            </button>
          </div>
          {versions.length === 0 && <p className="text-xs text-muted-foreground">No snapshots yet — publishing creates one.</p>}
          {versions.map((v) => (
            <div key={v.id} className="flex items-center gap-2 text-xs">
              <span className="flex-1 truncate">{v.label}</span>
              <span className="text-muted-foreground">{new Date(v.created_at).toLocaleString()}</span>
              <button
                onClick={async () => { await restore(v.id); await builder.reload(); }}
                className="px-2 py-1 border border-border rounded hover:bg-secondary">Restore</button>
            </div>
          ))}
        </div>
      )}

      {/* Three panes */}
      <div className="builder-panes">
        {/* LEFT — sections + palette */}
        <div className="builder-pane builder-left-pane overflow-y-auto">
          <div className="builder-pane-header"><span>Layers</span><span className="builder-count">{sections.length}</span></div>
          <div className="p-2">
            <div className="space-y-1">
              {sections.map((s) => (
                <div
                  key={s.id}
                  className={`builder-layer-row flex items-center gap-1 px-2 py-2 text-xs cursor-pointer ${
                    selectedSectionId === s.id ? "is-active" : ""
                  }`}
                  onClick={() => { setSelectedSectionId(s.id); setSelectedNodeId(null); }}
                >
                  <span className="flex-1 truncate">{SECTION_REGISTRY[s.section_type]?.label || s.section_type}</span>
                  <button aria-label="Toggle section visibility" onClick={(e) => { e.stopPropagation(); patchSection(s.id, { visible: !s.visible }); }} title="Toggle visibility">
                    {s.visible ? <Eye size={12} /> : <EyeOff size={12} className="opacity-50" />}
                  </button>
                  <button aria-label="Move section up" onClick={(e) => { e.stopPropagation(); moveSection(s.id, -1); }}><ChevronUp size={12} /></button>
                  <button aria-label="Move section down" onClick={(e) => { e.stopPropagation(); moveSection(s.id, 1); }}><ChevronDown size={12} /></button>
                  <button aria-label="Delete section" onClick={(e) => { e.stopPropagation(); deleteSection(s.id); }}><Trash2 size={12} /></button>
                </div>
              ))}
              {sections.length === 0 && <p className="text-[11px] text-muted-foreground">No sections yet.</p>}
            </div>
            <select
              className={`${field} mt-2`}
              value=""
              onChange={(e) => e.target.value && addSection(e.target.value)}
            >
              <option value="">+ Add section…</option>
              {SECTION_TYPES.map((t) => (
                <option key={t.type} value={t.type}>{t.label}</option>
              ))}
            </select>
          </div>

          {selectedSection?.section_type === "blocks" && (
            <div className="builder-components border-t mt-3 pt-1">
              <div className="builder-pane-header -mx-2 mb-2"><span>Components</span><Plus size={13} /></div>
              {["Layout", "Content", "Media", "Advanced"].map((g) => (
                <div key={g} className="mb-2">
                  <p className="text-[10px] text-muted-foreground/70 mb-1">{g}</p>
                  <div className="grid grid-cols-2 gap-1">
                    {PALETTE.filter((p) => p.group === g).map((p) => (
                      <button
                        key={p.type}
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData("builder/palette", p.type)}
                        onClick={() => addNode(p.type)}
                        className="builder-component-tile px-2 py-1.5 text-[11px] text-left truncate"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* CENTER — canvas */}
        <div className="builder-stage overflow-auto">
          <div className="builder-stage-bar">
            <div className="builder-browser-dots" aria-hidden="true"><i /><i /><i /></div>
            <span className="truncate">/{page?.slug ?? "preview"}</span>
            <span>{deviceWidth}px</span>
          </div>
          <div className="builder-stage-scroll">
          {builder.loading ? (
            <p className="text-xs text-muted-foreground p-6">Loading…</p>
          ) : (
            <div
              className="builder-canvas mx-auto bg-white text-black transition-[width] duration-200"
              style={{ width: Math.min(deviceWidth, 1600) }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => selectedSection?.section_type === "blocks" && onDropNode(null, "after", e)}
            >
              {sections.filter((s) => s.visible).map((s) => {
                const def = SECTION_REGISTRY[s.section_type];
                const isActive = s.id === selectedSectionId;
                if (!def) return null;
                const Comp = def.component;
                return (
                  <div
                    key={s.id}
                    onClick={() => setSelectedSectionId(s.id)}
                    className={isActive ? "builder-selected-section" : ""}
                  >
                    {s.section_type === "blocks" && isActive ? (
                      <NodeTree
                        nodes={blockNodes}
                        editor={{
                          selectedId: selectedNodeId,
                          onSelect: setSelectedNodeId,
                          onDropNode,
                          onDragStartNode: (id, e) => e.dataTransfer.setData("builder/node", id),
                        }}
                      />
                    ) : (
                      <div className={isActive ? "" : "pointer-events-none"}>
                        <Comp data={s.data || {}} />
                      </div>
                    )}
                  </div>
                );
              })}
              {sections.length === 0 && (
                <div className="p-16 text-center text-xs text-neutral-400">Add a section to start building.</div>
              )}
            </div>
          )}
          </div>
        </div>

        {/* RIGHT — inspector */}
        <div className="builder-pane builder-inspector overflow-y-auto">
          <div className="builder-pane-header sticky top-0 z-10"><span>Inspector</span><span>{activeDevice.label}</span></div>
          <div className="p-3 space-y-4">

          {!selectedSection && <p className="text-xs text-muted-foreground">Select a section on the canvas.</p>}

          {selectedSection && selectedSection.section_type !== "blocks" && (
            <SectionFields
              section={selectedSection}
              onChange={(data) => patchSection(selectedSection.id, { data })}
            />
          )}

          {selectedSection?.section_type === "blocks" && !selectedNode && (
            <p className="text-xs text-muted-foreground">Select or drop an element to edit its content and styles.</p>
          )}

          {selectedNode && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium capitalize flex-1">{selectedNode.type}</span>
                <button onClick={duplicateNode} title="Duplicate" aria-label="Duplicate element" className="builder-icon-button p-1.5"><Copy size={12} /></button>
                <button onClick={deleteNode} title="Delete" aria-label="Delete element" className="builder-icon-button p-1.5"><Trash2 size={12} /></button>
              </div>

              <NodeProps node={selectedNode} setProp={setProp} />

              <div className="pt-2 border-t border-border space-y-2">
                <p className={lbl}>Layout & spacing</p>
                {[
                  ["padding", "Padding"], ["margin", "Margin"], ["width", "Width"],
                  ["maxWidth", "Max width"], ["height", "Height"], ["gap", "Gap"],
                ].map(([k, l]) => (
                  <div key={k}>
                    <label className={lbl}>{l}</label>
                    <input className={field} value={styleVal(k)} onChange={(e) => setStyle(k, e.target.value)} />
                  </div>
                ))}
                <div>
                  <label className={lbl}>Grid columns</label>
                  <input className={field} placeholder="repeat(3, 1fr)" value={styleVal("gridTemplateColumns")}
                    onChange={(e) => setStyle("gridTemplateColumns", e.target.value)} />
                </div>
              </div>

              <div className="pt-2 border-t border-border space-y-2">
                <p className={lbl}>Typography</p>
                <div className="grid grid-cols-2 gap-2">
                  <div><label className={lbl}>Size</label><input className={field} value={styleVal("fontSize")} onChange={(e) => setStyle("fontSize", e.target.value)} /></div>
                  <div><label className={lbl}>Weight</label><input className={field} value={styleVal("fontWeight")} onChange={(e) => setStyle("fontWeight", e.target.value)} /></div>
                  <div><label className={lbl}>Line height</label><input className={field} value={styleVal("lineHeight")} onChange={(e) => setStyle("lineHeight", e.target.value)} /></div>
                  <div><label className={lbl}>Letter spacing</label><input className={field} value={styleVal("letterSpacing")} onChange={(e) => setStyle("letterSpacing", e.target.value)} /></div>
                </div>
                <div>
                  <label className={lbl}>Font family</label>
                  <input className={field} value={styleVal("fontFamily")} onChange={(e) => setStyle("fontFamily", e.target.value)} />
                </div>
                <div>
                  <label className={lbl}>Text align</label>
                  <select className={field} value={styleVal("textAlign")} onChange={(e) => setStyle("textAlign", e.target.value)}>
                    <option value="">—</option><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-border space-y-2">
                <p className={lbl}>Colors & borders</p>
                <div><label className={lbl}>Text color</label><input className={field} value={styleVal("color")} onChange={(e) => setStyle("color", e.target.value)} /></div>
                <div><label className={lbl}>Background</label><input className={field} value={styleVal("background")} onChange={(e) => setStyle("background", e.target.value)} /></div>
                <div><label className={lbl}>Border</label><input className={field} value={styleVal("border")} onChange={(e) => setStyle("border", e.target.value)} /></div>
                <div><label className={lbl}>Radius</label><input className={field} value={styleVal("borderRadius")} onChange={(e) => setStyle("borderRadius", e.target.value)} /></div>
                <div><label className={lbl}>Shadow</label><input className={field} value={styleVal("boxShadow")} onChange={(e) => setStyle("boxShadow", e.target.value)} /></div>
              </div>

              <div className="pt-2 border-t border-border space-y-2">
                <p className={lbl}>Animation</p>
                <select className={field} value={selectedNode.animation?.name || "none"}
                  onChange={(e) => patchNode(selectedNode.id, (n) => ({ ...n, animation: { ...n.animation, name: e.target.value } }))}>
                  {ANIMATIONS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <div><label className={lbl}>Duration (ms)</label>
                    <input className={field} type="number" value={selectedNode.animation?.duration ?? 600}
                      onChange={(e) => patchNode(selectedNode.id, (n) => ({ ...n, animation: { ...n.animation, duration: Number(e.target.value) } }))} /></div>
                  <div><label className={lbl}>Delay (ms)</label>
                    <input className={field} type="number" value={selectedNode.animation?.delay ?? 0}
                      onChange={(e) => patchNode(selectedNode.id, (n) => ({ ...n, animation: { ...n.animation, delay: Number(e.target.value) } }))} /></div>
                </div>
              </div>

              <div className="pt-2 border-t border-border space-y-2">
                <p className={lbl}>Visibility</p>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={!!selectedNode.hidden?.tablet}
                    onChange={(e) => patchNode(selectedNode.id, (n) => ({ ...n, hidden: { ...n.hidden, tablet: e.target.checked } }))} />
                  Hide on tablet
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={!!selectedNode.hidden?.mobile}
                    onChange={(e) => patchNode(selectedNode.id, (n) => ({ ...n, hidden: { ...n.hidden, mobile: e.target.checked } }))} />
                  Hide on mobile
                </label>
              </div>

              <div className="pt-2 border-t border-border space-y-2">
                <p className={lbl}>Advanced</p>
                <div><label className={lbl}>CSS classes</label>
                  <input className={field} value={selectedNode.advanced?.className || ""}
                    onChange={(e) => patchNode(selectedNode.id, (n) => ({ ...n, advanced: { ...n.advanced, className: e.target.value } }))} /></div>
                <div><label className={lbl}>DOM id</label>
                  <input className={field} value={selectedNode.advanced?.domId || ""}
                    onChange={(e) => patchNode(selectedNode.id, (n) => ({ ...n, advanced: { ...n.advanced, domId: e.target.value } }))} /></div>
                <div><label className={lbl}>Custom CSS (& = this element)</label>
                  <textarea rows={3} className={field} value={selectedNode.advanced?.css || ""}
                    onChange={(e) => patchNode(selectedNode.id, (n) => ({ ...n, advanced: { ...n.advanced, css: e.target.value } }))} /></div>
              </div>
            </div>
          )}
          </div>
        </div>
      </div>

      {page && (
        <div className="builder-statusbar">
          <span className="flex items-center gap-1.5"><i /> Draft connected</span>
          <span>Editing /{page.slug} · Publish to make changes live</span>
        </div>
      )}
    </div>
  );
};

/* ---------- element content props ---------- */
const NodeProps = ({ node, setProp }: { node: BuilderNode; setProp: (k: string, v: any) => void }) => {
  const t = node.type;
  return (
    <div className="space-y-2">
      {(t === "heading" || t === "text" || t === "button" || t === "link") && (
        <div><label className={lbl}>Text</label>
          <textarea rows={2} className={field} value={node.props.text || ""} onChange={(e) => setProp("text", e.target.value)} /></div>
      )}
      {t === "heading" && (
        <div><label className={lbl}>Level</label>
          <select className={field} value={node.props.level || "h2"} onChange={(e) => setProp("level", e.target.value)}>
            {["h1", "h2", "h3", "h4", "h5", "h6"].map((h) => <option key={h} value={h}>{h.toUpperCase()}</option>)}
          </select></div>
      )}
      {(t === "button" || t === "link") && (
        <>
          <div><label className={lbl}>Link</label><input className={field} value={node.props.href || ""} onChange={(e) => setProp("href", e.target.value)} /></div>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={!!node.props.newTab} onChange={(e) => setProp("newTab", e.target.checked)} /> Open in new tab
          </label>
        </>
      )}
      {t === "image" && (
        <>
          <div><label className={lbl}>Image URL</label><input className={field} value={node.props.src || ""} onChange={(e) => setProp("src", e.target.value)} /></div>
          <div><label className={lbl}>Alt text</label><input className={field} value={node.props.alt || ""} onChange={(e) => setProp("alt", e.target.value)} /></div>
        </>
      )}
      {t === "video" && (
        <div><label className={lbl}>Video URL (YouTube / Vimeo / .mp4)</label>
          <input className={field} value={node.props.url || ""} onChange={(e) => setProp("url", e.target.value)} /></div>
      )}
      {t === "icon" && (
        <div><label className={lbl}>Glyph</label><input className={field} value={node.props.glyph || ""} onChange={(e) => setProp("glyph", e.target.value)} /></div>
      )}
      {t === "gallery" && (
        <>
          <div><label className={lbl}>Columns</label>
            <input type="number" className={field} value={node.props.columns || 3} onChange={(e) => setProp("columns", Number(e.target.value))} /></div>
          <div><label className={lbl}>Image URLs (one per line)</label>
            <textarea rows={4} className={field}
              value={(node.props.images || []).map((i: any) => i.src).join("\n")}
              onChange={(e) => setProp("images", e.target.value.split("\n").filter(Boolean).map((src) => ({ src })))} /></div>
        </>
      )}
      {t === "social" && (
        <div><label className={lbl}>Links (Label|URL per line)</label>
          <textarea rows={3} className={field}
            value={(node.props.items || []).map((i: any) => `${i.label}|${i.href}`).join("\n")}
            onChange={(e) => setProp("items", e.target.value.split("\n").filter(Boolean).map((r) => {
              const [label, href] = r.split("|");
              return { label: label?.trim(), href: href?.trim() };
            }))} /></div>
      )}
      {t === "form" && (
        <>
          <div><label className={lbl}>Fields (one per line)</label>
            <textarea rows={3} className={field} value={(node.props.fields || []).join("\n")}
              onChange={(e) => setProp("fields", e.target.value.split("\n").filter(Boolean))} /></div>
          <div><label className={lbl}>Submit label</label>
            <input className={field} value={node.props.submitLabel || ""} onChange={(e) => setProp("submitLabel", e.target.value)} /></div>
        </>
      )}
      {t === "html" && (
        <div><label className={lbl}>HTML</label>
          <textarea rows={5} className={field} value={node.props.html || ""} onChange={(e) => setProp("html", e.target.value)} /></div>
      )}
    </div>
  );
};

/* ---------- registry-driven fields for non-block sections ---------- */
const SectionFields = ({ section, onChange }: { section: DraftSection; onChange: (data: any) => void }) => {
  const def = SECTION_REGISTRY[section.section_type];
  const data = section.data || {};
  if (!def) return null;
  if (!def.fields.length) return <p className="text-xs text-muted-foreground">{def.description}</p>;
  const set = (k: string, v: any) => onChange({ ...data, [k]: v });

  return (
    <div className="space-y-2">
      {def.fields.map((f: any) => (
        <div key={f.key}>
          <label className={lbl}>{f.label}</label>
          {f.type === "textarea" ? (
            <textarea rows={3} className={field} value={data[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} />
          ) : f.type === "boolean" ? (
            <input type="checkbox" checked={!!data[f.key]} onChange={(e) => set(f.key, e.target.checked)} />
          ) : f.type === "select" ? (
            <select className={field} value={data[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)}>
              <option value="">—</option>
              {f.options.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ) : f.type === "number" ? (
            <input type="number" className={field} value={data[f.key] ?? ""} onChange={(e) => set(f.key, Number(e.target.value))} />
          ) : f.type === "list" ? (
            <p className="text-[11px] text-muted-foreground">Edit this list in the Pages tab.</p>
          ) : (
            <input className={field} value={data[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} />
          )}
        </div>
      ))}
    </div>
  );
};

export default AdminWebsiteBuilder;
