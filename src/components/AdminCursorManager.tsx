import { useEffect, useState } from "react";
import { toast } from "@/hooks/use-toast";
import { RotateCcw, Save, MousePointerClick } from "lucide-react";
import {
  CURSOR_PRESETS,
  DEFAULT_CURSOR_SETTINGS,
  saveCursorSettings,
  useCursorSettings,
  useInvalidateCursorSettings,
  type CursorSettings,
} from "@/hooks/useCursorSettings";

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

const Slider = ({
  label, value, onChange, min, max, step, unit, hint,
}: {
  label: string; value: number; onChange: (v: number) => void;
  min: number; max: number; step: number; unit?: string; hint?: string;
}) => (
  <div>
    <div className="flex items-center justify-between mb-1.5">
      <label className={labelClass + " mb-0"}>{label}</label>
      <span className="text-xs text-muted-foreground tabular-nums">{value}{unit || ""}</span>
    </div>
    <input type="range" min={min} max={max} step={step} value={value}
      onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-foreground" />
    {hint && <p className="text-[11px] text-muted-foreground mt-1">{hint}</p>}
  </div>
);

const ColorField = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
  <div>
    <label className={labelClass}>{label}</label>
    <div className="flex gap-2 items-center">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-12 bg-transparent border border-border rounded cursor-pointer" />
      <input value={value} onChange={(e) => onChange(e.target.value)} className={inputClass + " font-mono text-xs"} />
    </div>
  </div>
);

const AdminCursorManager = () => {
  const { data, isLoading } = useCursorSettings();
  const invalidate = useInvalidateCursorSettings();
  const [draft, setDraft] = useState<CursorSettings>(DEFAULT_CURSOR_SETTINGS);
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (data) setDraft(data); }, [data]);

  const set = <K extends keyof CursorSettings>(key: K, value: CursorSettings[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const save = async () => {
    setSaving(true);
    try {
      await saveCursorSettings(draft);
      invalidate();
      toast({ title: "Cursor saved", description: "Settings are live across the website." });
    } catch (e: any) {
      toast({ title: "Save failed", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading cursor settings…</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-medium flex items-center gap-2"><MousePointerClick size={16} /> Custom Cursor</h2>
          <p className="text-xs text-muted-foreground">Lenis-style cursor. Save to apply site-wide — no code changes needed.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { setDraft(DEFAULT_CURSOR_SETTINGS); toast({ title: "Reset to defaults", description: "Click Save to apply." }); }}
            className="flex items-center gap-1.5 px-4 py-2 border border-border text-sm rounded hover:bg-secondary transition-colors">
            <RotateCcw size={14} /> Reset
          </button>
          <button onClick={save} disabled={saving}
            className="flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground text-sm rounded hover:bg-primary/90 disabled:opacity-50 transition-colors">
            <Save size={14} /> {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Section title="Master switch" description="Turn the custom cursor on or off for the whole website.">
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={draft.enabled} onChange={(e) => set("enabled", e.target.checked)} className="h-4 w-4 accent-foreground" />
            <span className="text-sm">{draft.enabled ? "Custom cursor enabled" : "Using the default system cursor"}</span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={draft.hideNativeCursor} onChange={(e) => set("hideNativeCursor", e.target.checked)} className="h-4 w-4 accent-foreground" />
            <span className="text-sm">Hide the default system cursor</span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={draft.disableOnTouch} onChange={(e) => set("disableOnTouch", e.target.checked)} className="h-4 w-4 accent-foreground" />
            <span className="text-sm">Disable on touch devices (recommended)</span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={draft.mixBlend} onChange={(e) => set("mixBlend", e.target.checked)} className="h-4 w-4 accent-foreground" />
            <span className="text-sm">Invert colours over content (blend mode)</span>
          </label>
        </Section>

        <Section title="Presets" description="One-click starting points. Fine-tune after applying.">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {CURSOR_PRESETS.map((p) => (
              <button key={p.name} onClick={() => setDraft((d) => ({ ...d, ...p.values }))}
                className="text-left border border-border rounded p-3 hover:bg-secondary transition-colors">
                <span className="text-sm font-medium block">{p.name}</span>
                <span className="text-[11px] text-muted-foreground">{p.description}</span>
              </button>
            ))}
          </div>
        </Section>

        <Section title="Style" description="Shape, size and colours.">
          <div>
            <label className={labelClass}>Shape</label>
            <select value={draft.shape} onChange={(e) => set("shape", e.target.value as CursorSettings["shape"])} className={inputClass}>
              <option value="dot-ring">Dot + trailing ring</option>
              <option value="circle">Dot only</option>
              <option value="ring">Ring only</option>
              <option value="square">Square</option>
              <option value="blend">Soft blob</option>
            </select>
          </div>
          <Slider label="Dot size" value={draft.dotSize} onChange={(v) => set("dotSize", v)} min={2} max={40} step={1} unit="px" />
          <Slider label="Ring size" value={draft.ringSize} onChange={(v) => set("ringSize", v)} min={10} max={120} step={1} unit="px" />
          <Slider label="Ring thickness" value={draft.ringThickness} onChange={(v) => set("ringThickness", v)} min={0.5} max={6} step={0.5} unit="px" />
          <ColorField label="Dot colour" value={draft.dotColor} onChange={(v) => set("dotColor", v)} />
          <ColorField label="Ring colour" value={draft.ringColor} onChange={(v) => set("ringColor", v)} />
          <Slider label="Opacity" value={draft.opacity} onChange={(v) => set("opacity", v)} min={0.1} max={1} step={0.05} />
        </Section>

        <Section title="Motion" description="How the cursor follows and reacts.">
          <Slider label="Smoothness" value={draft.smoothness} onChange={(v) => set("smoothness", v)} min={0.03} max={1} step={0.01}
            hint="Lower = lazier trailing, higher = instant." />
          <Slider label="Hover scale" value={draft.hoverScale} onChange={(v) => set("hoverScale", v)} min={1} max={4} step={0.1} unit="×"
            hint="How much the cursor grows over links and buttons." />
        </Section>
      </div>
    </div>
  );
};

export default AdminCursorManager;
