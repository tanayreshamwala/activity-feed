const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001";
const TENANT_ID = import.meta.env.VITE_TENANT_ID ?? "tenant_demo";

function buildQuery(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  });
  return search.toString();
}

export async function fetchActivities({ cursor, limit = 20 }) {
  const query = buildQuery({ cursor, limit });
  const response = await fetch(`${API_BASE_URL}/activities?${query}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "x-tenant-id": TENANT_ID
    }
  });

  if (!response.ok) {
    const details = await response.json().catch(() => ({}));
    throw new Error(details.error ?? "Failed to fetch activities");
  }

  return response.json();
}

export async function createActivity(payload) {
  const response = await fetch(`${API_BASE_URL}/activities`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-tenant-id": TENANT_ID
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const details = await response.json().catch(() => ({}));
    throw new Error(details.error ?? "Failed to create activity");
  }

  return response.json();
}

