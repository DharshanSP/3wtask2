export const DEFAULT_API_URL = "https://chatter-api-v4vr.onrender.com";

let apiUrl = DEFAULT_API_URL;

export function getApiUrl(): string {
  return apiUrl;
}

export function setApiUrl(url: string): void {
  const cleaned = (url || "").trim().replace(/\/+$/, "");
  apiUrl = cleaned || DEFAULT_API_URL;
}
