import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { ArrowDown, ArrowUp, Edit2, Eye, EyeOff, Plus, Trash2, X, Upload, ChevronLeft, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import DeleteConfirmDialog from "@/components/DeleteConfirmDialog";
import { SECTION_REGISTRY, SECTION_TYPES, FieldSpec } from "@/lib/pageSections";
import { uploadToCloudinary } from "@/lib/cloudinary";

type Page = {
  id: string;
  slug: string;
  title: string;
  seo_description: string | null;
  published: boolean;
  system: boolean;
  position: number;
};

type Section = {
  id: string;
  page_id: string;
  section_type: string;
  position: number;
  visible: boolean;
  data: Record<string, any>;
};

function toSlug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

const AdminPagesManager = () => {
  const [pages, setPages] = useState<Page[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [creatingNew, setCreatingNew] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; name: string; onConfirm: () => void }>({
    open: false,
    name: "",
    onConfirm: () => {},
  });

  const fetchPages = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("pages")
      .select("*")
      .order("system", { ascending: false })
      .order("position", { ascending: true })
      .order("title", { ascending: true });
    if (error) {
      toast({ title: "Failed to load pages: " + error.message, variant: "destructive" });
    } else {
      setPages((data as Page[]) || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchPages();
  }, [fetchPages]);

  const togglePublished = async (p: Page) => {
    const { error } = await supabase.from("pages").update({ published: !p.published }).eq("id", p.id);
    if (error) toast({ title: "Failed: " + error.message, variant: "destructive" });
    else fetchPages();
  };

  const deletePage = (p: Page) => {
    if (p.system) {
      toast({ title: "System pages cannot be deleted", variant: "destructive" });
      return;
    }
    setDeleteDialog({
      open: true,
      name: p.title,
      onConfirm: async () => {
        const { error } = await supabase.from("pages").delete().eq("id", p.id);
        if (error) toast({ title: "Failed: " + error.message, variant: "destructive" });
        else {
          toast({ title: "Page deleted" });
          fetchPages();
        }
        setDeleteDialog({ open: false, name: "", onConfirm: () => {} });
      },
    });
  };

  if (editingPageId) {
    const page = pages.find((p) => p.id === editingPageId);
    if (!page) return null;
    return (
      <PageEditor
        page={page}
        onBack={() => {
          setEditingPageId(null);
          fetchPages();
        }}
      />
    );
  }

  if (creatingNew) {
    return (
      <NewPageForm
        onCancel={() => setCreatingNew(false)}
        onCreated={(id) => {
          setCreatingNew(false);
          fetchPages().then(() => setEditingPageId(id));
        }}
      />
    );
  }

  return (
    <div>
      <DeleteConfirmDialog
        open={deleteDialog.open}
        itemName={deleteDialog.name}
        onConfirm={deleteDialog.onConfirm}
        onClose={() => setDeleteDialog({ open: false, name: "", onConfirm: () => {} })}
      />
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-semibold">Pages</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Edit any page's content and layout, or create a new custom page.
          </p>
        </div>
        <button
          onClick={() => setCreatingNew(true)}
          className="px-4 py-2 bg-primary text-primary-foreground text-sm flex items-center gap-2 hover:bg-primary/90"
        >
          <Plus size={16} /> New page
        </button>
      </div>

      {loading ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : (
        <div className="border border-border divide-y divide-border">
          {pages.map((p) => (
            <div key={p.id} className="flex items-center gap-4 p-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium">{p.title}</span>
                  <code className="text-xs text-muted-foreground">/{p.slug === "home" ? "" : p.slug}</code>
                  {p.system && (
                    <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 bg-muted text-muted-foreground">
                      system
                    </span>
                  )}
                  {!p.published && (
                    <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 bg-destructive/10 text-destructive">
                      draft
                    </span>
                  )}
                </div>
                {p.seo_description && (
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{p.seo_description}</p>
                )}
              </div>
              <button
                onClick={() => togglePublished(p)}
                title={p.published ? "Unpublish" : "Publish"}
                className="p-2 hover:bg-muted"
              >
                {p.published ? <Eye size={16} /> : <EyeOff size={16} className="text-muted-foreground" />}
              </button>
              <Link
                to={`/${p.slug === "home" ? "" : p.slug}`}
                target="_blank"
                title="Preview"
                className="p-2 hover:bg-muted"
              >
                <ExternalLink size={16} />
              </Link>
              <button
                onClick={() => setEditingPageId(p.id)}
                className="px-3 py-1.5 border border-border text-sm flex items-center gap-1 hover:bg-muted"
              >
                <Edit2 size={14} /> Edit
              </button>
              {!p.system && (
                <button onClick={() => deletePage(p)} className="p-2 text-destructive hover:bg-destructive/10">
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// =====================================================================
// New page form
// =====================================================================
const NewPageForm = ({ onCancel, onCreated }: { onCancel: () => void; onCreated: (id: string) => void }) => {
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [seo, setSeo] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!title.trim()) {
      toast({ title: "Title is required", variant: "destructive" });
      return;
    }
    const finalSlug = (slug || toSlug(title)).trim();
    if (!finalSlug) {
      toast({ title: "Slug is required", variant: "destructive" });
      return;
    }
    if (["home", "about", "contact", "videos", "projects", "awards", "photography", "admin", "login"].includes(finalSlug)) {
      toast({ title: "That slug is reserved", variant: "destructive" });
      return;
    }
    setSaving(true);
    const { data, error } = await supabase
      .from("pages")
      .insert({ title: title.trim(), slug: finalSlug, seo_description: seo.trim() || null, published: true, system: false })
      .select("id")
      .single();
    setSaving(false);
    if (error || !data) {
      toast({ title: "Failed: " + (error?.message || "unknown"), variant: "destructive" });
      return;
    }
    toast({ title: "Page created" });
    onCreated(data.id);
  };

  return (
    <div>
      <button onClick={onCancel} className="mb-6 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft size={16} /> Back to pages
      </button>
      <h2 className="text-2xl font-semibold mb-6">New page</h2>
      <div className="space-y-4 max-w-xl">
        <div>
          <label className="block text-sm mb-1">Title</label>
          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!slug) setSlug(toSlug(e.target.value));
            }}
            className="w-full px-3 py-2 border border-border bg-background"
            placeholder="e.g. Studio"
          />
        </div>
        <div>
          <label className="block text-sm mb-1">URL slug</label>
          <div className="flex items-center gap-1">
            <span className="text-muted-foreground text-sm">/</span>
            <input
              value={slug}
              onChange={(e) => setSlug(toSlug(e.target.value))}
              className="flex-1 px-3 py-2 border border-border bg-background"
              placeholder="studio"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm mb-1">SEO description</label>
          <textarea
            value={seo}
            onChange={(e) => setSeo(e.target.value)}
            rows={2}
            className="w-full px-3 py-2 border border-border bg-background"
            placeholder="Optional, used in browser tab and search results"
          />
        </div>
        <div className="flex gap-2 pt-2">
          <button onClick={submit} disabled={saving} className="px-4 py-2 bg-primary text-primary-foreground disabled:opacity-50">
            {saving ? "Creating…" : "Create page"}
          </button>
          <button onClick={onCancel} className="px-4 py-2 border border-border">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

// =====================================================================
// Page editor (meta + section list)
// =====================================================================
const PageEditor = ({ page, onBack }: { page: Page; onBack: () => void }) => {
  const [title, setTitle] = useState(page.title);
  const [slug, setSlug] = useState(page.slug);
  const [seo, setSeo] = useState(page.seo_description || "");
  const [published, setPublished] = useState(page.published);
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingMeta, setSavingMeta] = useState(false);
  const [editingSection, setEditingSection] = useState<Section | null>(null);
  const [addingType, setAddingType] = useState<string>("");

  const fetchSections = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("page_sections")
      .select("*")
      .eq("page_id", page.id)
      .order("position", { ascending: true });
    if (error) toast({ title: "Failed: " + error.message, variant: "destructive" });
    else setSections((data as Section[]) || []);
    setLoading(false);
  }, [page.id]);

  useEffect(() => {
    fetchSections();
  }, [fetchSections]);

  const saveMeta = async () => {
    setSavingMeta(true);
    const updates: any = { title, seo_description: seo || null, published, slug };
    const { error } = await supabase.from("pages").update(updates).eq("id", page.id);
    setSavingMeta(false);
    if (error) toast({ title: "Failed: " + error.message, variant: "destructive" });
    else toast({ title: "Page saved" });
  };

  const move = async (idx: number, dir: -1 | 1) => {
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= sections.length) return;
    const a = sections[idx];
    const b = sections[newIdx];
    // Two-step swap to avoid unique-position collisions if a unique index exists later
    await supabase.from("page_sections").update({ position: -1 }).eq("id", a.id);
    await supabase.from("page_sections").update({ position: a.position }).eq("id", b.id);
    await supabase.from("page_sections").update({ position: b.position }).eq("id", a.id);
    fetchSections();
  };

  const toggleVisible = async (s: Section) => {
    const { error } = await supabase.from("page_sections").update({ visible: !s.visible }).eq("id", s.id);
    if (error) toast({ title: "Failed: " + error.message, variant: "destructive" });
    else fetchSections();
  };

  const deleteSection = async (s: Section) => {
    if (!confirm(`Delete this ${SECTION_REGISTRY[s.section_type]?.label || s.section_type} section?`)) return;
    const { error } = await supabase.from("page_sections").delete().eq("id", s.id);
    if (error) toast({ title: "Failed: " + error.message, variant: "destructive" });
    else {
      toast({ title: "Section removed" });
      fetchSections();
    }
  };

  const addSection = async () => {
    if (!addingType) return;
    const def = SECTION_REGISTRY[addingType];
    if (!def) return;
    const nextPos = sections.length === 0 ? 0 : Math.max(...sections.map((s) => s.position)) + 1;
    const { error } = await supabase.from("page_sections").insert({
      page_id: page.id,
      section_type: addingType,
      position: nextPos,
      visible: true,
      data: def.defaultData,
    });
    if (error) toast({ title: "Failed: " + error.message, variant: "destructive" });
    else {
      toast({ title: "Section added" });
      setAddingType("");
      fetchSections();
    }
  };

  if (editingSection) {
    return (
      <SectionDataEditor
        section={editingSection}
        onBack={() => {
          setEditingSection(null);
          fetchSections();
        }}
      />
    );
  }

  return (
    <div>
      <button onClick={onBack} className="mb-6 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft size={16} /> Back to pages
      </button>

      <div className="grid lg:grid-cols-[2fr_1fr] gap-8">
        <div>
          <h2 className="text-2xl font-semibold mb-1">{title || "(untitled)"}</h2>
          <p className="text-sm text-muted-foreground mb-6">Edit sections, reorder, or toggle visibility.</p>

          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm uppercase tracking-wider text-muted-foreground">Sections</h3>
            <div className="flex items-center gap-2">
              <select
                value={addingType}
                onChange={(e) => setAddingType(e.target.value)}
                className="px-2 py-1.5 text-sm border border-border bg-background"
              >
                <option value="">Add section…</option>
                {SECTION_TYPES.map((t) => (
                  <option key={t.type} value={t.type}>
                    {t.label}
                  </option>
                ))}
              </select>
              <button
                onClick={addSection}
                disabled={!addingType}
                className="px-3 py-1.5 bg-primary text-primary-foreground text-sm disabled:opacity-50 flex items-center gap-1"
              >
                <Plus size={14} /> Add
              </button>
            </div>
          </div>

          {loading ? (
            <p className="text-muted-foreground">Loading…</p>
          ) : sections.length === 0 ? (
            <p className="text-sm text-muted-foreground border border-dashed border-border p-6 text-center">
              No sections yet. Add one from the dropdown above.
            </p>
          ) : (
            <ul className="border border-border divide-y divide-border">
              {sections.map((s, idx) => {
                const def = SECTION_REGISTRY[s.section_type];
                return (
                  <li key={s.id} className="flex items-center gap-2 p-3">
                    <div className="flex flex-col">
                      <button onClick={() => move(idx, -1)} disabled={idx === 0} className="p-0.5 disabled:opacity-20 hover:bg-muted">
                        <ArrowUp size={14} />
                      </button>
                      <button onClick={() => move(idx, 1)} disabled={idx === sections.length - 1} className="p-0.5 disabled:opacity-20 hover:bg-muted">
                        <ArrowDown size={14} />
                      </button>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm">{def?.label || s.section_type}</div>
                      {def?.description && <div className="text-xs text-muted-foreground truncate">{def.description}</div>}
                    </div>
                    <button onClick={() => toggleVisible(s)} title={s.visible ? "Hide" : "Show"} className="p-2 hover:bg-muted">
                      {s.visible ? <Eye size={16} /> : <EyeOff size={16} className="text-muted-foreground" />}
                    </button>
                    {def && def.fields.length > 0 && (
                      <button onClick={() => setEditingSection(s)} className="px-3 py-1.5 border border-border text-sm flex items-center gap-1 hover:bg-muted">
                        <Edit2 size={14} /> Edit
                      </button>
                    )}
                    <button onClick={() => deleteSection(s)} className="p-2 text-destructive hover:bg-destructive/10">
                      <Trash2 size={16} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Page meta sidebar */}
        <aside className="space-y-4">
          <h3 className="text-sm uppercase tracking-wider text-muted-foreground">Page settings</h3>
          <div>
            <label className="block text-sm mb-1">Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 border border-border bg-background" />
          </div>
          <div>
            <label className="block text-sm mb-1">Slug</label>
            <input
              value={slug}
              onChange={(e) => setSlug(toSlug(e.target.value))}
              className="w-full px-3 py-2 border border-border bg-background"
            />
            {page.system && (
              <p className="text-xs text-muted-foreground mt-1">
                Changing a system slug also changes the URL it lives at — update any nav links that point to it.
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm mb-1">SEO description</label>
            <textarea value={seo} onChange={(e) => setSeo(e.target.value)} rows={3} className="w-full px-3 py-2 border border-border bg-background" />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
            Published
          </label>
          <button onClick={saveMeta} disabled={savingMeta} className="w-full px-4 py-2 bg-primary text-primary-foreground disabled:opacity-50">
            {savingMeta ? "Saving…" : "Save page settings"}
          </button>
        </aside>
      </div>
    </div>
  );
};

// =====================================================================
// Per-section data editor
// =====================================================================
const SectionDataEditor = ({ section, onBack }: { section: Section; onBack: () => void }) => {
  const def = SECTION_REGISTRY[section.section_type];
  const [data, setData] = useState<Record<string, any>>(section.data || {});
  const [saving, setSaving] = useState(false);

  if (!def) return null;

  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from("page_sections").update({ data }).eq("id", section.id);
    setSaving(false);
    if (error) toast({ title: "Failed: " + error.message, variant: "destructive" });
    else {
      toast({ title: "Section saved" });
      onBack();
    }
  };

  return (
    <div>
      <button onClick={onBack} className="mb-6 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft size={16} /> Back
      </button>
      <h2 className="text-2xl font-semibold mb-1">Edit {def.label}</h2>
      {def.description && <p className="text-sm text-muted-foreground mb-6">{def.description}</p>}

      <div className="space-y-5 max-w-2xl">
        {def.fields.map((f) => (
          <FieldRenderer
            key={f.key}
            field={f}
            value={data[f.key]}
            onChange={(v) => setData({ ...data, [f.key]: v })}
            folder={`pages/${section.page_id}/${section.id}`}
          />
        ))}

        <div className="flex gap-2 pt-2">
          <button onClick={save} disabled={saving} className="px-4 py-2 bg-primary text-primary-foreground disabled:opacity-50">
            {saving ? "Saving…" : "Save section"}
          </button>
          <button onClick={onBack} className="px-4 py-2 border border-border">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

// =====================================================================
// Field renderer
// =====================================================================
const FieldRenderer = ({
  field,
  value,
  onChange,
  folder,
}: {
  field: FieldSpec;
  value: any;
  onChange: (v: any) => void;
  folder: string;
}) => {
  if (field.type === "text" || field.type === "url") {
    return (
      <div>
        <label className="block text-sm mb-1">{field.label}</label>
        <input type="text" value={value || ""} onChange={(e) => onChange(e.target.value)} className="w-full px-3 py-2 border border-border bg-background" />
      </div>
    );
  }

  if (field.type === "textarea") {
    return (
      <div>
        <label className="block text-sm mb-1">{field.label}</label>
        <textarea value={value || ""} onChange={(e) => onChange(e.target.value)} rows={4} className="w-full px-3 py-2 border border-border bg-background" />
      </div>
    );
  }

  if (field.type === "number") {
    return (
      <div>
        <label className="block text-sm mb-1">{field.label}</label>
        <input
          type="number"
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
          className="w-full px-3 py-2 border border-border bg-background"
        />
      </div>
    );
  }

  if (field.type === "select") {
    return (
      <div>
        <label className="block text-sm mb-1">{field.label}</label>
        <select value={value ?? ""} onChange={(e) => onChange(e.target.value)} className="w-full px-3 py-2 border border-border bg-background">
          {field.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (field.type === "boolean") {
    return (
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
        {field.label}
      </label>
    );
  }

  if (field.type === "image") {
    return <ImageField label={field.label} value={value} onChange={onChange} folder={folder} />;
  }

  if (field.type === "list") {
    const items: any[] = Array.isArray(value) ? value : [];
    return (
      <div>
        <label className="block text-sm mb-2">{field.label}</label>
        <div className="space-y-3">
          {items.map((item, i) => (
            <div key={i} className="border border-border p-3 space-y-3 relative">
              <button
                onClick={() => onChange(items.filter((_, j) => j !== i))}
                className="absolute top-2 right-2 p-1 text-destructive hover:bg-destructive/10"
                aria-label="Remove"
              >
                <X size={14} />
              </button>
              {field.itemFields.map((sf) => (
                <FieldRenderer
                  key={sf.key}
                  field={sf}
                  value={item[sf.key]}
                  onChange={(v) => {
                    const copy = [...items];
                    copy[i] = { ...copy[i], [sf.key]: v };
                    onChange(copy);
                  }}
                  folder={folder}
                />
              ))}
            </div>
          ))}
          <button
            onClick={() => onChange([...items, {}])}
            className="px-3 py-1.5 border border-dashed border-border text-sm flex items-center gap-1 hover:bg-muted"
          >
            <Plus size={14} /> Add item
          </button>
        </div>
      </div>
    );
  }

  return null;
};

const ImageField = ({
  label,
  value,
  onChange,
  folder,
}: {
  label: string;
  value: string | undefined;
  onChange: (v: string) => void;
  folder: string;
}) => {
  const [uploading, setUploading] = useState(false);
  const handle = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadToCloudinary(file, folder);
      onChange(res.url);
    } catch (err: any) {
      toast({ title: "Upload failed: " + (err?.message || "unknown"), variant: "destructive" });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };
  return (
    <div>
      <label className="block text-sm mb-1">{label}</label>
      <div className="flex items-start gap-3">
        {value && (
          <img src={value} alt="" className="w-24 h-24 object-cover border border-border" />
        )}
        <div className="flex-1 space-y-2">
          <input
            type="text"
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Image URL"
            className="w-full px-3 py-2 border border-border bg-background text-sm"
          />
          <label className="inline-flex items-center gap-1 px-3 py-1.5 border border-border text-sm cursor-pointer hover:bg-muted">
            <Upload size={14} />
            {uploading ? "Uploading…" : "Upload"}
            <input type="file" accept="image/*" className="hidden" onChange={handle} disabled={uploading} />
          </label>
        </div>
      </div>
    </div>
  );
};

export default AdminPagesManager;
