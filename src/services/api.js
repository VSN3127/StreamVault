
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

// Get user's watch history
export async function getWatchHistory() {

  return secureRequest("/api/history");

}


// Get saved playback progress
export async function getVideoProgress(videoId) {

  return secureRequest(
    `/api/history/${encodeURIComponent(videoId)}`
  );

}


// Save playback progress
export async function saveVideoProgress(videoId, seconds) {

  return secureRequest(
    `/api/history/${encodeURIComponent(videoId)}`,
    {
      method: "PUT",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        progress_seconds: Math.max(
          0, Math.floor(seconds)
        )
      })
    }
  );

}


// Clear user's watch history
export async function clearWatchHistory() {

  return secureRequest(
    "/api/history",
    {
      method: "DELETE"
    }
  );

}

// Get all videos for admin
export async function getAdminVideos() {

  return secureRequest(
    "/api/admin/videos"
  );

}


// Get single video details
export async function getAdminVideo(videoId) {

  return secureRequest(
    `/api/admin/videos/${encodeURIComponent(videoId)}`
  );

}


// Update video details
export async function updateVideo(videoId, videoData) {

  return secureRequest(
    `/api/admin/videos/${encodeURIComponent(videoId)}`,
    {
      method: "PUT",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify(videoData)
    }
  );

}


// Delete video permanently
export async function deleteVideo(videoId) {

  return secureRequest(
    `/api/admin/videos/${encodeURIComponent(videoId)}`,
    {
      method: "DELETE"
    }
  );

}
