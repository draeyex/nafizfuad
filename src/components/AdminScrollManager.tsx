import { useEffect, useState } from "react";
import { toast } from "@/hooks/use-toast";
import { RotateCcw, Save, MousePointer2 } from "lucide-react";
import {
  DEFAULT_SCROLL_SETTINGS,
  SCROLL_PRESETS,
  saveScrollSettings,
  useInvalidateScrollSettings,
  useScrollSettings,
  type ScrollSettings,
} from "@/hooks/useScrollSettings";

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
    <input
      type="range" min={min} max={max} step={step} value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-foreground"
    />
    {hint && <p className="text-[11px] text-muted-foreground mt-1">{hint}</p>}
  </div>
);

const PathList = ({ label, hint, value, onChange }: { label: string; hint: string; value: string[]; onChange: (v: string[]) => void }) => (
  <div>
    <label className={labelClass}>{label}</label>
    <textarea
      rows={3}
      value={value.join("\n")}
      onChange={(e) => onChange(e.target.value.split("\n").map((s) => s.trim()).filter(Boolean))}
      className={inputClass + " font-mono text-xs"}
      placeholder={"/home\n/photography/*"}
    />
    <p className="text-[11px] text-muted-foreground mt-1">{hint}</p>
  </div>
);

const AdminScrollManager = () => {
  const { data, isLoading } = useScrollSettings();
  const invalidate = useInvalidateScrollSettings();
  const [draft, setDraft] = useState<ScrollSettings>(DEFAULT_SCROLL_SETTINGS);
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (data) setDraft(data); }, [data]);

  const set = <K extends keyof ScrollSettings>(key: K, value: ScrollSettings[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const save = async () => {
    setSaving(true);
    try {
      await saveScrollSettings(draft);
      invalidate();
      toast({ title: "Scrolling saved", description: "Settings are live across the website." });
    } catch (e: any) {
      toast({ title: "Save failed", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading scroll settings…</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-medium flex items-center gap-2"><MousePointer2 size={16} /> Smooth Scrolling</h2>
          <p className="text-xs text-muted-foreground">
            Powered by Lenis. Save to apply site-wide — no code changes needed.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { setDraft(DEFAULT_SCROLL_SETTINGS); toast({ title: "Reset to defaults", description: "Click Save to apply." }); }}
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
        <Section title="Master switch" description="Turn smooth scrolling on or off for the whole website.">
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={draft.enabled} onChange={(e) => set("enabled", e.target.checked)} className="h-4 w-4 accent-foreground" />
            <span className="text-sm">{draft.enabled ? "Smooth scrolling enabled" : "Using native browser scrolling"}</span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={draft.respectReducedMotion} onChange={(e) => set("respectReducedMotion", e.target.checked)} className="h-4 w-4 accent-foreground" />
            <span className="text-sm">Respect “reduced motion” accessibility setting</span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={draft.smoothTouch} onChange={(e) => set("smoothTouch", e.target.checked)} className="h-4 w-4 accent-foreground" />
            <span className="text-sm">Smooth scrolling on touch devices</span>
          </label>
        </Section>

        <Section title="Presets" description="One-click starting points. You can fine-tune after applying.">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SCROLL_PRESETS.map((p) => (
              <button key={p.name} onClick={() => setDraft((d) => ({ ...d, ...p.values }))}
                className="text-left border border-border rounded p-3 hover:bg-secondary transition-colors">
                <span className="text-sm font-medium block">{p.name}</span>
                <span className="text-[11px] text-muted-foreground">{p.description}</span>
              </button>
            ))}
          </div>
        </Section>

        <Section title="Feel & speed" description="Fine-grained control over the scroll animation.">
          <div>
            <label className={labelClass}>Scroll style</label>
            <select value={draft.mode} onChange={(e) => set("mode", e.target.value as ScrollSettings["mode"])} className={inputClass}>
              <option value="lerp">Interpolated (smoothness value)</option>
              <option value="duration">Timed (duration + easing)</option>
            </select>
          </div>
          {draft.mode === "lerp" ? (
            <Slider label="Smoothness" value={draft.lerp} onChange={(v) => set("lerp", v)} min={0.02} max={0.25} step={0.01}
              hint="Lower = smoother and floatier, higher = snappier." />
          ) : (
            <Slider label="Duration" value={draft.duration} onChange={(v) => set("duration", v)} min={0.3} max={3} step={0.1} unit="s" />
          )}
          <Slider label="Mouse wheel speed" value={draft.wheelMultiplier} onChange={(v) => set("wheelMultiplier", v)} min={0.3} max={3} step={0.1} unit="×" />
          <Slider label="Touch speed" value={draft.touchMultiplier} onChange={(v) => set("touchMultiplier", v)} min={0.3} max={3} step={0.1} unit="×" />
          <div>
            <label className={labelClass}>Easing curve</label>
            <select value={draft.easing} onChange={(e) => set("easing", e.target.value as ScrollSettings["easing"])} className={inputClass}>
              <option value="expo">Exponential (default)</option>
              <option value="power2">Gentle</option>
              <option value="power4">Sharp</option>
              <option value="linear">Linear</option>
              <option value="elastic">Elastic</option>
            </select>
          </div>
        </Section>

        <Section title="Pages" description="Control exactly which pages use smooth scrolling.">
          <PathList
            label="Only these pages"
            hint="Leave empty for every page. One path per line. Use /photography/* to match sub-pages."
            value={draft.includePaths}
            onChange={(v) => set("includePaths", v)}
          />
          <PathList
            label="Never on these pages"
            hint="Always native scrolling here — wins over the list above."
            value={draft.excludePaths}
            onChange={(v) => set("excludePaths", v)}
          />
        </Section>

        <Section
          title="Stacked sections"
          description="Sections stay pinned while the next one scrolls over them — the layered effect used on chintasthapatya.com."
        >
          <div>
            <label className={labelClass}>Effect</label>
            <select
              value={draft.sectionFx}
              onChange={(e) => set("sectionFx", e.target.value as ScrollSettings["sectionFx"])}
              className={inputClass}
            >
              <option value="off">Off — normal scrolling</option>
              <option value="stack">Stacked — sections scroll over each other</option>
              <option value="stack-dim">Stacked + dim — outgoing section fades back</option>
            </select>
            <p className="text-[11px] text-muted-foreground mt-1">
              Sections taller than the screen scroll normally so nothing is ever cut off.
            </p>
          </div>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.sectionFxMobile}
              onChange={(e) => set("sectionFxMobile", e.target.checked)}
              className="h-4 w-4 accent-foreground"
            />
            <span className="text-sm">Also apply on phones and tablets</span>
          </label>
        </Section>

      </div>
    </div>
  );
};

export default AdminScrollManager;
