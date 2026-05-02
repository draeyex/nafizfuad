import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Plus, Trash2, Upload, ArrowUp, ArrowDown, Save, Eye } from "lucide-react";
import DeleteConfirmDialog from "@/components/DeleteConfirmDialog";

type Block = {
  id: string;
  position: number;
  kind: "paragraph" | "heading" | "button" | "spacer";
  content: string;
  link: string;
  font_family: string;
  font_size: string;
  font_weight: string;
  text_color: string;
  text_align: string;
  italic: boolean;
  underline: boolean;
  uppercase: boolean;
  letter_spacing: string;
  line_height: string;
  margin_bottom: string;
};

type Cfg = {
  id: string;
  image_url: string;
  image_alt: string;
  image_grayscale: boolean;
};

const FONT_FAMILIES = [
  { v: "sans", l: "Sans (default)" },
  { v: "display", l: "Display (serif)" },
  { v: "serif", l: "Serif" },
  { v: "mono", l: "Mono" },
];
const FONT_SIZES = ["text-xs","text-sm","text-base","text-lg","text-xl","text-2xl","text-3xl","text-4xl","text-5xl","text-6xl"];
const FONT_WEIGHTS = ["font-thin","font-light","font-normal","font-medium","font-semibold","font-bold","font-extrabold","font-black"];
const TEXT_COLORS = [
  { v: "text-foreground", l: "Foreground" },
  { v: "text-muted-foreground", l: "Muted" },
  { v: "text-accent", l: "Accent" },
  { v: "text-primary", l: "Primary" },
  { v: "text-destructive", l: "Destructive" },
];
const TEXT_ALIGNS = ["text-left","text-center","text-right","text-justify"];
const TRACKING = ["tracking-tighter","tracking-tight","tracking-normal","tracking-wide","tracking-wider","tracking-widest"];
const LEADING = ["leading-none","leading-tight","leading-snug","leading-normal","leading-relaxed","leading-loose"];
const MARGINS = ["mb-0","mb-1","mb-2","mb-3","mb-4","mb-6","mb-8","mb-10","mb-12","mb-16"];
const KINDS = [
  { v: "paragraph", l: "Paragraph" },
  { v: "heading", l: "Heading" },
  { v: "button", l: "Button (link)" },
  { v: "spacer", l: "Spacer" },
];

const inputCls = "w-full px-2 py-1.5 bg-transparent border border-border rounded text-sm text-foreground focus:border-accent focus:outline-none";
const labelCls = "block text-[10px] text-muted-foreground mb-1 uppercase tracking-wider";

const AboutAdmin = () => {
  const [cfg, setCfg] = useState<Cfg | null>(null);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingCfg, setSavingCfg] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; id?: string }>({ open: false });

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const [cRes, bRes] = await Promise.all([
      supabase.from("about_section").select("*").maybeSingle(),
      supabase.from("about_blocks").select("*").order("position", { ascending: true }),
    ]);
    if (cRes.data) setCfg(cRes.data as Cfg);
    if (bRes.data) setBlocks(bRes.data as Block[]);
    setLoading(false);
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const saveCfg = async () => {
    if (!cfg) return;
    setSavingCfg(true);
    const { error } = await supabase
      .from("about_section")
      .update({
        image_url: cfg.image_url,
        image_alt: cfg.image_alt,
        image_grayscale: cfg.image_grayscale,
        updated_at: new Date().toISOString(),
      })
      .eq("id", cfg.id);
    setSavingCfg(false);
    if (error) toast({ title: "Save failed", description: error.message, variant: "destructive" });
    else toast({ title: "Image settings saved" });
  };

  const uploadImage = async (file: File) => {
    if (!cfg) return;
    setUploading(true);
    const ext = file.name.split(".").pop() || "jpg";
    const path = `about-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("about-images").upload(path, file, { upsert: false });
    if (upErr) { setUploading(false); toast({ title: "Upload failed", description: upErr.message, variant: "destructive" }); return; }
    const { data } = supabase.storage.from("about-images").getPublicUrl(path);
    setCfg({ ...cfg, image_url: data.publicUrl });
    setUploading(false);
    toast({ title: "Image uploaded — remember to Save" });
  };

  const addBlock = async (kind: Block["kind"]) => {
    const maxPos = blocks.reduce((m, b) => Math.max(m, b.position), 0);
    const defaults: Partial<Block> =
      kind === "heading"   ? { font_family: "display", font_size: "text-3xl", font_weight: "font-bold", text_color: "text-foreground", line_height: "leading-tight", margin_bottom: "mb-2" }
    : kind === "button"    ? { content: "Click here", link: "/", font_family: "sans", font_size: "text-sm", font_weight: "font-normal", text_color: "text-foreground", margin_bottom: "mb-0" }
    : kind === "spacer"    ? { content: "", margin_bottom: "mb-8" }
    :                        { font_family: "sans", font_size: "text-sm", font_weight: "font-normal", text_color: "text-muted-foreground", line_height: "leading-relaxed", margin_bottom: "mb-4" };
    const { data, error } = await supabase.from("about_blocks").insert({
      position: maxPos + 10, kind, content: kind === "spacer" ? "" : (defaults.content ?? "New text"),
      link: defaults.link ?? "",
      font_family: defaults.font_family ?? "sans",
      font_size: defaults.font_size ?? "text-sm",
      font_weight: defaults.font_weight ?? "font-normal",
      text_color: defaults.text_color ?? "text-muted-foreground",
      text_align: "text-left",
      italic: false, underline: false, uppercase: false,
      letter_spacing: "tracking-normal",
      line_height: defaults.line_height ?? "leading-relaxed",
      margin_bottom: defaults.margin_bottom ?? "mb-4",
    }).select().single();
    if (error) { toast({ title: "Add failed", description: error.message, variant: "destructive" }); return; }
    setBlocks((prev) => [...prev, data as Block].sort((a, b) => a.position - b.position));
  };

  const updateBlock = (id: string, patch: Partial<Block>) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const saveBlock = async (b: Block) => {
    const { error } = await supabase.from("about_blocks").update({
      position: b.position, kind: b.kind, content: b.content, link: b.link,
      font_family: b.font_family, font_size: b.font_size, font_weight: b.font_weight,
      text_color: b.text_color, text_align: b.text_align,
      italic: b.italic, underline: b.underline, uppercase: b.uppercase,
      letter_spacing: b.letter_spacing, line_height: b.line_height, margin_bottom: b.margin_bottom,
    }).eq("id", b.id);
    if (error) toast({ title: "Save failed", description: error.message, variant: "destructive" });
    else toast({ title: "Block saved" });
  };

  const deleteBlock = async (id: string) => {
    const { error } = await supabase.from("about_blocks").delete().eq("id", id);
    if (error) { toast({ title: "Delete failed", description: error.message, variant: "destructive" }); return; }
    setBlocks((prev) => prev.filter((b) => b.id !== id));
    toast({ title: "Block deleted" });
  };

  const move = async (id: string, dir: -1 | 1) => {
    const sorted = [...blocks].sort((a, b) => a.position - b.position);
    const idx = sorted.findIndex((b) => b.id === id);
    const swap = sorted[idx + dir];
    if (!swap) return;
    const a = sorted[idx], b = swap;
    const aPos = a.position, bPos = b.position;
    await Promise.all([
      supabase.from("about_blocks").update({ position: bPos }).eq("id", a.id),
      supabase.from("about_blocks").update({ position: aPos }).eq("id", b.id),
    ]);
    fetchAll();
  };

  if (loading || !cfg) return <p className="text-muted-foreground text-center py-16">Loading...</p>;

  return (
    <div className="space-y-8">
      {/* Image config */}
      <div className="border border-border rounded-lg p-5 bg-secondary/20">
        <h3 className="text-sm uppercase tracking-wider text-muted-foreground mb-4">Portrait Image</h3>
        <div className="grid md:grid-cols-[160px_1fr] gap-5">
          <div className="aspect-[3/4] bg-secondary rounded overflow-hidden">
            {cfg.image_url ? (
              <img src={cfg.image_url} alt="Portrait preview" className={`w-full h-full object-cover ${cfg.image_grayscale ? "grayscale" : ""}`} />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">No image</div>
            )}
          </div>
          <div className="space-y-3">
            <div>
              <label className={labelCls}>Image URL</label>
              <input className={inputCls} value={cfg.image_url} onChange={(e) => setCfg({ ...cfg, image_url: e.target.value })} placeholder="https://…" />
            </div>
            <div>
              <label className={labelCls}>Alt text</label>
              <input className={inputCls} value={cfg.image_alt} onChange={(e) => setCfg({ ...cfg, image_alt: e.target.value })} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={cfg.image_grayscale} onChange={(e) => setCfg({ ...cfg, image_grayscale: e.target.checked })} />
              Grayscale image
            </label>
            <div className="flex gap-2 flex-wrap">
              <label className="px-3 py-1.5 border border-border rounded text-xs uppercase tracking-wider cursor-pointer hover:bg-secondary transition-colors flex items-center gap-1.5">
                <Upload size={12} /> {uploading ? "Uploading…" : "Upload new"}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadImage(f); }} />
              </label>
              <button onClick={saveCfg} disabled={savingCfg} className="px-3 py-1.5 border border-border rounded text-xs uppercase tracking-wider hover:bg-accent hover:text-accent-foreground transition-colors flex items-center gap-1.5">
                <Save size={12} /> {savingCfg ? "Saving…" : "Save image"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Blocks */}
      <div>
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <h3 className="text-sm uppercase tracking-wider text-muted-foreground">Text & Buttons ({blocks.length})</h3>
          <div className="flex gap-2 flex-wrap">
            {KINDS.map((k) => (
              <button key={k.v} onClick={() => addBlock(k.v as Block["kind"])} className="px-3 py-1.5 border border-border rounded text-xs uppercase tracking-wider hover:bg-accent hover:text-accent-foreground transition-colors flex items-center gap-1.5">
                <Plus size={12} /> {k.l}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {blocks.map((b, i) => (
            <div key={b.id} className="border border-border rounded-lg p-4 bg-secondary/20">
              <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 border border-border rounded">{b.kind}</span>
                  <span className="text-[10px] text-muted-foreground">pos {b.position}</span>
                </div>
                <div className="flex gap-1">
                  <button title="Move up" disabled={i === 0} onClick={() => move(b.id, -1)} className="p-1.5 border border-border rounded disabled:opacity-30 hover:bg-secondary"><ArrowUp size={12} /></button>
                  <button title="Move down" disabled={i === blocks.length - 1} onClick={() => move(b.id, 1)} className="p-1.5 border border-border rounded disabled:opacity-30 hover:bg-secondary"><ArrowDown size={12} /></button>
                  <button title="Save" onClick={() => saveBlock(b)} className="p-1.5 border border-border rounded hover:bg-accent hover:text-accent-foreground"><Save size={12} /></button>
                  <button title="Delete" onClick={() => setDeleteDialog({ open: true, id: b.id })} className="p-1.5 border border-border rounded hover:bg-destructive hover:text-destructive-foreground"><Trash2 size={12} /></button>
                </div>
              </div>

              {b.kind !== "spacer" && (
                <div className="mb-3">
                  <label className={labelCls}>Content</label>
                  <textarea className={`${inputCls} min-h-[60px]`} value={b.content} onChange={(e) => updateBlock(b.id, { content: e.target.value })} />
                </div>
              )}

              {b.kind === "button" && (
                <div className="mb-3">
                  <label className={labelCls}>Link (path or URL)</label>
                  <input className={inputCls} value={b.link} onChange={(e) => updateBlock(b.id, { link: e.target.value })} placeholder="/projects or https://…" />
                </div>
              )}

              {b.kind !== "spacer" && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className={labelCls}>Font</label>
                    <select className={inputCls} value={b.font_family} onChange={(e) => updateBlock(b.id, { font_family: e.target.value })}>
                      {FONT_FAMILIES.map((f) => <option key={f.v} value={f.v}>{f.l}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Size</label>
                    <select className={inputCls} value={b.font_size} onChange={(e) => updateBlock(b.id, { font_size: e.target.value })}>
                      {FONT_SIZES.map((s) => <option key={s} value={s}>{s.replace("text-", "")}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Weight</label>
                    <select className={inputCls} value={b.font_weight} onChange={(e) => updateBlock(b.id, { font_weight: e.target.value })}>
                      {FONT_WEIGHTS.map((w) => <option key={w} value={w}>{w.replace("font-", "")}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Color</label>
                    <select className={inputCls} value={b.text_color} onChange={(e) => updateBlock(b.id, { text_color: e.target.value })}>
                      {TEXT_COLORS.map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Align</label>
                    <select className={inputCls} value={b.text_align} onChange={(e) => updateBlock(b.id, { text_align: e.target.value })}>
                      {TEXT_ALIGNS.map((a) => <option key={a} value={a}>{a.replace("text-", "")}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Letter spacing</label>
                    <select className={inputCls} value={b.letter_spacing} onChange={(e) => updateBlock(b.id, { letter_spacing: e.target.value })}>
                      {TRACKING.map((t) => <option key={t} value={t}>{t.replace("tracking-", "")}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Line height</label>
                    <select className={inputCls} value={b.line_height} onChange={(e) => updateBlock(b.id, { line_height: e.target.value })}>
                      {LEADING.map((l) => <option key={l} value={l}>{l.replace("leading-", "")}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Spacing below</label>
                    <select className={inputCls} value={b.margin_bottom} onChange={(e) => updateBlock(b.id, { margin_bottom: e.target.value })}>
                      {MARGINS.map((m) => <option key={m} value={m}>{m.replace("mb-", "")}</option>)}
                    </select>
                  </div>
                </div>
              )}

              {b.kind === "spacer" && (
                <div>
                  <label className={labelCls}>Spacer height</label>
                  <select className={inputCls} value={b.margin_bottom} onChange={(e) => updateBlock(b.id, { margin_bottom: e.target.value })}>
                    {MARGINS.map((m) => <option key={m} value={m}>{m.replace("mb-", "")}</option>)}
                  </select>
                </div>
              )}

              {b.kind !== "spacer" && (
                <div className="mt-3 flex gap-4 flex-wrap text-xs">
                  <label className="flex items-center gap-1.5"><input type="checkbox" checked={b.italic} onChange={(e) => updateBlock(b.id, { italic: e.target.checked })} /> Italic</label>
                  <label className="flex items-center gap-1.5"><input type="checkbox" checked={b.underline} onChange={(e) => updateBlock(b.id, { underline: e.target.checked })} /> Underline</label>
                  <label className="flex items-center gap-1.5"><input type="checkbox" checked={b.uppercase} onChange={(e) => updateBlock(b.id, { uppercase: e.target.checked })} /> Uppercase</label>
                </div>
              )}

              {/* Live preview */}
              {b.kind !== "spacer" && (
                <div className="mt-3 p-3 border border-dashed border-border rounded bg-background">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-1"><Eye size={10} /> Preview</div>
                  <div className={[
                    b.font_family === "display" ? "font-display" : b.font_family === "serif" ? "font-serif" : b.font_family === "mono" ? "font-mono" : "font-sans",
                    b.font_size, b.font_weight, b.text_color, b.text_align,
                    b.letter_spacing, b.line_height,
                    b.italic ? "italic" : "", b.underline ? "underline" : "", b.uppercase ? "uppercase" : "",
                  ].filter(Boolean).join(" ")}>
                    {b.content || <span className="text-muted-foreground">(empty)</span>}
                  </div>
                </div>
              )}
            </div>
          ))}
          {blocks.length === 0 && <p className="text-center text-muted-foreground py-8 text-sm">No blocks yet — add one above.</p>}
        </div>
      </div>

      <DeleteConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false })}
        onConfirm={() => { if (deleteDialog.id) deleteBlock(deleteDialog.id); setDeleteDialog({ open: false }); }}
        itemName="this block"
      />
    </div>
  );
};

export default AboutAdmin;
