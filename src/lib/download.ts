import { api } from "./api";

/** Fetches a file through an authenticated API endpoint and triggers a
 * browser download. A plain <a href> can't carry the Authorization header
 * axios attaches, and the API's raw file_url fields aren't served directly —
 * every download must go through an authenticated /download/ action. */
function triggerBlobDownload(data: Blob, filename: string) {
  const blobUrl = URL.createObjectURL(data);
  const a = document.createElement("a");
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(blobUrl);
}

export async function downloadFile(url: string, filename: string) {
  const res = await api.get(url, { responseType: "blob" });
  triggerBlobDownload(res.data, filename);
}

/** Authenticated POST that saves the response body as a file (PDF exports). */
export async function downloadPostFile(url: string, body: unknown, filename: string) {
  const res = await api.post(url, body, { responseType: "blob" });
  triggerBlobDownload(res.data, filename);
}

/** Same fetch, but returns the raw text — for parsing a CSV client-side
 * (e.g. to build a printable table) instead of saving it to disk. */
export async function fetchFileText(url: string): Promise<string> {
  const res = await api.get(url, { responseType: "blob" });
  return res.data.text();
}
