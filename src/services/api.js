import { supabase } from "./supabase";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000";

const responseCache = new Map();
const inflightRequests = new Map();

export function clearApiCache() {
  responseCache.clear();
  inflightRequests.clear();
}

function invalidateCachePrefixes(prefixes) {
  for (const key of responseCache.keys()) {
    if (prefixes.some((prefix) => key.startsWith(prefix))) {
      responseCache.delete(key);
    }
  }
}

// Check backend connection
export async function checkBackend() {
  const response = await fetch(`${API_URL}/api/health`);

  if (!response.ok) {
    throw new Error("Backend connection failed");
  }

  return await response.json();
}

// Secure API request
export async function secureRequest(endpoint, options = {}) {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw error;
  }

  const token = data.session?.access_token;

  if (!token) {
    throw new Error("Please login first");
  }

  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.detail || "API request failed");
  }

  return result;
}

// Cached GET request with in-flight deduplication
async function cachedGet(endpoint, ttlMs) {
  const now = Date.now();
  const cached = responseCache.get(endpoint);

  if (cached && now < cached.expiresAt) {
    return cached.data;
  }

  const inflight = inflightRequests.get(endpoint);
  if (inflight) {
    return inflight;
  }

  const request = secureRequest(endpoint)
    .then((result) => {
      responseCache.set(endpoint, {
        data: result,
        expiresAt: Date.now() + ttlMs
      });
      return result;
    })
    .finally(() => {
      inflightRequests.delete(endpoint);
    });

  inflightRequests.set(endpoint, request);
  return request;
}

// Get backend user profile
export async function getBackendProfile() {
  return secureRequest("/api/auth/me");
}

// Check administrator permission
export async function checkAdmin() {
  return secureRequest("/api/auth/admin-check");
}

// Get all categories (cached 5 min)
export async function getCategories() {
  return cachedGet("/api/categories", 5 * 60 * 1000);
}

// Upload video (invalidates video & admin caches)
export async function uploadVideo(formData) {
  const result = await secureRequest("/api/admin/videos", {
    method: "POST",
    body: formData
  });
  invalidateCachePrefixes([
    "/api/videos",
    "/api/admin/videos",
    "/api/admin/overview",
    "/api/admin/compression-stats"
  ]);
  return result;
}

// Get all uploaded videos (cached 60s)
export async function getVideos() {
  return cachedGet("/api/videos", 60 * 1000);
}

// Get secure video streaming URL (never cached — short-lived signed URL)
export async function getVideoStream(videoId) {
  return secureRequest(`/api/videos/${encodeURIComponent(videoId)}/stream`);
}

// Compress a video (available to all authenticated users)
export async function compressVideo(formData) {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw error;
  }

  const token = data.session?.access_token;

  if (!token) {
    throw new Error("Please login first");
  }

  const response = await fetch(`${API_URL}/api/compress`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`
    },
    body: formData
  });

  if (!response.ok) {
    let message = "Video compression failed";
    try {
      const errBody = await response.json();
      message = errBody.detail || message;
    } catch {
      // Keep default error message
    }
    throw new Error(message);
  }

  const blob = await response.blob();

  let stats = {};
  const statsHeader = response.headers.get("X-Compression-Stats");
  if (statsHeader) {
    try {
      const binary = atob(statsHeader);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      const decoded = new TextDecoder("utf-8").decode(bytes);
      stats = JSON.parse(decoded);
    } catch {
      stats = {};
    }
  }

  const filename = stats.download_filename || "compressed_video.mp4";

  return {
    blob,
    stats,
    filename
  };
}

// Get user's watch history (cached 15s)
export async function getWatchHistory() {
  return cachedGet("/api/history", 15 * 1000);
}

// Get saved playback progress
export async function getVideoProgress(videoId) {
  return secureRequest(`/api/history/${encodeURIComponent(videoId)}`);
}

// Save playback progress (invalidates history & admin viewer counts)
export async function saveVideoProgress(videoId, seconds) {
  const result = await secureRequest(
    `/api/history/${encodeURIComponent(videoId)}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        progress_seconds: Math.max(0, Math.floor(seconds))
      })
    }
  );
  invalidateCachePrefixes([
    "/api/history",
    "/api/admin/overview",
    "/api/admin/videos"
  ]);
  return result;
}

// Clear user's watch history
export async function clearWatchHistory() {
  const result = await secureRequest("/api/history", {
    method: "DELETE"
  });
  invalidateCachePrefixes([
    "/api/history",
    "/api/admin/overview",
    "/api/admin/videos"
  ]);
  return result;
}

// Get all videos for admin (cached 30s)
export async function getAdminVideos() {
  return cachedGet("/api/admin/videos", 30 * 1000);
}

// Get single video details
export async function getAdminVideo(videoId) {
  return secureRequest(`/api/admin/videos/${encodeURIComponent(videoId)}`);
}

// Update video details
export async function updateVideo(videoId, videoData) {
  const result = await secureRequest(
    `/api/admin/videos/${encodeURIComponent(videoId)}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(videoData)
    }
  );
  invalidateCachePrefixes([
    "/api/videos",
    "/api/admin/videos",
    "/api/admin/compression-stats"
  ]);
  return result;
}

// Get admin overview statistics (cached 20s)
export async function getAdminOverview() {
  return cachedGet("/api/admin/overview", 20 * 1000);
}

// Get video compression statistics (cached 30s)
export async function getCompressionStats() {
  return cachedGet("/api/admin/compression-stats", 30 * 1000);
}

// Get viewers who watched a specific video
export async function getVideoViewers(videoId) {
  return secureRequest(
    `/api/admin/videos/${encodeURIComponent(videoId)}/viewers`
  );
}

// Delete video permanently
export async function deleteVideo(videoId) {
  const result = await secureRequest(
    `/api/admin/videos/${encodeURIComponent(videoId)}`,
    {
      method: "DELETE"
    }
  );
  invalidateCachePrefixes([
    "/api/videos",
    "/api/history",
    "/api/admin/videos",
    "/api/admin/overview",
    "/api/admin/compression-stats"
  ]);
  return result;
}
