import { supabase } from "@/integrations/supabase/client";

export type CloudinaryUpload = { url: string; public_id: string };

/**
 * Uploads a file directly to Cloudinary using a signed upload.
 * Returns the secure URL and the public_id (needed for later deletion).
 */
export async function uploadToCloudinary(file: File, folder: string): Promise<CloudinaryUpload> {
  const { data, error } = await supabase.functions.invoke("cloudinary-sign", {
    body: { folder },
  });
  if (error || !data) throw new Error(error?.message || "Failed to get upload signature");

  const { cloudName, apiKey, timestamp, folder: signedFolder, signature } = data as {
    cloudName: string; apiKey: string; timestamp: number; folder: string; signature: string;
  };

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("folder", signedFolder);
  form.append("signature", signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST", body: form,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Cloudinary upload failed: ${res.status} ${text}`);
  }
  const json = await res.json();
  return { url: json.secure_url as string, public_id: json.public_id as string };
}

/** Best-effort delete. Silently swallows errors so UI flows aren't blocked. */
export async function deleteFromCloudinary(public_ids: (string | null | undefined)[]): Promise<void> {
  const ids = public_ids.filter((x): x is string => !!x && x.length > 0);
  if (ids.length === 0) return;
  try {
    await supabase.functions.invoke("cloudinary-delete", { body: { public_ids: ids } });
  } catch {
    /* ignore */
  }
}

/**
 * Inject `f_auto,q_auto` into a Cloudinary URL for automatic WebP/AVIF
 * delivery and quality optimization. Non-Cloudinary URLs pass through.
 * Optionally request a max width.
 */
export function optimizeCloudinaryUrl(url: string | null | undefined, width?: number): string {
  if (!url) return "";
  if (!/res\.cloudinary\.com\/.+\/image\/upload\//.test(url)) return url;
  const transforms = ["f_auto", "q_auto"];
  if (width) transforms.push(`w_${width}`, "c_limit");
  // Insert after "/upload/"
  return url.replace("/image/upload/", `/image/upload/${transforms.join(",")}/`);
}
