const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

/**
 * Performs a JSON HTTP request against the MediSlot backend using VITE_API_URL.
 */
export async function apiRequest(path, { method = "GET", body, token, signal } = {}) {
  const headers = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(data?.error || `Request failed with status ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}
