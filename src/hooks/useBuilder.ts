import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type DraftSection = {
  id: string;
  page_id: string;
  live_section_id: string | null;
  section_type: string;
  position: number;
  visible: boolean;
  data: Record<string, any>;
};

const db = supabase as any;

/**
 * Draft/publish workflow for the Website Builder.
 * Drafts live in `page_section_drafts`; publishing copies them onto
 * `page_sections` after snapshotting the live version to `page_versions`.
 */
export function useBuilder(pageId: string | undefined) {
  const [sections, setSections] = useState<DraftSection[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);

  // undo / redo
  const past = useRef<DraftSection[][]>([]);
  const future = useRef<DraftSection[][]>([]);
  const [histVersion, setHistVersion] = useState(0);

  const load = useCallback(async () => {
    if (!pageId) return;
    setLoading(true);
    const { data: drafts } = await db
      .from("page_section_drafts")
      .select("id,page_id,live_section_id,section_type,position,visible,data")
      .eq("page_id", pageId)
      .order("position", { ascending: true });

    let rows: DraftSection[] = (drafts as DraftSection[]) || [];

    if (rows.length === 0) {
      // Seed drafts from the live page.
      const { data: live } = await db
        .from("page_sections")
        .select("id,page_id,section_type,position,visible,data")
        .eq("page_id", pageId)
        .order("position", { ascending: true });
      const seed = ((live as any[]) || []).map((s) => ({
        page_id: s.page_id,
        live_section_id: s.id,
        section_type: s.section_type,
        position: s.position,
        visible: s.visible,
        data: s.data || {},
      }));
      if (seed.length) {
        const { data: inserted } = await db
          .from("page_section_drafts")
          .insert(seed)
          .select("id,page_id,live_section_id,section_type,position,visible,data");
        rows = (inserted as DraftSection[]) || [];
        rows.sort((a, b) => a.position - b.position);
      }
    }

    past.current = [];
    future.current = [];
    setHistVersion((v) => v + 1);
    setSections(rows);
    setDirty(false);
    setLoading(false);
  }, [pageId]);

  useEffect(() => { load(); }, [load]);

  const commit = useCallback((next: DraftSection[] | ((prev: DraftSection[]) => DraftSection[])) => {
    setSections((prev) => {
      past.current = [...past.current.slice(-49), prev];
      future.current = [];
      const value = typeof next === "function" ? (next as any)(prev) : next;
      return value;
    });
    setHistVersion((v) => v + 1);
    setDirty(true);
  }, []);

  const undo = useCallback(() => {
    setSections((prev) => {
      const last = past.current.pop();
      if (!last) return prev;
      future.current = [prev, ...future.current.slice(0, 49)];
      return last;
    });
    setHistVersion((v) => v + 1);
    setDirty(true);
  }, []);

  const redo = useCallback(() => {
    setSections((prev) => {
      const [next, ...rest] = future.current;
      if (!next) return prev;
      future.current = rest;
      past.current = [...past.current, prev];
      return next;
    });
    setHistVersion((v) => v + 1);
    setDirty(true);
  }, []);

  const canUndo = past.current.length > 0;
  const canRedo = future.current.length > 0;

  /** Persist every draft row. */
  const save = useCallback(async (rows?: DraftSection[]) => {
    if (!pageId) return;
    const list = rows ?? sections;
    setSaving(true);
    try {
      const { data: existing } = await db
        .from("page_section_drafts")
        .select("id")
        .eq("page_id", pageId);
      const keep = new Set(list.map((s) => s.id));
      const stale = ((existing as any[]) || []).filter((r) => !keep.has(r.id)).map((r) => r.id);
      if (stale.length) await db.from("page_section_drafts").delete().in("id", stale);

      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        const payload = {
          page_id: pageId,
          live_section_id: s.live_section_id,
          section_type: s.section_type,
          position: i,
          visible: s.visible,
          data: s.data,
        };
        if (s.id.startsWith("new-")) {
          const { data: ins } = await db
            .from("page_section_drafts")
            .insert(payload)
            .select("id")
            .single();
          if (ins?.id) s.id = ins.id;
        } else {
          await db.from("page_section_drafts").update(payload).eq("id", s.id);
        }
      }
      setSections([...list].map((s, i) => ({ ...s, position: i })));
      setDirty(false);
      setLastSavedAt(new Date());
    } finally {
      setSaving(false);
    }
  }, [pageId, sections]);

  /** Copy drafts onto the live page, snapshotting the current live state first. */
  const publish = useCallback(async (label?: string) => {
    if (!pageId) return;
    await save();
    setSaving(true);
    try {
      const { data: live } = await db
        .from("page_sections")
        .select("id,section_type,position,visible,data")
        .eq("page_id", pageId)
        .order("position", { ascending: true });

      await db.from("page_versions").insert({
        page_id: pageId,
        label: label || `Snapshot ${new Date().toLocaleString()}`,
        snapshot: { sections: live || [] },
      });

      await db.from("page_sections").delete().eq("page_id", pageId);

      const rows = sections.map((s, i) => ({
        page_id: pageId,
        section_type: s.section_type,
        position: i,
        visible: s.visible,
        data: s.data,
      }));
      if (rows.length) await db.from("page_sections").insert(rows);

      await db.from("page_section_drafts").delete().eq("page_id", pageId);
      await load();
    } finally {
      setSaving(false);
    }
  }, [pageId, sections, save, load]);

  /** Throw away drafts and re-seed from the live page. */
  const discard = useCallback(async () => {
    if (!pageId) return;
    await db.from("page_section_drafts").delete().eq("page_id", pageId);
    await load();
  }, [pageId, load]);

  return {
    sections, setSections: commit, replaceAll: setSections,
    loading, saving, dirty, lastSavedAt, histVersion,
    save, publish, discard, reload: load,
    undo, redo, canUndo, canRedo,
  };
}

export function usePageVersions(pageId: string | undefined) {
  const [versions, setVersions] = useState<any[]>([]);
  const refresh = useCallback(async () => {
    if (!pageId) return setVersions([]);
    const { data } = await db
      .from("page_versions")
      .select("id,label,created_at,snapshot")
      .eq("page_id", pageId)
      .order("created_at", { ascending: false })
      .limit(20);
    setVersions((data as any[]) || []);
  }, [pageId]);
  useEffect(() => { refresh(); }, [refresh]);

  const restore = useCallback(async (versionId: string) => {
    const v = versions.find((x) => x.id === versionId);
    if (!v || !pageId) return;
    const snap = (v.snapshot?.sections || []) as any[];
    await db.from("page_sections").delete().eq("page_id", pageId);
    if (snap.length) {
      await db.from("page_sections").insert(
        snap.map((s, i) => ({
          page_id: pageId,
          section_type: s.section_type,
          position: i,
          visible: s.visible,
          data: s.data,
        })),
      );
    }
    await db.from("page_section_drafts").delete().eq("page_id", pageId);
  }, [versions, pageId]);

  return { versions, refresh, restore };
}
