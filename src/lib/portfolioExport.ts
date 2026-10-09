import JSZip from "jszip";

type GalleryMedia = {
  src?: string;
  caption?: string;
  youtube_id?: string;
};

type ExportRecord = {
  title: string;
  slug?: string;
  image_url?: string | null;
  gallery?: GalleryMedia[] | null;
  [key: string]: unknown;
};

const safeName = (value: string) =>
  value
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase() || "item";

const extensionFrom = (url: string, contentType: string | null) => {
  const type = contentType?.split(";")[0].trim();
  const byType: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/avif": "avif",
  };
  if (type && byType[type]) return byType[type];
  const pathname = new URL(url, window.location.origin).pathname;
  const match = pathname.match(/\.([a-zA-Z0-9]{2,5})$/);
  return match?.[1]?.toLowerCase() || "jpg";
};

async function addRemoteFile(zip: JSZip, path: string, url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Media request failed (${response.status})`);
  const blob = await response.blob();
  zip.file(`${path}.${extensionFrom(url, response.headers.get("content-type"))}`, blob);
}

export async function downloadPortfolioArchive(
  kind: "projects" | "awards" | "photography",
  records: ExportRecord[],
) {
  if (records.length === 0) throw new Error(`There are no ${kind} to download.`);

  const zip = new JSZip();
  zip.file(`${kind}.json`, JSON.stringify(records, null, 2));
  const failedMedia: string[] = [];

  await Promise.all(records.map(async (record, recordIndex) => {
    const folderName = `${String(recordIndex + 1).padStart(2, "0")}-${safeName(record.slug || record.title)}`;
    const folder = zip.folder(folderName);
    if (!folder) return;
    folder.file("details.json", JSON.stringify(record, null, 2));

    const media = [
      ...(record.image_url ? [{ src: record.image_url, label: "main-image" }] : []),
      ...((record.gallery || []).map((item, index) => ({
        src: item.src,
        label: `gallery-${String(index + 1).padStart(2, "0")}`,
      }))),
    ].filter((item): item is { src: string; label: string } => Boolean(item.src));

    await Promise.all(media.map(async ({ src, label }) => {
      try {
        await addRemoteFile(folder, label, src);
      } catch {
        failedMedia.push(`${record.title}: ${src}`);
      }
    }));
  }));

  if (failedMedia.length > 0) {
    zip.file("media-not-downloaded.txt", [
      "These media files could not be included. Their original links remain in the JSON files.",
      "",
      ...failedMedia,
    ].join("\n"));
  }

  const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `nafiz-fuad-${kind}-${new Date().toISOString().slice(0, 10)}.zip`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}