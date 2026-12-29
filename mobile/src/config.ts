export const DEFAULT_API_URL = "http://10.0.2.2:5000";

let apiUrl = DEFAULT_API_URL;

export function getApiUrl(): string {
  return apiUrl;
}

export function setApiUrl(url: string): void {
  const cleaned = (url || "").trim().replace(/\/+$/, "");
  apiUrl = cleaned || DEFAULT_API_URL;
}
