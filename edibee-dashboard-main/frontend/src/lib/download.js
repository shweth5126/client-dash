import api from "@/lib/api";

/**
 * Download a private file from the backend through the authenticated API client.
 * Used for invoice PDFs — never expose direct file URLs.
 */
export async function downloadAuthFile(path, suggestedName = "download.pdf") {
  const res = await api.get(path, { responseType: "blob" });
  const url = window.URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = url;
  a.download = suggestedName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export async function openAuthFile(path) {
  const res = await api.get(path, { responseType: "blob" });
  const url = window.URL.createObjectURL(res.data);
  window.open(url, "_blank");
  // URL revoked after a short delay so the new tab can load it
  setTimeout(() => window.URL.revokeObjectURL(url), 60000);
}
