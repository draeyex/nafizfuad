import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Trash2, Copy, ArrowLeft, RefreshCw, LogOut, Plus, Edit2, X, Upload, Download, Shield, ShieldCheck, Settings, Users, Eye, EyeOff, ChevronDown, ChevronUp, BarChart3, Video, FileText, Palette, MousePointer2, MousePointerClick, Star, Mail, Menu as MenuIcon, Image as ImageIcon, LayoutTemplate as LayoutIcon } from "lucide-react";

import { Link, useNavigate } from "react-router-dom";
import DeleteConfirmDialog from "@/components/DeleteConfirmDialog";
import AdminChatBot from "@/components/AdminChatBot";
import { projects as hardcodedProjects } from "@/data/projects";
import { awards as hardcodedAwards } from "@/data/awards";
import { photos as hardcodedPhotos } from "@/data/photos";
import { uploadToCloudinary, deleteFromCloudinary } from "@/lib/cloudinary";
import { extractYoutubeId, youtubeThumbnail } from "@/lib/youtube";
import AnalyticsDashboard from "@/components/AnalyticsDashboard";
import AdminVideosManager from "@/components/AdminVideosManager";
import AdminWebsiteBuilder from "@/components/AdminWebsiteBuilder";
import AdminPagesManager from "@/components/AdminPagesManager";
import AdminNavManager from "@/components/AdminNavManager";
import AdminThemeManager from "@/components/AdminThemeManager";
import AdminPanelThemeManager from "@/components/AdminPanelThemeManager";
import { useAdminUiTheme, adminThemeVars, adminFontHref } from "@/hooks/useAdminUiTheme";
import AdminScrollManager from "@/components/AdminScrollManager";
import AdminCursorManager from "@/components/AdminCursorManager";
import UserPermissionsEditor from "@/components/UserPermissionsEditor";
import { useMyPermissions, useUserPermissionsAdmin, type PermissionArea } from "@/hooks/usePermissions";
import { setAdminContext } from "@/lib/adminContext";
import { downloadPortfolioArchive } from "@/lib/portfolioExport";
import { Sparkles } from "lucide-react";


type ContactMessage = {
  id: string; name: string; email: string; phone: string | null; message: string; created_at: string;
};
type Credit = { label: string; value: string };
type GalleryItem = { src: string; caption: string; public_id?: string; youtube_id?: string };

type DbProject = {
  id: string; title: string; slug: string; description: string; long_description: string | null;
  location: string; year: string; status: string | null; category: string; size: string | null;
  image_url: string | null; image_public_id?: string | null;
  gallery: GalleryItem[]; credits: Credit[]; created_at: string; position: number;
};
type DbAward = {
  id: string; title: string; slug: string; organization: string; year: string;
  description: string; image_url: string | null; image_public_id?: string | null;
  gallery: GalleryItem[]; created_at: string; position: number;
};
type DbPhoto = {
  id: string; title: string; slug: string; location: string; year: string;
  camera: string; image_url: string | null; image_public_id?: string | null;
  description: string; created_at: string; position: number;
  gallery: GalleryItem[];
};
type ManagedUser = {
  id: string; email: string; created_at: string; last_sign_in_at: string | null; roles: string[];
};

const SUPER_ADMINS = ["ar.nafizfuad@gmail.com", "draeyex@gmail.com"];

const emptyProject = {
  title: "", slug: "", description: "", long_description: "", location: "", year: "",
  status: "", category: "", size: "", image_url: "", image_public_id: "",
  gallery: [] as GalleryItem[], credits: [] as Credit[], position: 0,
};
const emptyAward = {
  title: "", slug: "", organization: "", year: "", description: "",
  image_url: "", image_public_id: "", gallery: [] as GalleryItem[], position: 0,
};
const emptyPhoto = {
  title: "", slug: "", location: "", year: "", camera: "",
  image_url: "", image_public_id: "", description: "", position: 0,
  gallery: [] as GalleryItem[],
};

function toSlug(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

type TabType = "analytics" | "appearance" | "admin-theme" | "messages" | "pages" | "builder" | "navigation" | "scrolling" | "cursor" | "about" | "projects" | "awards" | "photography" | "videos" | "users" | "settings";

const ALL_TAB_KEYS: TabType[] = ["analytics", "appearance", "admin-theme", "pages", "builder", "navigation", "scrolling", "cursor", "messages", "about", "projects", "awards", "photography", "videos", "users", "settings"];

type AboutBlock = {
  id: string;
  kind: string;
  content: string;
  link: string;
  font_family: string;
  font_size: string;
  font_weight: string;
  text_color: string;
  margin_bottom: string;
  line_height: string;
  letter_spacing: string;
  text_align: string;
  uppercase: boolean;
  underline: boolean;
  italic: boolean;
  position: number;
};
type AboutMeta = { id?: string; image_url: string; image_public_id?: string; image_alt: string; image_grayscale: boolean };

const FONT_FAMILIES = ["sans", "display", "body", "hero", "serif", "mono"];
const FONT_SIZES = ["text-xs","text-sm","text-base","text-lg","text-xl","text-2xl","text-3xl","text-4xl","text-5xl","text-6xl"];
const FONT_WEIGHTS = ["font-thin","font-extralight","font-light","font-normal","font-medium","font-semibold","font-bold","font-extrabold","font-black"];
const TEXT_COLORS = ["text-foreground","text-muted-foreground","text-primary","text-accent","text-destructive"];
const MARGINS = ["mb-0","mb-1","mb-2","mb-3","mb-4","mb-6","mb-8","mb-10","mb-12","mb-16"];
const LINE_HEIGHTS = ["leading-none","leading-tight","leading-snug","leading-normal","leading-relaxed","leading-loose"];
const LETTER_SPACING = ["tracking-tighter","tracking-tight","tracking-normal","tracking-wide","tracking-wider","tracking-widest"];
const TEXT_ALIGNS = ["text-left","text-center","text-right"];
const BLOCK_KINDS = ["heading","paragraph","button"];

const Admin = () => {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [projects, setProjects] = useState<DbProject[]>([]);
  const [awards, setAwards] = useState<DbAward[]>([]);
  const [photos, setPhotos] = useState<DbPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [tab, setTab] = useState<TabType>("analytics");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { theme: adminTheme, setTheme: setAdminTheme } = useAdminUiTheme();

  // Load the admin UI font on demand.
  useEffect(() => {
    const id = "admin-ui-font";
    let link = document.getElementById(id) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      document.head.appendChild(link);
    }
    const href = adminFontHref(adminTheme.font_ui);
    if (link.href !== href) link.href = href;
  }, [adminTheme.font_ui]);

  const [uploading, setUploading] = useState(false);
  const [exporting, setExporting] = useState<"projects" | "awards" | "photography" | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [currentUserEmail, setCurrentUserEmail] = useState("");
  const navigate = useNavigate();

  // Project editing
  const [editingProject, setEditingProject] = useState<typeof emptyProject | null>(null);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  // Award editing
  const [editingAward, setEditingAward] = useState<typeof emptyAward | null>(null);
  const [editingAwardId, setEditingAwardId] = useState<string | null>(null);
  // Photo editing
  const [editingPhoto, setEditingPhoto] = useState<typeof emptyPhoto | null>(null);
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);

  // Ad-hoc YouTube URL inputs for gallery-attached videos
  const [projectYtUrl, setProjectYtUrl] = useState("");
  const [awardYtUrl, setAwardYtUrl] = useState("");
  const [photoYtUrl, setPhotoYtUrl] = useState("");

  const addYoutubeItem = (
    url: string,
    current: GalleryItem[],
    onUpdate: (next: GalleryItem[]) => void,
    resetUrl: () => void,
  ) => {
    const id = extractYoutubeId(url.trim());
    if (!id) {
      toast({ title: "Invalid YouTube URL", variant: "destructive" });
      return;
    }
    onUpdate([...current, { src: youtubeThumbnail(id, "max"), caption: "", youtube_id: id }]);
    resetUrl();
  };

  const downloadAll = async (
    kind: "projects" | "awards" | "photography",
    records: DbProject[] | DbAward[] | DbPhoto[],
  ) => {
    setExporting(kind);
    try {
      await downloadPortfolioArchive(kind, records);
      toast({ title: `${records.length} ${kind} downloaded`, description: "The ZIP includes content details and available images." });
    } catch (error) {
      toast({
        title: "Download failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setExporting(null);
    }
  };

  const downloadOne = async (
    kind: "projects" | "awards" | "photography",
    record: DbProject | DbAward | DbPhoto,
  ) => {
    setExportingId(record.id);
    try {
      await downloadPortfolioArchive(kind, [record]);
      toast({ title: `"${record.title}" downloaded`, description: "The ZIP includes its details and available images." });
    } catch (error) {
      toast({
        title: "Download failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setExportingId(null);
    }
  };

  // Categories
  const [categories, setCategories] = useState<string[]>([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [deletingCategory, setDeletingCategory] = useState<string | null>(null);
  const [reassignCategory, setReassignCategory] = useState("");

  // Users
  const [managedUsers, setManagedUsers] = useState<ManagedUser[]>([]);
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRole, setNewUserRole] = useState<"admin" | "user">("user");
  const [usersLoading, setUsersLoading] = useState(false);

  // Account settings
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  // Delete confirmation
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; name: string; onConfirm: () => void }>({
    open: false, name: "", onConfirm: () => {},
  });

  // About section
  const [aboutMeta, setAboutMeta] = useState<AboutMeta>({ image_url: "", image_alt: "Portrait", image_grayscale: true });
  const [aboutBlocks, setAboutBlocks] = useState<AboutBlock[]>([]);
  const [aboutSaving, setAboutSaving] = useState(false);

  const fetchMessages = useCallback(async () => {
    const { data } = await supabase.from("contact_messages").select("*").order("created_at", { ascending: false });
    setMessages(data || []);
  }, []);
  const fetchProjects = useCallback(async () => {
    const { data } = await supabase.from("projects").select("*").order("position", { ascending: true }).order("created_at", { ascending: false });
    setProjects((data as unknown as DbProject[]) || []);
  }, []);
  const fetchAwards = useCallback(async () => {
    const { data } = await supabase.from("awards").select("*").order("position", { ascending: true }).order("created_at", { ascending: false });
    setAwards((data as unknown as DbAward[]) || []);
  }, []);
  const fetchPhotos = useCallback(async () => {
    const { data } = await supabase.from("photography").select("*").order("position", { ascending: true }).order("created_at", { ascending: false });
    setPhotos((data as unknown as DbPhoto[]) || []);
  }, []);
  const fetchCategories = useCallback(async () => {
    const { data } = await supabase.from("categories").select("name").order("name");
    if (data) setCategories(data.map((c: any) => c.name));
  }, []);
  const fetchAbout = useCallback(async () => {
    const [{ data: meta }, { data: blocks }] = await Promise.all([
      supabase.from("about_section").select("*").limit(1).maybeSingle(),
      supabase.from("about_blocks").select("*").order("position", { ascending: true }),
    ]);
    if (meta) setAboutMeta(meta as AboutMeta);
    if (blocks) setAboutBlocks(blocks as AboutBlock[]);
  }, []);

  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const { data, error } = await supabase.functions.invoke("manage-users", {
        body: { action: "list" },
      });
      if (error) throw error;
      setManagedUsers(data.users || []);
    } catch (err: any) {
      toast({ title: "Failed to load users: " + (err.message || "Unknown error"), variant: "destructive" });
    } finally {
      setUsersLoading(false);
    }
  }, []);

  // Sync hardcoded data to DB
  const syncHardcodedData = useCallback(async () => {
    try {
      const [{ data: dbP }, { data: dbA }, { data: dbPh }] = await Promise.all([
        supabase.from("projects").select("slug"),
        supabase.from("awards").select("slug"),
        supabase.from("photography").select("slug"),
      ]);

      const projSlugs = new Set((dbP || []).map((p: any) => p.slug));
      const awardSlugs = new Set((dbA || []).map((a: any) => a.slug));
      const photoSlugs = new Set((dbPh || []).map((p: any) => p.slug));

      const missingProjects = hardcodedProjects.filter(p => !projSlugs.has(p.slug));
      if (missingProjects.length > 0) {
        for (const hp of missingProjects) {
          await supabase.from("projects").insert({
            title: hp.title, slug: hp.slug, description: hp.description,
            long_description: hp.longDescription || null, location: hp.location,
            year: hp.year, status: hp.status || null, category: hp.category,
            size: hp.size || null, image_url: hp.image || null,
            gallery: hp.gallery ? JSON.parse(JSON.stringify(hp.gallery)) : [],
            credits: hp.credits ? JSON.parse(JSON.stringify(hp.credits)) : [],
          });
        }
      }

      const missingAwards = hardcodedAwards.filter(a => !awardSlugs.has(a.slug));
      if (missingAwards.length > 0) {
        for (const ha of missingAwards) {
          await supabase.from("awards").insert({
            title: ha.title, slug: ha.slug, organization: ha.organization,
            year: ha.year, description: ha.description,
            image_url: ha.image || null,
            gallery: ha.gallery ? JSON.parse(JSON.stringify(ha.gallery)) : [],
          });
        }
      }

      const missingPhotos = hardcodedPhotos.filter(p => !photoSlugs.has(p.slug));
      if (missingPhotos.length > 0) {
        for (const hp of missingPhotos) {
          await supabase.from("photography").insert({
            title: hp.title, slug: hp.slug, location: hp.location,
            year: hp.year, camera: hp.camera,
            image_url: hp.image || null, description: hp.description,
          });
        }
      }
    } catch (err) {
      console.error("Sync error:", err);
    }
  }, []);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([fetchMessages(), fetchProjects(), fetchAwards(), fetchPhotos(), fetchCategories(), fetchAbout()]);
    setLoading(false);
  }, [fetchMessages, fetchProjects, fetchAwards, fetchPhotos, fetchCategories, fetchAbout]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      if (!session) navigate("/login");
      else {
        setAuthed(true);
        setCurrentUserEmail(session.user.email || "");
      }
    });
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) navigate("/login");
      else {
        setAuthed(true);
        setCurrentUserEmail(session.user.email || "");
      }
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (authed) {
      syncHardcodedData().then(() => fetchAll());
    }
  }, [authed, syncHardcodedData, fetchAll]);

  useEffect(() => { if (authed && tab === "users") fetchUsers(); }, [authed, tab, fetchUsers]);

  const { can, loading: permsLoading } = useMyPermissions();
  const { map: permMap, toggle: togglePermission } = useUserPermissionsAdmin();

  const handleLogout = async () => { await supabase.auth.signOut(); navigate("/login"); };

  // Publish current admin context so the AI assistant knows what the user is viewing/editing.
  useEffect(() => {
    let editing: any = null;
    if (editingProject) editing = { kind: "project", id: editingProjectId, title: editingProject.title, slug: editingProject.slug, category: editingProject.category, location: editingProject.location, year: editingProject.year, description: editingProject.description, galleryCount: editingProject.gallery.length };
    else if (editingAward) editing = { kind: "award", id: editingAwardId, title: editingAward.title, slug: editingAward.slug, year: editingAward.year, description: editingAward.description, galleryCount: editingAward.gallery.length };
    else if (editingPhoto) editing = { kind: "photo", id: editingPhotoId, title: editingPhoto.title, slug: editingPhoto.slug, location: editingPhoto.location, year: editingPhoto.year, description: editingPhoto.description, galleryCount: editingPhoto.gallery.length };
    setAdminContext({ tab, editing });
  }, [tab, editingProject, editingProjectId, editingAward, editingAwardId, editingPhoto, editingPhotoId]);

  // AI: auto-generate captions for gallery images.
  const [generatingCaptions, setGeneratingCaptions] = useState(false);
  const generateCaptions = async (
    kind: "project" | "award" | "photo",
    gallery: GalleryItem[],
    meta: { title: string; category?: string; location?: string; year?: string; description?: string },
    apply: (g: GalleryItem[]) => void,
    overwrite: boolean,
  ) => {
    const targets = gallery
      .map((g, i) => ({ i, g }))
      .filter(({ g }) => !g.youtube_id && (overwrite || !g.caption?.trim()));
    if (targets.length === 0) {
      toast({ title: "No images need captions" });
      return;
    }
    setGeneratingCaptions(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) { toast({ title: "Not authenticated", variant: "destructive" }); return; }
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          mode: "generate_captions",
          payload: {
            kind, meta,
            images: targets.map(({ i, g }) => ({ index: i, src: g.src })),
          },
        }),
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "Failed" }));
        toast({ title: err.error || "Caption generation failed", variant: "destructive" });
        return;
      }
      const data = await resp.json();
      const captions: { index: number; caption: string }[] = data.captions || [];
      const updated = [...gallery];
      captions.forEach((c) => {
        if (updated[c.index] && !updated[c.index].youtube_id) {
          if (overwrite || !updated[c.index].caption?.trim()) {
            updated[c.index] = { ...updated[c.index], caption: c.caption };
          }
        }
      });
      apply(updated);
      toast({ title: `Applied ${captions.length} caption${captions.length === 1 ? "" : "s"}` });
    } catch (e: any) {
      toast({ title: "Error: " + (e?.message || "Unknown"), variant: "destructive" });
    } finally {
      setGeneratingCaptions(false);
    }
  };

  // Shared Cloudinary upload helper. Returns { url, public_id } or null on failure.
  const uploadImage = async (file: File, folder: string): Promise<{ url: string; public_id: string } | null> => {
    try {
      return await uploadToCloudinary(file, folder);
    } catch (e: any) {
      toast({ title: "Upload failed: " + (e?.message || "Unknown error"), variant: "destructive" });
      return null;
    }
  };

  // ===== MESSAGES =====
  const copyMessage = (msg: ContactMessage) => {
    const text = `Name: ${msg.name}\nEmail: ${msg.email}${msg.phone ? `\nPhone: ${msg.phone}` : ""}\nMessage: ${msg.message}`;
    navigator.clipboard.writeText(text);
    toast({ title: "Copied to clipboard" });
  };
  const deleteMessage = async (id: string) => {
    await supabase.from("contact_messages").delete().eq("id", id);
    setMessages((prev) => prev.filter((m) => m.id !== id));
    toast({ title: "Message deleted" });
  };

  // ===== PROJECTS =====
  const handleProjectImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: "main" | "gallery") => {
    if (!e.target.files || !editingProject) return;
    setUploading(true);
    const slug = editingProject.slug || toSlug(editingProject.title) || `upload-${Date.now()}`;
    if (type === "main") {
      const file = e.target.files[0];
      const res = await uploadImage(file, `projects/${slug}`);
      if (res) {
        // Replace: delete previous Cloudinary asset if any.
        if (editingProject.image_public_id) {
          deleteFromCloudinary([editingProject.image_public_id]);
        }
        setEditingProject({ ...editingProject, image_url: res.url, image_public_id: res.public_id });
      }
    } else {
      const newItems: GalleryItem[] = [];
      for (let i = 0; i < e.target.files.length; i++) {
        const file = e.target.files[i];
        const res = await uploadImage(file, `projects/${slug}/gallery`);
        if (res) newItems.push({ src: res.url, caption: "", public_id: res.public_id });
      }
      setEditingProject({ ...editingProject, gallery: [...editingProject.gallery, ...newItems] });
    }
    setUploading(false);
  };

  const saveProject = async () => {
    if (!editingProject) return;
    const slug = editingProject.slug || toSlug(editingProject.title);
    const payload = {
      title: editingProject.title, slug, description: editingProject.description,
      long_description: editingProject.long_description, location: editingProject.location,
      year: editingProject.year, status: editingProject.status || null, category: editingProject.category,
      size: editingProject.size || null,
      image_url: editingProject.image_url || null,
      image_public_id: editingProject.image_public_id || null,
      gallery: JSON.parse(JSON.stringify(editingProject.gallery)),
      credits: JSON.parse(JSON.stringify(editingProject.credits)),
      position: editingProject.position || 0,
    };
    if (editingProjectId) {
      const { error } = await supabase.from("projects").update(payload).eq("id", editingProjectId);
      if (error) { toast({ title: "Failed to save", variant: "destructive" }); return; }
      toast({ title: "Project updated" });
    } else {
      const { error } = await supabase.from("projects").insert([payload]);
      if (error) { toast({ title: "Failed to create: " + error.message, variant: "destructive" }); return; }
      toast({ title: "Project created" });
    }
    setEditingProject(null); setEditingProjectId(null); fetchProjects();
  };

  const confirmDeleteProject = (p: DbProject) => {
    setDeleteDialog({
      open: true, name: p.title,
      onConfirm: async () => {
        await supabase.from("projects").delete().eq("id", p.id);
        // Best-effort: delete all Cloudinary assets owned by this record.
        const ids = [p.image_public_id, ...((p.gallery || []).map((g) => g.public_id))].filter(Boolean) as string[];
        if (ids.length) deleteFromCloudinary(ids);
        setProjects((prev) => prev.filter((x) => x.id !== p.id));
        toast({ title: "Project deleted" });
        setDeleteDialog({ open: false, name: "", onConfirm: () => {} });
      },
    });
  };

  // ===== AWARDS =====
  const handleAwardImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: "main" | "gallery") => {
    if (!e.target.files || !editingAward) return;
    setUploading(true);
    const slug = editingAward.slug || toSlug(editingAward.title) || `upload-${Date.now()}`;
    if (type === "main") {
      const file = e.target.files[0];
      const res = await uploadImage(file, `awards/${slug}`);
      if (res) {
        if (editingAward.image_public_id) deleteFromCloudinary([editingAward.image_public_id]);
        setEditingAward({ ...editingAward, image_url: res.url, image_public_id: res.public_id });
      }
    } else {
      const newItems: GalleryItem[] = [];
      for (let i = 0; i < e.target.files.length; i++) {
        const file = e.target.files[i];
        const res = await uploadImage(file, `awards/${slug}/gallery`);
        if (res) newItems.push({ src: res.url, caption: "", public_id: res.public_id });
      }
      setEditingAward({ ...editingAward, gallery: [...editingAward.gallery, ...newItems] });
    }
    setUploading(false);
  };

  const saveAward = async () => {
    if (!editingAward) return;
    const slug = editingAward.slug || toSlug(editingAward.title);
    const payload = {
      title: editingAward.title, slug, organization: editingAward.organization,
      year: editingAward.year, description: editingAward.description,
      image_url: editingAward.image_url || null,
      image_public_id: editingAward.image_public_id || null,
      gallery: JSON.parse(JSON.stringify(editingAward.gallery)),
      position: editingAward.position || 0,
    };
    if (editingAwardId) {
      const { error } = await supabase.from("awards").update(payload).eq("id", editingAwardId);
      if (error) { toast({ title: "Failed to save", variant: "destructive" }); return; }
      toast({ title: "Award updated" });
    } else {
      const { error } = await supabase.from("awards").insert([payload]);
      if (error) { toast({ title: "Failed to create: " + error.message, variant: "destructive" }); return; }
      toast({ title: "Award created" });
    }
    setEditingAward(null); setEditingAwardId(null); fetchAwards();
  };

  const confirmDeleteAward = (a: DbAward) => {
    setDeleteDialog({
      open: true, name: a.title,
      onConfirm: async () => {
        await supabase.from("awards").delete().eq("id", a.id);
        const ids = [a.image_public_id, ...((a.gallery || []).map((g) => g.public_id))].filter(Boolean) as string[];
        if (ids.length) deleteFromCloudinary(ids);
        setAwards((prev) => prev.filter((x) => x.id !== a.id));
        toast({ title: "Award deleted" });
        setDeleteDialog({ open: false, name: "", onConfirm: () => {} });
      },
    });
  };

  // ===== PHOTOGRAPHY =====
  const handlePhotoImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: "main" | "gallery" = "main") => {
    if (!e.target.files || !editingPhoto) return;
    setUploading(true);
    const slug = editingPhoto.slug || toSlug(editingPhoto.title) || `upload-${Date.now()}`;
    if (type === "main") {
      const file = e.target.files[0];
      const res = await uploadImage(file, `photography/${slug}`);
      if (res) {
        if (editingPhoto.image_public_id) deleteFromCloudinary([editingPhoto.image_public_id]);
        setEditingPhoto({ ...editingPhoto, image_url: res.url, image_public_id: res.public_id });
      }
    } else {
      const newItems: GalleryItem[] = [];
      for (let i = 0; i < e.target.files.length; i++) {
        const file = e.target.files[i];
        const res = await uploadImage(file, `photography/${slug}/gallery`);
        if (res) newItems.push({ src: res.url, caption: "", public_id: res.public_id });
      }
      setEditingPhoto({ ...editingPhoto, gallery: [...editingPhoto.gallery, ...newItems] });
    }
    setUploading(false);
  };

  const savePhoto = async () => {
    if (!editingPhoto) return;
    const slug = editingPhoto.slug || toSlug(editingPhoto.title);
    const payload = {
      title: editingPhoto.title, slug, location: editingPhoto.location,
      year: editingPhoto.year, camera: editingPhoto.camera,
      image_url: editingPhoto.image_url || null,
      image_public_id: editingPhoto.image_public_id || null,
      description: editingPhoto.description,
      position: editingPhoto.position || 0,
      gallery: JSON.parse(JSON.stringify(editingPhoto.gallery)),
    };
    if (editingPhotoId) {
      const { error } = await supabase.from("photography").update(payload).eq("id", editingPhotoId);
      if (error) { toast({ title: "Failed to save", variant: "destructive" }); return; }
      toast({ title: "Photo updated" });
    } else {
      const { error } = await supabase.from("photography").insert([payload]);
      if (error) { toast({ title: "Failed to create: " + error.message, variant: "destructive" }); return; }
      toast({ title: "Photo created" });
    }
    setEditingPhoto(null); setEditingPhotoId(null); fetchPhotos();
  };

  const confirmDeletePhoto = (p: DbPhoto) => {
    setDeleteDialog({
      open: true, name: p.title,
      onConfirm: async () => {
        await supabase.from("photography").delete().eq("id", p.id);
        const ids = [p.image_public_id, ...((p.gallery || []).map((g) => g.public_id))].filter(Boolean) as string[];
        if (ids.length) deleteFromCloudinary(ids);
        setPhotos((prev) => prev.filter((x) => x.id !== p.id));
        toast({ title: "Photo deleted" });
        setDeleteDialog({ open: false, name: "", onConfirm: () => {} });
      },
    });
  };

  // ===== CATEGORIES =====
  const addCategory = async () => {
    if (!newCategoryName.trim()) return;
    const { error } = await supabase.from("categories").insert({ name: newCategoryName.trim() } as any);
    if (error) { toast({ title: "Category already exists or error", variant: "destructive" }); return; }
    toast({ title: "Category added" });
    setNewCategoryName("");
    fetchCategories();
  };

  const deleteCategory = async (name: string) => {
    if (!reassignCategory || reassignCategory === name) {
      toast({ title: "Select a different category to reassign projects", variant: "destructive" });
      return;
    }
    await supabase.from("projects").update({ category: reassignCategory }).eq("category", name);
    await supabase.from("categories").delete().eq("name", name);
    toast({ title: `Category "${name}" deleted, projects reassigned to "${reassignCategory}"` });
    setDeletingCategory(null);
    setReassignCategory("");
    fetchCategories();
    fetchProjects();
  };

  // ===== USERS =====
  const createUser = async () => {
    if (!newUserEmail || !newUserPassword) return;
    try {
      const { error } = await supabase.functions.invoke("manage-users", {
        body: { action: "create", email: newUserEmail, password: newUserPassword, role: newUserRole },
      });
      if (error) throw error;
      toast({ title: "User created successfully" });
      setNewUserEmail(""); setNewUserPassword(""); setNewUserRole("user");
      fetchUsers();
    } catch (err: any) {
      toast({ title: "Failed: " + (err.message || "Unknown error"), variant: "destructive" });
    }
  };

  const toggleRole = async (userId: string, role: string, currentlyHas: boolean) => {
    try {
      const { error } = await supabase.functions.invoke("manage-users", {
        body: { action: "update_role", user_id: userId, role, grant: !currentlyHas },
      });
      if (error) throw error;
      toast({ title: currentlyHas ? "Role removed" : "Role granted" });
      fetchUsers();
    } catch (err: any) {
      toast({ title: "Failed: " + (err.message || "Unknown error"), variant: "destructive" });
    }
  };

  const deleteUser = (user: ManagedUser) => {
    setDeleteDialog({
      open: true, name: user.email,
      onConfirm: async () => {
        try {
          const { error } = await supabase.functions.invoke("manage-users", {
            body: { action: "delete", user_id: user.id },
          });
          if (error) throw error;
          toast({ title: "User deleted" });
          fetchUsers();
        } catch (err: any) {
          toast({ title: "Failed: " + (err.message || "Unknown error"), variant: "destructive" });
        }
        setDeleteDialog({ open: false, name: "", onConfirm: () => {} });
      },
    });
  };

  // ===== ACCOUNT SETTINGS =====
  const changePassword = async () => {
    if (newPassword !== confirmPassword) {
      toast({ title: "Passwords don't match", variant: "destructive" });
      return;
    }
    if (newPassword.length < 8) {
      toast({ title: "Password must be at least 8 characters", variant: "destructive" });
      return;
    }
    setChangingPassword(true);
    try {
      const { error } = await supabase.functions.invoke("manage-users", {
        body: { action: "change_password", new_password: newPassword },
      });
      if (error) throw error;
      toast({ title: "Password changed successfully" });
      setNewPassword(""); setConfirmPassword("");
    } catch (err: any) {
      toast({ title: "Failed: " + (err.message || "Unknown error"), variant: "destructive" });
    } finally {
      setChangingPassword(false);
    }
  };

  // ===== ABOUT =====
  const handleAboutImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    setUploading(true);
    const file = e.target.files[0];
    const res = await uploadImage(file, "about");
    if (res) {
      if (aboutMeta.image_public_id) deleteFromCloudinary([aboutMeta.image_public_id]);
      setAboutMeta({ ...aboutMeta, image_url: res.url, image_public_id: res.public_id });
    }
    setUploading(false);
  };
  const saveAboutMeta = async () => {
    setAboutSaving(true);
    const payload = {
      image_url: aboutMeta.image_url || "",
      image_public_id: aboutMeta.image_public_id || null,
      image_alt: aboutMeta.image_alt || "Portrait",
      image_grayscale: aboutMeta.image_grayscale,
    };
    let error;
    if (aboutMeta.id) {
      ({ error } = await supabase.from("about_section").update(payload).eq("id", aboutMeta.id));
    } else {
      const res = await supabase.from("about_section").insert(payload).select().maybeSingle();
      error = res.error;
      if (res.data) setAboutMeta(res.data as AboutMeta);
    }
    setAboutSaving(false);
    toast({ title: error ? "Failed to save" : "About image saved", variant: error ? "destructive" : "default" });
  };
  const updateBlock = (id: string, patch: Partial<AboutBlock>) => {
    setAboutBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };
  const saveBlock = async (b: AboutBlock) => {
    const { id, ...rest } = b;
    const { error } = await supabase.from("about_blocks").update(rest).eq("id", id);
    toast({ title: error ? "Failed to save block" : "Block saved", variant: error ? "destructive" : "default" });
  };
  const addBlock = async () => {
    const maxPos = aboutBlocks.reduce((m, b) => Math.max(m, b.position), 0);
    const { data, error } = await supabase
      .from("about_blocks")
      .insert({ kind: "paragraph", content: "New text", position: maxPos + 10 })
      .select()
      .maybeSingle();
    if (error || !data) { toast({ title: "Failed to add", variant: "destructive" }); return; }
    setAboutBlocks((prev) => [...prev, data as AboutBlock]);
  };
  const deleteBlock = (b: AboutBlock) => {
    setDeleteDialog({
      open: true, name: b.content.slice(0, 40) || "Block",
      onConfirm: async () => {
        await supabase.from("about_blocks").delete().eq("id", b.id);
        setAboutBlocks((prev) => prev.filter((x) => x.id !== b.id));
        toast({ title: "Block deleted" });
        setDeleteDialog({ open: false, name: "", onConfirm: () => {} });
      },
    });
  };

  // Keep the active tab valid for the signed-in user's permissions.
  // NOTE: must run before any early return so hook order stays stable.
  const allowedTabKeys = ALL_TAB_KEYS.filter((k) => permsLoading || can(k === "admin-theme" ? "appearance" : (k as PermissionArea)));
  const allowedKeysSig = allowedTabKeys.join(",");
  useEffect(() => {
    if (permsLoading || allowedTabKeys.length === 0) return;
    if (!allowedTabKeys.includes(tab)) setTab(allowedTabKeys[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permsLoading, allowedKeysSig, tab]);

  if (!authed) return null;


  const inputClass = "w-full px-3 py-2 bg-transparent border border-border rounded text-foreground focus:border-accent focus:outline-none";
  const labelClass = "block text-xs text-muted-foreground mb-1 uppercase tracking-wider";

  // Derive all unique categories from projects + DB categories
  const projectCategories = Array.from(new Set(projects.map(p => p.category).filter(Boolean)));
  const allCategories = Array.from(new Set([...categories, ...projectCategories])).sort();

  const allTabs: { key: TabType; label: string; icon?: React.ReactNode; count?: number; group: string }[] = [
    { key: "analytics", label: "Analytics", icon: <BarChart3 size={16} />, group: "Overview" },
    { key: "appearance", label: "Website theme", icon: <Palette size={16} />, group: "Design" },
    { key: "admin-theme", label: "Admin theme", icon: <Palette size={16} />, group: "Design" },
    { key: "navigation", label: "Navigation", icon: <MousePointer2 size={16} />, group: "Design" },
    { key: "scrolling", label: "Scrolling", icon: <MousePointer2 size={16} />, group: "Design" },
    { key: "cursor", label: "Cursor", icon: <MousePointerClick size={16} />, group: "Design" },
    { key: "pages", label: "Pages", icon: <FileText size={16} />, group: "Content" },
    { key: "builder", label: "Website Builder", icon: <LayoutIcon size={16} />, group: "Content" },
    { key: "about", label: "About", icon: <FileText size={16} />, count: aboutBlocks.length, group: "Content" },
    { key: "projects", label: "Projects", icon: <FileText size={16} />, count: projects.length, group: "Content" },
    { key: "awards", label: "Awards", icon: <Star size={16} />, count: awards.length, group: "Content" },
    { key: "photography", label: "Photography", icon: <ImageIcon size={16} />, count: photos.length, group: "Content" },
    { key: "videos", label: "Videos", icon: <Video size={16} />, group: "Content" },
    { key: "messages", label: "Messages", icon: <Mail size={16} />, count: messages.length, group: "Inbox" },
    { key: "users", label: "Users", icon: <Users size={16} />, group: "System" },
    { key: "settings", label: "Settings", icon: <Settings size={16} />, group: "System" },
  ];
  const tabs = allTabs.filter((t) => allowedTabKeys.includes(t.key));
  const groups = Array.from(new Set(tabs.map((t) => t.group)));
  const activeTab = tabs.find((t) => t.key === tab);

  return (
    <div className="admin-shell min-h-screen text-foreground" style={adminThemeVars(adminTheme)}>
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          aria-hidden
        />
      )}

      {/* ===== Sidebar ===== */}
      <aside
        style={{ width: "var(--admin-sidebar-width, 16rem)" }}
        className={`admin-sidebar-surface fixed inset-y-0 left-0 z-50 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          adminTheme.sidebar_border ? "border-r border-border" : ""
        } ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="h-16 flex items-center justify-between px-5 border-b border-border">
          <Link to="/" className="font-display text-sm tracking-[0.2em] uppercase hover:opacity-70 transition-opacity">
            Nafiz Fuad
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-muted-foreground">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
          {groups.map((g) => (
            <div key={g}>
              <p className="px-3 mb-2 text-[10px] uppercase tracking-[0.15em] text-muted-foreground/70">{g}</p>
              <div className="space-y-0.5">
                {tabs
                  .filter((t) => t.group === g)
                  .map((t) => (
                    <button
                      key={t.key}
                      onClick={() => {
                        setTab(t.key);
                        setSidebarOpen(false);
                      }}
                      className={`admin-nav-item w-full flex items-center gap-3 px-3 py-2 text-sm transition-colors ${
                        tab === t.key
                          ? "bg-primary text-primary-foreground font-medium"
                          : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                      }`}
                    >
                      <span className="shrink-0 opacity-80">{t.icon}</span>
                      <span className="flex-1 text-left truncate">{t.label}</span>
                      {t.count !== undefined && (
                        <span className="text-[10px] tabular-nums px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                          {t.count}
                        </span>
                      )}
                    </button>
                  ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-border p-3">
          <div className="px-2 pb-2">
            <p className="text-xs text-muted-foreground truncate">{currentUserEmail}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      {/* ===== Main ===== */}
      <div className="min-h-screen flex flex-col lg:[padding-left:var(--admin-sidebar-width,16rem)]">
        <header className="admin-surface sticky top-0 z-30 h-16 backdrop-blur border-b border-border flex items-center gap-3 px-4 lg:px-8">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 -ml-2 text-muted-foreground">
            <MenuIcon size={20} />
          </button>
          <div className="min-w-0">
            <h1 className="text-base font-medium truncate">{activeTab?.label ?? "Dashboard"}</h1>
            <p className="text-[11px] text-muted-foreground hidden sm:block">Admin Panel</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Link
              to="/"
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 text-xs border border-border rounded hover:bg-secondary transition-colors"
            >
              <ArrowLeft size={14} /> View site
            </Link>
            <button
              onClick={() => { syncHardcodedData().then(() => fetchAll()); }}
              className="p-2 border border-border rounded hover:bg-secondary transition-colors"
              title="Refresh & Sync"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="admin-card mx-auto" style={{ maxWidth: "var(--admin-content-width, 72rem)" }}>

        {tab === "analytics" && <AnalyticsDashboard />}

        {tab === "appearance" && <AdminThemeManager />}

        {tab === "admin-theme" && <AdminPanelThemeManager theme={adminTheme} onChange={setAdminTheme} />}

        {tab === "pages" && <AdminPagesManager />}

        {tab === "builder" && <AdminWebsiteBuilder />}

        {tab === "navigation" && <AdminNavManager />}

        {tab === "scrolling" && <AdminScrollManager />}

        {tab === "cursor" && <AdminCursorManager />}

        {tab === "videos" && <AdminVideosManager />}

        {tab === "messages" && (
          <>
            {loading ? <p className="text-muted-foreground text-center py-16">Loading...</p>
            : messages.length === 0 ? <p className="text-muted-foreground text-center py-16">No messages yet.</p>
            : (
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div key={msg.id} className="border border-border rounded-lg p-5 bg-secondary/30">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <p className="font-medium">{msg.name}</p>
                        <p className="text-sm text-muted-foreground">{msg.email}{msg.phone ? ` • ${msg.phone}` : ""}</p>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => copyMessage(msg)} className="p-2 text-muted-foreground hover:text-foreground transition-colors"><Copy size={14} /></button>
                        <button onClick={() => deleteMessage(msg.id)} className="p-2 text-muted-foreground hover:text-destructive transition-colors"><Trash2 size={14} /></button>
                      </div>
                    </div>
                    <p className="text-sm leading-relaxed">{msg.message}</p>
                    <p className="text-xs text-muted-foreground mt-3">{new Date(msg.created_at).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ===== ABOUT TAB ===== */}
        {tab === "about" && (
          <div className="space-y-8">
            <div className="border border-border rounded-lg p-5 bg-secondary/20 space-y-4">
              <h2 className="text-lg font-medium">Portrait Image</h2>
              {aboutMeta.image_url && (
                <img src={aboutMeta.image_url} alt={aboutMeta.image_alt} className="w-40 h-52 object-cover rounded" />
              )}
              <label className="inline-flex items-center gap-2 px-3 py-2 border border-border rounded cursor-pointer hover:bg-secondary transition-colors text-sm">
                <Upload size={14} /> {uploading ? "Uploading..." : aboutMeta.image_url ? "Replace Image" : "Upload Image"}
                <input type="file" accept="image/*" onChange={handleAboutImageUpload} className="hidden" disabled={uploading} />
              </label>
              <div>
                <label className={labelClass}>Image Alt Text</label>
                <input value={aboutMeta.image_alt} onChange={(e) => setAboutMeta({ ...aboutMeta, image_alt: e.target.value })} className={inputClass} />
              </div>
              <label className="inline-flex items-center gap-2 text-sm">
                <input type="checkbox" checked={aboutMeta.image_grayscale} onChange={(e) => setAboutMeta({ ...aboutMeta, image_grayscale: e.target.checked })} />
                Apply grayscale filter
              </label>
              <div>
                <button onClick={saveAboutMeta} disabled={aboutSaving}
                  className="px-4 py-2 bg-primary text-primary-foreground text-sm rounded hover:bg-primary/90 disabled:opacity-50 transition-colors">
                  {aboutSaving ? "Saving..." : "Save Image Settings"}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium">Text Blocks ({aboutBlocks.length})</h2>
              <button onClick={addBlock} className="flex items-center gap-2 px-3 py-1.5 bg-primary text-primary-foreground text-sm rounded hover:bg-primary/90 transition-colors">
                <Plus size={14} /> Add Block
              </button>
            </div>

            <div className="space-y-4">
              {aboutBlocks.map((b) => (
                <div key={b.id} className="border border-border rounded-lg p-4 bg-secondary/20 space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div>
                      <label className={labelClass}>Type</label>
                      <select value={b.kind} onChange={(e) => updateBlock(b.id, { kind: e.target.value })} className={inputClass}>
                        {BLOCK_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Position</label>
                      <input type="number" value={b.position} onChange={(e) => updateBlock(b.id, { position: parseInt(e.target.value) || 0 })} className={inputClass} />
                    </div>
                    {b.kind === "button" && (
                      <div className="md:col-span-2">
                        <label className={labelClass}>Link (e.g. /projects or https://...)</label>
                        <input value={b.link} onChange={(e) => updateBlock(b.id, { link: e.target.value })} className={inputClass} />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className={labelClass}>Content</label>
                    <textarea value={b.content} onChange={(e) => updateBlock(b.id, { content: e.target.value })}
                      rows={b.kind === "paragraph" ? 4 : 2} className={inputClass + " resize-none"} />
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <label className={labelClass}>Font Family</label>
                      <select value={b.font_family} onChange={(e) => updateBlock(b.id, { font_family: e.target.value })} className={inputClass}>
                        {FONT_FAMILIES.map((f) => <option key={f} value={f}>{f}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Size</label>
                      <select value={b.font_size} onChange={(e) => updateBlock(b.id, { font_size: e.target.value })} className={inputClass}>
                        {FONT_SIZES.map((f) => <option key={f} value={f}>{f}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Weight</label>
                      <select value={b.font_weight} onChange={(e) => updateBlock(b.id, { font_weight: e.target.value })} className={inputClass}>
                        {FONT_WEIGHTS.map((f) => <option key={f} value={f}>{f}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Color</label>
                      <select value={b.text_color} onChange={(e) => updateBlock(b.id, { text_color: e.target.value })} className={inputClass}>
                        {TEXT_COLORS.map((f) => <option key={f} value={f}>{f}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Margin Bottom</label>
                      <select value={b.margin_bottom} onChange={(e) => updateBlock(b.id, { margin_bottom: e.target.value })} className={inputClass}>
                        {MARGINS.map((f) => <option key={f} value={f}>{f}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Line Height</label>
                      <select value={b.line_height} onChange={(e) => updateBlock(b.id, { line_height: e.target.value })} className={inputClass}>
                        {LINE_HEIGHTS.map((f) => <option key={f} value={f}>{f}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Letter Spacing</label>
                      <select value={b.letter_spacing} onChange={(e) => updateBlock(b.id, { letter_spacing: e.target.value })} className={inputClass}>
                        {LETTER_SPACING.map((f) => <option key={f} value={f}>{f}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Align</label>
                      <select value={b.text_align} onChange={(e) => updateBlock(b.id, { text_align: e.target.value })} className={inputClass}>
                        {TEXT_ALIGNS.map((f) => <option key={f} value={f}>{f}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-sm">
                    <label className="inline-flex items-center gap-1.5">
                      <input type="checkbox" checked={b.uppercase} onChange={(e) => updateBlock(b.id, { uppercase: e.target.checked })} /> Uppercase
                    </label>
                    <label className="inline-flex items-center gap-1.5">
                      <input type="checkbox" checked={b.italic} onChange={(e) => updateBlock(b.id, { italic: e.target.checked })} /> Italic
                    </label>
                    <label className="inline-flex items-center gap-1.5">
                      <input type="checkbox" checked={b.underline} onChange={(e) => updateBlock(b.id, { underline: e.target.checked })} /> Underline
                    </label>
                  </div>

                  <div className="flex gap-2 pt-2 border-t border-border">
                    <button onClick={() => saveBlock(b)} className="px-4 py-1.5 bg-primary text-primary-foreground text-xs rounded hover:bg-primary/90 transition-colors">
                      Save Block
                    </button>
                    <button onClick={() => deleteBlock(b)} className="px-3 py-1.5 border border-border text-xs rounded hover:bg-destructive hover:text-destructive-foreground transition-colors">
                      <Trash2 size={12} className="inline mr-1" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ===== PROJECTS TAB ===== */}
        {tab === "projects" && !editingProject && (
          <>
            {/* Category Manager */}
            <div className="border border-border rounded-lg p-4 mb-6 bg-secondary/20">
              <button onClick={() => setShowCategoryManager(!showCategoryManager)}
                className="flex items-center justify-between w-full text-sm font-medium">
                <span>Manage Categories ({allCategories.length})</span>
                {showCategoryManager ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
              {showCategoryManager && (
                <div className="mt-4 space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {allCategories.map(cat => (
                      <div key={cat} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-secondary rounded text-sm">
                        {cat}
                        {deletingCategory === cat ? (
                          <div className="flex items-center gap-1 ml-2">
                            <select value={reassignCategory} onChange={(e) => setReassignCategory(e.target.value)}
                              className="text-xs bg-transparent border border-border rounded px-1 py-0.5">
                              <option value="">Move to...</option>
                              {allCategories.filter(c => c !== cat).map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                            <button onClick={() => deleteCategory(cat)} className="text-destructive text-xs hover:underline">Confirm</button>
                            <button onClick={() => { setDeletingCategory(null); setReassignCategory(""); }} className="text-muted-foreground text-xs">Cancel</button>
                          </div>
                        ) : (
                          <button onClick={() => setDeletingCategory(cat)} className="text-muted-foreground hover:text-destructive transition-colors">
                            <X size={12} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2 max-w-sm">
                    <input value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="New category name" className={inputClass} onKeyDown={(e) => e.key === "Enter" && addCategory()} />
                    <button onClick={addCategory} disabled={!newCategoryName.trim()}
                      className="px-4 py-2 bg-primary text-primary-foreground text-sm rounded hover:bg-primary/90 disabled:opacity-50 transition-colors whitespace-nowrap">
                      <Plus size={14} className="inline mr-1" /> Add
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 mb-4">
              <button onClick={() => downloadAll("projects", projects)} disabled={projects.length === 0 || exporting !== null}
                className="flex items-center gap-2 px-4 py-2 border border-border text-sm rounded hover:bg-secondary disabled:opacity-50 transition-colors">
                <Download size={16} /> {exporting === "projects" ? "Preparing ZIP…" : "Download all"}
              </button>
              <button onClick={() => { setEditingProject({ ...emptyProject }); setEditingProjectId(null); }}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm rounded hover:bg-primary/90 transition-colors">
                <Plus size={16} /> Add Project
              </button>
            </div>
            {loading ? <p className="text-muted-foreground text-center py-16">Loading...</p>
            : projects.length === 0 ? <p className="text-muted-foreground text-center py-16">No projects yet.</p>
            : (
              <div className="space-y-4">
                {projects.map((p) => (
                  <div key={p.id} className="border border-border rounded-lg p-5 bg-secondary/30 flex gap-4">
                    {p.image_url && <img src={p.image_url} alt={p.title} className="w-24 h-24 object-cover rounded shrink-0" />}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{p.title}</p>
                      <p className="text-sm text-muted-foreground">{p.category} • {p.location} • {p.year} • <span className="text-accent">#{p.position || 0}</span></p>
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{p.description}</p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button onClick={() => { setEditingProject({ ...p, long_description: p.long_description || "", status: p.status || "", size: p.size || "", image_url: p.image_url || "", image_public_id: p.image_public_id || "", gallery: p.gallery || [], credits: p.credits || [], position: p.position || 0 }); setEditingProjectId(p.id); }}
                        className="p-2 text-muted-foreground hover:text-foreground transition-colors"><Edit2 size={14} /></button>
                      <button onClick={() => downloadOne("projects", p)} disabled={exportingId !== null} title="Download this project"
                        className="p-2 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50">
                        {exportingId === p.id ? <RefreshCw size={14} className="animate-spin" /> : <Download size={14} />}</button>
                      <button onClick={() => confirmDeleteProject(p)} className="p-2 text-muted-foreground hover:text-destructive transition-colors"><Trash2 size={14} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === "projects" && editingProject && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-medium">{editingProjectId ? "Edit Project" : "New Project"}</h2>
              <button onClick={() => { setEditingProject(null); setEditingProjectId(null); }} className="p-2 text-muted-foreground hover:text-foreground"><X size={18} /></button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><label className={labelClass}>Title *</label><input value={editingProject.title} onChange={(e) => setEditingProject({ ...editingProject, title: e.target.value, slug: toSlug(e.target.value) })} className={inputClass} /></div>
              <div><label className={labelClass}>Slug</label><input value={editingProject.slug} onChange={(e) => setEditingProject({ ...editingProject, slug: e.target.value })} className={inputClass} /></div>
              <div>
                <label className={labelClass}>Category *</label>
                <select value={allCategories.includes(editingProject.category) ? editingProject.category : "__custom__"}
                  onChange={(e) => {
                    if (e.target.value !== "__custom__") setEditingProject({ ...editingProject, category: e.target.value });
                  }}
                  className={inputClass}>
                  <option value="">Select category...</option>
                  {allCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  {editingProject.category && !allCategories.includes(editingProject.category) && (
                    <option value="__custom__">{editingProject.category} (custom)</option>
                  )}
                </select>
                <input value={editingProject.category} onChange={(e) => setEditingProject({ ...editingProject, category: e.target.value })}
                  placeholder="Or type a custom category" className={inputClass + " mt-2"} />
              </div>
              <div><label className={labelClass}>Location *</label><input value={editingProject.location} onChange={(e) => setEditingProject({ ...editingProject, location: e.target.value })} className={inputClass} /></div>
              <div><label className={labelClass}>Year *</label><input value={editingProject.year} onChange={(e) => setEditingProject({ ...editingProject, year: e.target.value })} className={inputClass} /></div>
              <div><label className={labelClass}>Status</label><input value={editingProject.status} onChange={(e) => setEditingProject({ ...editingProject, status: e.target.value })} placeholder="Completed, Ongoing..." className={inputClass} /></div>
              <div><label className={labelClass}>Size</label><input value={editingProject.size} onChange={(e) => setEditingProject({ ...editingProject, size: e.target.value })} placeholder="e.g. 6300 SFT" className={inputClass} /></div>
              <div><label className={labelClass}>Position (Order)</label><input type="number" value={editingProject.position} onChange={(e) => setEditingProject({ ...editingProject, position: parseInt(e.target.value) || 0 })} placeholder="0" className={inputClass} /></div>
            </div>
            <div><label className={labelClass}>Short Description *</label><textarea value={editingProject.description} onChange={(e) => setEditingProject({ ...editingProject, description: e.target.value })} rows={2} className={inputClass + " resize-none"} /></div>
            <div><label className={labelClass}>Long Description</label><textarea value={editingProject.long_description} onChange={(e) => setEditingProject({ ...editingProject, long_description: e.target.value })} rows={5} className={inputClass + " resize-none"} /></div>
            <div>
              <label className={labelClass}>Main Image</label>
              {editingProject.image_url && <img src={editingProject.image_url} alt="Main" className="w-40 h-28 object-cover rounded mb-2" />}
              <label className="inline-flex items-center gap-2 px-3 py-2 border border-border rounded cursor-pointer hover:bg-secondary transition-colors text-sm">
                <Upload size={14} /> {uploading ? "Uploading..." : "Upload Image"}
                <input type="file" accept="image/*" onChange={(e) => handleProjectImageUpload(e, "main")} className="hidden" disabled={uploading} />
              </label>
            </div>
            <div>
              <label className={labelClass}>Gallery (Images & YouTube Videos)</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {editingProject.gallery.map((g, i) => (
                  <div key={i} className="relative group">
                    <div className="relative w-24 h-20">
                      <img src={g.src} alt={g.caption || `Gallery ${i + 1}`} className="w-24 h-20 object-cover rounded" />
                      {g.youtube_id && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded pointer-events-none">
                          <div className="w-6 h-6 rounded-full bg-white/90 flex items-center justify-center text-black text-[10px]">▶</div>
                        </div>
                      )}
                    </div>
                    <button onClick={() => { if (g.public_id) deleteFromCloudinary([g.public_id]); setEditingProject({ ...editingProject, gallery: editingProject.gallery.filter((_, j) => j !== i) }); }}
                      className="absolute top-0.5 right-0.5 p-0.5 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity"><X size={10} /></button>
                    <input value={g.caption} onChange={(e) => { const u = [...editingProject.gallery]; u[i] = { ...u[i], caption: e.target.value }; setEditingProject({ ...editingProject, gallery: u }); }}
                      placeholder="Caption" className="w-24 text-xs mt-1 px-1 py-0.5 bg-transparent border-b border-border focus:outline-none" />
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-2 px-3 py-2 border border-border rounded cursor-pointer hover:bg-secondary transition-colors text-sm">
                  <Upload size={14} /> {uploading ? "Uploading..." : "Add Gallery Images"}
                  <input type="file" accept="image/*" multiple onChange={(e) => handleProjectImageUpload(e, "gallery")} className="hidden" disabled={uploading} />
                </label>
                <input value={projectYtUrl} onChange={(e) => setProjectYtUrl(e.target.value)} placeholder="Paste YouTube URL"
                  className="flex-1 min-w-[200px] px-3 py-2 bg-transparent border border-border rounded text-sm focus:border-accent focus:outline-none" />
                <button type="button"
                  onClick={() => addYoutubeItem(projectYtUrl, editingProject.gallery, (g) => setEditingProject({ ...editingProject, gallery: g }), () => setProjectYtUrl(""))}
                  className="px-3 py-2 border border-border rounded text-sm hover:bg-secondary transition-colors">Add Video</button>
                <button type="button" disabled={generatingCaptions || editingProject.gallery.length === 0}
                  onClick={() => generateCaptions("project", editingProject.gallery, { title: editingProject.title, category: editingProject.category, location: editingProject.location, year: editingProject.year, description: editingProject.description }, (g) => setEditingProject({ ...editingProject, gallery: g }), false)}
                  className="inline-flex items-center gap-1 px-3 py-2 border border-accent text-accent rounded text-sm hover:bg-accent/10 transition-colors disabled:opacity-50">
                  <Sparkles size={14} /> {generatingCaptions ? "Generating..." : "AI Captions"}
                </button>
              </div>
            </div>
            <div>
              <label className={labelClass}>Credits</label>
              {editingProject.credits.map((c, i) => (
                <div key={i} className="flex gap-2 mb-2">
                  <input value={c.label} onChange={(e) => { const u = [...editingProject.credits]; u[i] = { ...u[i], label: e.target.value }; setEditingProject({ ...editingProject, credits: u }); }}
                    placeholder="Role" className="flex-1 px-3 py-1.5 bg-transparent border border-border rounded text-sm focus:border-accent focus:outline-none" />
                  <input value={c.value} onChange={(e) => { const u = [...editingProject.credits]; u[i] = { ...u[i], value: e.target.value }; setEditingProject({ ...editingProject, credits: u }); }}
                    placeholder="Name" className="flex-1 px-3 py-1.5 bg-transparent border border-border rounded text-sm focus:border-accent focus:outline-none" />
                  <button onClick={() => setEditingProject({ ...editingProject, credits: editingProject.credits.filter((_, j) => j !== i) })}
                    className="p-1.5 text-muted-foreground hover:text-destructive"><X size={14} /></button>
                </div>
              ))}
              <button onClick={() => setEditingProject({ ...editingProject, credits: [...editingProject.credits, { label: "", value: "" }] })}
                className="text-sm text-accent hover:underline">+ Add Credit</button>
            </div>
            <div className="flex gap-3 pt-4 border-t border-border">
              <button onClick={saveProject} disabled={!editingProject.title || !editingProject.category || !editingProject.location || !editingProject.year}
                className="px-6 py-2.5 bg-primary text-primary-foreground text-sm tracking-widest uppercase hover:bg-primary/90 disabled:opacity-50 transition-colors">
                {editingProjectId ? "Update" : "Create"} Project
              </button>
              <button onClick={() => { setEditingProject(null); setEditingProjectId(null); }}
                className="px-6 py-2.5 border border-border text-sm tracking-widest uppercase hover:bg-secondary transition-colors">Cancel</button>
            </div>
          </div>
        )}

        {/* ===== AWARDS TAB ===== */}
        {tab === "awards" && !editingAward && (
          <>
            <div className="flex flex-wrap justify-end gap-2 mb-4">
              <button onClick={() => downloadAll("awards", awards)} disabled={awards.length === 0 || exporting !== null}
                className="flex items-center gap-2 px-4 py-2 border border-border text-sm rounded hover:bg-secondary disabled:opacity-50 transition-colors">
                <Download size={16} /> {exporting === "awards" ? "Preparing ZIP…" : "Download all"}
              </button>
              <button onClick={() => { setEditingAward({ ...emptyAward }); setEditingAwardId(null); }}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm rounded hover:bg-primary/90 transition-colors">
                <Plus size={16} /> Add Award
              </button>
            </div>
            {loading ? <p className="text-muted-foreground text-center py-16">Loading...</p>
            : awards.length === 0 ? <p className="text-muted-foreground text-center py-16">No awards yet.</p>
            : (
              <div className="space-y-4">
                {awards.map((a) => (
                  <div key={a.id} className="border border-border rounded-lg p-5 bg-secondary/30 flex gap-4">
                    {a.image_url && <img src={a.image_url} alt={a.title} className="w-24 h-24 object-cover rounded shrink-0" />}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{a.title}</p>
                      <p className="text-sm text-muted-foreground">{a.organization} • {a.year} • <span className="text-accent">#{a.position || 0}</span></p>
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{a.description}</p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button onClick={() => { setEditingAward({ ...a, image_url: a.image_url || "", image_public_id: a.image_public_id || "", gallery: a.gallery || [], position: a.position || 0 }); setEditingAwardId(a.id); }}
                        className="p-2 text-muted-foreground hover:text-foreground transition-colors"><Edit2 size={14} /></button>
                      <button onClick={() => downloadOne("awards", a)} disabled={exportingId !== null} title="Download this award"
                        className="p-2 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50">
                        {exportingId === a.id ? <RefreshCw size={14} className="animate-spin" /> : <Download size={14} />}</button>
                      <button onClick={() => confirmDeleteAward(a)} className="p-2 text-muted-foreground hover:text-destructive transition-colors"><Trash2 size={14} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === "awards" && editingAward && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-medium">{editingAwardId ? "Edit Award" : "New Award"}</h2>
              <button onClick={() => { setEditingAward(null); setEditingAwardId(null); }} className="p-2 text-muted-foreground hover:text-foreground"><X size={18} /></button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><label className={labelClass}>Title *</label><input value={editingAward.title} onChange={(e) => setEditingAward({ ...editingAward, title: e.target.value, slug: toSlug(e.target.value) })} className={inputClass} /></div>
              <div><label className={labelClass}>Slug</label><input value={editingAward.slug} onChange={(e) => setEditingAward({ ...editingAward, slug: e.target.value })} className={inputClass} /></div>
              <div><label className={labelClass}>Organization *</label><input value={editingAward.organization} onChange={(e) => setEditingAward({ ...editingAward, organization: e.target.value })} className={inputClass} /></div>
              <div><label className={labelClass}>Year *</label><input value={editingAward.year} onChange={(e) => setEditingAward({ ...editingAward, year: e.target.value })} className={inputClass} /></div>
              <div><label className={labelClass}>Position (Order)</label><input type="number" value={editingAward.position} onChange={(e) => setEditingAward({ ...editingAward, position: parseInt(e.target.value) || 0 })} placeholder="0" className={inputClass} /></div>
            </div>
            <div><label className={labelClass}>Description *</label><textarea value={editingAward.description} onChange={(e) => setEditingAward({ ...editingAward, description: e.target.value })} rows={3} className={inputClass + " resize-none"} /></div>
            <div>
              <label className={labelClass}>Main Image</label>
              {editingAward.image_url && <img src={editingAward.image_url} alt="Main" className="w-40 h-28 object-cover rounded mb-2" />}
              <label className="inline-flex items-center gap-2 px-3 py-2 border border-border rounded cursor-pointer hover:bg-secondary transition-colors text-sm">
                <Upload size={14} /> {uploading ? "Uploading..." : "Upload Image"}
                <input type="file" accept="image/*" onChange={(e) => handleAwardImageUpload(e, "main")} className="hidden" disabled={uploading} />
              </label>
            </div>
            <div>
              <label className={labelClass}>Gallery (Images & YouTube Videos)</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {editingAward.gallery.map((g, i) => (
                  <div key={i} className="relative group">
                    <div className="relative w-24 h-20">
                      <img src={g.src} alt={g.caption || `Gallery ${i + 1}`} className="w-24 h-20 object-cover rounded" />
                      {g.youtube_id && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded pointer-events-none">
                          <div className="w-6 h-6 rounded-full bg-white/90 flex items-center justify-center text-black text-[10px]">▶</div>
                        </div>
                      )}
                    </div>
                    <button onClick={() => { if (g.public_id) deleteFromCloudinary([g.public_id]); setEditingAward({ ...editingAward, gallery: editingAward.gallery.filter((_, j) => j !== i) }); }}
                      className="absolute top-0.5 right-0.5 p-0.5 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity"><X size={10} /></button>
                    <input value={g.caption} onChange={(e) => { const u = [...editingAward.gallery]; u[i] = { ...u[i], caption: e.target.value }; setEditingAward({ ...editingAward, gallery: u }); }}
                      placeholder="Caption" className="w-24 text-xs mt-1 px-1 py-0.5 bg-transparent border-b border-border focus:outline-none" />
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-2 px-3 py-2 border border-border rounded cursor-pointer hover:bg-secondary transition-colors text-sm">
                  <Upload size={14} /> {uploading ? "Uploading..." : "Add Gallery Images"}
                  <input type="file" accept="image/*" multiple onChange={(e) => handleAwardImageUpload(e, "gallery")} className="hidden" disabled={uploading} />
                </label>
                <input value={awardYtUrl} onChange={(e) => setAwardYtUrl(e.target.value)} placeholder="Paste YouTube URL"
                  className="flex-1 min-w-[200px] px-3 py-2 bg-transparent border border-border rounded text-sm focus:border-accent focus:outline-none" />
                <button type="button"
                  onClick={() => addYoutubeItem(awardYtUrl, editingAward.gallery, (g) => setEditingAward({ ...editingAward, gallery: g }), () => setAwardYtUrl(""))}
                  className="px-3 py-2 border border-border rounded text-sm hover:bg-secondary transition-colors">Add Video</button>
                <button type="button" disabled={generatingCaptions || editingAward.gallery.length === 0}
                  onClick={() => generateCaptions("award", editingAward.gallery, { title: editingAward.title, year: editingAward.year, description: editingAward.description }, (g) => setEditingAward({ ...editingAward, gallery: g }), false)}
                  className="inline-flex items-center gap-1 px-3 py-2 border border-accent text-accent rounded text-sm hover:bg-accent/10 transition-colors disabled:opacity-50">
                  <Sparkles size={14} /> {generatingCaptions ? "Generating..." : "AI Captions"}
                </button>
              </div>
            </div>
            <div className="flex gap-3 pt-4 border-t border-border">
              <button onClick={saveAward} disabled={!editingAward.title || !editingAward.organization || !editingAward.year}
                className="px-6 py-2.5 bg-primary text-primary-foreground text-sm tracking-widest uppercase hover:bg-primary/90 disabled:opacity-50 transition-colors">
                {editingAwardId ? "Update" : "Create"} Award
              </button>
              <button onClick={() => { setEditingAward(null); setEditingAwardId(null); }}
                className="px-6 py-2.5 border border-border text-sm tracking-widest uppercase hover:bg-secondary transition-colors">Cancel</button>
            </div>
          </div>
        )}

        {/* ===== PHOTOGRAPHY TAB ===== */}
        {tab === "photography" && !editingPhoto && (
          <>
            <div className="flex flex-wrap justify-end gap-2 mb-4">
              <button onClick={() => downloadAll("photography", photos)} disabled={photos.length === 0 || exporting !== null}
                className="flex items-center gap-2 px-4 py-2 border border-border text-sm rounded hover:bg-secondary disabled:opacity-50 transition-colors">
                <Download size={16} /> {exporting === "photography" ? "Preparing ZIP…" : "Download all"}
              </button>
              <button onClick={() => { setEditingPhoto({ ...emptyPhoto }); setEditingPhotoId(null); }}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm rounded hover:bg-primary/90 transition-colors">
                <Plus size={16} /> Add Photo
              </button>
            </div>
            {loading ? <p className="text-muted-foreground text-center py-16">Loading...</p>
            : photos.length === 0 ? <p className="text-muted-foreground text-center py-16">No photos yet.</p>
            : (
              <div className="space-y-4">
                {photos.map((p) => (
                  <div key={p.id} className="border border-border rounded-lg p-5 bg-secondary/30 flex gap-4">
                    {p.image_url && <img src={p.image_url} alt={p.title} className="w-24 h-24 object-cover rounded shrink-0" />}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{p.title}</p>
                      <p className="text-sm text-muted-foreground">{p.location} • {p.year} • {p.camera} • <span className="text-accent">#{p.position || 0}</span></p>
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{p.description}</p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button onClick={() => { setEditingPhoto({ ...p, image_url: p.image_url || "", image_public_id: p.image_public_id || "", position: p.position || 0, gallery: p.gallery || [] }); setEditingPhotoId(p.id); }}
                        className="p-2 text-muted-foreground hover:text-foreground transition-colors"><Edit2 size={14} /></button>
                      <button onClick={() => downloadOne("photography", p)} disabled={exportingId !== null} title="Download this photo"
                        className="p-2 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50">
                        {exportingId === p.id ? <RefreshCw size={14} className="animate-spin" /> : <Download size={14} />}</button>
                      <button onClick={() => confirmDeletePhoto(p)} className="p-2 text-muted-foreground hover:text-destructive transition-colors"><Trash2 size={14} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === "photography" && editingPhoto && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-medium">{editingPhotoId ? "Edit Photo" : "New Photo"}</h2>
              <button onClick={() => { setEditingPhoto(null); setEditingPhotoId(null); }} className="p-2 text-muted-foreground hover:text-foreground"><X size={18} /></button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><label className={labelClass}>Title *</label><input value={editingPhoto.title} onChange={(e) => setEditingPhoto({ ...editingPhoto, title: e.target.value, slug: toSlug(e.target.value) })} className={inputClass} /></div>
              <div><label className={labelClass}>Slug</label><input value={editingPhoto.slug} onChange={(e) => setEditingPhoto({ ...editingPhoto, slug: e.target.value })} className={inputClass} /></div>
              <div><label className={labelClass}>Location *</label><input value={editingPhoto.location} onChange={(e) => setEditingPhoto({ ...editingPhoto, location: e.target.value })} className={inputClass} /></div>
              <div><label className={labelClass}>Year *</label><input value={editingPhoto.year} onChange={(e) => setEditingPhoto({ ...editingPhoto, year: e.target.value })} className={inputClass} /></div>
              <div><label className={labelClass}>Camera *</label><input value={editingPhoto.camera} onChange={(e) => setEditingPhoto({ ...editingPhoto, camera: e.target.value })} className={inputClass} /></div>
              <div><label className={labelClass}>Position (Order)</label><input type="number" value={editingPhoto.position} onChange={(e) => setEditingPhoto({ ...editingPhoto, position: parseInt(e.target.value) || 0 })} placeholder="0" className={inputClass} /></div>
            </div>
            <div><label className={labelClass}>Description *</label><textarea value={editingPhoto.description} onChange={(e) => setEditingPhoto({ ...editingPhoto, description: e.target.value })} rows={3} className={inputClass + " resize-none"} /></div>
            <div>
              <label className={labelClass}>Cover Image</label>
              {editingPhoto.image_url && <img src={editingPhoto.image_url} alt="Photo" className="w-40 h-28 object-cover rounded mb-2" />}
              <label className="inline-flex items-center gap-2 px-3 py-2 border border-border rounded cursor-pointer hover:bg-secondary transition-colors text-sm">
                <Upload size={14} /> {uploading ? "Uploading..." : "Upload Cover"}
                <input type="file" accept="image/*" onChange={(e) => handlePhotoImageUpload(e, "main")} className="hidden" disabled={uploading} />
              </label>
            </div>
            <div>
              <label className={labelClass}>Additional Media — Images & YouTube Videos ({editingPhoto.gallery.length})</label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-3">
                {editingPhoto.gallery.map((g, i) => (
                  <div key={i} className="relative border border-border rounded p-2">
                    <div className="relative w-full h-24 mb-2">
                      <img src={g.src} alt="" className="w-full h-24 object-cover rounded" />
                      {g.youtube_id && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded pointer-events-none">
                          <div className="w-8 h-8 rounded-full bg-white/90 flex items-center justify-center text-black text-xs">▶</div>
                        </div>
                      )}
                    </div>
                    <button onClick={() => { if (g.public_id) deleteFromCloudinary([g.public_id]); setEditingPhoto({ ...editingPhoto, gallery: editingPhoto.gallery.filter((_, j) => j !== i) }); }}
                      className="absolute top-1 right-1 p-1 bg-background/90 text-destructive rounded hover:bg-background"><X size={12} /></button>
                    <input value={g.caption} onChange={(e) => { const u = [...editingPhoto.gallery]; u[i] = { ...u[i], caption: e.target.value }; setEditingPhoto({ ...editingPhoto, gallery: u }); }}
                      placeholder="Caption" className="w-full text-xs px-2 py-1 bg-transparent border border-border rounded" />
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-2 px-3 py-2 border border-border rounded cursor-pointer hover:bg-secondary transition-colors text-sm">
                  <Upload size={14} /> {uploading ? "Uploading..." : "Add Images (Multiple)"}
                  <input type="file" accept="image/*" multiple onChange={(e) => handlePhotoImageUpload(e, "gallery")} className="hidden" disabled={uploading} />
                </label>
                <input value={photoYtUrl} onChange={(e) => setPhotoYtUrl(e.target.value)} placeholder="Paste YouTube URL"
                  className="flex-1 min-w-[200px] px-3 py-2 bg-transparent border border-border rounded text-sm focus:border-accent focus:outline-none" />
                <button type="button"
                  onClick={() => addYoutubeItem(photoYtUrl, editingPhoto.gallery, (g) => setEditingPhoto({ ...editingPhoto, gallery: g }), () => setPhotoYtUrl(""))}
                  className="px-3 py-2 border border-border rounded text-sm hover:bg-secondary transition-colors">Add Video</button>
                <button type="button" disabled={generatingCaptions || editingPhoto.gallery.length === 0}
                  onClick={() => generateCaptions("photo", editingPhoto.gallery, { title: editingPhoto.title, location: editingPhoto.location, year: editingPhoto.year, description: editingPhoto.description }, (g) => setEditingPhoto({ ...editingPhoto, gallery: g }), false)}
                  className="inline-flex items-center gap-1 px-3 py-2 border border-accent text-accent rounded text-sm hover:bg-accent/10 transition-colors disabled:opacity-50">
                  <Sparkles size={14} /> {generatingCaptions ? "Generating..." : "AI Captions"}
                </button>
              </div>
            </div>
            <div className="flex gap-3 pt-4 border-t border-border">
              <button onClick={savePhoto} disabled={!editingPhoto.title || !editingPhoto.location || !editingPhoto.year || !editingPhoto.camera}
                className="px-6 py-2.5 bg-primary text-primary-foreground text-sm tracking-widest uppercase hover:bg-primary/90 disabled:opacity-50 transition-colors">
                {editingPhotoId ? "Update" : "Create"} Photo
              </button>
              <button onClick={() => { setEditingPhoto(null); setEditingPhotoId(null); }}
                className="px-6 py-2.5 border border-border text-sm tracking-widest uppercase hover:bg-secondary transition-colors">Cancel</button>
            </div>
          </div>
        )}

        {/* ===== USERS TAB ===== */}
        {tab === "users" && (
          <div className="space-y-8">
            <div className="border border-border rounded-lg p-6 bg-secondary/20">
              <h2 className="text-lg font-medium mb-4">Create New User</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div>
                  <label className={labelClass}>Email *</label>
                  <input type="email" value={newUserEmail} onChange={(e) => setNewUserEmail(e.target.value)} placeholder="user@example.com" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Password *</label>
                  <input type="password" value={newUserPassword} onChange={(e) => setNewUserPassword(e.target.value)} placeholder="Min 8 characters" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Role</label>
                  <select value={newUserRole} onChange={(e) => setNewUserRole(e.target.value as "admin" | "user")} className={inputClass}>
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>
              <button onClick={createUser} disabled={!newUserEmail || !newUserPassword || newUserPassword.length < 8}
                className="px-4 py-2 bg-primary text-primary-foreground text-sm rounded hover:bg-primary/90 disabled:opacity-50 transition-colors">
                <Plus size={14} className="inline mr-1.5" /> Create User
              </button>
            </div>

            {usersLoading ? <p className="text-muted-foreground text-center py-8">Loading users...</p>
            : managedUsers.length === 0 ? <p className="text-muted-foreground text-center py-8">No users found.</p>
            : (
              <div className="space-y-3">
                <h2 className="text-lg font-medium">All Users ({managedUsers.length})</h2>
                {managedUsers.map((u) => {
                  const isSuperAdmin = SUPER_ADMINS.includes(u.email?.toLowerCase() || "");
                  const isAdmin = u.roles.includes("admin");
                  return (
                    <div key={u.id} className="border border-border rounded-lg p-4 bg-secondary/30">
                      <div className="flex items-center gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium truncate">{u.email}</p>
                          {isSuperAdmin && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent/20 text-accent text-xs">
                              <ShieldCheck size={10} /> Super Admin
                            </span>
                          )}
                          {isAdmin && !isSuperAdmin && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/20 text-primary text-xs">
                              <Shield size={10} /> Admin
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Joined {new Date(u.created_at).toLocaleDateString()}
                          {u.last_sign_in_at ? ` • Last login ${new Date(u.last_sign_in_at).toLocaleDateString()}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {!isSuperAdmin && (
                          <>
                            <button onClick={() => toggleRole(u.id, "admin", isAdmin)}
                              className={`px-3 py-1.5 text-xs rounded border transition-colors ${isAdmin ? "border-accent text-accent hover:bg-accent/10" : "border-border text-muted-foreground hover:text-foreground"}`}>
                              {isAdmin ? "Remove Admin" : "Make Admin"}
                            </button>
                            <button onClick={() => deleteUser(u)} className="p-2 text-muted-foreground hover:text-destructive transition-colors">
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                        </div>
                      </div>
                      {!isSuperAdmin && isAdmin && (
                        <UserPermissionsEditor
                          granted={permMap[u.id] || []}
                          onToggle={(perm, enabled) => togglePermission(u.id, perm, enabled)}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ===== SETTINGS TAB ===== */}
        {tab === "settings" && (
          <div className="space-y-8 max-w-lg">
            <div>
              <h2 className="text-lg font-medium mb-1">Account Settings</h2>
              <p className="text-sm text-muted-foreground mb-6">Logged in as <strong>{currentUserEmail}</strong></p>
            </div>

            <div className="border border-border rounded-lg p-6 bg-secondary/20">
              <h3 className="font-medium mb-4">Change Password</h3>
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>New Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min 8 characters"
                      className={inputClass + " pr-10"}
                    />
                    <button onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Confirm Password</label>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className={inputClass}
                  />
                  {confirmPassword && newPassword !== confirmPassword && (
                    <p className="text-xs text-destructive mt-1">Passwords don't match</p>
                  )}
                </div>
                <button onClick={changePassword}
                  disabled={changingPassword || !newPassword || newPassword.length < 8 || newPassword !== confirmPassword}
                  className="px-4 py-2 bg-primary text-primary-foreground text-sm rounded hover:bg-primary/90 disabled:opacity-50 transition-colors">
                  {changingPassword ? "Changing..." : "Update Password"}
                </button>
              </div>
            </div>

            <div className="border border-border rounded-lg p-6 bg-secondary/20">
              <h3 className="font-medium mb-2">Two-Factor Authentication (2FA)</h3>
              <p className="text-sm text-muted-foreground mb-4">
                For additional security, enable 2FA on your account. This adds an extra verification step when logging in.
              </p>
              <div className="p-4 rounded bg-accent/10 border border-accent/20">
                <p className="text-sm text-foreground">
                  2FA can be enabled through your backend authentication settings. Navigate to <strong>Cloud → Users → Auth Settings</strong> to configure MFA/2FA for your account.
                </p>
              </div>
            </div>
          </div>
        )}
          </div>
        </main>
      </div>

      <DeleteConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, name: "", onConfirm: () => {} })}
        onConfirm={deleteDialog.onConfirm}
        itemName={deleteDialog.name}
      />
      <AdminChatBot />
    </div>

  );
};

export default Admin;
