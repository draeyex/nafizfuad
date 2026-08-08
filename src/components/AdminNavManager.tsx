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

  const patchSettings = async (patch: Partial<NavbarSettings>, notice?: string) => {
    setSavingStyle(true);
    try {
      await saveNavbarSettings({ ...(navbarSettings as NavbarSettings), ...patch });
      invalidateNavbar();
      if (notice) toast({ title: notice });
    } catch (e: any) {
      toast({ title: "Failed: " + e.message, variant: "destructive" });
    } finally {
      setSavingStyle(false);
    }
  };

  const updateStyle = (style: NavbarStyle) => patchSettings({ style }, "Navbar style updated");
  const updateOpacity = (value: number) => patchSettings({ transparent_opacity: value });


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
        <h3 className="text-sm font-medium uppercase tracking-wider mb-1">Layout</h3>
        <p className="text-xs text-muted-foreground mb-3">
          Choose between a horizontal top bar or a vertical side rail (desktop; mobile always uses the top bar).
        </p>
        <div className="grid grid-cols-2 gap-2">
          {([
            { value: "horizontal", label: "Horizontal", hint: "Classic bar across the top" },
            { value: "vertical", label: "Vertical", hint: "Fixed side rail with stacked links" },
          ] as const).map((opt) => {
            const active = (navbarSettings?.layout ?? "horizontal") === opt.value;
            return (
              <button
                key={opt.value}
                disabled={savingStyle}
                onClick={() => patchSettings({ layout: opt.value }, "Navbar layout updated")}
                className={`text-left p-3 border transition-colors ${
                  active ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground"
                }`}
              >
                <div className="text-sm font-medium">{opt.label}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{opt.hint}</div>
              </button>
            );
          })}
        </div>

        {(navbarSettings?.layout ?? "horizontal") === "vertical" ? (
          <div className="mt-4 pt-4 border-t border-border grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Side</label>
              <select
                value={navbarSettings?.vertical_side ?? "left"}
                onChange={(e) => patchSettings({ vertical_side: e.target.value as "left" | "right" })}
                className="w-full px-3 py-2 border border-border bg-background text-sm"
              >
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Width — {navbarSettings?.vertical_width ?? 220}px
              </label>
              <input
                type="range"
                min={140}
                max={340}
                step={10}
                value={navbarSettings?.vertical_width ?? 220}
                onChange={(e) => patchSettings({ vertical_width: Number(e.target.value) })}
                className="w-full"
              />
            </div>
          </div>
        ) : (
          <div className="mt-4 pt-4 border-t border-border space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Desktop menu</label>
              <p className="text-xs text-muted-foreground mb-2">
                Show all links inline in the bar, or keep the hamburger menu.
              </p>
              <div className="flex gap-2">
                {(["hamburger", "inline"] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => patchSettings({ menu_mode: m })}
                    className={`px-3 py-2 text-sm border capitalize transition-colors ${
                      (navbarSettings?.menu_mode ?? "hamburger") === m
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-muted-foreground"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Hamburger panel</label>
              <p className="text-xs text-muted-foreground mb-2">
                How the menu opens when the hamburger is clicked.
              </p>
              <div className="grid grid-cols-2 gap-2">
                {([
                  { value: "compact", label: "Compact", hint: "Small card under the icon, inline-style links" },
                  { value: "full", label: "Full width", hint: "Panel spanning the whole bar, centered links" },
                ] as const).map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => patchSettings({ dropdown_style: opt.value }, "Menu panel updated")}
                    className={`text-left p-3 border transition-colors ${
                      (navbarSettings?.dropdown_style ?? "compact") === opt.value
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-muted-foreground"
                    }`}
                  >
                    <div className="text-sm font-medium">{opt.label}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{opt.hint}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

        )}
      </div>

      <div className="border border-border p-4 mb-6">
        <h3 className="text-sm font-medium uppercase tracking-wider mb-1">Navbar Style</h3>
        <p className="text-xs text-muted-foreground mb-3">
          Choose how the navigation bar looks across the site.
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

        <div className="mt-4 pt-4 border-t border-border">
          <label className="block text-sm font-medium mb-1">Colors</label>
          <p className="text-xs text-muted-foreground mb-3">
            Background applies when the style is set to “Custom Colors”. Text and active colors apply in Custom mode too.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {([
              { key: "bg_color", label: "Background" },
              { key: "text_color", label: "Text" },
              { key: "active_bg_color", label: "Active BG" },
              { key: "active_text_color", label: "Active Text" },
            ] as const).map((c) => (
              <div key={c.key}>
                <span className="block text-xs text-muted-foreground mb-1">{c.label}</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={(navbarSettings?.[c.key] as string) || "#111111"}
                    onChange={(e) => patchSettings({ [c.key]: e.target.value })}
                    className="h-9 w-10 border border-border bg-background p-0.5 cursor-pointer"
                  />
                  <input
                    value={(navbarSettings?.[c.key] as string) || ""}
                    onChange={(e) => patchSettings({ [c.key]: e.target.value })}
                    className="w-full px-2 py-1.5 border border-border bg-background text-xs"
                  />
                </div>
              </div>
            ))}
          </div>

          <label className="flex items-center gap-2 mt-4 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={navbarSettings?.show_border !== false}
              onChange={(e) => patchSettings({ show_border: e.target.checked })}
            />
            Show bottom border
          </label>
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
