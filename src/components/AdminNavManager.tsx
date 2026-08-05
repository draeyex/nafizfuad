import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import DeleteConfirmDialog from "@/components/DeleteConfirmDialog";
import {
  useNavbarSettings,
  useInvalidateNavbarSettings,
  saveNavbarSettings,
  type NavbarStyle,
  type NavbarSettings,
} from "@/hooks/useSiteSettings";

const NAVBAR_STYLE_OPTIONS: { value: NavbarStyle; label: string; hint: string }[] = [
  { value: "transparent", label: "Transparent", hint: "No background, floats over content" },
  { value: "dynamic", label: "Dynamic", hint: "Transparent at top, solid on scroll" },
  { value: "solid-dark", label: "Solid Dark", hint: "Dark grey background" },
  { value: "solid-black", label: "Solid Black", hint: "Pure black background" },
  { value: "custom", label: "Custom Colors", hint: "Pick your own colors below" },
];


type NavLink = {
  id: string;
  label: string;
  href: string;
  position: number;
  visible: boolean;
};

const AdminNavManager = () => {
  const [links, setLinks] = useState<NavLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [newLabel, setNewLabel] = useState("");
  const [newHref, setNewHref] = useState("");
  const [del, setDel] = useState<{ open: boolean; name: string; onConfirm: () => void }>({
    open: false,
    name: "",
    onConfirm: () => {},
  });
  const { data: navbarSettings } = useNavbarSettings();
  const invalidateNavbar = useInvalidateNavbarSettings();
  const [savingStyle, setSavingStyle] = useState(false);

  const updateStyle = async (style: NavbarStyle) => {
    setSavingStyle(true);
    try {
      await saveNavbarSettings({
        style,
        transparent_opacity: navbarSettings?.transparent_opacity ?? 0,
      });
      invalidateNavbar();
      toast({ title: "Navbar style updated" });
    } catch (e: any) {
      toast({ title: "Failed: " + e.message, variant: "destructive" });
    } finally {
      setSavingStyle(false);
    }
  };

  const updateOpacity = async (value: number) => {
    try {
      await saveNavbarSettings({
        style: navbarSettings?.style ?? "transparent",
        transparent_opacity: value,
      });
      invalidateNavbar();
    } catch (e: any) {
      toast({ title: "Failed: " + e.message, variant: "destructive" });
    }
  };

  const fetchLinks = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("nav_links" as any)
      .select("*")
      .order("position", { ascending: true });
    if (error) toast({ title: "Failed: " + error.message, variant: "destructive" });
    else setLinks(((data as unknown) as NavLink[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchLinks();
  }, [fetchLinks]);

  const add = async () => {
    if (!newLabel.trim() || !newHref.trim()) {
      toast({ title: "Label and link required", variant: "destructive" });
      return;
    }
    const nextPos = links.length === 0 ? 0 : Math.max(...links.map((l) => l.position)) + 1;
    const { error } = await supabase
      .from("nav_links" as any)
      .insert({ label: newLabel.trim(), href: newHref.trim(), position: nextPos, visible: true } as any);
    if (error) toast({ title: "Failed: " + error.message, variant: "destructive" });
    else {
      setNewLabel("");
      setNewHref("");
      fetchLinks();
    }
  };

  const update = async (id: string, patch: Partial<NavLink>) => {
    const { error } = await supabase.from("nav_links" as any).update(patch as any).eq("id", id);
    if (error) toast({ title: "Failed: " + error.message, variant: "destructive" });
    else fetchLinks();
  };

  const move = async (idx: number, dir: -1 | 1) => {
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= links.length) return;
    const a = links[idx];
    const b = links[newIdx];
    await supabase.from("nav_links" as any).update({ position: -1 } as any).eq("id", a.id);
    await supabase.from("nav_links" as any).update({ position: a.position } as any).eq("id", b.id);
    await supabase.from("nav_links" as any).update({ position: b.position } as any).eq("id", a.id);
    fetchLinks();
  };

  const remove = (l: NavLink) => {
    setDel({
      open: true,
      name: l.label,
      onConfirm: async () => {
        await supabase.from("nav_links" as any).delete().eq("id", l.id);
        toast({ title: "Link removed" });
        fetchLinks();
        setDel({ open: false, name: "", onConfirm: () => {} });
      },
    });
  };

  return (
    <div>
      <DeleteConfirmDialog
        open={del.open}
        itemName={del.name}
        onConfirm={del.onConfirm}
        onClose={() => setDel({ open: false, name: "", onConfirm: () => {} })}
      />
      <div className="mb-6">
        <h2 className="text-2xl font-semibold">Navigation</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Add, reorder, hide, or rename the top navigation links.
        </p>
      </div>

      <div className="border border-border p-4 mb-6">
        <h3 className="text-sm font-medium uppercase tracking-wider mb-1">Navbar Style</h3>
        <p className="text-xs text-muted-foreground mb-3">
          Choose how the top navigation bar looks across the site.
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {NAVBAR_STYLE_OPTIONS.map((opt) => {
            const active = navbarSettings?.style === opt.value;
            return (
              <button
                key={opt.value}
                disabled={savingStyle}
                onClick={() => updateStyle(opt.value)}
                className={`text-left p-3 border transition-colors ${
                  active
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-muted-foreground"
                }`}
              >
                <div className="text-sm font-medium">{opt.label}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{opt.hint}</div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 pt-4 border-t border-border">
          <label className="block text-sm font-medium mb-1">
            Transparent Background Opacity
          </label>
          <p className="text-xs text-muted-foreground mb-2">
            Controls the navbar background opacity in Transparent mode, and on the Home hero when in Dynamic mode. 0 = fully transparent, 1 = fully solid.
          </p>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={navbarSettings?.transparent_opacity ?? 0}
              onChange={(e) => updateOpacity(parseFloat(e.target.value))}
              className="flex-1"
            />
            <span className="text-sm tabular-nums w-12 text-right">
              {Math.round((navbarSettings?.transparent_opacity ?? 0) * 100)}%
            </span>
          </div>
        </div>
      </div>

      <div className="border border-border p-4 mb-6 grid sm:grid-cols-[1fr_2fr_auto] gap-3 items-end">
        <div>
          <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1">Label</label>
          <input
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="e.g. Studio"
            className="w-full px-3 py-2 border border-border bg-background"
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1">Link</label>
          <input
            value={newHref}
            onChange={(e) => setNewHref(e.target.value)}
            placeholder="/studio or https://…"
            className="w-full px-3 py-2 border border-border bg-background"
          />
        </div>
        <button
          onClick={add}
          className="px-4 py-2 bg-primary text-primary-foreground flex items-center gap-1 h-fit"
        >
          <Plus size={14} /> Add link
        </button>
      </div>

      {loading ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : (
        <ul className="border border-border divide-y divide-border">
          {links.map((l, idx) => (
            <li key={l.id} className="flex items-center gap-2 p-3">
              <div className="flex flex-col">
                <button
                  onClick={() => move(idx, -1)}
                  disabled={idx === 0}
                  className="p-0.5 disabled:opacity-20 hover:bg-muted"
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  onClick={() => move(idx, 1)}
                  disabled={idx === links.length - 1}
                  className="p-0.5 disabled:opacity-20 hover:bg-muted"
                >
                  <ArrowDown size={14} />
                </button>
              </div>
              <input
                value={l.label}
                onChange={(e) => setLinks((prev) => prev.map((x) => (x.id === l.id ? { ...x, label: e.target.value } : x)))}
                onBlur={(e) => update(l.id, { label: e.target.value })}
                className="px-2 py-1.5 border border-border bg-background text-sm flex-1 min-w-0 max-w-[16rem]"
              />
              <input
                value={l.href}
                onChange={(e) => setLinks((prev) => prev.map((x) => (x.id === l.id ? { ...x, href: e.target.value } : x)))}
                onBlur={(e) => update(l.id, { href: e.target.value })}
                className="px-2 py-1.5 border border-border bg-background text-sm flex-1 min-w-0"
              />
              <button
                onClick={() => update(l.id, { visible: !l.visible })}
                title={l.visible ? "Hide" : "Show"}
                className="p-2 hover:bg-muted"
              >
                {l.visible ? <Eye size={16} /> : <EyeOff size={16} className="text-muted-foreground" />}
              </button>
              <button onClick={() => remove(l)} className="p-2 text-destructive hover:bg-destructive/10">
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default AdminNavManager;
