
import { supabase } from "./supabase";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000";


// Check backend connection
export async function checkBackend() {

  const response = await fetch(
    `${API_URL}/api/health`
  );

  if (!response.ok) {
    throw new Error("Backend connection failed");
  }

  return await response.json();
}


// Secure API request
export async function secureRequest(
  endpoint,
  options = {}
) {

  const { data, error } =
    await supabase.auth.getSession();

  if (error) {
    throw error;
  }

  const token = data.session?.access_token;

  if (!token) {
    throw new Error("Please login first");
  }

  const headers = new Headers(options.headers);

  headers.set(
    "Authorization",
    `Bearer ${token}`
  );

  const response = await fetch(
    `${API_URL}${endpoint}`,
    {
      ...options,
      headers
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.detail || "API request failed"
    );
  }

  return result;
}


// Get backend user profile
export async function getBackendProfile() {

  return secureRequest("/api/auth/me");

}


// Check administrator permission
export async function checkAdmin() {

  return secureRequest("/api/auth/admin-check");

}


// Get all categories
export async function getCategories() {

  return secureRequest("/api/categories");

}


// Upload video
export async function uploadVideo(formData) {

  return secureRequest(
    "/api/admin/videos",
    {
      method: "POST",
      body: formData
    }
  );

}


// Get all uploaded videos
export async function getVideos() {

  return secureRequest("/api/videos");

}


// Get secure video streaming URL
export async function getVideoStream(videoId) {

  return secureRequest(
    `/api/videos/${encodeURIComponent(videoId)}/stream`
  );

}
