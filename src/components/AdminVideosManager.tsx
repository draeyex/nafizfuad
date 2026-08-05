import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Plus, Trash2, Edit2, X, Star, Loader2, RefreshCw } from "lucide-react";
import { extractYoutubeId, youtubeThumbnail, handleThumbFallback, fetchYoutubeMeta } from "@/lib/youtube";
import DeleteConfirmDialog from "@/components/DeleteConfirmDialog";


type Video = {
  id: string;
  title: string;
  description: string | null;
  youtube_url: string;
  youtube_id: string;
  thumbnail_url: string | null;
  position: number;
  featured: boolean;
};

const empty = {
  title: "",
  description: "",
  youtube_url: "",
  thumbnail_url: "",
  position: 0,
  featured: false,
};

const inputClass =
  "w-full bg-transparent border border-border rounded px-3 py-2 text-sm focus:outline-none focus:border-foreground transition-colors";
const labelClass = "block text-xs uppercase tracking-wider text-muted-foreground mb-1.5";

const AdminVideosManager = () => {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<typeof empty & { id?: string } | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    name: string;
    onConfirm: () => void;
  }>({ open: false, name: "", onConfirm: () => {} });

  const fetchVideos = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("videos")
      .select("*")
      .order("position", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) toast({ title: "Failed to load videos", variant: "destructive" });
    setVideos((data as Video[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchVideos();
  }, []);

  // --- Auto-fetch YouTube metadata -------------------------------------
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const lastFetchedId = useRef<string | null>(null);

  const loadMeta = async (videoId: string, opts: { force?: boolean } = {}) => {
    setFetchingMeta(true);
    const meta = await fetchYoutubeMeta(videoId);
    setFetchingMeta(false);
    if (!meta) {
      if (opts.force) toast({ title: "Couldn't fetch video details", variant: "destructive" });
      return;
    }
    setEditing((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        title: opts.force || !prev.title.trim() ? meta.title || prev.title : prev.title,
        description:
          opts.force || !prev.description.trim() ? meta.description || prev.description : prev.description,
        thumbnail_url:
          opts.force || !prev.thumbnail_url.trim() ? meta.thumbnail || prev.thumbnail_url : prev.thumbnail_url,
      };
    });
    if (opts.force) toast({ title: "Details refreshed from YouTube" });
  };

  // Debounced auto-fill whenever a new, valid YouTube URL is pasted.
  const currentUrl = editing?.youtube_url ?? "";
  useEffect(() => {
    if (!editing) {
      lastFetchedId.current = null;
      return;
    }
    const id = extractYoutubeId(currentUrl);
    if (!id || id === lastFetchedId.current) return;
    const t = setTimeout(() => {
      lastFetchedId.current = id;
      loadMeta(id);
    }, 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUrl, !!editing]);



  const startEdit = (v?: Video) => {
    if (v)
      setEditing({
        id: v.id,
        title: v.title,
        description: v.description || "",
        youtube_url: v.youtube_url,
        thumbnail_url: v.thumbnail_url || "",
        position: v.position,
        featured: v.featured,
      });
    else setEditing({ ...empty });
  };

  const save = async () => {
    if (!editing) return;
    const id = extractYoutubeId(editing.youtube_url);
    if (!id) {
      toast({ title: "Invalid YouTube URL", variant: "destructive" });
      return;
    }
    if (!editing.title.trim()) {
      toast({ title: "Title is required", variant: "destructive" });
      return;
    }
    const payload = {
      title: editing.title.trim(),
      description: editing.description.trim() || null,
      youtube_url: editing.youtube_url.trim(),
      youtube_id: id,
      thumbnail_url: editing.thumbnail_url.trim() || null,
      position: Number(editing.position) || 0,
      featured: editing.featured,
    };

    if (editing.id) {
      const { error } = await supabase.from("videos").update(payload).eq("id", editing.id);
      if (error) return toast({ title: "Save failed", description: error.message, variant: "destructive" });
      toast({ title: "Video updated" });
    } else {
      const { error } = await supabase.from("videos").insert([payload]);
      if (error) return toast({ title: "Save failed", description: error.message, variant: "destructive" });
      toast({ title: "Video added" });
    }
    setEditing(null);
    fetchVideos();
  };

  const removeVideo = (v: Video) => {
    setDeleteDialog({
      open: true,
      name: v.title,
      onConfirm: async () => {
        const { error } = await supabase.from("videos").delete().eq("id", v.id);
        if (error) toast({ title: "Delete failed", variant: "destructive" });
        else toast({ title: "Video deleted" });
        fetchVideos();
      },
    });
  };

  if (editing) {
    const previewId = extractYoutubeId(editing.youtube_url);
    return (
      <div className="space-y-6 max-w-3xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium">{editing.id ? "Edit Video" : "Add Video"}</h2>
          <button onClick={() => setEditing(null)} className="text-muted-foreground hover:text-foreground">
            <X size={18} />
          </button>
        </div>

        <div>
          <label className={labelClass}>YouTube URL *</label>
          <div className="flex gap-2">
            <input
              value={editing.youtube_url}
              onChange={(e) => setEditing({ ...editing, youtube_url: e.target.value })}
              placeholder="https://www.youtube.com/watch?v=..."
              className={inputClass}
            />
            <button
              type="button"
              disabled={!previewId || fetchingMeta}
              onClick={() => previewId && loadMeta(previewId, { force: true })}
              title="Re-fetch title, description and HD thumbnail from YouTube"
              className="shrink-0 flex items-center gap-1.5 px-3 py-2 text-xs border border-border rounded hover:bg-secondary transition-colors disabled:opacity-40"
            >
              {fetchingMeta ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
              Fetch
            </button>
          </div>
          {editing.youtube_url && !previewId && (
            <p className="text-xs text-destructive mt-1">Couldn't extract a YouTube ID from this URL.</p>
          )}
          {fetchingMeta && (
            <p className="text-xs text-muted-foreground mt-1">Fetching video details from YouTube…</p>
          )}
          {!fetchingMeta && previewId && (
            <p className="text-xs text-muted-foreground mt-1">
              Title, description and the highest-quality thumbnail are filled in automatically — edit them freely below.
            </p>
          )}
        </div>


        {previewId && (
          <div className="aspect-video bg-muted overflow-hidden rounded">
            <img
              src={editing.thumbnail_url || youtubeThumbnail(previewId, "max")}
              alt="Preview"
              className="w-full h-full object-cover"
              onError={(e) => (handleThumbFallback(e, previewId))}
            />
          </div>
        )}

        <div>
          <label className={labelClass}>Title *</label>
          <input
            value={editing.title}
            onChange={(e) => setEditing({ ...editing, title: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Description</label>
          <textarea
            value={editing.description}
            onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            rows={3}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Custom Thumbnail URL (optional)</label>
          <input
            value={editing.thumbnail_url}
            onChange={(e) => setEditing({ ...editing, thumbnail_url: e.target.value })}
            placeholder="Leave blank to use YouTube thumbnail"
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Position</label>
            <input
              type="number"
              value={editing.position}
              onChange={(e) => setEditing({ ...editing, position: Number(e.target.value) })}
              className={inputClass}
            />
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={editing.featured}
                onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
              />
              Featured
            </label>
          </div>
        </div>

        <div className="flex gap-3 pt-4">
          <button
            onClick={save}
            className="px-5 py-2 bg-primary text-primary-foreground text-sm rounded hover:bg-primary/90 transition-colors"
          >
            {editing.id ? "Save Changes" : "Add Video"}
          </button>
          <button
            onClick={() => setEditing(null)}
            className="px-5 py-2 border border-border text-sm rounded hover:bg-secondary transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">Videos ({videos.length})</h2>
        <button
          onClick={() => startEdit()}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm rounded hover:bg-primary/90 transition-colors"
        >
          <Plus size={16} /> Add Video
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : videos.length === 0 ? (
        <p className="text-sm text-muted-foreground">No videos yet. Add your first YouTube video.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {videos.map((v) => (
            <div key={v.id} className="border border-border rounded-lg overflow-hidden bg-secondary/20">
              <div className="aspect-video bg-muted relative">
                <img
                  src={v.thumbnail_url || youtubeThumbnail(v.youtube_id, "max")}
                  alt={v.title}
                  className="w-full h-full object-cover"
                  onError={(e) => (handleThumbFallback(e, v.youtube_id))}
                />
                {v.featured && (
                  <span className="absolute top-2 left-2 flex items-center gap-1 px-2 py-1 bg-background/90 text-xs rounded">
                    <Star size={12} className="fill-foreground" /> Featured
                  </span>
                )}
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h3 className="text-sm font-medium leading-snug">{v.title}</h3>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">#{v.position}</span>
                </div>
                {v.description && (
                  <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{v.description}</p>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={() => startEdit(v)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-border rounded hover:bg-secondary transition-colors"
                  >
                    <Edit2 size={12} /> Edit
                  </button>
                  <button
                    onClick={() => removeVideo(v)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-destructive/40 text-destructive rounded hover:bg-destructive/10 transition-colors"
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <DeleteConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, name: "", onConfirm: () => {} })}
        onConfirm={deleteDialog.onConfirm}
        itemName={deleteDialog.name}
      />
    </div>
  );
};

export default AdminVideosManager;
