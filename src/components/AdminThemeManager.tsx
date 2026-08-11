import { useEffect, useState } from "react";
import { toast } from "@/hooks/use-toast";
import { Check, RotateCcw, Save } from "lucide-react";
import {
  DEFAULT_THEME,
  GOOGLE_FONTS,
  SITE_THEME_PRESETS,
  saveSiteTheme,
  useInvalidateSiteTheme,
  useSiteTheme,
  type SiteTheme,
} from "@/hooks/useSiteTheme";
import { applyThemeToDocument } from "@/components/ThemeProvider";

const labelClass = "block text-xs uppercase tracking-wider text-muted-foreground mb-1.5";
const inputClass =
  "w-full bg-transparent border border-border rounded px-3 py-2 text-sm focus:outline-none focus:border-foreground transition-colors";

const Section = ({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) => (
  <div className="border border-border rounded-lg p-5 bg-secondary/20 space-y-4">
    <div>
      <h3 className="text-sm font-medium uppercase tracking-wider">{title}</h3>
      {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
    </div>
    {children}
  </div>
);

const FontPicker = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
  <div>
    <label className={labelClass}>{label}</label>
    <select value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>
      {GOOGLE_FONTS.map((f) => (
        <option key={f} value={f}>{f}</option>
      ))}
    </select>
    <p className="mt-2 text-lg truncate" style={{ fontFamily: `'${value}', system-ui, sans-serif` }}>
      The quick brown fox — 0123
    </p>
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
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-foreground"
    />
  </div>
);

/** Converts "0 0% 8%" <-> "#rrggbb" so admins can use a native colour picker. */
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
        className="h-9 w-12 rounded border border-border bg-transparent cursor-pointer"
      />
      <input value={value} onChange={(e) => onChange(e.target.value)} className={inputClass} />
    </div>
  </div>
);

const AdminThemeManager = () => {
  const { data, isLoading } = useSiteTheme();
  const invalidate = useInvalidateSiteTheme();
  const [draft, setDraft] = useState<SiteTheme>(DEFAULT_THEME);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) setDraft(data);
  }, [data]);

  // Live preview: every change is applied to the document immediately.
  useEffect(() => {
    applyThemeToDocument(draft);
  }, [draft]);

  const set = <K extends keyof SiteTheme>(key: K, value: SiteTheme[K]) =>
    setDraft((d) => ({ ...d, [key]: value, preset: "custom" }));

  const save = async () => {
    setSaving(true);
    try {
      await saveSiteTheme(draft);
      invalidate();
      toast({ title: "Appearance saved", description: "Your changes are live across the website." });
    } catch (e: any) {
      toast({ title: "Save failed", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setDraft(DEFAULT_THEME);
    toast({ title: "Reset to defaults", description: "Click Save to apply." });
  };

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading appearance…</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-medium">Appearance</h2>
          <p className="text-xs text-muted-foreground">
            Typography, colours and card/grid styling for the entire website. Changes preview instantly.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={reset} className="flex items-center gap-1.5 px-4 py-2 border border-border text-sm rounded hover:bg-secondary transition-colors">
            <RotateCcw size={14} /> Reset
          </button>
          <button onClick={save} disabled={saving} className="flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground text-sm rounded hover:bg-primary/90 disabled:opacity-50 transition-colors">
            <Save size={14} /> {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>

      <Section title="Website themes" description="Pick a complete look, then fine-tune anything below.">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {SITE_THEME_PRESETS.map((preset) => {
            const active = (draft.preset ?? "default") === preset.key;
            return (
              <button
                key={preset.key}
                onClick={() => setDraft(preset.theme)}
                className={`text-left p-3 rounded-lg border transition-colors ${
                  active ? "border-primary ring-1 ring-primary" : "border-border hover:border-foreground/40"
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className="flex gap-1">
                    {preset.swatch.map((c) => (
                      <span key={c} className="h-5 w-5 rounded-sm border border-border" style={{ background: c }} />
                    ))}
                  </div>
                  {active && <Check size={14} className="ml-auto text-primary" />}
                </div>
                <p className="text-sm font-medium">{preset.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{preset.description}</p>
              </button>
            );
          })}
        </div>
        {draft.preset === "custom" && (
          <p className="text-xs text-muted-foreground">Custom — based on your own adjustments.</p>
        )}
      </Section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        <Section title="Fonts" description="Applies to every heading, paragraph and hero across all pages.">
          <FontPicker label="Heading font" value={draft.font_display} onChange={(v) => set("font_display", v)} />
          <FontPicker label="Body font" value={draft.font_body} onChange={(v) => set("font_body", v)} />
          <FontPicker label="Hero font" value={draft.font_hero} onChange={(v) => set("font_hero", v)} />
        </Section>

        <Section title="Typography scale" description="Sizes, weights and spacing for all text.">
          <Slider label="Base text size" value={draft.base_font_size} onChange={(v) => set("base_font_size", v)} min={12} max={22} step={1} unit="px" />
          <Slider label="Heading size scale" value={draft.heading_scale} onChange={(v) => set("heading_scale", v)} min={0.7} max={1.6} step={0.05} unit="×" />
          <Slider label="Heading weight" value={draft.heading_weight} onChange={(v) => set("heading_weight", v)} min={100} max={900} step={100} />
          <Slider label="Body weight" value={draft.body_weight} onChange={(v) => set("body_weight", v)} min={100} max={900} step={100} />
          <Slider label="Heading letter spacing" value={draft.heading_tracking} onChange={(v) => set("heading_tracking", v)} min={-0.05} max={0.3} step={0.005} unit="em" />
          <Slider label="Body letter spacing" value={draft.body_tracking} onChange={(v) => set("body_tracking", v)} min={-0.05} max={0.3} step={0.005} unit="em" />
          <Slider label="Heading line height" value={draft.heading_line_height} onChange={(v) => set("heading_line_height", v)} min={0.9} max={2} step={0.05} />
          <Slider label="Body line height" value={draft.body_line_height} onChange={(v) => set("body_line_height", v)} min={1} max={2.4} step={0.05} />
          <div className="flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={draft.heading_uppercase} onChange={(e) => set("heading_uppercase", e.target.checked)} />
              Uppercase headings
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={draft.heading_italic} onChange={(e) => set("heading_italic", e.target.checked)} />
              Italic headings
            </label>
          </div>
        </Section>

        <Section title="Colours" description="Site-wide palette. Every component uses these tokens.">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ColorField label="Background" value={draft.color_background} onChange={(v) => set("color_background", v)} />
            <ColorField label="Text" value={draft.color_foreground} onChange={(v) => set("color_foreground", v)} />
            <ColorField label="Muted text" value={draft.color_muted_foreground} onChange={(v) => set("color_muted_foreground", v)} />
            <ColorField label="Primary" value={draft.color_primary} onChange={(v) => set("color_primary", v)} />
            <ColorField label="Accent" value={draft.color_accent} onChange={(v) => set("color_accent", v)} />
            <ColorField label="Borders" value={draft.color_border} onChange={(v) => set("color_border", v)} />
            <ColorField label="Card surface" value={draft.color_card} onChange={(v) => set("color_card", v)} />
          </div>
        </Section>

        <Section title="Cards, grids & layout" description="Corner style, borders, spacing and shadows for every card and grid.">
          <Slider label="Global corner radius" value={draft.radius} onChange={(v) => set("radius", v)} min={0} max={2} step={0.05} unit="rem" />
          <Slider label="Card corner radius" value={draft.card_radius} onChange={(v) => set("card_radius", v)} min={0} max={2.5} step={0.05} unit="rem" />
          <Slider label="Image corner radius" value={draft.image_radius} onChange={(v) => set("image_radius", v)} min={0} max={2.5} step={0.05} unit="rem" />
          <Slider label="Card border width" value={draft.card_border_width} onChange={(v) => set("card_border_width", v)} min={0} max={6} step={1} unit="px" />
          <Slider label="Card padding" value={draft.card_padding} onChange={(v) => set("card_padding", v)} min={0} max={3} step={0.05} unit="rem" />
          <Slider label="Grid gap" value={draft.grid_gap} onChange={(v) => set("grid_gap", v)} min={0} max={4} step={0.05} unit="rem" />
          <Slider label="Section spacing" value={draft.section_spacing} onChange={(v) => set("section_spacing", v)} min={0} max={14} step={0.25} unit="rem" />
          <div>
            <label className={labelClass}>Card shadow</label>
            <select value={draft.card_shadow} onChange={(e) => set("card_shadow", e.target.value as SiteTheme["card_shadow"])} className={inputClass}>
              <option value="none">None (flat)</option>
              <option value="sm">Subtle</option>
              <option value="md">Medium</option>
              <option value="lg">Dramatic</option>
            </select>
          </div>

          {/* Live preview card */}
          <div className="pt-2">
            <p className={labelClass}>Preview</p>
            <div className="themed-card">
              <h4 className="text-base mb-1">Sample card title</h4>
              <p className="text-sm text-muted-foreground">
                This card uses your current corner radius, border, padding and shadow settings.
              </p>
            </div>
          </div>
        </Section>
      </div>
    </div>
  );
};

export default AdminThemeManager;
