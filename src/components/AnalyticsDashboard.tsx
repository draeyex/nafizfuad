import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { TrendingUp, Users, Eye, Smartphone, Monitor, Tablet, Globe } from "lucide-react";

type PageView = {
  id: number;
  path: string;
  referrer: string | null;
  device: string | null;
  session_id: string | null;
  created_at: string;
};

const RANGES = [
  { key: "24h", label: "Last 24h", ms: 24 * 60 * 60 * 1000 },
  { key: "7d", label: "Last 7 days", ms: 7 * 24 * 60 * 60 * 1000 },
  { key: "30d", label: "Last 30 days", ms: 30 * 24 * 60 * 60 * 1000 },
  { key: "all", label: "All time", ms: 0 },
];

const AnalyticsDashboard = () => {
  const [range, setRange] = useState("7d");
  const [views, setViews] = useState<PageView[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    const r = RANGES.find((x) => x.key === range)!;
    let q = supabase
      .from("page_views")
      .select("id,path,referrer,device,session_id,created_at")
      .order("created_at", { ascending: false })
      .limit(5000);
    if (r.ms > 0) {
      q = q.gte("created_at", new Date(Date.now() - r.ms).toISOString());
    }
    const { data, error } = await q;
    if (!error) setViews((data as PageView[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
    const id = setInterval(fetchData, 30000); // refresh every 30s
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range]);

  const stats = useMemo(() => {
    const visitors = new Set(views.map((v) => v.session_id).filter(Boolean));
    const topPages = new Map<string, number>();
    const devices = new Map<string, number>();
    const sources = new Map<string, number>();

    for (const v of views) {
      topPages.set(v.path, (topPages.get(v.path) || 0) + 1);
      devices.set(v.device || "unknown", (devices.get(v.device || "unknown") || 0) + 1);
      let src = "Direct";
      if (v.referrer) {
        try {
          src = new URL(v.referrer).hostname.replace(/^www\./, "");
        } catch {
          src = "Direct";
        }
      }
      sources.set(src, (sources.get(src) || 0) + 1);
    }

    const sortMap = (m: Map<string, number>) =>
      Array.from(m.entries()).sort((a, b) => b[1] - a[1]);

    // Hourly buckets for the last 24h (or daily for longer ranges)
    const useDaily = range !== "24h";
    const buckets = new Map<string, number>();
    for (const v of views) {
      const d = new Date(v.created_at);
      const key = useDaily
        ? d.toISOString().slice(0, 10)
        : `${d.getHours()}:00`;
      buckets.set(key, (buckets.get(key) || 0) + 1);
    }
    const trend = Array.from(buckets.entries()).sort((a, b) =>
      a[0].localeCompare(b[0])
    );

    return {
      pageViews: views.length,
      visitors: visitors.size,
      topPages: sortMap(topPages).slice(0, 8),
      devices: sortMap(devices),
      sources: sortMap(sources).slice(0, 6),
      trend,
    };
  }, [views, range]);

  const maxTrend = Math.max(1, ...stats.trend.map((t) => t[1]));
  const deviceIcon = (d: string) =>
    d === "mobile" ? Smartphone : d === "tablet" ? Tablet : Monitor;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-medium">Website Analytics</h2>
          <p className="text-xs text-muted-foreground">
            Auto-refreshes every 30 seconds · {views.length} events loaded
          </p>
        </div>
        <div className="flex gap-1 bg-secondary/40 rounded p-1">
          {RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              className={`px-3 py-1.5 text-xs rounded transition-colors ${
                range === r.key
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Kpi label="Page Views" value={stats.pageViews} icon={<Eye size={16} />} />
        <Kpi label="Unique Visitors" value={stats.visitors} icon={<Users size={16} />} />
        <Kpi label="Top Page" value={stats.topPages[0]?.[0] || "—"} icon={<TrendingUp size={16} />} small />
        <Kpi label="Top Source" value={stats.sources[0]?.[0] || "—"} icon={<Globe size={16} />} small />
      </div>

      {/* Trend chart */}
      <Card title={range === "24h" ? "Views by Hour" : "Views by Day"}>
        {stats.trend.length === 0 ? (
          <p className="text-sm text-muted-foreground">No data in this range yet.</p>
        ) : (
          <div className="flex items-end gap-1 h-40">
            {stats.trend.map(([k, v]) => (
              <div key={k} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                <div
                  className="w-full bg-foreground rounded-t transition-all"
                  style={{ height: `${(v / maxTrend) * 100}%`, minHeight: "2px" }}
                  title={`${k}: ${v}`}
                />
                <span className="text-[10px] text-muted-foreground truncate w-full text-center">
                  {k}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Top Pages">
          <List
            items={stats.topPages}
            renderLabel={(k) => <span className="font-mono text-xs">{k}</span>}
          />
        </Card>

        <Card title="Traffic Sources">
          <List items={stats.sources} renderLabel={(k) => k} />
        </Card>

        <Card title="Devices">
          <div className="space-y-3">
            {stats.devices.length === 0 && (
              <p className="text-sm text-muted-foreground">No data.</p>
            )}
            {stats.devices.map(([d, v]) => {
              const Icon = deviceIcon(d);
              const pct = stats.pageViews ? (v / stats.pageViews) * 100 : 0;
              return (
                <div key={d}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="flex items-center gap-2 capitalize">
                      <Icon size={14} /> {d}
                    </span>
                    <span className="text-muted-foreground text-xs">
                      {v} ({pct.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full bg-foreground"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card title="Recent Activity">
          <div className="space-y-1.5 max-h-64 overflow-y-auto">
            {views.slice(0, 30).map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between text-xs gap-3 py-1 border-b border-border/40 last:border-0"
              >
                <span className="font-mono truncate">{v.path}</span>
                <span className="text-muted-foreground whitespace-nowrap">
                  {new Date(v.created_at).toLocaleTimeString()}
                </span>
              </div>
            ))}
            {views.length === 0 && !loading && (
              <p className="text-sm text-muted-foreground">No activity yet.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

const Kpi = ({
  label,
  value,
  icon,
  small,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  small?: boolean;
}) => (
  <div className="border border-border rounded-lg p-4 bg-secondary/20">
    <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wider mb-2">
      {icon} {label}
    </div>
    <div className={small ? "text-base font-medium truncate" : "text-3xl font-display font-light"}>
      {value}
    </div>
  </div>
);

const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="border border-border rounded-lg p-5 bg-secondary/20">
    <h3 className="text-sm font-medium uppercase tracking-wider text-muted-foreground mb-4">
      {title}
    </h3>
    {children}
  </div>
);

const List = ({
  items,
  renderLabel,
}: {
  items: [string, number][];
  renderLabel: (k: string) => React.ReactNode;
}) => {
  const total = items.reduce((s, [, v]) => s + v, 0) || 1;
  return (
    <div className="space-y-2">
      {items.length === 0 && <p className="text-sm text-muted-foreground">No data.</p>}
      {items.map(([k, v]) => {
        const pct = (v / total) * 100;
        return (
          <div key={k}>
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="truncate">{renderLabel(k)}</span>
              <span className="text-muted-foreground text-xs whitespace-nowrap">{v}</span>
            </div>
            <div className="h-1 bg-secondary rounded-full overflow-hidden">
              <div className="h-full bg-foreground/70" style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default AnalyticsDashboard;
