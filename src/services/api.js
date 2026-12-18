const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export async function checkBackend() {

  console.log("Backend API URL:", API_URL);

  const response = await fetch(`${API_URL}/api/health`);

  if (!response.ok) {
    throw new Error("Backend connection failed");
  }

  return await response.json();
}