import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Film,
  Upload,
  Pencil,
  Trash2,
  Users,
  Search,
  BarChart3
} from "lucide-react";
import { getAdminVideos, deleteVideo } from "../services/api";
import { formatBytes, formatDuration, formatDateTime } from "../utils/formatters";
import "../styles/admin.css";
import "../styles/manage-videos.css";

function CompressionTag({ video }) {
  if (video.compression_applied) {
    const savedPct = Number(video.saved_percentage || 0).toFixed(1);
    return (
      <span className="meta-tag meta-tag-accent">
        <span className="meta-dot" />
        -{savedPct}% compressed
      </span>
    );
  }

  if (video.compression_enabled === false) {
    return <span className="meta-tag">Compression off</span>;
  }

  if (video.original_size_bytes !== null && video.original_size_bytes !== undefined) {
    return (
      <span className="meta-tag meta-tag-warning">
        Original retained
      </span>
    );
  }

  return <span className="meta-tag">No compression data</span>;
}

function VideoThumbnail({ video }) {
  const [failedUrl, setFailedUrl] = useState(null);

  return (
    <div className="manage-thumbnail">
      {video.thumbnail_url && failedUrl !== video.thumbnail_url ? (
        <img
          src={video.thumbnail_url}
          alt={video.title}
          loading="lazy"
          onError={() => setFailedUrl(video.thumbnail_url)}
        />
      ) : (
        <Film size={20} strokeWidth={1.5} />
      )}
      <span className="manage-duration">
        {formatDuration(video.duration_seconds)}
      </span>
    </div>
  );
}

export default function ManageVideos() {

  const [videos, setVideos] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    getAdminVideos()
      .then((data) => {
        if (active) setVideos(data.videos || []);
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load videos");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleDelete(video) {
    const confirmed = window.confirm(
      `Permanently delete "${video.title}"? This removes the video file, thumbnail, and watch history.`
    );
    if (!confirmed) return;

    try {
      setDeletingId(video.id);
      setError("");
      setMessage("");

      const result = await deleteVideo(video.id);
      setVideos((prev) => prev.filter((item) => item.id !== video.id));
      setMessage(result.message || "Video deleted");
    } catch (err) {
      setError(err.message || "Unable to delete video");
    } finally {
      setDeletingId(null);
    }
  }

  const query = search.trim().toLowerCase();
  const filteredVideos = videos.filter((video) => {
    if (!query) return true;
    return (
      (video.title || "").toLowerCase().includes(query) ||
      (video.categories?.name || "").toLowerCase().includes(query) ||
      (video.description || "").toLowerCase().includes(query)
    );
  });

  return (
    <div className="admin-page">
      <div className="admin-header-row">
        <div className="admin-header">
          <h1>Manage videos</h1>
          <p>Edit metadata, delete files, and inspect who watched each video</p>
        </div>

        <div className="admin-header-actions">
          <Link to="/admin/compression-stats" className="admin-btn-secondary">
            <BarChart3 size={16} strokeWidth={1.5} />
            Stats
          </Link>
          <Link to="/admin/add-video" className="admin-btn">
            <Upload size={16} strokeWidth={1.5} />
            Upload video
          </Link>
        </div>
      </div>

      {error && <div className="admin-error">{error}</div>}
      {message && <div className="admin-success">{message}</div>}

      <div className="admin-toolbar">
        <div className="admin-search">
          <Search size={16} strokeWidth={1.5} />
          <input
            type="text"
            placeholder="Search"
            aria-label="Search videos"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <span className="admin-count">
          {filteredVideos.length} of {videos.length}
        </span>
      </div>

      {loading && (
        <div className="admin-empty">
          <p>Loading videos</p>
        </div>
      )}

      {!loading && videos.length === 0 && (
        <div className="admin-empty">
          <Film size={24} strokeWidth={1.5} />
          <h2>No videos yet</h2>
          <p>Upload your first MP4 video to manage it here</p>
          <Link to="/admin/add-video" className="admin-btn">
            <Upload size={16} strokeWidth={1.5} />
            Upload video
          </Link>
        </div>
      )}

      {!loading && videos.length > 0 && filteredVideos.length === 0 && (
        <div className="admin-empty">
          <Search size={24} strokeWidth={1.5} />
          <h2>No matching videos</h2>
          <p>Try a different search keyword</p>
        </div>
      )}

      {!loading && filteredVideos.length > 0 && (
        <div className="manage-list">
          {filteredVideos.map((video) => {
            const finalSize = video.compressed_size_bytes ?? video.original_size_bytes;

            return (
              <div className="manage-card" key={video.id}>
                <VideoThumbnail video={video} />

                <div className="manage-info">
                  <h3>{video.title}</h3>

                  <div className="manage-meta">
                    <span>{video.categories?.name || "Uncategorized"}</span>
                    <span>{formatDateTime(video.created_at)}</span>
                    {finalSize !== null && finalSize !== undefined && (
                      <span>{formatBytes(finalSize)}</span>
                    )}
                  </div>

                  <div className="manage-badges">
                    <CompressionTag video={video} />

                    <span className="meta-tag">
                      <Users size={12} strokeWidth={1.5} />
                      {video.view_count || 0} {video.view_count === 1 ? "viewer" : "viewers"}
                      {video.completed_count > 0
                        ? ` · ${video.completed_count} done`
                        : ""}
                    </span>
                  </div>
                </div>

                <div className="manage-actions">
                  <Link
                    to={`/admin/videos/${video.id}/viewers`}
                    className="admin-btn-secondary"
                  >
                    <Users size={15} strokeWidth={1.5} />
                    Viewers
                  </Link>

                  <Link
                    to={`/admin/edit-video/${video.id}`}
                    className="admin-btn-secondary"
                  >
                    <Pencil size={15} strokeWidth={1.5} />
                    Edit
                  </Link>

                  <button
                    type="button"
                    className="admin-btn-danger"
                    onClick={() => handleDelete(video)}
                    disabled={deletingId === video.id}
                  >
                    <Trash2 size={15} strokeWidth={1.5} />
                    {deletingId === video.id ? "Deleting" : "Delete"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
