import { supabase } from "@/integrations/supabase/client";

function getOrCreateSessionId(): string {
  try {
    const KEY = "nf_session_id";
    let id = sessionStorage.getItem(KEY);
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return "anonymous";
  }
}

function detectDevice(ua: string): string {
  if (/Mobi|Android|iPhone/i.test(ua)) return "mobile";
  if (/iPad|Tablet/i.test(ua)) return "tablet";
  return "desktop";
}

// In-memory de-dupe so SPA replaceState/popstate don't double-log the same path
const seen = new Set<string>();

export async function trackPageView(path: string) {
  if (!path) return;
  // Skip admin/login from analytics noise
  if (path.startsWith("/admin") || path.startsWith("/login")) return;

  const key = `${path}|${Math.floor(Date.now() / 30000)}`;
  if (seen.has(key)) return;
  seen.add(key);

  try {
    const ua = navigator.userAgent;
    await supabase.from("page_views").insert({
      path,
      referrer: document.referrer || null,
      user_agent: ua,
      device: detectDevice(ua),
      session_id: getOrCreateSessionId(),
    });
  } catch {
    // Silent — analytics must never break UX
  }
}
