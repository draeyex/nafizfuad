import { useState } from "react";
import { Check, RotateCcw, Save } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
  ADMIN_FONTS,
  ADMIN_THEME_PRESETS,
  DEFAULT_ADMIN_THEME,
  saveAdminUiTheme,
  type AdminUiTheme,
} from "@/hooks/useAdminUiTheme";

const labelClass = "block text-xs uppercase tracking-wider text-muted-foreground mb-1.5";
const inputClass =
  "w-full bg-transparent border border-border rounded px-3 py-2 text-sm focus:outline-none focus:border-foreground transition-colors";

const Section = ({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) => (
  <div className="admin-card space-y-4">
    <div>
      <h3 className="text-sm font-medium uppercase tracking-wider">{title}</h3>
      {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
    </div>
    {children}
  </div>
);

const Slider = ({
  label, value, onChange, min, max, step, unit,
}: {
  label: string; value: number; onChange: (v: number) => void;
  min: number; max: number; step: number; unit?: string;
}) => (
  <div>
    <div className="flex items-center justify-between mb-1.5">
      <label className={labelClass + " mb-0"}>{label}</label>
      <span className="text-xs text-muted-foreground tabular-nums">{value}{unit || ""}</span>
    </div>
    <input
      type="range" min={min} max={max} step={step} value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-primary"
    />
  </div>
);

function hslToHex(hsl: string): string {
  const m = hsl.trim().match(/^([\d.]+)\s+([\d.]+)%\s+([\d.]+)%$/);
  if (!m) return "#000000";
  const h = parseFloat(m[1]) / 360, s = parseFloat(m[2]) / 100, l = parseFloat(m[3]) / 100;
  const f = (n: number) => {
    const k = (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    const c = l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)));
    return Math.round(255 * c).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function hexToHsl(hex: string): string {
  const m = hex.replace("#", "");
  const r = parseInt(m.slice(0, 2), 16) / 255;
  const g = parseInt(m.slice(2, 4), 16) / 255;
  const b = parseInt(m.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0));
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

const ColorField = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
  <div>
    <label className={labelClass}>{label}</label>
    <div className="flex items-center gap-2">
      <input
        type="color"
        value={hslToHex(value)}
        onChange={(e) => onChange(hexToHsl(e.target.value))}
        className="h-9 w-12 rounded border border-border bg-transparent cursor-pointer shrink-0"
      />
      <input value={value} onChange={(e) => onChange(e.target.value)} className={inputClass} />
    </div>
  </div>
);

type Props = {
  theme: AdminUiTheme;
  onChange: (t: AdminUiTheme) => void;
};

/** Admin-panel-only appearance controls (does not affect the public website). */
const AdminPanelThemeManager = ({ theme, onChange }: Props) => {
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof AdminUiTheme>(key: K, value: AdminUiTheme[K]) =>
    onChange({ ...theme, [key]: value, preset: key === "preset" ? (value as string) : "custom" });

  const save = async () => {
    setSaving(true);
    try {
      await saveAdminUiTheme(theme);
      toast({ title: "Admin theme saved", description: "It will load automatically next time." });
    } catch (e: any) {
      toast({ title: "Save failed", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-medium">Admin panel theme</h2>
          <p className="text-xs text-muted-foreground">
            Styles this dashboard only — the public website keeps its own theme. Changes preview instantly.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onChange(DEFAULT_ADMIN_THEME)}
            className="admin-btn-outline flex items-center gap-1.5"
          >
            <RotateCcw size={14} /> Reset
          </button>
          <button onClick={save} disabled={saving} className="admin-btn flex items-center gap-1.5 disabled:opacity-50">
            <Save size={14} /> {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>

      <Section title="Themes" description="Pick a starting point, then fine-tune anything below.">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {ADMIN_THEME_PRESETS.map((p) => {
            const active = theme.preset === p.key;
            return (
              <button
                key={p.key}
                onClick={() => onChange(p.theme)}
                className={`text-left p-3 rounded-card border transition-colors ${
                  active ? "border-primary ring-1 ring-primary" : "border-border hover:border-foreground/40"
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className="flex gap-1">
                    {p.swatch.map((c) => (
                      <span key={c} className="h-5 w-5 rounded-sm border border-border" style={{ background: c }} />
                    ))}
                  </div>
                  {active && <Check size={14} className="ml-auto text-primary" />}
                </div>
                <p className="text-sm font-medium">{p.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{p.description}</p>
              </button>
            );
          })}
        </div>
        {theme.preset === "custom" && (
          <p className="text-xs text-muted-foreground">Custom — based on your own adjustments.</p>
        )}
      </Section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Section title="Typography" description="Font, size and weight for the whole dashboard.">
          <div>
            <label className={labelClass}>Interface font</label>
            <select value={theme.font_ui} onChange={(e) => set("font_ui", e.target.value)} className={inputClass}>
              {ADMIN_FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
          <Slider label="Base text size" value={theme.base_font_size} onChange={(v) => set("base_font_size", v)} min={12} max={20} step={1} unit="px" />
          <Slider label="Heading weight" value={theme.heading_weight} onChange={(v) => set("heading_weight", v)} min={300} max={900} step={100} />
          <Slider label="Letter spacing" value={theme.ui_tracking} onChange={(v) => set("ui_tracking", v)} min={-0.02} max={0.1} step={0.005} unit="em" />
        </Section>

        <Section title="Colours" description="Every panel, button and card follows these.">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ColorField label="Canvas" value={theme.background} onChange={(v) => set("background", v)} />
            <ColorField label="Card surface" value={theme.surface} onChange={(v) => set("surface", v)} />
            <ColorField label="Sidebar" value={theme.sidebar} onChange={(v) => set("sidebar", v)} />
            <ColorField label="Text" value={theme.foreground} onChange={(v) => set("foreground", v)} />
            <ColorField label="Muted text" value={theme.muted_foreground} onChange={(v) => set("muted_foreground", v)} />
            <ColorField label="Primary / buttons" value={theme.primary} onChange={(v) => set("primary", v)} />
            <ColorField label="Button text" value={theme.primary_foreground} onChange={(v) => set("primary_foreground", v)} />
            <ColorField label="Secondary surface" value={theme.secondary} onChange={(v) => set("secondary", v)} />
            <ColorField label="Accent" value={theme.accent} onChange={(v) => set("accent", v)} />
            <ColorField label="Borders" value={theme.border} onChange={(v) => set("border", v)} />
            <ColorField label="Danger" value={theme.destructive} onChange={(v) => set("destructive", v)} />
          </div>
        </Section>

        <Section title="Cards, buttons & shape" description="Corners, borders and shadow depth.">
          <Slider label="Corner radius (buttons, inputs)" value={theme.radius} onChange={(v) => set("radius", v)} min={0} max={1.5} step={0.05} unit="rem" />
          <Slider label="Card corner radius" value={theme.card_radius} onChange={(v) => set("card_radius", v)} min={0} max={2} step={0.05} unit="rem" />
          <Slider label="Border width" value={theme.border_width} onChange={(v) => set("border_width", v)} min={0} max={4} step={1} unit="px" />
          <div>
            <label className={labelClass}>Card shadow</label>
            <select value={theme.shadow} onChange={(e) => set("shadow", e.target.value as AdminUiTheme["shadow"])} className={inputClass}>
              <option value="none">None (flat)</option>
              <option value="sm">Subtle</option>
              <option value="md">Medium</option>
              <option value="lg">Dramatic</option>
            </select>
          </div>
          <div className="pt-1">
            <p className={labelClass}>Preview</p>
            <div className="admin-card space-y-3">
              <p className="text-sm font-medium">Sample card</p>
              <p className="text-xs text-muted-foreground">Corners, borders, padding and shadow shown live.</p>
              <div className="flex gap-2">
                <button className="admin-btn">Primary</button>
                <button className="admin-btn-outline">Secondary</button>
              </div>
            </div>
          </div>
        </Section>

        <Section title="Layout & navigation" description="Density, widths and sidebar item style.">
          <Slider label="Density (spacing)" value={theme.density} onChange={(v) => set("density", v)} min={0.75} max={1.4} step={0.05} unit="×" />
          <Slider label="Content width" value={theme.content_width} onChange={(v) => set("content_width", v)} min={800} max={1800} step={16} unit="px" />
          <Slider label="Sidebar width" value={theme.sidebar_width} onChange={(v) => set("sidebar_width", v)} min={200} max={340} step={4} unit="px" />
          <div>
            <label className={labelClass}>Navigation item style</label>
            <select value={theme.nav_style} onChange={(e) => set("nav_style", e.target.value as AdminUiTheme["nav_style"])} className={inputClass}>
              <option value="pill">Pill</option>
              <option value="flat">Rounded</option>
              <option value="bar">Square bar</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={theme.sidebar_border} onChange={(e) => set("sidebar_border", e.target.checked)} />
            Show sidebar divider
          </label>
        </Section>
      </div>
    </div>
  );
};

export default AdminPanelThemeManager;
