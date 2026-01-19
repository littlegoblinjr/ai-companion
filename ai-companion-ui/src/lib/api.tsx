const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000"

export async function apiRequest(
  path: string,
  options: RequestInit = {},
  responseType: "json" | "blob" = "json"
) {
  const token = localStorage.getItem("access_token")

  const isFormData = options.body instanceof FormData

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  })

  if (res.status === 401) {
    localStorage.removeItem("access_token")
    localStorage.removeItem("session_id")
    window.location.href = "/"
    throw new Error("Session expired")
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({}))
    throw new Error(error.detail || "Request failed")
  }

  return responseType === "blob" ? res.blob() : res.json()
}
